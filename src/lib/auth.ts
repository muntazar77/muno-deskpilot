import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  MembershipWithOrganization,
  Organization,
  TicketRecord,
  UserProfile,
  UserRole,
} from "@/types/domain";

export const ACTIVE_ORG_COOKIE = "monodesk_org_id";

export interface AuthContext {
  userId: string | null;
  profile: UserProfile | null;
  memberships: MembershipWithOrganization[];
  activeMembership: MembershipWithOrganization | null;
  activeOrganization: Organization | null;
  isSupabaseReady: boolean;
  authError: string | null;
}

export interface WorkspaceContext {
  userId: string;
  profile: UserProfile;
  organization: Organization;
  membership: MembershipWithOrganization;
  memberships: MembershipWithOrganization[];
  role: UserRole;
}

// ==============================================================================
// Pure RBAC Authorization Rules (Reusable on Server, API & Unit Tests)
// ==============================================================================

export function canAccessTicket(
  role: UserRole,
  userId: string,
  ticket: Pick<TicketRecord, "requester_id" | "organization_id">,
  activeOrgId: string
): boolean {
  if (ticket.organization_id !== activeOrgId) return false;
  if (role === "admin" || role === "agent") return true;
  return ticket.requester_id === userId;
}

export function canStaffManageTickets(role: UserRole): boolean {
  return role === "admin" || role === "agent";
}

export function canDeleteTicket(role: UserRole): boolean {
  return role === "admin" || role === "agent";
}

export function canUseAITools(role: UserRole): boolean {
  return role === "admin" || role === "agent";
}

export function canViewInternalNotes(role: UserRole): boolean {
  return role === "admin" || role === "agent";
}

export function canManageKnowledgeBase(role: UserRole): boolean {
  return role === "admin" || role === "agent";
}

export function canManageWorkspace(role: UserRole): boolean {
  return role === "admin";
}

// ==============================================================================
// Server-Side Session & Active Organization Resolution
// ==============================================================================

function buildProfilePayload(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}) {
  const fullName =
    String(user.user_metadata?.full_name || "").trim() ||
    (user.email ? user.email.split("@")[0] : "Benutzer");
  const parts = fullName.split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : fullName.slice(0, 2).toUpperCase();

  return {
    id: user.id,
    email: (user.email || `${user.id}@monodesk.local`).toLowerCase(),
    full_name: fullName,
    department:
      String(user.user_metadata?.department || "").trim() || "Allgemein",
    job_title: "Mitarbeiter",
    avatar_initials: initials || "MD",
  };
}

function buildFallbackProfile(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): UserProfile {
  const payload = buildProfilePayload(user);
  const nowIso = new Date().toISOString();
  return {
    ...payload,
    phone: null,
    location: null,
    created_at: nowIso,
    updated_at: nowIso,
  };
}

