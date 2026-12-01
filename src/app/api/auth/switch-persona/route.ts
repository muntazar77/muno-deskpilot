import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_LOGOUT_COOKIE, DEMO_USER_COOKIE } from "@/lib/auth";
import { readDemoStore } from "@/lib/demo-store";
import { isDemoModeEnabled } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (!isDemoModeEnabled()) {
    return NextResponse.json(
      {
        error:
          "Rollenwechsel ist nur im expliziten Demo-Modus (NEXT_PUBLIC_DEMO_MODE=true) verfügbar.",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as { userId?: string };
    const store = readDemoStore();
    const target = store.profiles.find((p) => p.id === body.userId && p.is_active);

    if (!target) {
      return NextResponse.json(
        { error: "Ausgewähltes Demo-Profil wurde nicht gefunden oder ist inaktiv." },
        { status: 404 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(DEMO_USER_COOKIE, target.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    cookieStore.delete(DEMO_LOGOUT_COOKIE);

    return NextResponse.json({ user: target });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Fehler beim Wechseln des Demo-Benutzers.",
      },
      { status: 500 }
    );
  }
}
