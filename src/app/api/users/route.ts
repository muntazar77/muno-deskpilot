import { NextResponse } from "next/server";
import { canManageUsers, getCurrentUser } from "@/lib/auth";
import { listAllProfiles, updateUserRoleOrStatus } from "@/lib/repository";
import { updateUserRoleSchema } from "@/lib/validations";
import { UserRole } from "@/types/domain";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  if (!canManageUsers(user)) {
    return NextResponse.json(
      {
        error:
          "Berechtigungsfehler: Nur Administratoren haben Zugriff auf die Benutzerverwaltung.",
      },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const profiles = await listAllProfiles(user, {
    search: searchParams.get("search") || undefined,
    role: (searchParams.get("role") as UserRole | "Alle") || "Alle",
  });

  return NextResponse.json({ users: profiles });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  if (!canManageUsers(user)) {
    return NextResponse.json(
      {
        error:
          "Berechtigungsfehler: Nur Administratoren dürfen Benutzerrollen oder den Aktivierungsstatus ändern.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateUserRoleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Ungültige Daten für die Benutzeraktualisierung.",
        },
        { status: 400 }
      );
    }

    const updated = await updateUserRoleOrStatus(user, parsed.data.userId, {
      role: parsed.data.role,
      is_active: parsed.data.is_active,
      department: parsed.data.department,
      job_title: parsed.data.job_title,
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Fehler beim Aktualisieren des Benutzers.";
    const status =
      message.includes("Berechtigung") || message.includes("Sicherheitsrichtlinie")
        ? 403
        : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