export async function getAuthContext(): Promise<AuthContext> {
  const supabaseReady = isSupabaseConfigured();

  if (!supabaseReady) {
    return {
      userId: null,
      profile: null,
      memberships: [],
      activeMembership: null,
      activeOrganization: null,
      isSupabaseReady: false,
      authError:
        "Supabase ist nicht konfiguriert. Bitte hinterlegen Sie NEXT_PUBLIC_SUPABASE_URL und NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        userId: null,
        profile: null,
        memberships: [],
        activeMembership: null,
        activeOrganization: null,
        isSupabaseReady: true,
        authError: null,
      };
    }

    // Load or safely auto-create profile
    let { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (!profileData) {
      const payload = buildProfilePayload(user);
      const adminClient = createSupabaseAdminClient();

      if (adminClient) {
        const { data: adminProfile } = await adminClient
          .from("profiles")
          .upsert(payload, { onConflict: "id" })
          .select("*")
          .maybeSingle();
        profileData = adminProfile;
      }

      if (!profileData) {
        const { data: createdProfile } = await supabase
          .from("profiles")
          .upsert(payload, { onConflict: "id" })
          .select("*")
          .maybeSingle();
        profileData = createdProfile;
      }
    }

    const resolvedProfile: UserProfile = profileData
      ? (profileData as UserProfile)
      : buildFallbackProfile(user);

    const membershipResult = await supabase
      .from("organization_members")
      .select("*, organization:organizations(*)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("joined_at", { ascending: true });
    let membershipRows: Array<Record<string, unknown>> | null =
      membershipResult.data as Array<Record<string, unknown>> | null;
    const membershipError = membershipResult.error;

    if (membershipError) {
      console.error(
        "[MonoDesk] Mitgliedschaften konnten nicht geladen werden:",
        membershipError.message
      );
      // Fallback: two plain queries without the embedded relation
      const { data: plainMembers } = await supabase
        .from("organization_members")
        .select("*")
        .eq("user_id", user.id)
        .eq("status", "active")
        .order("joined_at", { ascending: true });
      const orgIds = (plainMembers ?? []).map((m) => m.organization_id);
      const { data: orgRows } = orgIds.length
        ? await supabase.from("organizations").select("*").in("id", orgIds)
        : { data: [] as Organization[] };
      const orgMap = new Map(
        ((orgRows ?? []) as Organization[]).map((o) => [o.id, o])
      );
      membershipRows = (plainMembers ?? []).map((m) => ({
        ...m,
        organization: orgMap.get(m.organization_id) ?? null,
      }));
    }

    const memberships = ((membershipRows ?? []) as Array<
      Record<string, unknown>
    >)
      .filter((row) => Boolean(row.organization))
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
        organization: row.organization as Organization,
      }));

    const cookieStore = await cookies();
    const requestedOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value;

    const activeMembership =
      memberships.find((m) => m.organization_id === requestedOrgId) ||
      memberships[0] ||
      null;

    return {
      userId: user.id,
      profile: resolvedProfile,
      memberships,
      activeMembership,
      activeOrganization: activeMembership?.organization ?? null,
      isSupabaseReady: true,
      authError: null,
    };
  } catch (err) {
    return {
      userId: null,
      profile: null,
      memberships: [],
      activeMembership: null,
      activeOrganization: null,
      isSupabaseReady: true,
      authError:
        err instanceof Error ? err.message : "Authentifizierungsfehler.",
    };
  }
}

export async function requireAuthenticatedUser(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx.isSupabaseReady) {
    redirect("/login?error=unconfigured");
  }
  if (!ctx.userId) {
    redirect(ctx.authError ? "/login?error=auth_error" : "/login");
  }
  return ctx;
}

export async function requireWorkspaceContext(): Promise<WorkspaceContext> {
  const ctx = await requireAuthenticatedUser();
  if (
    ctx.memberships.length === 0 ||
    !ctx.activeMembership ||
    !ctx.activeOrganization ||
    !ctx.profile ||
    !ctx.userId
  ) {
    redirect("/onboarding");
  }
  return {
    userId: ctx.userId,
    profile: ctx.profile,
    organization: ctx.activeOrganization,
    membership: ctx.activeMembership,
    memberships: ctx.memberships,
    role: ctx.activeMembership.role,
  };
}

export async function requireWorkspaceRole(
  allowedRoles: UserRole[]
): Promise<WorkspaceContext> {
  const ctx = await requireWorkspaceContext();
  if (!allowedRoles.includes(ctx.role)) {
    redirect("/dashboard?error=unauthorized");
  }
  return ctx;
}

/**
 * Helper for API Route Handlers (returns null instead of redirecting).
 */
export async function getApiWorkspaceContext(): Promise<WorkspaceContext | null> {
  const ctx = await getAuthContext();
  if (
    !ctx.isSupabaseReady ||
    !ctx.userId ||
    !ctx.profile ||
    !ctx.activeMembership ||
    !ctx.activeOrganization
  ) {
    return null;
  }

  return {
    userId: ctx.userId,
    profile: ctx.profile,
    organization: ctx.activeOrganization,
    membership: ctx.activeMembership,
    memberships: ctx.memberships,
    role: ctx.activeMembership.role,
  };
}
