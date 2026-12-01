import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { resetDemoStore } from "@/lib/demo-store";
import { updateOwnUserProfile } from "@/lib/repository";
import { isDemoModeEnabled } from "@/lib/supabase/server";
import { updateProfileSchema } from "@/lib/validations";

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Ungültige Profildaten.",
        },
        { status: 400 }
      );
    }

    const updated = await updateOwnUserProfile(user, parsed.data);
    return NextResponse.json({ user: updated });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Profil konnte nicht aktualisiert werden.",
      },
      { status: 400 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { action?: string };
  if (body.action === "reset_demo_data") {
    if (!isDemoModeEnabled()) {
      return NextResponse.json(
        { error: "Zurücksetzen der Demo-Daten ist nur im Demo-Modus möglich." },
        { status: 403 }
      );
    }
    resetDemoStore();
    return NextResponse.json({
      success: true,
      message: "Demo-Datenbestand wurde auf den Ausgangszustand zurückgesetzt.",
    });
  }

  return NextResponse.json({ error: "Unbekannte Aktion." }, { status: 400 });
}
