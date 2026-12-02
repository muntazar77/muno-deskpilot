import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { registerSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`auth:register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.resetAtMs);
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Supabase ist nicht konfiguriert. Registrierung erfordert eine aktive Datenbankverbindung.",
      },
      { status: 503 }
    );
  }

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

    const { fullName, email, password } = parsed.data;
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.toLowerCase(),
      password,
      options: {
        emailRedirectTo: `${appUrl}/auth/callback?next=/onboarding`,
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    if (error) {
      return NextResponse.json(
        {
          error: error.message.includes("already registered")
            ? "Für diese E-Mail-Adresse existiert bereits ein Konto."
            : "Die Registrierung konnte nicht abgeschlossen werden.",
        },
        { status: 400 }
      );
    }

    const emailConfirmationRequired = !data.session;

    return NextResponse.json(
      {
        emailConfirmationRequired,
        message: emailConfirmationRequired
          ? "Konto erstellt. Bitte bestätigen Sie Ihre E-Mail-Adresse über den Link in Ihrem Postfach."
          : "Konto erfolgreich erstellt.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Interner Fehler bei der Registrierung." },
      { status: 500 }
    );
  }
}
