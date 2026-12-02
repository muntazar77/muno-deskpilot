// ==============================================================================
// MonoDesk — Strict Multi-Tenant Domain Types
// ==============================================================================

export type UserRole = "admin" | "agent" | "employee";

export const USER_ROLES = ["admin", "agent", "employee"] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrator",
  agent: "IT-Agent",
  employee: "Mitarbeiter",
};

export type MembershipStatus = "active" | "suspended";

export type InvitationStatus = "pending" | "accepted" | "revoked" | "expired";

export type CommentVisibility = "public" | "internal";

export type TicketStatus =
  | "Neu"
  | "In Bearbeitung"
  | "Wartet auf Benutzer"
  | "Eskaliert"
  | "Gelöst"
  | "Geschlossen";

export const TICKET_STATUSES = [
  "Neu",
  "In Bearbeitung",
  "Wartet auf Benutzer",
  "Eskaliert",
  "Gelöst",
  "Geschlossen",
] as const;

export type TicketPriority = "Niedrig" | "Mittel" | "Hoch" | "Kritisch";

export const TICKET_PRIORITIES = [
  "Niedrig",
  "Mittel",
  "Hoch",
  "Kritisch",
] as const;

export type TicketCategory =
  | "Hardware"
  | "Software"
  | "Netzwerk"
  | "Windows"
  | "Microsoft 365"
  | "Drucker"
  | "Benutzerkonto"
  | "Sicherheit"
  | "Sonstiges";

export const TICKET_CATEGORIES = [
  "Hardware",
  "Software",
  "Netzwerk",
  "Windows",
  "Microsoft 365",
  "Drucker",
  "Benutzerkonto",
  "Sicherheit",
  "Sonstiges",
] as const;

export type ArticleStatus = "Draft" | "Published";

export const ARTICLE_STATUSES = ["Draft", "Published"] as const;

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  department: string;
  job_title: string;
  phone: string | null;
  location: string | null;
  avatar_initials: string;
  created_at: string;
  updated_at: string;
}

export interface OrganizationSettings {
  default_language?: string;
  ticket_prefix?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  settings: OrganizationSettings;
  ticket_seq: number;
  created_at: string;
  updated_at: string;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: UserRole;
  status: MembershipStatus;
  invited_at: string | null;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export interface MemberWithProfile extends OrganizationMember {
  profile: UserProfile;
}

export interface MembershipWithOrganization extends OrganizationMember {
  organization: Organization;
}

export interface InvitationRecord {
  id: string;
  organization_id: string;
  organization_name?: string;
  email: string;
  role: UserRole;
  invited_by: string | null;
  inviter_name?: string;
  status: InvitationStatus;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
}

export interface TicketRecord {
  id: string;
  organization_id: string;
  ticket_number: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requester_id: string | null;
  assigned_agent_id: string | null;
  sla_due_at: string | null;
  affected_device: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface TicketWithRelations extends TicketRecord {
  requester: UserProfile;
  assigned_agent: UserProfile | null;
  comment_count: number;
}

export interface TicketComment {
  id: string;
  organization_id: string;
  ticket_id: string;
  author_id: string | null;
  author: UserProfile;
  body: string;
  visibility: CommentVisibility;
  is_internal: boolean;
  is_ai_assisted: boolean;
  created_at: string;
  updated_at: string;
}

export type ActivityActionType =
  | "ticket_created"
  | "status_changed"
  | "priority_changed"
  | "agent_assigned"
  | "comment_added"
  | "internal_note_added"
  | "ticket_updated"
  | "ticket_resolved"
  | "ticket_reopened"
  | "attachment_added"
  | "ai_analyzed";

export interface TicketActivity {
  id: string;
  organization_id: string;
  ticket_id: string;
  ticket_number?: string;
  actor_id: string | null;
  actor: UserProfile | null;
  action_type: ActivityActionType;
  summary: string;
  metadata: Record<string, string | number | boolean | null>;
  created_at: string;
}

export interface TicketAttachment {
  id: string;
  organization_id: string;
  ticket_id: string;
  uploaded_by: string | null;
  uploader_name: string;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
  storage_bucket: string;
  storage_path: string;
  created_at: string;
}

export interface KnowledgeArticle {
  id: string;
  organization_id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: TicketCategory;
  tags: string[];
  status: ArticleStatus;
  author_id: string | null;
  author_name: string;
  helpful_count: number;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface TicketDetailBundle {
  ticket: TicketWithRelations;
  comments: TicketComment[];
  activities: TicketActivity[];
  attachments: TicketAttachment[];
  relatedArticles: KnowledgeArticle[];
}

export interface DashboardMetrics {
  totalTickets: number;
  newTickets: number;
  inProgressTickets: number;
  waitingTickets: number;
  escalatedTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  criticalAndHighCount: number;
  unassignedCount: number;
  avgResolutionHours: number | null;
  byStatus: { status: TicketStatus; count: number; percentage: number }[];
  byCategory: { category: TicketCategory; count: number }[];
  byPriority: { priority: TicketPriority; count: number }[];
  recentTickets: TicketWithRelations[];
  recentActivities: TicketActivity[];
}

export interface AIDiagnosticLog {
  id: string;
  organization_id: string;
  ticket_id: string | null;
  user_id: string | null;
  action_type: string;
  model_used: string;
  kb_article_ids: string[];
  status: "success" | "error";
  input_char_count: number;
  latency_ms: number;
  created_at: string;
}

// ==============================================================================
// AI Assistant Structured Output Types (Live Google Gemini API)
// ==============================================================================

export type RiskLevel = "Niedrig" | "Mittel" | "Hoch — Manuelle Freigabe erforderlich";

export interface TroubleshootingStep {
  stepNumber: number;
  title: string;
  instruction: string;
  technicalCommandOrPath: string | null;
  riskLevel: RiskLevel;
  requiresVerification: boolean;
  verificationNote: string | null;
}

export interface TicketAIAnalysisResult {
  actionType:
    | "analyze"
    | "summarize"
    | "classify"
    | "troubleshoot"
    | "draft_reply"
    | "escalation"
    | "workspace_query";
  sourceMode: "live_gemini";
  modelUsed: string;
  generatedAt: string;
  problemSummary: string;
  suggestedCategory: TicketCategory;
  suggestedPriority: TicketPriority;
  classificationConfidence: number;
  rootCauses: string[];
  missingInformation: string[];
  troubleshootingSteps: TroubleshootingStep[];
  draftReplyGerman: string;
  escalationRecommendation: {
    shouldEscalate: boolean;
    targetTeam: string;
    urgencyReason: string;
    handoverChecklist: string[];
  };
  matchedKnowledgeArticles: {
    id: string;
    title: string;
    slug: string;
    relevanceNote: string;
  }[];
  safetyNotice: string | null;
}
