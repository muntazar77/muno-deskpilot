import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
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

    // Load or safely initialize profile
    let { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (!profileData) {
      const fullName =
        String(user.user_metadata?.full_name || "").trim() ||
        (user.email ? user.email.split("@")[0] : "Benutzer");
      const parts = fullName.split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : fullName.slice(0, 2).toUpperCase();

      const { data: createdProfile } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          email: (user.email || "").toLowerCase(),
          full_name: fullName,
          department: "Allgemein",
          job_title: "Mitarbeiter",
          avatar_initials: initials || "MD",
        })
        .select("*")
        .single();

      profileData = createdProfile;
    }

    if (!profileData) {
      return {
        userId: user.id,
        profile: null,
        memberships: [],
        activeMembership: null,
        activeOrganization: null,
        isSupabaseReady: true,
        authError: "Benutzerprofil konnte nicht geladen werden.",
      };
    }

    const { data: membershipRows } = await supabase
      .from("organization_members")
      .select("*, organization:organizations(*)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("joined_at", { ascending: true });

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
      profile: profileData as UserProfile,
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
  if (!ctx.userId || !ctx.profile) {
    redirect("/login");
  }
  return ctx;
}

export async function requireWorkspaceContext(): Promise<WorkspaceContext> {
  const ctx = await requireAuthenticatedUser();
  if (!ctx.activeMembership || !ctx.activeOrganization || !ctx.profile || !ctx.userId) {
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
