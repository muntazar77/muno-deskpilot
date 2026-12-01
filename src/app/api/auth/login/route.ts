import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_LOGOUT_COOKIE, DEMO_USER_COOKIE } from "@/lib/auth";
import { readDemoStore, writeDemoStore } from "@/lib/demo-store";
import {
  createSupabaseServerClient,
  isDemoModeEnabled,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validations";
import { UserProfile } from "@/types/domain";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Bitte überprüfen Sie Ihre Anmeldedaten.",
        },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    if (isDemoModeEnabled()) {
      const store = readDemoStore();
      let profile = store.profiles.find(
        (p) => p.email.toLowerCase() === email.toLowerCase()
      );

      if (!profile) {
        // Create a demo profile on the fly if they typed a custom business email
        const namePart = email.split("@")[0].replace(/[._-]+/g, " ");
        const fullName = namePart
          .split(" ")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
        const initials = fullName
          .split(" ")
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase();

        const newProfile: UserProfile = {
          id: crypto.randomUUID(),
          email: email.toLowerCase(),
          full_name: fullName || "Demo Benutzer",
          role: "agent",
          department: "IT-Support (Demo)",
          job_title: "IT-Support Spezialist",
          phone: "+49 89 4521 199",
          location: "München (Hauptsitz)",
          avatar_initials: initials || "DB",
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        store.profiles.push(newProfile);
        writeDemoStore(store);
        profile = newProfile;
      }

      if (!profile.is_active) {
        return NextResponse.json(
          {
            error:
              "Dieses Benutzerkonto wurde durch einen Administrator deaktiviert.",
          },
          { status: 403 }
        );
      }

      const cookieStore = await cookies();
      cookieStore.set(DEMO_USER_COOKIE, profile.id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      cookieStore.delete(DEMO_LOGOUT_COOKIE);

      return NextResponse.json({ user: profile, isDemoMode: true });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Supabase ist nicht konfiguriert und NEXT_PUBLIC_DEMO_MODE ist deaktiviert. Anmeldung nicht möglich.",
        },
        { status: 503 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        {
          error:
            error?.message || "Ungültige E-Mail-Adresse oder falsches Passwort.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json({ user: data.user, isDemoMode: false });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Interner Serverfehler bei der Anmeldung.",
      },
      { status: 500 }
    );
  }
}
