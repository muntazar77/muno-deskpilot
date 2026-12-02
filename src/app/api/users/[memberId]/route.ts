import { NextResponse } from "next/server";
import { canManageWorkspace, getApiWorkspaceContext } from "@/lib/auth";
import { removeOrganizationMember } from "@/lib/repository";

interface RouteParams {
  params: Promise<{ memberId: string }>;
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  if (!canManageWorkspace(ctx.role)) {
    return NextResponse.json(
      {
        error:
          "Berechtigungsfehler: Nur Administratoren dürfen Mitglieder entfernen.",
      },
      { status: 403 }
    );
  }

  try {
    const { memberId } = await params;
    await removeOrganizationMember(ctx, memberId);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Mitglied konnte nicht entfernt werden.",
      },
      { status: 400 }
    );
  }
}
