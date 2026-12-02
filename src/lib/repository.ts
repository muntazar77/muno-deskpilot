import crypto from "node:crypto";
import {
  canAccessTicket,
  canDeleteTicket,
  canManageKnowledgeBase,
  canManageWorkspace,
  canStaffManageTickets,
  canViewInternalNotes,
  WorkspaceContext,
} from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  CreateCommentInput,
  CreateTicketInput,
  KnowledgeArticleInput,
  UpdateTicketInput,
} from "@/lib/validations";
import {
  ActivityActionType,
  DashboardMetrics,
  InvitationRecord,
  KnowledgeArticle,
  MemberWithProfile,
  Organization,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketActivity,
  TicketAttachment,
  TicketCategory,
  TicketComment,
  TicketDetailBundle,
  TicketPriority,
  TicketRecord,
  TicketStatus,
  TicketWithRelations,
  UserProfile,
  UserRole,
} from "@/types/domain";

export interface TicketFilterParams {
  search?: string;
  status?: TicketStatus | "Alle";
  priority?: TicketPriority | "Alle";
  category?: TicketCategory | "Alle";
  assignedAgentId?: string | "Alle" | "unassigned";
  sortBy?: "created_at" | "updated_at" | "priority" | "status";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface PaginatedTicketsResult {
  items: TicketWithRelations[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const PRIORITY_WEIGHT: Record<TicketPriority, number> = {
  Kritisch: 4,
  Hoch: 3,
  Mittel: 2,
  Niedrig: 1,
};

const STATUS_WEIGHT: Record<TicketStatus, number> = {
  Eskaliert: 6,
  Neu: 5,
  "In Bearbeitung": 4,
  "Wartet auf Benutzer": 3,
  Gelöst: 2,
  Geschlossen: 1,
};

function computeSlaDueAt(priority: TicketPriority): string {
  const hoursMap: Record<TicketPriority, number> = {
    Kritisch: 4,
    Hoch: 8,
    Mittel: 24,
    Niedrig: 72,
  };
  return new Date(Date.now() + hoursMap[priority] * 3600 * 1000).toISOString();
}

function slugifyGerman(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function getDeletedUserFallback(id: string | null): UserProfile {
  return {
    id: id || "00000000-0000-0000-0000-000000000000",
    email: "geloescht@monodesk.local",
    full_name: "Ehemaliger Benutzer",
    department: "Nicht zugeordnet",
    job_title: "Konto entfernt",
    phone: null,
    location: null,
    avatar_initials: "EB",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

async function loadOrgProfileMap(
  organizationId: string
): Promise<Map<string, UserProfile>> {
  const supabase = await createSupabaseServerClient();
  const { data: members } = await supabase
    .from("organization_members")
    .select("user_id, profile:profiles(*)")
    .eq("organization_id", organizationId);

  const map = new Map<string, UserProfile>();
  for (const row of (members ?? []) as Array<Record<string, unknown>>) {
    const profile = row.profile as UserProfile | null;
    if (profile && profile.id) {
      map.set(profile.id, profile);
    }
  }
  return map;
}

function hydrateTicket(
  ticket: TicketRecord,
  profileMap: Map<string, UserProfile>,
  commentCountMap: Map<string, number>
): TicketWithRelations {
  const requester = ticket.requester_id
    ? (profileMap.get(ticket.requester_id) ?? getDeletedUserFallback(ticket.requester_id))
    : getDeletedUserFallback(null);
  const assigned_agent = ticket.assigned_agent_id
    ? (profileMap.get(ticket.assigned_agent_id) ?? null)
    : null;

  return {
    ...ticket,
    requester,
    assigned_agent,
    comment_count: commentCountMap.get(ticket.id) ?? 0,
  };
}

// ==============================================================================
// 1. Dashboard Metrics (100% PostgreSQL Derived)
// ==============================================================================
export async function getDashboardMetrics(
  ctx: WorkspaceContext
): Promise<DashboardMetrics> {
  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;
  const includeInternal = canViewInternalNotes(ctx.role);

  let ticketQuery = supabase
    .from("tickets")
    .select("*")
    .eq("organization_id", orgId)
    .order("updated_at", { ascending: false });

  if (!canStaffManageTickets(ctx.role)) {
    ticketQuery = ticketQuery.eq("requester_id", ctx.userId);
  }

  const [{ data: ticketRows }, profileMap] = await Promise.all([
    ticketQuery,
    loadOrgProfileMap(orgId),
  ]);

  const tickets = (ticketRows ?? []) as TicketRecord[];
  const visibleTicketIds = tickets.map((t) => t.id);

  const commentCountMap = new Map<string, number>();
  let recentActivities: TicketActivity[] = [];

  if (visibleTicketIds.length > 0) {
    let commentQuery = supabase
      .from("ticket_comments")
      .select("ticket_id")
      .eq("organization_id", orgId)
      .in("ticket_id", visibleTicketIds);

    if (!includeInternal) {
      commentQuery = commentQuery.eq("visibility", "public");
    }

    let activityQuery = supabase
      .from("ticket_activity")
      .select("*")
      .eq("organization_id", orgId)
      .in("ticket_id", visibleTicketIds)
      .order("created_at", { ascending: false })
      .limit(8);

    if (!includeInternal) {
      activityQuery = activityQuery.neq("action_type", "internal_note_added");
    }

    const [{ data: commentRows }, { data: activityRows }] = await Promise.all([
      commentQuery,
      activityQuery,
    ]);

    for (const c of (commentRows ?? []) as Array<{ ticket_id: string }>) {
      commentCountMap.set(c.ticket_id, (commentCountMap.get(c.ticket_id) ?? 0) + 1);
    }

    const ticketNumMap = new Map(tickets.map((t) => [t.id, t.ticket_number]));
    recentActivities = ((activityRows ?? []) as Array<Record<string, unknown>>).map(
      (act) => ({
        id: String(act.id),
        organization_id: String(act.organization_id),
        ticket_id: String(act.ticket_id),
        ticket_number: ticketNumMap.get(String(act.ticket_id)),
        actor_id: act.actor_id ? String(act.actor_id) : null,
        actor: act.actor_id ? (profileMap.get(String(act.actor_id)) ?? null) : null,
        action_type: act.action_type as ActivityActionType,
        summary: String(act.summary),
        metadata: (act.metadata as Record<string, string | number | boolean | null>) ?? {},
        created_at: String(act.created_at),
      })
    );
  }

  const hydratedTickets = tickets.map((t) =>
    hydrateTicket(t, profileMap, commentCountMap)
  );

  const totalTickets = hydratedTickets.length;
  const countByStatus = (s: TicketStatus) =>
    hydratedTickets.filter((t) => t.status === s).length;

  const newTickets = countByStatus("Neu");
  const inProgressTickets = countByStatus("In Bearbeitung");
  const waitingTickets = countByStatus("Wartet auf Benutzer");
  const escalatedTickets = countByStatus("Eskaliert");
  const resolvedTickets = countByStatus("Gelöst");
  const closedTickets = countByStatus("Geschlossen");

  const criticalAndHighCount = hydratedTickets.filter(
    (t) =>
      (t.priority === "Kritisch" || t.priority === "Hoch") &&
      t.status !== "Gelöst" &&
      t.status !== "Geschlossen"
  ).length;

  const unassignedCount = hydratedTickets.filter(
    (t) => !t.assigned_agent_id && t.status !== "Geschlossen"
  ).length;

  const resolvedList = hydratedTickets.filter((t) => t.resolved_at);
  let avgResolutionHours: number | null = null;
  if (resolvedList.length > 0) {
    const sumHours = resolvedList.reduce((acc, t) => {
      const createdMs = new Date(t.created_at).getTime();
      const resolvedMs = new Date(t.resolved_at!).getTime();
      return acc + Math.max(0.1, (resolvedMs - createdMs) / (1000 * 3600));
    }, 0);
    avgResolutionHours = Number((sumHours / resolvedList.length).toFixed(1));
  }

  const byStatus = TICKET_STATUSES.map((status) => {
    const count = countByStatus(status);
    const percentage = totalTickets > 0 ? Math.round((count / totalTickets) * 100) : 0;
    return { status, count, percentage };
  });

  const byCategory = TICKET_CATEGORIES.map((category) => ({
    category,
    count: hydratedTickets.filter((t) => t.category === category).length,
  }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const byPriority = TICKET_PRIORITIES.map((priority) => ({
    priority,
    count: hydratedTickets.filter((t) => t.priority === priority).length,
  }));

  return {
    totalTickets,
    newTickets,
    inProgressTickets,
    waitingTickets,
    escalatedTickets,
    resolvedTickets,
    closedTickets,
    criticalAndHighCount,
    unassignedCount,
    avgResolutionHours,
    byStatus,
    byCategory,
    byPriority,
    recentTickets: hydratedTickets.slice(0, 6),
    recentActivities,
  };
}

// ==============================================================================
// 2. Tickets Query & CRUD (Organization-Isolated)
// ==============================================================================
export async function listTickets(
  ctx: WorkspaceContext,
  filters: TicketFilterParams = {}
): Promise<PaginatedTicketsResult> {
  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;
  const includeInternal = canViewInternalNotes(ctx.role);

  let query = supabase
    .from("tickets")
    .select("*")
    .eq("organization_id", orgId);

  if (!canStaffManageTickets(ctx.role)) {
    query = query.eq("requester_id", ctx.userId);
  }

  const [{ data: ticketRows }, profileMap] = await Promise.all([
    query,
    loadOrgProfileMap(orgId),
  ]);

  const tickets = (ticketRows ?? []) as TicketRecord[];
  const commentCountMap = new Map<string, number>();

  if (tickets.length > 0) {
    let commentQuery = supabase
      .from("ticket_comments")
      .select("ticket_id")
      .eq("organization_id", orgId)
      .in(
        "ticket_id",
        tickets.map((t) => t.id)
      );

    if (!includeInternal) {
      commentQuery = commentQuery.eq("visibility", "public");
    }

    const { data: commentRows } = await commentQuery;
    for (const c of (commentRows ?? []) as Array<{ ticket_id: string }>) {
      commentCountMap.set(c.ticket_id, (commentCountMap.get(c.ticket_id) ?? 0) + 1);
    }
  }

  let results = tickets.map((t) => hydrateTicket(t, profileMap, commentCountMap));

  if (filters.status && filters.status !== "Alle") {
    results = results.filter((t) => t.status === filters.status);
  }
  if (filters.priority && filters.priority !== "Alle") {
    results = results.filter((t) => t.priority === filters.priority);
  }
  if (filters.category && filters.category !== "Alle") {
    results = results.filter((t) => t.category === filters.category);
  }
  if (filters.assignedAgentId && filters.assignedAgentId !== "Alle") {
    if (filters.assignedAgentId === "unassigned") {
      results = results.filter((t) => !t.assigned_agent_id);
    } else {
      results = results.filter((t) => t.assigned_agent_id === filters.assignedAgentId);
    }
  }

  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    results = results.filter(
      (t) =>
        t.ticket_number.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.requester.full_name.toLowerCase().includes(q) ||
        t.requester.department.toLowerCase().includes(q) ||
        (t.affected_device && t.affected_device.toLowerCase().includes(q))
    );
  }

  const sortBy = filters.sortBy ?? "created_at";
  const sortOrder = filters.sortOrder ?? "desc";
  const dir = sortOrder === "asc" ? 1 : -1;

  results.sort((a, b) => {
    if (sortBy === "priority") {
      const diff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (diff !== 0) return diff * dir;
    } else if (sortBy === "status") {
      const diff = STATUS_WEIGHT[a.status] - STATUS_WEIGHT[b.status];
      if (diff !== 0) return diff * dir;
    } else if (sortBy === "updated_at") {
      return (
        (new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime()) * dir
      );
    }
    return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir;
  });

  const totalCount = results.length;
  const pageSize = Math.max(1, Math.min(50, filters.pageSize ?? 10));
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.max(1, Math.min(totalPages, filters.page ?? 1));
  const start = (page - 1) * pageSize;

  return {
    items: results.slice(start, start + pageSize),
    totalCount,
    page,
    pageSize,
    totalPages,
  };
}

export async function getTicketDetail(
  ctx: WorkspaceContext,
  ticketIdOrNumber: string
): Promise<TicketDetailBundle | null> {
  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;
  const includeInternal = canViewInternalNotes(ctx.role);

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    ticketIdOrNumber
  );

  let ticketQuery = supabase
    .from("tickets")
    .select("*")
    .eq("organization_id", orgId);

  ticketQuery = isUuid
    ? ticketQuery.eq("id", ticketIdOrNumber)
    : ticketQuery.ilike("ticket_number", ticketIdOrNumber);

  const { data: ticketRow } = await ticketQuery.maybeSingle();
  const ticket = ticketRow as TicketRecord | null;

  if (!ticket || !canAccessTicket(ctx.role, ctx.userId, ticket, orgId)) {
    return null;
  }

  const profileMap = await loadOrgProfileMap(orgId);

  let commentsQuery = supabase
    .from("ticket_comments")
    .select("*")
    .eq("organization_id", orgId)
    .eq("ticket_id", ticket.id)
    .order("created_at", { ascending: true });

  if (!includeInternal) {
    commentsQuery = commentsQuery.eq("visibility", "public");
  }

  let activityQuery = supabase
    .from("ticket_activity")
    .select("*")
    .eq("organization_id", orgId)
    .eq("ticket_id", ticket.id)
    .order("created_at", { ascending: false });

  if (!includeInternal) {
    activityQuery = activityQuery.neq("action_type", "internal_note_added");
  }

  const [
    { data: commentRows },
    { data: activityRows },
    { data: attachmentRows },
    { data: kbRows },
  ] = await Promise.all([
    commentsQuery,
    activityQuery,
    supabase
      .from("ticket_attachments")
      .select("*")
      .eq("organization_id", orgId)
      .eq("ticket_id", ticket.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("knowledge_articles")
      .select("*")
      .eq("organization_id", orgId)
      .eq("status", "Published"),
  ]);

  const rawComments = (commentRows ?? []) as Array<Record<string, unknown>>;
  const commentCountMap = new Map<string, number>([
    [ticket.id, rawComments.length],
  ]);

  const comments: TicketComment[] = rawComments.map((c) => {
    const authorId = c.author_id ? String(c.author_id) : null;
    const visibility =
      c.visibility === "internal" || c.is_internal === true ? "internal" : "public";
    return {
      id: String(c.id),
      organization_id: String(c.organization_id),
      ticket_id: String(c.ticket_id),
      author_id: authorId,
      author: authorId
        ? (profileMap.get(authorId) ?? getDeletedUserFallback(authorId))
        : getDeletedUserFallback(null),
      body: String(c.body),
      visibility,
      is_internal: visibility === "internal",
      is_ai_assisted: Boolean(c.is_ai_assisted),
      created_at: String(c.created_at),
      updated_at: String(c.updated_at),
    };
  });

  const activities: TicketActivity[] = ((activityRows ?? []) as Array<
    Record<string, unknown>
  >).map((a) => ({
    id: String(a.id),
    organization_id: String(a.organization_id),
    ticket_id: String(a.ticket_id),
    ticket_number: ticket.ticket_number,
    actor_id: a.actor_id ? String(a.actor_id) : null,
    actor: a.actor_id ? (profileMap.get(String(a.actor_id)) ?? null) : null,
    action_type: a.action_type as ActivityActionType,
    summary: String(a.summary),
    metadata: (a.metadata as Record<string, string | number | boolean | null>) ?? {},
    created_at: String(a.created_at),
  }));

  const attachments: TicketAttachment[] = ((attachmentRows ?? []) as Array<
    Record<string, unknown>
  >).map((att) => ({
    id: String(att.id),
    organization_id: String(att.organization_id),
    ticket_id: String(att.ticket_id),
    uploaded_by: att.uploaded_by ? String(att.uploaded_by) : null,
    uploader_name: String(
      (att.uploaded_by && profileMap.get(String(att.uploaded_by))?.full_name) ||
        "Benutzer"
    ),
    file_name: String(att.file_name),
    file_size_bytes: Number(att.file_size_bytes ?? 0),
    mime_type: String(att.mime_type ?? "application/octet-stream"),
    storage_bucket: String(att.storage_bucket ?? "ticket-attachments"),
    storage_path: String(att.storage_path),
    created_at: String(att.created_at),
  }));

  const relatedArticles = ((kbRows ?? []) as Array<Record<string, unknown>>)
    .map((art) => ({
      id: String(art.id),
      organization_id: String(art.organization_id),
      slug: String(art.slug),
      title: String(art.title),
      excerpt: String(art.excerpt),
      content: String(art.content),
      category: art.category as TicketCategory,
      tags: Array.isArray(art.tags) ? (art.tags as string[]) : [],
      status: art.status as "Draft" | "Published",
      author_id: art.author_id ? String(art.author_id) : null,
      author_name: String(
        (art.author_id && profileMap.get(String(art.author_id))?.full_name) ||
          "IT-Redaktion"
      ),
      helpful_count: Number(art.helpful_count ?? 0),
      view_count: Number(art.view_count ?? 0),
      created_at: String(art.created_at),
      updated_at: String(art.updated_at),
    }))
    .filter((art) => {
      if (art.category === ticket.category) return true;
      const lowerTitle = ticket.title.toLowerCase();
      return art.tags.some((tag) => lowerTitle.includes(tag.toLowerCase()));
    })
    .slice(0, 3);

  return {
    ticket: hydrateTicket(ticket, profileMap, commentCountMap),
    comments,
    activities,
    attachments,
    relatedArticles,
  };
}

export async function createTicket(
  ctx: WorkspaceContext,
  input: CreateTicketInput
): Promise<TicketWithRelations> {
  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;

  const { data: ticketNumber, error: seqErr } = await supabase.rpc(
    "next_ticket_number",
    { target_org_id: orgId }
  );

  if (seqErr || !ticketNumber) {
    throw new Error(
      seqErr?.message || "Ticketnummer konnte nicht generiert werden."
    );
  }

  const assignedAgentId =
    canStaffManageTickets(ctx.role) && input.assigned_agent_id
      ? input.assigned_agent_id
      : null;

  const { data: inserted, error } = await supabase
    .from("tickets")
    .insert({
      organization_id: orgId,
      ticket_number: String(ticketNumber),
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      priority: input.priority,
      status: "Neu",
      requester_id: ctx.userId,
      assigned_agent_id: assignedAgentId,
      sla_due_at: computeSlaDueAt(input.priority),
      affected_device: input.affected_device?.trim() || null,
    })
    .select("*")
    .single();

  if (error || !inserted) {
    throw new Error(error?.message || "Ticket konnte nicht erstellt werden.");
  }

  await supabase.from("ticket_activity").insert({
    organization_id: orgId,
    ticket_id: inserted.id,
    actor_id: ctx.userId,
    action_type: "ticket_created",
    summary: `Ticket #${ticketNumber} erstellt (${input.category} · ${input.priority})`,
    metadata: { category: input.category, priority: input.priority },
  });

  const profileMap = await loadOrgProfileMap(orgId);
  return hydrateTicket(inserted as TicketRecord, profileMap, new Map());
}

export async function updateTicket(
  ctx: WorkspaceContext,
  ticketId: string,
  input: UpdateTicketInput
): Promise<TicketWithRelations> {
  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;

  const { data: existingRow } = await supabase
    .from("tickets")
    .select("*")
    .eq("organization_id", orgId)
    .eq("id", ticketId)
    .maybeSingle();

  const existing = existingRow as TicketRecord | null;
  if (!existing || !canAccessTicket(ctx.role, ctx.userId, existing, orgId)) {
    throw new Error("Ticket wurde nicht gefunden oder Zugriff verweigert.");
  }

  const isStaff = canStaffManageTickets(ctx.role);
  if (
    !isStaff &&
    (input.status !== undefined ||
      input.priority !== undefined ||
      input.assigned_agent_id !== undefined)
  ) {
    throw new Error(
      "Berechtigungsfehler: Nur IT-Agents und Administratoren dürfen Status, Priorität oder Zuweisung ändern."
    );
  }

  const nextStatus = isStaff && input.status ? input.status : existing.status;
  const nextPriority =
    isStaff && input.priority ? input.priority : existing.priority;
  const nextAgentId =
    isStaff && input.assigned_agent_id !== undefined
      ? input.assigned_agent_id
      : existing.assigned_agent_id;

  const { data: updated, error } = await supabase
    .from("tickets")
    .update({
      title: input.title !== undefined ? input.title.trim() : existing.title,
      description:
        input.description !== undefined
          ? input.description.trim()
          : existing.description,
      category: input.category ?? existing.category,
      priority: nextPriority,
      status: nextStatus,
      assigned_agent_id: nextAgentId,
      affected_device:
        input.affected_device !== undefined
          ? input.affected_device?.trim() || null
          : existing.affected_device,
    })
    .eq("id", ticketId)
    .eq("organization_id", orgId)
    .select("*")
    .single();

  if (error || !updated) {
    throw new Error(error?.message || "Ticket konnte nicht aktualisiert werden.");
  }

  const profileMap = await loadOrgProfileMap(orgId);
  const activitiesToInsert: Array<{
    organization_id: string;
    ticket_id: string;
    actor_id: string;
    action_type: ActivityActionType;
    summary: string;
    metadata: Record<string, string | null>;
  }> = [];

  if (nextStatus !== existing.status) {
    const isResolvedNow =
      (nextStatus === "Gelöst" || nextStatus === "Geschlossen") &&
      existing.status !== "Gelöst" &&
      existing.status !== "Geschlossen";
    const isReopened =
      (existing.status === "Gelöst" || existing.status === "Geschlossen") &&
      nextStatus !== "Gelöst" &&
      nextStatus !== "Geschlossen";

    activitiesToInsert.push({
      organization_id: orgId,
      ticket_id: ticketId,
      actor_id: ctx.userId,
      action_type: isResolvedNow
        ? "ticket_resolved"
        : isReopened
          ? "ticket_reopened"
          : "status_changed",
      summary: isResolvedNow
        ? `Ticket #${existing.ticket_number} als „${nextStatus}“ abgeschlossen`
        : isReopened
          ? `Ticket #${existing.ticket_number} wieder geöffnet (${nextStatus})`
          : `Status geändert von „${existing.status}“ auf „${nextStatus}“`,
      metadata: { from: existing.status, to: nextStatus },
    });
  }

  if (nextPriority !== existing.priority) {
    activitiesToInsert.push({
      organization_id: orgId,
      ticket_id: ticketId,
      actor_id: ctx.userId,
      action_type: "priority_changed",
      summary: `Priorität geändert von „${existing.priority}“ auf „${nextPriority}“`,
      metadata: { from: existing.priority, to: nextPriority },
    });
  }

  if (nextAgentId !== existing.assigned_agent_id) {
    const agentName = nextAgentId
      ? (profileMap.get(nextAgentId)?.full_name ?? "IT-Agent")
      : null;
    activitiesToInsert.push({
      organization_id: orgId,
      ticket_id: ticketId,
      actor_id: ctx.userId,
      action_type: "agent_assigned",
      summary: agentName
        ? `Ticket zugewiesen an ${agentName}`
        : "Ticket-Zuweisung aufgehoben",
      metadata: { agent: agentName },
    });
  }

  if (activitiesToInsert.length === 0) {
    activitiesToInsert.push({
      organization_id: orgId,
      ticket_id: ticketId,
      actor_id: ctx.userId,
      action_type: "ticket_updated",
      summary: `Ticketdetails für #${existing.ticket_number} aktualisiert`,
      metadata: {},
    });
  }

  await supabase.from("ticket_activity").insert(activitiesToInsert);
  return hydrateTicket(updated as TicketRecord, profileMap, new Map());
}

export async function addTicketComment(
  ctx: WorkspaceContext,
  ticketId: string,
  input: CreateCommentInput
): Promise<TicketComment> {
  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;

  const { data: ticketRow } = await supabase
    .from("tickets")
    .select("*")
    .eq("organization_id", orgId)
    .eq("id", ticketId)
    .maybeSingle();

  const ticket = ticketRow as TicketRecord | null;
  if (!ticket || !canAccessTicket(ctx.role, ctx.userId, ticket, orgId)) {
    throw new Error("Ticket nicht gefunden oder keine Berechtigung.");
  }

  if (input.visibility === "internal" && !canViewInternalNotes(ctx.role)) {
    throw new Error(
      "Berechtigungsfehler: Mitarbeiter dürfen keine internen IT-Notizen erstellen."
    );
  }

  const isInternal = input.visibility === "internal";

  const { data: inserted, error } = await supabase
    .from("ticket_comments")
    .insert({
      organization_id: orgId,
      ticket_id: ticketId,
      author_id: ctx.userId,
      body: input.body.trim(),
      visibility: input.visibility,
      is_internal: isInternal,
      is_ai_assisted: Boolean(input.is_ai_assisted),
    })
    .select("*")
    .single();

  if (error || !inserted) {
    throw new Error(error?.message || "Kommentar konnte nicht gespeichert werden.");
  }

  await Promise.all([
    supabase
      .from("tickets")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", ticketId)
      .eq("organization_id", orgId),
    supabase.from("ticket_activity").insert({
      organization_id: orgId,
      ticket_id: ticketId,
      actor_id: ctx.userId,
      action_type: isInternal ? "internal_note_added" : "comment_added",
      summary: isInternal
        ? `Interne Notiz zu #${ticket.ticket_number} hinzugefügt`
        : `Öffentliche Antwort zu #${ticket.ticket_number} gesendet`,
      metadata: {
        visibility: input.visibility,
        ai_assisted: Boolean(input.is_ai_assisted),
      },
    }),
  ]);

  return {
    id: String(inserted.id),
    organization_id: orgId,
    ticket_id: ticketId,
    author_id: ctx.userId,
    author: ctx.profile,
    body: String(inserted.body),
    visibility: input.visibility,
    is_internal: isInternal,
    is_ai_assisted: Boolean(inserted.is_ai_assisted),
    created_at: String(inserted.created_at),
    updated_at: String(inserted.updated_at),
  };
}

export async function deleteTicket(
  ctx: WorkspaceContext,
  ticketId: string
): Promise<void> {
  if (!canDeleteTicket(ctx.role)) {
    throw new Error(
      "Berechtigungsfehler: Nur IT-Agents und Administratoren dürfen Tickets löschen."
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("tickets")
    .delete()
    .eq("id", ticketId)
    .eq("organization_id", ctx.organization.id);

  if (error) {
    throw new Error(error.message || "Ticket konnte nicht gelöscht werden.");
  }
}

// ==============================================================================
// 3. Attachments Metadata & Authorization
// ==============================================================================
export async function getPermittedTicketForAttachment(
  ctx: WorkspaceContext,
  ticketId: string
): Promise<TicketRecord | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("tickets")
    .select("*")
    .eq("organization_id", ctx.organization.id)
    .eq("id", ticketId)
    .maybeSingle();

  const ticket = data as TicketRecord | null;
  if (!ticket || !canAccessTicket(ctx.role, ctx.userId, ticket, ctx.organization.id)) {
    return null;
  }
  return ticket;
}

export async function createTicketAttachmentRecord(
  ctx: WorkspaceContext,
  params: {
    ticketId: string;
    ticketNumber: string;
    fileName: string;
    fileSizeBytes: number;
    mimeType: string;
    storagePath: string;
  }
): Promise<TicketAttachment> {
  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;

  const { data, error } = await supabase
    .from("ticket_attachments")
    .insert({
      organization_id: orgId,
      ticket_id: params.ticketId,
      uploaded_by: ctx.userId,
      file_name: params.fileName,
      file_size_bytes: params.fileSizeBytes,
      mime_type: params.mimeType,
      storage_bucket: "ticket-attachments",
      storage_path: params.storagePath,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Anhang-Metadaten konnten nicht gespeichert werden.");
  }

  await supabase.from("ticket_activity").insert({
    organization_id: orgId,
    ticket_id: params.ticketId,
    actor_id: ctx.userId,
    action_type: "attachment_added",
    summary: `Datei „${params.fileName}“ zu #${params.ticketNumber} hochgeladen`,
    metadata: { file_name: params.fileName, size_bytes: params.fileSizeBytes },
  });

  return {
    id: String(data.id),
    organization_id: orgId,
    ticket_id: params.ticketId,
    uploaded_by: ctx.userId,
    uploader_name: ctx.profile.full_name,
    file_name: String(data.file_name),
    file_size_bytes: Number(data.file_size_bytes),
    mime_type: String(data.mime_type),
    storage_bucket: String(data.storage_bucket || "ticket-attachments"),
    storage_path: String(data.storage_path),
    created_at: String(data.created_at),
  };
}

export async function getTicketAttachment(
  ctx: WorkspaceContext,
  ticketId: string,
  attachmentId: string
): Promise<TicketAttachment | null> {
  const ticket = await getPermittedTicketForAttachment(ctx, ticketId);
  if (!ticket) return null;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("ticket_attachments")
    .select("*")
    .eq("organization_id", ctx.organization.id)
    .eq("ticket_id", ticketId)
    .eq("id", attachmentId)
    .maybeSingle();

  if (!data) return null;

  return {
    id: String(data.id),
    organization_id: String(data.organization_id),
    ticket_id: String(data.ticket_id),
    uploaded_by: data.uploaded_by ? String(data.uploaded_by) : null,
    uploader_name: "Benutzer",
    file_name: String(data.file_name),
    file_size_bytes: Number(data.file_size_bytes),
    mime_type: String(data.mime_type),
    storage_bucket: String(data.storage_bucket || "ticket-attachments"),
    storage_path: String(data.storage_path),
    created_at: String(data.created_at),
  };
}

// ==============================================================================
// 4. Knowledge Base (Organization-Isolated)
// ==============================================================================
export async function listKnowledgeArticles(
  ctx: WorkspaceContext,
  filters: {
    search?: string;
    category?: TicketCategory | "Alle";
    status?: "Draft" | "Published" | "Alle";
  } = {}
): Promise<KnowledgeArticle[]> {
  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;
  const isStaff = canManageKnowledgeBase(ctx.role);

  let query = supabase
    .from("knowledge_articles")
    .select("*")
    .eq("organization_id", orgId)
    .order("updated_at", { ascending: false });

  if (!isStaff) {
    query = query.eq("status", "Published");
  } else if (filters.status && filters.status !== "Alle") {
    query = query.eq("status", filters.status);
  }

  if (filters.category && filters.category !== "Alle") {
    query = query.eq("category", filters.category);
  }

  const [{ data: rows }, profileMap] = await Promise.all([
    query,
    loadOrgProfileMap(orgId),
  ]);

  let articles: KnowledgeArticle[] = ((rows ?? []) as Array<
    Record<string, unknown>
  >).map((art) => ({
    id: String(art.id),
    organization_id: String(art.organization_id),
    slug: String(art.slug),
    title: String(art.title),
    excerpt: String(art.excerpt),
    content: String(art.content),
    category: art.category as TicketCategory,
    tags: Array.isArray(art.tags) ? (art.tags as string[]) : [],
    status: art.status as "Draft" | "Published",
    author_id: art.author_id ? String(art.author_id) : null,
    author_name: String(
      (art.author_id && profileMap.get(String(art.author_id))?.full_name) ||
        "IT-Redaktion"
    ),
    helpful_count: Number(art.helpful_count ?? 0),
    view_count: Number(art.view_count ?? 0),
    created_at: String(art.created_at),
    updated_at: String(art.updated_at),
  }));

  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    articles = articles.filter(
      (art) =>
        art.title.toLowerCase().includes(q) ||
        art.excerpt.toLowerCase().includes(q) ||
        art.content.toLowerCase().includes(q) ||
        art.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  return articles;
}

export async function getKnowledgeArticle(
  ctx: WorkspaceContext,
  idOrSlug: string
): Promise<KnowledgeArticle | null> {
  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;
  const isStaff = canManageKnowledgeBase(ctx.role);
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    idOrSlug
  );

  let query = supabase
    .from("knowledge_articles")
    .select("*")
    .eq("organization_id", orgId);

  query = isUuid ? query.eq("id", idOrSlug) : query.ilike("slug", idOrSlug);

  const [{ data: art }, profileMap] = await Promise.all([
    query.maybeSingle(),
    loadOrgProfileMap(orgId),
  ]);

  if (!art) return null;
  if (!isStaff && art.status !== "Published") return null;

  return {
    id: String(art.id),
    organization_id: String(art.organization_id),
    slug: String(art.slug),
    title: String(art.title),
    excerpt: String(art.excerpt),
    content: String(art.content),
    category: art.category as TicketCategory,
    tags: Array.isArray(art.tags) ? (art.tags as string[]) : [],
    status: art.status as "Draft" | "Published",
    author_id: art.author_id ? String(art.author_id) : null,
    author_name: String(
      (art.author_id && profileMap.get(String(art.author_id))?.full_name) ||
        "IT-Redaktion"
    ),
    helpful_count: Number(art.helpful_count ?? 0),
    view_count: Number(art.view_count ?? 0),
    created_at: String(art.created_at),
    updated_at: String(art.updated_at),
  };
}

export async function createKnowledgeArticle(
  ctx: WorkspaceContext,
  input: KnowledgeArticleInput
): Promise<KnowledgeArticle> {
  if (!canManageKnowledgeBase(ctx.role)) {
    throw new Error(
      "Berechtigungsfehler: Nur IT-Agents und Administratoren dürfen Wissensdatenbank-Artikel erstellen."
    );
  }

  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;
  const baseSlug = slugifyGerman(input.title) || `artikel-${Date.now()}`;
  const uniqueSlug = `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`;

  const { data, error } = await supabase
    .from("knowledge_articles")
    .insert({
      organization_id: orgId,
      slug: uniqueSlug,
      title: input.title.trim(),
      excerpt: input.excerpt.trim(),
      content: input.content.trim(),
      category: input.category,
      tags: input.tags,
      status: input.status,
      author_id: ctx.userId,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Artikel konnte nicht gespeichert werden.");
  }

  return {
    id: String(data.id),
    organization_id: orgId,
    slug: String(data.slug),
    title: String(data.title),
    excerpt: String(data.excerpt),
    content: String(data.content),
    category: data.category as TicketCategory,
    tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
    status: data.status as "Draft" | "Published",
    author_id: ctx.userId,
    author_name: ctx.profile.full_name,
    helpful_count: Number(data.helpful_count ?? 0),
    view_count: Number(data.view_count ?? 0),
    created_at: String(data.created_at),
    updated_at: String(data.updated_at),
  };
}

export async function updateKnowledgeArticle(
  ctx: WorkspaceContext,
  articleId: string,
  input: Partial<KnowledgeArticleInput>
): Promise<KnowledgeArticle> {
  if (!canManageKnowledgeBase(ctx.role)) {
    throw new Error("Keine Berechtigung zum Bearbeiten von Wissensdatenbank-Artikeln.");
  }

  const supabase = await createSupabaseServerClient();
  const orgId = ctx.organization.id;

  const { data, error } = await supabase
    .from("knowledge_articles")
    .update({
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.excerpt !== undefined ? { excerpt: input.excerpt.trim() } : {}),
      ...(input.content !== undefined ? { content: input.content.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.tags !== undefined ? { tags: input.tags } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    })
    .eq("id", articleId)
    .eq("organization_id", orgId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Artikel konnte nicht aktualisiert werden.");
  }

  return {
    id: String(data.id),
    organization_id: orgId,
    slug: String(data.slug),
    title: String(data.title),
    excerpt: String(data.excerpt),
    content: String(data.content),
    category: data.category as TicketCategory,
    tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
    status: data.status as "Draft" | "Published",
    author_id: data.author_id ? String(data.author_id) : null,
    author_name: ctx.profile.full_name,
    helpful_count: Number(data.helpful_count ?? 0),
    view_count: Number(data.view_count ?? 0),
    created_at: String(data.created_at),
    updated_at: String(data.updated_at),
  };
}

export async function deleteKnowledgeArticle(
  ctx: WorkspaceContext,
  articleId: string
): Promise<void> {
  if (!canManageKnowledgeBase(ctx.role)) {
    throw new Error("Keine Berechtigung zum Löschen von Wissensdatenbank-Artikeln.");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("knowledge_articles")
    .delete()
    .eq("id", articleId)
    .eq("organization_id", ctx.organization.id);

  if (error) {
    throw new Error(error.message || "Artikel konnte nicht gelöscht werden.");
  }
}

// ==============================================================================
// 5. Organization Members, Agents & Invitations
// ==============================================================================
export async function listOrganizationMembers(
  ctx: WorkspaceContext
): Promise<MemberWithProfile[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("organization_members")
    .select("*, profile:profiles(*)")
    .eq("organization_id", ctx.organization.id)
    .order("joined_at", { ascending: true });

  return ((data ?? []) as Array<Record<string, unknown>>)
    .filter((row) => Boolean(row.profile))
    .map((row) => ({
      id: String(row.id),
      organization_id: String(row.organization_id),
      user_id: String(row.user_id),
      role: row.role as UserRole,
      status: row.status as "active" | "suspended",
      invited_at: row.invited_at ? String(row.invited_at) : null,
      joined_at: String(row.joined_at),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      profile: row.profile as UserProfile,
    }));
}

export async function listSupportAgents(
  ctx: WorkspaceContext
): Promise<UserProfile[]> {
  const members = await listOrganizationMembers(ctx);
  return members
    .filter(
      (m) => m.status === "active" && (m.role === "agent" || m.role === "admin")
    )
    .map((m) => m.profile);
}

export async function updateOrganizationMember(
  ctx: WorkspaceContext,
  memberId: string,
  updates: { role?: UserRole; status?: "active" | "suspended" }
): Promise<MemberWithProfile> {
  if (!canManageWorkspace(ctx.role)) {
    throw new Error(
      "Berechtigungsfehler: Nur Administratoren dürfen Mitgliederrollen oder den Status ändern."
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organization_members")
    .update({
      ...(updates.role !== undefined ? { role: updates.role } : {}),
      ...(updates.status !== undefined ? { status: updates.status } : {}),
    })
    .eq("id", memberId)
    .eq("organization_id", ctx.organization.id)
    .select("*, profile:profiles(*)")
    .single();

  if (error || !data) {
    throw new Error(
      error?.message || "Mitglied konnte nicht aktualisiert werden."
    );
  }

  return {
    id: String(data.id),
    organization_id: String(data.organization_id),
    user_id: String(data.user_id),
    role: data.role as UserRole,
    status: data.status as "active" | "suspended",
    invited_at: data.invited_at ? String(data.invited_at) : null,
    joined_at: String(data.joined_at),
    created_at: String(data.created_at),
    updated_at: String(data.updated_at),
    profile: data.profile as UserProfile,
  };
}

export async function removeOrganizationMember(
  ctx: WorkspaceContext,
  memberId: string
): Promise<void> {
  if (!canManageWorkspace(ctx.role)) {
    throw new Error(
      "Berechtigungsfehler: Nur Administratoren dürfen Mitglieder entfernen."
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("organization_members")
    .delete()
    .eq("id", memberId)
    .eq("organization_id", ctx.organization.id);

  if (error) {
    throw new Error(error.message || "Mitglied konnte nicht entfernt werden.");
  }
}

export async function listOrganizationInvitations(
  ctx: WorkspaceContext
): Promise<InvitationRecord[]> {
  if (!canManageWorkspace(ctx.role)) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: invRows }, profileMap] = await Promise.all([
    supabase
      .from("invitations")
      .select("*")
      .eq("organization_id", ctx.organization.id)
      .order("created_at", { ascending: false }),
    loadOrgProfileMap(ctx.organization.id),
  ]);

  return ((invRows ?? []) as Array<Record<string, unknown>>).map((inv) => ({
    id: String(inv.id),
    organization_id: String(inv.organization_id),
    organization_name: ctx.organization.name,
    email: String(inv.email),
    role: inv.role as UserRole,
    invited_by: inv.invited_by ? String(inv.invited_by) : null,
    inviter_name: String(
      (inv.invited_by && profileMap.get(String(inv.invited_by))?.full_name) ||
        "Administrator"
    ),
    status: inv.status as InvitationRecord["status"],
    expires_at: String(inv.expires_at),
    accepted_at: inv.accepted_at ? String(inv.accepted_at) : null,
    created_at: String(inv.created_at),
  }));
}

export async function createOrganizationInvitation(
  ctx: WorkspaceContext,
  email: string,
  role: UserRole
): Promise<{ invitation: InvitationRecord; rawToken: string }> {
  if (!canManageWorkspace(ctx.role)) {
    throw new Error(
      "Berechtigungsfehler: Nur Administratoren dürfen Einladungen versenden."
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const rawToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("invitations")
    .insert({
      organization_id: ctx.organization.id,
      email: normalizedEmail,
      role,
      token_hash: tokenHash,
      invited_by: ctx.userId,
      status: "pending",
      expires_at: expiresAt,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Einladung konnte nicht erstellt werden.");
  }

  return {
    rawToken,
    invitation: {
      id: String(data.id),
      organization_id: ctx.organization.id,
      organization_name: ctx.organization.name,
      email: normalizedEmail,
      role,
      invited_by: ctx.userId,
      inviter_name: ctx.profile.full_name,
      status: "pending",
      expires_at: expiresAt,
      accepted_at: null,
      created_at: String(data.created_at),
    },
  };
}

export async function revokeOrganizationInvitation(
  ctx: WorkspaceContext,
  invitationId: string
): Promise<void> {
  if (!canManageWorkspace(ctx.role)) {
    throw new Error("Keine Berechtigung zum Widerrufen von Einladungen.");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId)
    .eq("organization_id", ctx.organization.id);

  if (error) {
    throw new Error(error.message || "Einladung konnte nicht widerrufen werden.");
  }
}

export async function updateOrganizationSettings(
  ctx: WorkspaceContext,
  updates: { name: string; ticketPrefix?: string }
): Promise<Organization> {
  if (!canManageWorkspace(ctx.role)) {
    throw new Error(
      "Berechtigungsfehler: Nur Administratoren dürfen Arbeitsbereich-Einstellungen ändern."
    );
  }

  const supabase = await createSupabaseServerClient();
  const nextSettings = {
    ...ctx.organization.settings,
    ...(updates.ticketPrefix
      ? { ticket_prefix: updates.ticketPrefix.toUpperCase() }
      : {}),
  };

  const { data, error } = await supabase
    .from("organizations")
    .update({
      name: updates.name.trim(),
      settings: nextSettings,
    })
    .eq("id", ctx.organization.id)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(
      error?.message || "Organisationseinstellungen konnten nicht gespeichert werden."
    );
  }

  return data as Organization;
}

export async function updateOwnUserProfile(
  userId: string,
  updates: {
    full_name: string;
    department: string;
    job_title: string;
    phone?: string | null;
    location?: string | null;
  }
): Promise<UserProfile> {
  const supabase = await createSupabaseServerClient();
  const parts = updates.full_name.trim().split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : updates.full_name.slice(0, 2).toUpperCase();

  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: updates.full_name.trim(),
      department: updates.department.trim(),
      job_title: updates.job_title.trim(),
      phone: updates.phone?.trim() || null,
      location: updates.location?.trim() || null,
      avatar_initials: initials || "MD",
    })
    .eq("id", userId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Profil konnte nicht aktualisiert werden.");
  }

  return data as UserProfile;
}

export async function logAIDiagnostic(
  ctx: WorkspaceContext,
  entry: {
    ticketId?: string | null;
    actionType: string;
    modelUsed: string;
    kbArticleIds: string[];
    status: "success" | "error";
    inputCharCount: number;
    latencyMs: number;
  }
): Promise<void> {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.from("ai_diagnostics").insert({
      organization_id: ctx.organization.id,
      ticket_id: entry.ticketId ?? null,
      user_id: ctx.userId,
      action_type: entry.actionType,
      model_used: entry.modelUsed,
      kb_article_ids: entry.kbArticleIds,
      status: entry.status,
      input_char_count: entry.inputCharCount,
      latency_ms: entry.latencyMs,
    });
  } catch {
    // Non-blocking audit telemetry
  }
}
