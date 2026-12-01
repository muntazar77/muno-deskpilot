import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_LOGOUT_COOKIE, DEMO_USER_COOKIE } from "@/lib/auth";
import {
  createSupabaseServerClient,
  isDemoModeEnabled,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function POST() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(DEMO_USER_COOKIE);
    cookieStore.set(DEMO_LOGOUT_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    if (!isDemoModeEnabled() && isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true });
  }
}
