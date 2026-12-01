import crypto from "node:crypto";
import {
  canAccessTicket,
  canDeleteTicket,
  canManageKnowledgeBase,
  canManageUsers,
  canStaffManageTickets,
  canViewInternalNotes,
} from "@/lib/auth";
import { readDemoStore, writeDemoStore } from "@/lib/demo-store";
import {
  createSupabaseServerClient,
  isDemoModeEnabled,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  CreateCommentInput,
  CreateTicketInput,
  KnowledgeArticleInput,
  UpdateTicketInput,
} from "@/lib/validations";
import {
  DashboardMetrics,
  KnowledgeArticle,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketActivity,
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
  const d = new Date(Date.now() + hoursMap[priority] * 3600 * 1000);
  return d.toISOString();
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

function getFallbackProfile(id: string): UserProfile {
  return {
    id,
    email: "unbekannt@deskpilot.de",
    full_name: "Unbekannter Benutzer",
    role: "employee",
    department: "Allgemein",
    job_title: "Mitarbeiter",
    phone: null,
    location: "München",
    avatar_initials: "UB",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

// ==============================================================================
// Internal State Loader (Supabase or Persistent Demo Store)
// ==============================================================================
async function loadWorkspaceRecords() {
  if (!isDemoModeEnabled() && isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [
      { data: profiles },
      { data: tickets },
      { data: comments },
      { data: activities },
      { data: attachments },
      { data: articles },
    ] = await Promise.all([
      supabase.from("profiles").select("*"),
      supabase.from("tickets").select("*"),
      supabase.from("ticket_comments").select("*"),
      supabase.from("ticket_activity").select("*"),
      supabase.from("ticket_attachments").select("*"),
      supabase.from("knowledge_articles").select("*"),
    ]);

    const profileList = (profiles ?? []) as UserProfile[];
    const profileMap = new Map(profileList.map((p) => [p.id, p]));

    return {
      profiles: profileList,
      tickets: (tickets ?? []) as TicketRecord[],
      comments: (comments ?? []) as Omit<TicketComment, "author">[],
      activities: (activities ?? []) as Omit<TicketActivity, "actor">[],
      attachments: ((attachments ?? []) as Array<Record<string, unknown>>).map((a) => ({
        id: String(a.id),
        ticket_id: String(a.ticket_id),
        uploaded_by: a.uploaded_by ? String(a.uploaded_by) : null,
        uploader_name: String(
          (a.uploaded_by && profileMap.get(String(a.uploaded_by))?.full_name) ||
            "Mitarbeiter"
        ),
        file_name: String(a.file_name),
        file_size_bytes: Number(a.file_size_bytes ?? 0),
        mime_type: String(a.mime_type ?? "application/octet-stream"),
        storage_path: String(a.storage_path ?? ""),
        created_at: String(a.created_at),
      })),
      articles: ((articles ?? []) as Array<Record<string, unknown>>).map((art) => ({
        id: String(art.id),
        slug: String(art.slug),
        title: String(art.title),
        excerpt: String(art.excerpt),
        content: String(art.content),
        category: (art.category as TicketCategory) ?? "Sonstiges",
        tags: Array.isArray(art.tags) ? (art.tags as string[]) : [],
        status: (art.status as "Draft" | "Published") ?? "Published",
        author_id: art.author_id ? String(art.author_id) : null,
        author_name: String(
          (art.author_id && profileMap.get(String(art.author_id))?.full_name) ||
            "IT-Redaktion"
        ),
        helpful_count: Number(art.helpful_count ?? 0),
        view_count: Number(art.view_count ?? 0),
        created_at: String(art.created_at),
        updated_at: String(art.updated_at),
      })),
    };
  }

  return readDemoStore();
}

function hydrateTicket(
  ticket: TicketRecord,
  profileMap: Map<string, UserProfile>,
  comments: Omit<TicketComment, "author">[],
  includeInternalCount: boolean
): TicketWithRelations {
  const requester =
    profileMap.get(ticket.requester_id) ?? getFallbackProfile(ticket.requester_id);
  const assigned_agent = ticket.assigned_agent_id
    ? (profileMap.get(ticket.assigned_agent_id) ?? null)
    : null;
  const comment_count = comments.filter(
    (c) => c.ticket_id === ticket.id && (includeInternalCount || !c.is_internal)
  ).length;

  return {
    ...ticket,
    requester,
    assigned_agent,
    comment_count,
  };
}

// ==============================================================================
// 1. Dashboard Metrics
// ==============================================================================
export async function getDashboardMetrics(user: UserProfile): Promise<DashboardMetrics> {
  const state = await loadWorkspaceRecords();
  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
  const includeInternal = canViewInternalNotes(user);

  const visibleTickets = state.tickets.filter((t) => canAccessTicket(user, t));
  const hydratedTickets = visibleTickets
    .map((t) => hydrateTicket(t, profileMap, state.comments, includeInternal))
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());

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

  // Compute average resolution hours from resolved tickets
  const resolvedList = hydratedTickets.filter((t) => t.resolved_at);
  let avgResolutionHours = 3.4;
  if (resolvedList.length > 0) {
    const sumHours = resolvedList.reduce((acc, t) => {
      const createdMs = new Date(t.created_at).getTime();
      const resolvedMs = new Date(t.resolved_at!).getTime();
      const hours = Math.max(0.25, (resolvedMs - createdMs) / (1000 * 3600));
      return acc + hours;
    }, 0);
    avgResolutionHours = Number((sumHours / resolvedList.length).toFixed(1));
  }

  // SLA compliance calculation
  const slaEvaluated = hydratedTickets.filter((t) => t.sla_due_at);
  let slaCompliant = 0;
  const nowMs = Date.now();
  for (const t of slaEvaluated) {
    const dueMs = new Date(t.sla_due_at!).getTime();
    const compareMs = t.resolved_at ? new Date(t.resolved_at).getTime() : nowMs;
    if (compareMs <= dueMs || t.status === "Gelöst" || t.status === "Geschlossen") {
      slaCompliant += 1;
    }
  }
  const slaCompliancePercent =
    slaEvaluated.length > 0
      ? Math.round((slaCompliant / slaEvaluated.length) * 100)
      : 96;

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

  const visibleTicketIds = new Set(visibleTickets.map((t) => t.id));
  const ticketNumMap = new Map(visibleTickets.map((t) => [t.id, t.ticket_number]));

  const recentActivities: TicketActivity[] = state.activities
    .filter((act) => {
      if (!visibleTicketIds.has(act.ticket_id)) return false;
      if (!includeInternal && act.action_type === "internal_note_added") return false;
      return true;
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 8)
    .map((act) => ({
      ...act,
      ticket_number: act.ticket_number ?? ticketNumMap.get(act.ticket_id),
      actor: act.actor_id ? (profileMap.get(act.actor_id) ?? null) : null,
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
    slaCompliancePercent,
    byStatus,
    byCategory,
    byPriority,
    recentTickets: hydratedTickets.slice(0, 6),
    recentActivities,
  };
}

// ==============================================================================
// 2. Tickets Query & CRUD
// ==============================================================================
export async function listTickets(
  user: UserProfile,
  filters: TicketFilterParams = {}
): Promise<PaginatedTicketsResult> {
  const state = await loadWorkspaceRecords();
  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
  const includeInternal = canViewInternalNotes(user);

  let results = state.tickets
    .filter((t) => canAccessTicket(user, t))
    .map((t) => hydrateTicket(t, profileMap, state.comments, includeInternal));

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
  user: UserProfile,
  ticketIdOrNumber: string
): Promise<TicketDetailBundle | null> {
  const state = await loadWorkspaceRecords();
  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
  const includeInternal = canViewInternalNotes(user);

  const ticket = state.tickets.find(
    (t) =>
      t.id === ticketIdOrNumber ||
      t.ticket_number.toLowerCase() === ticketIdOrNumber.toLowerCase()
  );

  if (!ticket || !canAccessTicket(user, ticket)) {
    return null;
  }

  const hydratedTicket = hydrateTicket(
    ticket,
    profileMap,
    state.comments,
    includeInternal
  );

  const comments: TicketComment[] = state.comments
    .filter((c) => c.ticket_id === ticket.id && (includeInternal || !c.is_internal))
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map((c) => ({
      ...c,
      author: profileMap.get(c.author_id) ?? getFallbackProfile(c.author_id),
    }));

  const activities: TicketActivity[] = state.activities
    .filter(
      (a) =>
        a.ticket_id === ticket.id &&
        (includeInternal || a.action_type !== "internal_note_added")
    )
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((a) => ({
      ...a,
      ticket_number: ticket.ticket_number,
      actor: a.actor_id ? (profileMap.get(a.actor_id) ?? null) : null,
    }));

  const attachments = state.attachments.filter((att) => att.ticket_id === ticket.id);

  // Match relevant KB articles by category or keyword overlap
  const relatedArticles = state.articles
    .filter((art) => art.status === "Published")
    .filter((art) => {
      if (art.category === ticket.category) return true;
      const titleWords = ticket.title.toLowerCase();
      return art.tags.some((tag) => titleWords.includes(tag.toLowerCase()));
    })
    .slice(0, 3);

  return {
    ticket: hydratedTicket,
    comments,
    activities,
    attachments,
    relatedArticles,
  };
}

export async function createTicket(
  actor: UserProfile,
  input: CreateTicketInput
): Promise<TicketWithRelations> {
  const state = readDemoStore();
  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));

  const maxNumber = state.tickets.reduce((max, t) => {
    const match = t.ticket_number.match(/TK-(\d+)/i);
    const num = match ? parseInt(match[1], 10) : 1000;
    return Math.max(max, num);
  }, 1000);

  const nextTicketNumber = `TK-${maxNumber + 1}`;
  const nowIso = new Date().toISOString();

  const requesterId =
    canStaffManageTickets(actor) && input.requester_id ? input.requester_id : actor.id;
  const assignedAgentId =
    canStaffManageTickets(actor) && input.assigned_agent_id
      ? input.assigned_agent_id
      : null;

  const newTicket: TicketRecord = {
    id: crypto.randomUUID(),
    ticket_number: nextTicketNumber,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    priority: input.priority,
    status: "Neu",
    requester_id: requesterId,
    assigned_agent_id: assignedAgentId,
    sla_due_at: computeSlaDueAt(input.priority),
    affected_device: input.affected_device?.trim() || null,
    created_at: nowIso,
    updated_at: nowIso,
    resolved_at: null,
  };

  if (!isDemoModeEnabled() && isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("tickets")
      .insert(newTicket)
      .select("*")
      .single();
    if (error) {
      throw new Error(`Fehler beim Erstellen des Tickets: ${error.message}`);
    }
    await supabase.from("ticket_activity").insert({
      ticket_id: data.id,
      actor_id: actor.id,
      action_type: "ticket_created",
      summary: `Ticket #${nextTicketNumber} erstellt (Kategorie: ${input.category}, Priorität: ${input.priority})`,
      metadata: { category: input.category, priority: input.priority },
    });
    return hydrateTicket(
      data as TicketRecord,
      profileMap,
      state.comments,
      canViewInternalNotes(actor)
    );
  }

  state.tickets.unshift(newTicket);
  state.activities.unshift({
    id: crypto.randomUUID(),
    ticket_id: newTicket.id,
    ticket_number: newTicket.ticket_number,
    actor_id: actor.id,
    action_type: "ticket_created",
    summary: `Ticket #${newTicket.ticket_number} erstellt (${newTicket.category} · ${newTicket.priority})`,
    metadata: { category: newTicket.category, priority: newTicket.priority },
    created_at: nowIso,
  });

  writeDemoStore(state);
  return hydrateTicket(newTicket, profileMap, state.comments, canViewInternalNotes(actor));
}

export async function updateTicket(
  actor: UserProfile,
  ticketId: string,
  input: UpdateTicketInput
): Promise<TicketWithRelations> {
  const state = readDemoStore();
  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
  const idx = state.tickets.findIndex((t) => t.id === ticketId);

  if (idx === -1) {
    throw new Error("Ticket wurde nicht gefunden.");
  }

  const existing = state.tickets[idx];
  if (!canAccessTicket(actor, existing)) {
    throw new Error("Keine Berechtigung zum Bearbeiten dieses Tickets.");
  }

  const isStaff = canStaffManageTickets(actor);
  if (!isStaff) {
    // Employees may only update title, description, or affected_device on their own open tickets
    if (
      input.status !== undefined ||
      input.priority !== undefined ||
      input.assigned_agent_id !== undefined
    ) {
      throw new Error(
        "Nur IT-Agents und Administratoren dürfen Status, Priorität oder Zuweisung ändern."
      );
    }
  }

  const nowIso = new Date().toISOString();
  const updated: TicketRecord = {
    ...existing,
    title: input.title !== undefined ? input.title.trim() : existing.title,
    description:
      input.description !== undefined ? input.description.trim() : existing.description,
    category: input.category ?? existing.category,
    priority: isStaff && input.priority ? input.priority : existing.priority,
    status: isStaff && input.status ? input.status : existing.status,
    assigned_agent_id:
      isStaff && input.assigned_agent_id !== undefined
        ? input.assigned_agent_id
        : existing.assigned_agent_id,
    affected_device:
      input.affected_device !== undefined
        ? input.affected_device?.trim() || null
        : existing.affected_device,
    updated_at: nowIso,
    resolved_at: existing.resolved_at,
  };

  if (
    (updated.status === "Gelöst" || updated.status === "Geschlossen") &&
    existing.status !== "Gelöst" &&
    existing.status !== "Geschlossen"
  ) {
    updated.resolved_at = nowIso;
  } else if (updated.status !== "Gelöst" && updated.status !== "Geschlossen") {
    updated.resolved_at = null;
  }

  if (!isDemoModeEnabled() && isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("tickets")
      .update({
        title: updated.title,
        description: updated.description,
        category: updated.category,
        priority: updated.priority,
        status: updated.status,
        assigned_agent_id: updated.assigned_agent_id,
        affected_device: updated.affected_device,
        resolved_at: updated.resolved_at,
      })
      .eq("id", ticketId)
      .select("*")
      .single();

    if (error) {
      throw new Error(`Fehler beim Aktualisieren des Tickets: ${error.message}`);
    }
    return hydrateTicket(
      data as TicketRecord,
      profileMap,
      state.comments,
      canViewInternalNotes(actor)
    );
  }

  state.tickets[idx] = updated;

  // Record specific audit log entries
  if (updated.status !== existing.status) {
    state.activities.unshift({
      id: crypto.randomUUID(),
      ticket_id: updated.id,
      ticket_number: updated.ticket_number,
      actor_id: actor.id,
      action_type: "status_changed",
      summary: `Status geändert von „${existing.status}“ auf „${updated.status}“`,
      metadata: { from: existing.status, to: updated.status },
      created_at: nowIso,
    });
  }

  if (updated.priority !== existing.priority) {
    state.activities.unshift({
      id: crypto.randomUUID(),
      ticket_id: updated.id,
      ticket_number: updated.ticket_number,
      actor_id: actor.id,
      action_type: "priority_changed",
      summary: `Priorität geändert von „${existing.priority}“ auf „${updated.priority}“`,
      metadata: { from: existing.priority, to: updated.priority },
      created_at: nowIso,
    });
  }

  if (updated.assigned_agent_id !== existing.assigned_agent_id) {
    const newAgentName = updated.assigned_agent_id
      ? (profileMap.get(updated.assigned_agent_id)?.full_name ?? "IT-Agent")
      : "Nicht zugewiesen";
    state.activities.unshift({
      id: crypto.randomUUID(),
      ticket_id: updated.id,
      ticket_number: updated.ticket_number,
      actor_id: actor.id,
      action_type: "agent_assigned",
      summary: updated.assigned_agent_id
        ? `Ticket zugewiesen an ${newAgentName}`
        : "Ticket-Zuweisung aufgehoben",
      metadata: { agent: newAgentName },
      created_at: nowIso,
    });
  }

  if (
    updated.title !== existing.title ||
    updated.description !== existing.description ||
    updated.category !== existing.category
  ) {
    state.activities.unshift({
      id: crypto.randomUUID(),
      ticket_id: updated.id,
      ticket_number: updated.ticket_number,
      actor_id: actor.id,
      action_type: "ticket_updated",
      summary: `Ticketdetails für #${updated.ticket_number} aktualisiert`,
      metadata: {},
      created_at: nowIso,
    });
  }

  writeDemoStore(state);
  return hydrateTicket(updated, profileMap, state.comments, canViewInternalNotes(actor));
}

export async function addTicketComment(
  actor: UserProfile,
  ticketId: string,
  input: CreateCommentInput
): Promise<TicketComment> {
  const state = readDemoStore();
  const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
  const ticketIdx = state.tickets.findIndex((t) => t.id === ticketId);

  if (ticketIdx === -1) {
    throw new Error("Ticket wurde nicht gefunden.");
  }

  const ticket = state.tickets[ticketIdx];
  if (!canAccessTicket(actor, ticket)) {
    throw new Error("Keine Berechtigung für dieses Ticket.");
  }

  if (input.is_internal && !canViewInternalNotes(actor)) {
    throw new Error(
      "Berechtigungsfehler: Mitarbeiter dürfen keine internen IT-Notizen erstellen."
    );
  }

  const nowIso = new Date().toISOString();
  const commentRecord: Omit<TicketComment, "author"> = {
    id: crypto.randomUUID(),
    ticket_id: ticketId,
    author_id: actor.id,
    body: input.body.trim(),
    is_internal: Boolean(input.is_internal),
    is_ai_assisted: Boolean(input.is_ai_assisted),
    created_at: nowIso,
    updated_at: nowIso,
  };

  if (!isDemoModeEnabled() && isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("ticket_comments")
      .insert(commentRecord)
      .select("*")
      .single();
    if (error) {
      throw new Error(`Fehler beim Speichern des Kommentars: ${error.message}`);
    }
    return {
      ...(data as Omit<TicketComment, "author">),
      author: actor,
    };
  }

  state.comments.push(commentRecord);
  state.tickets[ticketIdx] = {
    ...ticket,
    updated_at: nowIso,
  };

  state.activities.unshift({
    id: crypto.randomUUID(),
    ticket_id: ticketId,
    ticket_number: ticket.ticket_number,
    actor_id: actor.id,
    action_type: commentRecord.is_internal ? "internal_note_added" : "comment_added",
    summary: commentRecord.is_internal
      ? `Interne Notiz zu #${ticket.ticket_number} hinzugefügt`
      : `Öffentliche Antwort zu #${ticket.ticket_number} gesendet`,
    metadata: {
      is_internal: commentRecord.is_internal,
      ai_assisted: commentRecord.is_ai_assisted,
    },
    created_at: nowIso,
  });

  writeDemoStore(state);
  return {
    ...commentRecord,
    author: profileMap.get(actor.id) ?? actor,
  };
}

export async function deleteTicket(actor: UserProfile, ticketId: string): Promise<void> {
  if (!canDeleteTicket(actor)) {
    throw new Error(
      "Berechtigungsfehler: Nur IT-Agents und Administratoren dürfen Tickets löschen."
    );
  }

  if (!isDemoModeEnabled() && isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("tickets").delete().eq("id", ticketId);
    if (error) {
      throw new Error(`Fehler beim Löschen des Tickets: ${error.message}`);
    }
    return;
  }

  const state = readDemoStore();
  const exists = state.tickets.some((t) => t.id === ticketId);
  if (!exists) {
    throw new Error("Ticket wurde nicht gefunden.");
  }

  state.tickets = state.tickets.filter((t) => t.id !== ticketId);
  state.comments = state.comments.filter((c) => c.ticket_id !== ticketId);
  state.activities = state.activities.filter((a) => a.ticket_id !== ticketId);
  state.attachments = state.attachments.filter((att) => att.ticket_id !== ticketId);
  writeDemoStore(state);
}

// ==============================================================================
// 3. Knowledge Base Queries & Mutations
// ==============================================================================
export async function listKnowledgeArticles(
  user: UserProfile,
  filters: {
    search?: string;
    category?: TicketCategory | "Alle";
    status?: "Draft" | "Published" | "Alle";
  } = {}
): Promise<KnowledgeArticle[]> {
  const state = await loadWorkspaceRecords();
  const isStaff = canManageKnowledgeBase(user);

  let list = state.articles.filter((art) => isStaff || art.status === "Published");

  if (filters.category && filters.category !== "Alle") {
    list = list.filter((art) => art.category === filters.category);
  }

  if (isStaff && filters.status && filters.status !== "Alle") {
    list = list.filter((art) => art.status === filters.status);
  }

  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    list = list.filter(
      (art) =>
        art.title.toLowerCase().includes(q) ||
        art.excerpt.toLowerCase().includes(q) ||
        art.content.toLowerCase().includes(q) ||
        art.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  return list.sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );
}

export async function getKnowledgeArticle(
  user: UserProfile,
  idOrSlug: string
): Promise<KnowledgeArticle | null> {
  const state = await loadWorkspaceRecords();
  const isStaff = canManageKnowledgeBase(user);

  const article = state.articles.find(
    (a) => a.id === idOrSlug || a.slug.toLowerCase() === idOrSlug.toLowerCase()
  );

  if (!article) return null;
  if (!isStaff && article.status !== "Published") return null;

  return article;
}

export async function createKnowledgeArticle(
  actor: UserProfile,
  input: KnowledgeArticleInput
): Promise<KnowledgeArticle> {
  if (!canManageKnowledgeBase(actor)) {
    throw new Error(
      "Berechtigungsfehler: Nur IT-Agents und Administratoren dürfen Wissensdatenbank-Artikel erstellen."
    );
  }

  const state = readDemoStore();
  const nowIso = new Date().toISOString();
  const baseSlug = slugifyGerman(input.title) || `artikel-${Date.now()}`;
  const slug = state.articles.some((a) => a.slug === baseSlug)
    ? `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`
    : baseSlug;

  const newArticle: KnowledgeArticle = {
    id: crypto.randomUUID(),
    slug,
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    content: input.content.trim(),
    category: input.category,
    tags: input.tags,
    status: input.status,
    author_id: actor.id,
    author_name: actor.full_name,
    helpful_count: 1,
    view_count: 1,
    created_at: nowIso,
    updated_at: nowIso,
  };

  if (!isDemoModeEnabled() && isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("knowledge_articles").insert({
      id: newArticle.id,
      slug: newArticle.slug,
      title: newArticle.title,
      excerpt: newArticle.excerpt,
      content: newArticle.content,
      category: newArticle.category,
      tags: newArticle.tags,
      status: newArticle.status,
      author_id: actor.id,
    });
    if (error) {
      throw new Error(`Fehler beim Speichern des Artikels: ${error.message}`);
    }
    return newArticle;
  }

  state.articles.unshift(newArticle);
  writeDemoStore(state);
  return newArticle;
}

export async function updateKnowledgeArticle(
  actor: UserProfile,
  articleId: string,
  input: Partial<KnowledgeArticleInput>
): Promise<KnowledgeArticle> {
  if (!canManageKnowledgeBase(actor)) {
    throw new Error("Keine Berechtigung zum Bearbeiten von Wissensdatenbank-Artikeln.");
  }

  const state = readDemoStore();
  const idx = state.articles.findIndex((a) => a.id === articleId);
  if (idx === -1) {
    throw new Error("Artikel wurde nicht gefunden.");
  }

  const existing = state.articles[idx];
  const updated: KnowledgeArticle = {
    ...existing,
    title: input.title !== undefined ? input.title.trim() : existing.title,
    excerpt: input.excerpt !== undefined ? input.excerpt.trim() : existing.excerpt,
    content: input.content !== undefined ? input.content.trim() : existing.content,
    category: input.category ?? existing.category,
    tags: input.tags ?? existing.tags,
    status: input.status ?? existing.status,
    updated_at: new Date().toISOString(),
  };

  state.articles[idx] = updated;
  writeDemoStore(state);
  return updated;
}

export async function deleteKnowledgeArticle(
  actor: UserProfile,
  articleId: string
): Promise<void> {
  if (!canManageKnowledgeBase(actor)) {
    throw new Error("Keine Berechtigung zum Löschen von Wissensdatenbank-Artikeln.");
  }

  const state = readDemoStore();
  state.articles = state.articles.filter((a) => a.id !== articleId);
  writeDemoStore(state);
}

// ==============================================================================
// 4. User Management & Staff Directory
// ==============================================================================
export async function listSupportAgents(): Promise<UserProfile[]> {
  const state = await loadWorkspaceRecords();
  return state.profiles.filter(
    (p) => p.is_active && (p.role === "agent" || p.role === "admin")
  );
}

export async function listAllProfiles(
  actor: UserProfile,
  filters: { search?: string; role?: UserRole | "Alle" } = {}
): Promise<UserProfile[]> {
  if (!canStaffManageTickets(actor)) {
    return [actor];
  }

  const state = await loadWorkspaceRecords();
  let profiles = [...state.profiles];

  if (filters.role && filters.role !== "Alle") {
    profiles = profiles.filter((p) => p.role === filters.role);
  }

  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    profiles = profiles.filter(
      (p) =>
        p.full_name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        p.job_title.toLowerCase().includes(q)
    );
  }

  return profiles.sort((a, b) => a.full_name.localeCompare(b.full_name, "de"));
}

export async function updateUserRoleOrStatus(
  actor: UserProfile,
  targetUserId: string,
  updates: {
    role?: UserRole;
    is_active?: boolean;
    department?: string;
    job_title?: string;
  }
): Promise<UserProfile> {
  if (!canManageUsers(actor)) {
    throw new Error(
      "Berechtigungsfehler: Nur Administratoren dürfen Benutzerrollen oder den Aktivierungsstatus ändern."
    );
  }

  if (actor.id === targetUserId) {
    if (updates.role && updates.role !== "admin") {
      throw new Error(
        "Sicherheitsrichtlinie: Sie können sich nicht selbst die Administrator-Rolle entziehen."
      );
    }
    if (updates.is_active === false) {
      throw new Error(
        "Sicherheitsrichtlinie: Sie können Ihr eigenes Administratorkonto nicht deaktivieren."
      );
    }
  }

  const state = readDemoStore();
  const idx = state.profiles.findIndex((p) => p.id === targetUserId);
  if (idx === -1) {
    throw new Error("Benutzerprofil wurde nicht gefunden.");
  }

  const existing = state.profiles[idx];
  const updated: UserProfile = {
    ...existing,
    role: updates.role ?? existing.role,
    is_active: updates.is_active ?? existing.is_active,
    department: updates.department?.trim() || existing.department,
    job_title: updates.job_title?.trim() || existing.job_title,
    updated_at: new Date().toISOString(),
  };

  state.profiles[idx] = updated;
  writeDemoStore(state);
  return updated;
}

export async function updateOwnUserProfile(
  actor: UserProfile,
  updates: {
    full_name: string;
    department: string;
    job_title: string;
    phone?: string | null;
    location?: string | null;
  }
): Promise<UserProfile> {
  const state = readDemoStore();
  const idx = state.profiles.findIndex((p) => p.id === actor.id);
  if (idx === -1) {
    throw new Error("Profil nicht gefunden.");
  }

  const existing = state.profiles[idx];
  const parts = updates.full_name.trim().split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : updates.full_name.slice(0, 2).toUpperCase();

  // Security: role and is_active are NEVER modifiable via updateOwnUserProfile
  const updated: UserProfile = {
    ...existing,
    full_name: updates.full_name.trim(),
    department: updates.department.trim(),
    job_title: updates.job_title.trim(),
    phone: updates.phone?.trim() || null,
    location: updates.location?.trim() || existing.location,
    avatar_initials: initials,
    updated_at: new Date().toISOString(),
  };

  state.profiles[idx] = updated;
  writeDemoStore(state);
  return updated;
}
