-- ==============================================================================
-- Muno DeskPilot (DeskPilot DE) — Initial PostgreSQL Schema & RLS Policies
-- Migration: 0001_initial_schema.sql
-- ==============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. Custom Enumerated Types
-- ------------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('admin', 'agent', 'employee');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.ticket_status as enum (
    'Neu',
    'In Bearbeitung',
    'Wartet auf Benutzer',
    'Eskaliert',
    'Gelöst',
    'Geschlossen'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.ticket_priority as enum (
    'Niedrig',
    'Mittel',
    'Hoch',
    'Kritisch'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.ticket_category as enum (
    'Hardware',
    'Software',
    'Netzwerk',
    'Windows',
    'Microsoft 365',
    'Drucker',
    'Benutzerkonto',
    'Sicherheit',
    'Sonstiges'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.article_status as enum ('Draft', 'Published');
exception
  when duplicate_object then null;
end $$;

-- ------------------------------------------------------------------------------
-- 2. Tables
-- ------------------------------------------------------------------------------

-- A. Profiles Table (linked to auth.users when running in Supabase)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null,
  role public.user_role not null default 'employee',
  department text not null default 'Allgemein',
  job_title text not null default 'Mitarbeiter',
  phone text,
  location text default 'München (Hauptsitz)',
  avatar_initials text not null default 'MM',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- B. Tickets Table
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique,
  title text not null check (char_length(trim(title)) >= 4),
  description text not null check (char_length(trim(description)) >= 10),
  category public.ticket_category not null default 'Sonstiges',
  priority public.ticket_priority not null default 'Mittel',
  status public.ticket_status not null default 'Neu',
  requester_id uuid not null references public.profiles(id) on delete restrict,
  assigned_agent_id uuid references public.profiles(id) on delete set null,
  sla_due_at timestamptz,
  affected_device text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- C. Ticket Comments Table (Public Replies & Private Internal Notes)
create table if not exists public.ticket_comments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (char_length(trim(body)) >= 1),
  is_internal boolean not null default false,
  is_ai_assisted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- D. Ticket Activity Audit Log
create table if not exists public.ticket_activity (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action_type text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- E. Ticket Attachments Table
create table if not exists public.ticket_attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  uploaded_by uuid references public.profiles(id) on delete set null,
  file_name text not null,
  file_size_bytes bigint not null check (file_size_bytes >= 0),
  mime_type text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- F. Internal IT Knowledge Base Articles
create table if not exists public.knowledge_articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(trim(title)) >= 4),
  excerpt text not null,
  content text not null,
  category public.ticket_category not null default 'Sonstiges',
  tags text[] not null default '{}',
  status public.article_status not null default 'Draft',
  author_id uuid references public.profiles(id) on delete set null,
  helpful_count integer not null default 0,
  view_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 3. Indexes for Query Performance
-- ------------------------------------------------------------------------------
create index if not exists idx_tickets_status on public.tickets(status);
create index if not exists idx_tickets_priority on public.tickets(priority);
create index if not exists idx_tickets_category on public.tickets(category);
create index if not exists idx_tickets_requester_id on public.tickets(requester_id);
create index if not exists idx_tickets_assigned_agent_id on public.tickets(assigned_agent_id);
create index if not exists idx_tickets_created_at on public.tickets(created_at desc);
create index if not exists idx_ticket_comments_ticket_id on public.ticket_comments(ticket_id, created_at asc);
create index if not exists idx_ticket_activity_ticket_id on public.ticket_activity(ticket_id, created_at desc);
create index if not exists idx_knowledge_articles_status_category on public.knowledge_articles(status, category);

-- ------------------------------------------------------------------------------
-- 4. Triggers & Helper Functions
-- ------------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tickets_updated_at on public.tickets;
create trigger trg_tickets_updated_at
  before update on public.tickets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_ticket_comments_updated_at on public.ticket_comments;
create trigger trg_ticket_comments_updated_at
  before update on public.ticket_comments
  for each row execute function public.set_updated_at();

drop trigger if exists trg_knowledge_articles_updated_at on public.knowledge_articles;
create trigger trg_knowledge_articles_updated_at
  before update on public.knowledge_articles
  for each row execute function public.set_updated_at();

-- Automatically set resolved_at when ticket transitions to Gelöst or Geschlossen
create or replace function public.sync_ticket_resolved_at()
returns trigger
language plpgsql
as $$
begin
  if new.status in ('Gelöst', 'Geschlossen') and old.status not in ('Gelöst', 'Geschlossen') then
    new.resolved_at = coalesce(new.resolved_at, now());
  elsif new.status not in ('Gelöst', 'Geschlossen') then
    new.resolved_at = null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_tickets_resolved_at on public.tickets;
create trigger trg_tickets_resolved_at
  before update on public.tickets
  for each row execute function public.sync_ticket_resolved_at();

-- Helper function to retrieve current authenticated user's role safely
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active = true;
$$;

-- Prevent non-admins from escalating their own role or changing active state
create or replace function public.prevent_self_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.role is distinct from old.role or new.is_active is distinct from old.is_active) then
    if public.current_user_role() is distinct from 'admin' then
      raise exception 'Berechtigungsfehler: Nur Administratoren dürfen Benutzerrollen oder den Aktivierungsstatus ändern.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_self_role_escalation();

-- ------------------------------------------------------------------------------
-- 5. Row Level Security (RLS) Policies
-- ------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_comments enable row level security;
alter table public.ticket_activity enable row level security;
alter table public.ticket_attachments enable row level security;
alter table public.knowledge_articles enable row level security;

-- Profiles Policies
create policy "Users can view own profile or agents/admins view all"
  on public.profiles for select
  using (
    auth.uid() = id
    or public.current_user_role() in ('admin', 'agent')
  );

create policy "Users can update own profile basic fields"
  on public.profiles for update
  using (auth.uid() = id or public.current_user_role() = 'admin')
  with check (auth.uid() = id or public.current_user_role() = 'admin');

create policy "Admins can insert profiles"
  on public.profiles for insert
  with check (public.current_user_role() = 'admin' or auth.uid() = id);

-- Tickets Policies
create policy "Employees view own tickets; Agents and Admins view all workspace tickets"
  on public.tickets for select
  using (
    requester_id = auth.uid()
    or public.current_user_role() in ('admin', 'agent')
  );

create policy "Authenticated active users can create tickets"
  on public.tickets for insert
  with check (
    (requester_id = auth.uid() and public.current_user_role() is not null)
    or public.current_user_role() in ('admin', 'agent')
  );

create policy "Agents and Admins can update tickets; Employees can update own open tickets"
  on public.tickets for update
  using (
    public.current_user_role() in ('admin', 'agent')
    or (requester_id = auth.uid() and status not in ('Geschlossen'))
  );

create policy "Only Admins and IT Agents can delete tickets"
  on public.tickets for delete
  using (public.current_user_role() in ('admin', 'agent'));

-- Ticket Comments Policies (CRITICAL: Internal notes hidden from Employees!)
create policy "Employees see public comments on own tickets; Agents/Admins see all"
  on public.ticket_comments for select
  using (
    public.current_user_role() in ('admin', 'agent')
    or (
      is_internal = false
      and exists (
        select 1 from public.tickets t
        where t.id = ticket_comments.ticket_id
          and t.requester_id = auth.uid()
      )
    )
  );

create policy "Employees add public comments to own tickets; Agents/Admins add any comment"
  on public.ticket_comments for insert
  with check (
    author_id = auth.uid()
    and (
      public.current_user_role() in ('admin', 'agent')
      or (
        is_internal = false
        and exists (
          select 1 from public.tickets t
          where t.id = ticket_comments.ticket_id
            and t.requester_id = auth.uid()
        )
      )
    )
  );

-- Ticket Activity Policies
create policy "Employees view activity on own tickets; Agents/Admins view all"
  on public.ticket_activity for select
  using (
    public.current_user_role() in ('admin', 'agent')
    or exists (
      select 1 from public.tickets t
      where t.id = ticket_activity.ticket_id
        and t.requester_id = auth.uid()
    )
  );

create policy "Authenticated users can record activity on accessible tickets"
  on public.ticket_activity for insert
  with check (
    public.current_user_role() in ('admin', 'agent')
    or exists (
      select 1 from public.tickets t
      where t.id = ticket_activity.ticket_id
        and t.requester_id = auth.uid()
    )
  );

-- Ticket Attachments Policies
create policy "Employees view attachments on own tickets; Agents/Admins view all"
  on public.ticket_attachments for select
  using (
    public.current_user_role() in ('admin', 'agent')
    or exists (
      select 1 from public.tickets t
      where t.id = ticket_attachments.ticket_id
        and t.requester_id = auth.uid()
    )
  );

create policy "Users can upload attachments to accessible tickets"
  on public.ticket_attachments for insert
  with check (
    public.current_user_role() in ('admin', 'agent')
    or exists (
      select 1 from public.tickets t
      where t.id = ticket_attachments.ticket_id
        and t.requester_id = auth.uid()
    )
  );

-- Knowledge Base Policies
create policy "All authenticated users view Published articles; Agents/Admins view Drafts"
  on public.knowledge_articles for select
  using (
    status = 'Published'
    or public.current_user_role() in ('admin', 'agent')
  );

create policy "Agents and Admins can create knowledge articles"
  on public.knowledge_articles for insert
  with check (public.current_user_role() in ('admin', 'agent'));

create policy "Agents and Admins can update knowledge articles"
  on public.knowledge_articles for update
  using (public.current_user_role() in ('admin', 'agent'));

create policy "Only Admins and Agents can delete knowledge articles"
  on public.knowledge_articles for delete
  using (public.current_user_role() in ('admin', 'agent'));
