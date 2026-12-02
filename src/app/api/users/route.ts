import { NextResponse } from "next/server";
import { canManageWorkspace, getApiWorkspaceContext } from "@/lib/auth";
import {
  listOrganizationMembers,
  updateOrganizationMember,
} from "@/lib/repository";
import { updateMemberRoleSchema } from "@/lib/validations";

export async function GET() {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  if (!canManageWorkspace(ctx.role)) {
    return NextResponse.json(
      {
        error:
          "Berechtigungsfehler: Nur Administratoren haben Zugriff auf die Mitgliederverwaltung.",
      },
      { status: 403 }
    );
  }

  const members = await listOrganizationMembers(ctx);
  return NextResponse.json({ members });
}

export async function PATCH(request: Request) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  if (!canManageWorkspace(ctx.role)) {
    return NextResponse.json(
      {
        error:
          "Berechtigungsfehler: Nur Administratoren dürfen Rollen oder den Mitgliedsstatus ändern.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateMemberRoleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Ungültige Daten für die Mitgliederaktualisierung.",
        },
        { status: 400 }
      );
    }

    const updated = await updateOrganizationMember(ctx, parsed.data.memberId, {
      role: parsed.data.role,
      status: parsed.data.status,
    });

    return NextResponse.json({ member: updated });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Fehler beim Aktualisieren des Mitglieds.";
    const status = message.includes("Berechtigung") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
