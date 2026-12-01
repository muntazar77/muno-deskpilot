import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readDemoStore } from "@/lib/demo-store";
import {
  createSupabaseServerClient,
  isDemoModeEnabled,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { TicketRecord, UserProfile, UserRole } from "@/types/domain";

export const DEMO_USER_COOKIE = "deskpilot_demo_user_id";
export const DEMO_LOGOUT_COOKIE = "deskpilot_demo_logged_out";

// Default persona on initial Demo Mode load: Max Mustermann (Senior IT-Support Spezialist)
export const DEFAULT_DEMO_USER_ID = "11111111-1111-4111-8111-111111111102";

export interface AuthSessionState {
  user: UserProfile | null;
  isDemoMode: boolean;
  isSupabaseReady: boolean;
  authError: string | null;
}

export async function getAuthSession(): Promise<AuthSessionState> {
  const demoMode = isDemoModeEnabled();
  const supabaseReady = isSupabaseConfigured();

  // Case 1: Explicit Demo Mode enabled via NEXT_PUBLIC_DEMO_MODE=true
  if (demoMode) {
    const cookieStore = await cookies();
    const isLoggedOut = cookieStore.get(DEMO_LOGOUT_COOKIE)?.value === "1";

    if (isLoggedOut) {
      return {
        user: null,
        isDemoMode: true,
        isSupabaseReady: supabaseReady,
        authError: null,
      };
    }

    const store = readDemoStore();
    const requestedId =
      cookieStore.get(DEMO_USER_COOKIE)?.value || DEFAULT_DEMO_USER_ID;

    const profile =
      store.profiles.find((p) => p.id === requestedId && p.is_active) ||
      store.profiles.find((p) => p.id === DEFAULT_DEMO_USER_ID) ||
      store.profiles[0] ||
      null;

    return {
      user: profile,
      isDemoMode: true,
      isSupabaseReady: supabaseReady,
      authError: null,
    };
  }

  // Case 2: Production Mode, but Supabase credentials are missing -> NEVER bypass auth
  if (!supabaseReady) {
    return {
      user: null,
      isDemoMode: false,
      isSupabaseReady: false,
      authError:
        "Supabase-Authentifizierung ist nicht konfiguriert und NEXT_PUBLIC_DEMO_MODE ist deaktiviert. Aus Sicherheitsgründen wird der Zugriff verweigert.",
    };
  }

  // Case 3: Production Mode with Supabase Auth
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user: authUser },
      error,
    } = await supabase.auth.getUser();

    if (error || !authUser) {
      return {
        user: null,
        isDemoMode: false,
        isSupabaseReady: true,
        authError: null,
      };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .single();

    if (!profile || !profile.is_active) {
      return {
        user: null,
        isDemoMode: false,
        isSupabaseReady: true,
        authError: "Ihr Benutzerkonto ist deaktiviert oder hat kein gültiges Profil.",
      };
    }

    return {
      user: profile as UserProfile,
      isDemoMode: false,
      isSupabaseReady: true,
      authError: null,
    };
  } catch (err) {
    return {
      user: null,
      isDemoMode: false,
      isSupabaseReady: true,
      authError:
        err instanceof Error ? err.message : "Authentifizierungsfehler aufgetreten.",
    };
  }
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  const session = await getAuthSession();
  return session.user;
}

export async function requireAuth(): Promise<UserProfile> {
  const session = await getAuthSession();
  if (!session.user) {
    redirect("/login");
  }
  return session.user;
}

export async function requireRole(allowedRoles: UserRole[]): Promise<UserProfile> {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    redirect("/dashboard?error=unauthorized");
  }
  return user;
}

// ==============================================================================
// Server-Side Authorization Rules (RBAC)
// ==============================================================================

export function canAccessTicket(user: UserProfile, ticket: TicketRecord): boolean {
  if (!user.is_active) return false;
  if (user.role === "admin" || user.role === "agent") return true;
  return ticket.requester_id === user.id;
}

export function canStaffManageTickets(user: UserProfile): boolean {
  return user.is_active && (user.role === "admin" || user.role === "agent");
}

export function canDeleteTicket(user: UserProfile): boolean {
  return user.is_active && (user.role === "admin" || user.role === "agent");
}

export function canUseAITools(user: UserProfile): boolean {
  return user.is_active && (user.role === "admin" || user.role === "agent");
}

export function canViewInternalNotes(user: UserProfile): boolean {
  return user.is_active && (user.role === "admin" || user.role === "agent");
}

export function canManageKnowledgeBase(user: UserProfile): boolean {
  return user.is_active && (user.role === "admin" || user.role === "agent");
}

export function canManageUsers(user: UserProfile): boolean {
  return user.is_active && user.role === "admin";
}
