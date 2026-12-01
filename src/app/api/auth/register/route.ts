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
import { registerSchema } from "@/lib/validations";
import { UserProfile } from "@/types/domain";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Bitte füllen Sie alle Pflichtfelder korrekt aus.",
        },
        { status: 400 }
      );
    }

    const { fullName, email, department, password } = parsed.data;

    if (isDemoModeEnabled()) {
      const store = readDemoStore();
      const existing = store.profiles.find(
        (p) => p.email.toLowerCase() === email.toLowerCase()
      );
      if (existing) {
        return NextResponse.json(
          {
            error: "Ein Konto mit dieser E-Mail-Adresse existiert bereits.",
          },
          { status: 409 }
        );
      }

      const parts = fullName.trim().split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
          : fullName.slice(0, 2).toUpperCase();

      const nowIso = new Date().toISOString();
      const newProfile: UserProfile = {
        id: crypto.randomUUID(),
        email: email.toLowerCase(),
        full_name: fullName.trim(),
        // Security rule: new self-registered accounts always start as "employee"
        role: "employee",
        department: department.trim(),
        job_title: "Mitarbeiter/in",
        phone: null,
        location: "München (Hauptsitz)",
        avatar_initials: initials,
        is_active: true,
        created_at: nowIso,
        updated_at: nowIso,
      };

      store.profiles.push(newProfile);
      writeDemoStore(store);

      const cookieStore = await cookies();
      cookieStore.set(DEMO_USER_COOKIE, newProfile.id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      cookieStore.delete(DEMO_LOGOUT_COOKIE);

      return NextResponse.json(
        { user: newProfile, isDemoMode: true },
        { status: 201 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Supabase ist nicht konfiguriert. Registrierung ist ohne Backend oder expliziten Demo-Modus nicht verfügbar.",
        },
        { status: 503 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          department,
        },
      },
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Registrierung fehlgeschlagen." },
        { status: 400 }
      );
    }

    const parts = fullName.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : fullName.slice(0, 2).toUpperCase();

    await supabase.from("profiles").upsert({
      id: data.user.id,
      email: email.toLowerCase(),
      full_name: fullName.trim(),
      role: "employee",
      department: department.trim(),
      job_title: "Mitarbeiter/in",
      avatar_initials: initials,
      is_active: true,
    });

    return NextResponse.json({ user: data.user, isDemoMode: false }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Interner Fehler bei der Registrierung.",
      },
      { status: 500 }
    );
  }
}
