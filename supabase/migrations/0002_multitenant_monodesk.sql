-- ==============================================================================
-- MonoDesk — Multi-Tenant PostgreSQL Schema, RLS Policies & Private Storage
-- Migration: 0002_multitenant_monodesk.sql
-- ==============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. Profiles Updates & Auth User Sync Trigger
-- ------------------------------------------------------------------------------
alter table public.profiles
  alter column location set default '';

-- Automatically create or update profile when a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_initials text;
begin
  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'benutzer@monodesk.local'), '@', 1)
  );
  v_initials := upper(
    left(split_part(v_full_name, ' ', 1), 1) ||
    coalesce(nullif(left(split_part(v_full_name, ' ', 2), 1), ''), substring(v_full_name from 2 for 1), '')
  );

  insert into public.profiles (
    id, email, full_name, role, department, job_title, avatar_initials, is_active
  )
  values (
    new.id,
    lower(new.email),
    v_full_name,
    'employee',
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'department'), ''), 'Allgemein'),
    'Mitarbeiter',
    coalesce(nullif(v_initials, ''), 'MD'),
    true
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 2. Organizations, Memberships & Invitations Tables
-- ------------------------------------------------------------------------------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  slug text not null unique,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  settings jsonb not null default '{"default_language":"de","ticket_prefix":"MD"}'::jsonb,
  ticket_seq integer not null default 1000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.user_role not null default 'employee',
  status text not null default 'active' check (status in ('active', 'suspended')),
  invited_at timestamptz,
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  role public.user_role not null default 'employee',
  token_hash text not null unique,
  invited_by uuid references public.profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_diagnostics (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  ticket_id uuid references public.tickets(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  action_type text not null,
  model_used text not null,
  kb_article_ids uuid[] not null default '{}',
  status text not null check (status in ('success', 'error')),
  input_char_count integer not null default 0,
  latency_ms integer not null default 0,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 3. Upgrade Existing Tables to Multi-Tenant Isolation (organization_id)
-- ------------------------------------------------------------------------------
alter table public.tickets
  add column if not exists organization_id uuid references public.organizations(id) on delete cascade;

alter table public.tickets
  drop constraint if exists tickets_ticket_number_key;

do $$ begin
  alter table public.tickets
    add constraint tickets_org_ticket_number_unique unique (organization_id, ticket_number);
exception
  when duplicate_object then null;
end $$;

-- Safe handling if a requester account is deleted later
alter table public.tickets
  alter column requester_id drop not null;
alter table public.tickets
  drop constraint if exists tickets_requester_id_fkey;
alter table public.tickets
  add constraint tickets_requester_id_fkey
    foreign key (requester_id) references public.profiles(id) on delete set null;

alter table public.ticket_comments
  add column if not exists organization_id uuid references public.organizations(id) on delete cascade;
alter table public.ticket_comments
  add column if not exists visibility text not null default 'public';

do $$ begin
  alter table public.ticket_comments
    add constraint ticket_comments_visibility_check check (visibility in ('public', 'internal'));
exception
  when duplicate_object then null;
end $$;

alter table public.ticket_comments
  alter column author_id drop not null;
alter table public.ticket_comments
  drop constraint if exists ticket_comments_author_id_fkey;
alter table public.ticket_comments
  add constraint ticket_comments_author_id_fkey
    foreign key (author_id) references public.profiles(id) on delete set null;

-- Keep is_internal and visibility synchronized
create or replace function public.sync_comment_visibility()
returns trigger
language plpgsql
as $$
begin
  if new.visibility = 'internal' or new.is_internal = true then
    new.visibility := 'internal';
    new.is_internal := true;
  else
    new.visibility := 'public';
    new.is_internal := false;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_comment_visibility on public.ticket_comments;
create trigger trg_sync_comment_visibility
  before insert or update on public.ticket_comments
  for each row execute function public.sync_comment_visibility();

alter table public.ticket_activity
  add column if not exists organization_id uuid references public.organizations(id) on delete cascade;

alter table public.ticket_attachments
  add column if not exists organization_id uuid references public.organizations(id) on delete cascade;
alter table public.ticket_attachments
  add column if not exists storage_bucket text not null default 'ticket-attachments';

alter table public.knowledge_articles
  add column if not exists organization_id uuid references public.organizations(id) on delete cascade;

alter table public.knowledge_articles
  drop constraint if exists knowledge_articles_slug_key;

do $$ begin
  alter table public.knowledge_articles
    add constraint knowledge_articles_org_slug_unique unique (organization_id, slug);
exception
  when duplicate_object then null;
end $$;

-- Ensure organization_id is NOT NULL once upgraded (safe on fresh DB)
do $$ begin
  if not exists (select 1 from public.tickets where organization_id is null) then
    alter table public.tickets alter column organization_id set not null;
  end if;
  if not exists (select 1 from public.ticket_comments where organization_id is null) then
    alter table public.ticket_comments alter column organization_id set not null;
  end if;
  if not exists (select 1 from public.ticket_activity where organization_id is null) then
    alter table public.ticket_activity alter column organization_id set not null;
  end if;
  if not exists (select 1 from public.ticket_attachments where organization_id is null) then
    alter table public.ticket_attachments alter column organization_id set not null;
  end if;
  if not exists (select 1 from public.knowledge_articles where organization_id is null) then
    alter table public.knowledge_articles alter column organization_id set not null;
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 4. Multi-Tenant Performance Indexes & Updated-At Triggers
-- ------------------------------------------------------------------------------
create index if not exists idx_org_members_user_org
  on public.organization_members(user_id, organization_id, status);
create index if not exists idx_org_members_org_role
  on public.organization_members(organization_id, role, status);
create index if not exists idx_invitations_org_status
  on public.invitations(organization_id, status);
create index if not exists idx_invitations_email_status
  on public.invitations(lower(email), status);

create index if not exists idx_tickets_org_status
  on public.tickets(organization_id, status);
create index if not exists idx_tickets_org_priority
  on public.tickets(organization_id, priority);
create index if not exists idx_tickets_org_created
  on public.tickets(organization_id, created_at desc);
create index if not exists idx_tickets_org_requester
  on public.tickets(organization_id, requester_id);
create index if not exists idx_tickets_org_agent
  on public.tickets(organization_id, assigned_agent_id);

create index if not exists idx_comments_org_ticket
  on public.ticket_comments(organization_id, ticket_id, created_at asc);
create index if not exists idx_activity_org_ticket
  on public.ticket_activity(organization_id, ticket_id, created_at desc);
create index if not exists idx_attachments_org_ticket
  on public.ticket_attachments(organization_id, ticket_id);
create index if not exists idx_kb_org_status_cat
  on public.knowledge_articles(organization_id, status, category);
create index if not exists idx_ai_diag_org_created
  on public.ai_diagnostics(organization_id, created_at desc);

drop trigger if exists trg_organizations_updated_at on public.organizations;
create trigger trg_organizations_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_org_members_updated_at on public.organization_members;
create trigger trg_org_members_updated_at
  before update on public.organization_members
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 5. Security Helper Functions & Trusted SECURITY DEFINER RPCs
-- ------------------------------------------------------------------------------
create or replace function public.get_org_role(target_org_id uuid)
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.organization_members
  where organization_id = target_org_id
    and user_id = auth.uid()
    and status = 'active'
  limit 1;
$$;

create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members
    where organization_id = target_org_id
      and user_id = auth.uid()
      and status = 'active'
  );
$$;

-- Create a new workspace organization and bind creator as active Admin
create or replace function public.create_organization_with_owner(
  org_name text,
  org_slug text
)
returns public.organizations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_org public.organizations;
  v_clean_name text;
  v_clean_slug text;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Nicht authentifiziert.';
  end if;

  v_clean_name := trim(coalesce(org_name, ''));
  if char_length(v_clean_name) < 2 then
    raise exception 'Der Name des Arbeitsbereichs muss mindestens 2 Zeichen enthalten.';
  end if;

  v_clean_slug := lower(regexp_replace(coalesce(org_slug, ''), '[^a-z0-9-]+', '-', 'g'));
  v_clean_slug := trim(both '-' from v_clean_slug);
  if char_length(v_clean_slug) < 2 then
    v_clean_slug := 'workspace-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  end if;

  insert into public.organizations (name, slug, owner_id)
  values (v_clean_name, v_clean_slug, v_user_id)
  returning * into v_org;

  insert into public.organization_members (organization_id, user_id, role, status)
  values (v_org.id, v_user_id, 'admin', 'active');

  return v_org;
end;
$$;

-- Atomically increment and return next human-readable ticket number for org
create or replace function public.next_ticket_number(target_org_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_seq integer;
  v_prefix text;
begin
  if not public.is_org_member(target_org_id) then
    raise exception 'Keine Berechtigung für diesen Arbeitsbereich.';
  end if;

  update public.organizations
  set ticket_seq = ticket_seq + 1
  where id = target_org_id
  returning ticket_seq, coalesce(nullif(settings ->> 'ticket_prefix', ''), 'MD')
  into v_seq, v_prefix;

  if v_seq is null then
    raise exception 'Arbeitsbereich nicht gefunden.';
  end if;

  return upper(v_prefix) || '-' || v_seq::text;
end;
$$;

-- Accept an organization invitation securely (verifies email match + expiry)
create or replace function public.accept_organization_invitation(raw_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_user_email text;
  v_inv public.invitations;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Bitte melden Sie sich an, um die Einladung anzunehmen.';
  end if;

  select lower(email) into v_user_email
  from public.profiles
  where id = v_user_id;

  if v_user_email is null then
    select lower(email) into v_user_email
    from auth.users
    where id = v_user_id;
  end if;

  select * into v_inv
  from public.invitations
  where token_hash = raw_token_hash
    and status = 'pending'
    and expires_at > now()
  limit 1;

  if v_inv.id is null then
    raise exception 'Diese Einladung ist ungültig, wurde widerrufen oder ist abgelaufen.';
  end if;

  if lower(v_inv.email) <> lower(coalesce(v_user_email, '')) then
    raise exception 'Diese Einladung wurde für eine andere E-Mail-Adresse ausgestellt.';
  end if;

  insert into public.organization_members (
    organization_id, user_id, role, status, invited_at, joined_at
  )
  values (
    v_inv.organization_id, v_user_id, v_inv.role, 'active', v_inv.created_at, now()
  )
  on conflict (organization_id, user_id) do update
    set role = excluded.role,
        status = 'active',
        updated_at = now();

  update public.invitations
  set status = 'accepted',
      accepted_at = now()
  where id = v_inv.id;

  return jsonb_build_object(
    'organization_id', v_inv.organization_id,
    'role', v_inv.role
  );
end;
$$;

-- Prevent non-admin role/status changes and protect the last active admin
create or replace function public.prevent_member_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_role public.user_role;
  v_other_admin_count integer;
begin
  -- Allow server-side service role or SECURITY DEFINER functions when auth.uid() is null
  if auth.uid() is null then
    return coalesce(new, old);
  end if;

  if tg_op = 'UPDATE' then
    v_actor_role := public.get_org_role(old.organization_id);
    if v_actor_role is distinct from 'admin' then
      raise exception 'Berechtigungsfehler: Nur Administratoren dürfen Rollen oder Mitgliedschaften ändern.';
    end if;

    if (old.role = 'admin' and old.status = 'active')
       and (new.role is distinct from 'admin' or new.status is distinct from 'active') then
      select count(*) into v_other_admin_count
      from public.organization_members
      where organization_id = old.organization_id
        and id <> old.id
        and role = 'admin'
        and status = 'active';
      if v_other_admin_count = 0 then
        raise exception 'Der letzte aktive Administrator des Arbeitsbereichs kann nicht herabgestuft oder deaktiviert werden.';
      end if;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    v_actor_role := public.get_org_role(old.organization_id);
    if v_actor_role is distinct from 'admin' then
      raise exception 'Berechtigungsfehler: Nur Administratoren dürfen Mitglieder entfernen.';
    end if;

    if old.role = 'admin' and old.status = 'active' then
      select count(*) into v_other_admin_count
      from public.organization_members
      where organization_id = old.organization_id
        and id <> old.id
        and role = 'admin'
        and status = 'active';
      if v_other_admin_count = 0 then
        raise exception 'Der letzte aktive Administrator des Arbeitsbereichs kann nicht entfernt werden.';
      end if;
    end if;
    return old;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_member_escalation on public.organization_members;
create trigger trg_prevent_member_escalation
  before update or delete on public.organization_members
  for each row execute function public.prevent_member_self_escalation();

-- ------------------------------------------------------------------------------
-- 6. Strict Multi-Tenant Row Level Security (RLS) Policies
-- ------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.invitations enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_comments enable row level security;
alter table public.ticket_activity enable row level security;
alter table public.ticket_attachments enable row level security;
alter table public.knowledge_articles enable row level security;
alter table public.ai_diagnostics enable row level security;

-- Drop legacy 0001 policies
drop policy if exists "Users can view own profile or agents/admins view all" on public.profiles;
drop policy if exists "Users can update own profile basic fields" on public.profiles;
drop policy if exists "Admins can insert profiles" on public.profiles;

drop policy if exists "Employees view own tickets; Agents and Admins view all workspace tickets" on public.tickets;
drop policy if exists "Authenticated active users can create tickets" on public.tickets;
drop policy if exists "Agents and Admins can update tickets; Employees can update own open tickets" on public.tickets;
drop policy if exists "Only Admins and IT Agents can delete tickets" on public.tickets;

drop policy if exists "Employees see public comments on own tickets; Agents/Admins see all" on public.ticket_comments;
drop policy if exists "Employees add public comments to own tickets; Agents/Admins add any comment" on public.ticket_comments;

drop policy if exists "Employees view activity on own tickets; Agents/Admins view all" on public.ticket_activity;
drop policy if exists "Authenticated users can record activity on accessible tickets" on public.ticket_activity;

drop policy if exists "Employees view attachments on own tickets; Agents/Admins view all" on public.ticket_attachments;
drop policy if exists "Users can upload attachments to accessible tickets" on public.ticket_attachments;

drop policy if exists "All authenticated users view Published articles; Agents/Admins view Drafts" on public.knowledge_articles;
drop policy if exists "Agents and Admins can create knowledge articles" on public.knowledge_articles;
drop policy if exists "Agents and Admins can update knowledge articles" on public.knowledge_articles;
drop policy if exists "Only Admins and Agents can delete knowledge articles" on public.knowledge_articles;

-- Profiles: own profile OR co-members within same active organization
create policy "Profiles: view own or same-organization members"
  on public.profiles for select
  using (
    auth.uid() = id
    or exists (
      select 1
      from public.organization_members m1
      join public.organization_members m2
        on m1.organization_id = m2.organization_id
      where m1.user_id = auth.uid()
        and m1.status = 'active'
        and m2.user_id = profiles.id
        and m2.status = 'active'
    )
  );

create policy "Profiles: users update own profile only"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Profiles: users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Organizations: members read, admins update, creation strictly via RPC
drop policy if exists "Organizations: members can view their organizations" on public.organizations;
create policy "Organizations: members can view their organizations"
  on public.organizations for select
  using (owner_id = auth.uid() or public.is_org_member(id));

create policy "Organizations: only org admins can update"
  on public.organizations for update
  using (public.get_org_role(id) = 'admin')
  with check (public.get_org_role(id) = 'admin');

-- Organization Members: members read co-members; admins update/delete; inserts via RPC only
drop policy if exists "Organization members: view members in same org" on public.organization_members;
create policy "Organization members: view members in same org"
  on public.organization_members for select
  using (user_id = auth.uid() or public.is_org_member(organization_id));

create policy "Organization members: admins update members"
  on public.organization_members for update
  using (public.get_org_role(organization_id) = 'admin')
  with check (public.get_org_role(organization_id) = 'admin');

create policy "Organization members: admins remove members"
  on public.organization_members for delete
  using (public.get_org_role(organization_id) = 'admin');

-- Invitations: admins manage org invitations; invitee can read own pending invitations
create policy "Invitations: org admins or matching invitee can select"
  on public.invitations for select
  using (
    public.get_org_role(organization_id) = 'admin'
    or (
      status = 'pending'
      and expires_at > now()
      and lower(email) = lower(coalesce((select email from public.profiles where id = auth.uid()), ''))
    )
  );

create policy "Invitations: org admins create invitations"
  on public.invitations for insert
  with check (public.get_org_role(organization_id) = 'admin');

create policy "Invitations: org admins update invitations"
  on public.invitations for update
  using (public.get_org_role(organization_id) = 'admin');

create policy "Invitations: org admins delete invitations"
  on public.invitations for delete
  using (public.get_org_role(organization_id) = 'admin');

-- Tickets: strict org isolation + role scoping
create policy "Tickets: org employees view own; agents and admins view all org tickets"
  on public.tickets for select
  using (
    public.is_org_member(organization_id)
    and (
      public.get_org_role(organization_id) in ('admin', 'agent')
      or requester_id = auth.uid()
    )
  );

create policy "Tickets: active org members create tickets"
  on public.tickets for insert
  with check (
    public.is_org_member(organization_id)
    and (
      requester_id = auth.uid()
      or public.get_org_role(organization_id) in ('admin', 'agent')
    )
  );

create policy "Tickets: agents/admins update org tickets; employees update own open"
  on public.tickets for update
  using (
    public.is_org_member(organization_id)
    and (
      public.get_org_role(organization_id) in ('admin', 'agent')
      or (requester_id = auth.uid() and status not in ('Geschlossen'))
    )
  )
  with check (
    public.is_org_member(organization_id)
    and (
      public.get_org_role(organization_id) in ('admin', 'agent')
      or (requester_id = auth.uid() and status not in ('Geschlossen'))
    )
  );

create policy "Tickets: only org agents and admins delete"
  on public.tickets for delete
  using (public.get_org_role(organization_id) in ('admin', 'agent'));

-- Ticket Comments: internal visibility strictly isolated from employees
create policy "Ticket comments: org staff view all; employees view public on own tickets"
  on public.ticket_comments for select
  using (
    public.is_org_member(organization_id)
    and (
      public.get_org_role(organization_id) in ('admin', 'agent')
      or (
        visibility = 'public'
        and is_internal = false
        and exists (
          select 1 from public.tickets t
          where t.id = ticket_comments.ticket_id
            and t.organization_id = ticket_comments.organization_id
            and t.requester_id = auth.uid()
        )
      )
    )
  );

create policy "Ticket comments: org staff add any; employees add public to own tickets"
  on public.ticket_comments for insert
  with check (
    author_id = auth.uid()
    and public.is_org_member(organization_id)
    and (
      public.get_org_role(organization_id) in ('admin', 'agent')
      or (
        visibility = 'public'
        and is_internal = false
        and exists (
          select 1 from public.tickets t
          where t.id = ticket_comments.ticket_id
            and t.organization_id = ticket_comments.organization_id
            and t.requester_id = auth.uid()
        )
      )
    )
  );

-- Ticket Activity: org isolation + hide internal note log entries from employees
create policy "Ticket activity: org staff view all; employees view non-internal on own"
  on public.ticket_activity for select
  using (
    public.is_org_member(organization_id)
    and (
      public.get_org_role(organization_id) in ('admin', 'agent')
      or (
        action_type <> 'internal_note_added'
        and exists (
          select 1 from public.tickets t
          where t.id = ticket_activity.ticket_id
            and t.organization_id = ticket_activity.organization_id
            and t.requester_id = auth.uid()
        )
      )
    )
  );

create policy "Ticket activity: active org members insert on accessible tickets"
  on public.ticket_activity for insert
  with check (
    public.is_org_member(organization_id)
    and (
      public.get_org_role(organization_id) in ('admin', 'agent')
      or exists (
        select 1 from public.tickets t
        where t.id = ticket_activity.ticket_id
          and t.organization_id = ticket_activity.organization_id
          and t.requester_id = auth.uid()
      )
    )
  );

-- Ticket Attachments: org isolation + ticket ownership check
create policy "Ticket attachments: org staff view all; employees view own ticket attachments"
  on public.ticket_attachments for select
  using (
    public.is_org_member(organization_id)
    and (
      public.get_org_role(organization_id) in ('admin', 'agent')
      or exists (
        select 1 from public.tickets t
        where t.id = ticket_attachments.ticket_id
          and t.organization_id = ticket_attachments.organization_id
          and t.requester_id = auth.uid()
      )
    )
  );

create policy "Ticket attachments: active org members upload to accessible tickets"
  on public.ticket_attachments for insert
  with check (
    public.is_org_member(organization_id)
    and (
      public.get_org_role(organization_id) in ('admin', 'agent')
      or exists (
        select 1 from public.tickets t
        where t.id = ticket_attachments.ticket_id
          and t.organization_id = ticket_attachments.organization_id
          and t.requester_id = auth.uid()
      )
    )
  );

-- Knowledge Articles: org isolation
create policy "Knowledge articles: org members view Published; staff view all"
  on public.knowledge_articles for select
  using (
    public.is_org_member(organization_id)
    and (
      status = 'Published'
      or public.get_org_role(organization_id) in ('admin', 'agent')
    )
  );

create policy "Knowledge articles: org staff create"
  on public.knowledge_articles for insert
  with check (public.get_org_role(organization_id) in ('admin', 'agent'));

create policy "Knowledge articles: org staff update"
  on public.knowledge_articles for update
  using (public.get_org_role(organization_id) in ('admin', 'agent'))
  with check (public.get_org_role(organization_id) in ('admin', 'agent'));

create policy "Knowledge articles: org staff delete"
  on public.knowledge_articles for delete
  using (public.get_org_role(organization_id) in ('admin', 'agent'));

-- AI Diagnostics: org staff only
create policy "AI diagnostics: org staff select"
  on public.ai_diagnostics for select
  using (public.get_org_role(organization_id) in ('admin', 'agent'));

create policy "AI diagnostics: org staff insert"
  on public.ai_diagnostics for insert
  with check (public.get_org_role(organization_id) in ('admin', 'agent'));

-- ------------------------------------------------------------------------------
-- 7. Private Object Storage Bucket & Storage RLS Policies
-- ------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ticket-attachments',
  'ticket-attachments',
  false,
  10485760,
  ARRAY[
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/pdf',
    'text/plain',
    'text/csv',
    'application/json'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = 10485760;

drop policy if exists "Storage: org members read permitted ticket attachments" on storage.objects;
create policy "Storage: org members read permitted ticket attachments"
  on storage.objects for select
  using (
    bucket_id = 'ticket-attachments'
    and exists (
      select 1 from public.ticket_attachments ta
      join public.tickets t on t.id = ta.ticket_id
      where ta.storage_path = storage.objects.name
        and public.is_org_member(ta.organization_id)
        and (
          public.get_org_role(ta.organization_id) in ('admin', 'agent')
          or t.requester_id = auth.uid()
        )
    )
  );

drop policy if exists "Storage: org members upload permitted ticket attachments" on storage.objects;
create policy "Storage: org members upload permitted ticket attachments"
  on storage.objects for insert
  with check (
    bucket_id = 'ticket-attachments'
    and auth.uid() is not null
    and split_part(name, '/', 1) ~ '^[0-9a-f-]{36}$'
    and split_part(name, '/', 2) ~ '^[0-9a-f-]{36}$'
    and public.is_org_member(split_part(name, '/', 1)::uuid)
    and exists (
      select 1 from public.tickets t
      where t.id = split_part(name, '/', 2)::uuid
        and t.organization_id = split_part(name, '/', 1)::uuid
        and (
          public.get_org_role(t.organization_id) in ('admin', 'agent')
          or t.requester_id = auth.uid()
        )
    )
  );
