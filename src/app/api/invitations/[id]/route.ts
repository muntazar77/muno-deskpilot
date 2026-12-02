import { NextResponse } from "next/server";
import { canManageWorkspace, getApiWorkspaceContext } from "@/lib/auth";
import { revokeOrganizationInvitation } from "@/lib/repository";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  if (!canManageWorkspace(ctx.role)) {
    return NextResponse.json(
      { error: "Berechtigungsfehler: Nur Administratoren dürfen Einladungen widerrufen." },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    await revokeOrganizationInvitation(ctx, id);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Einladung konnte nicht widerrufen werden.",
      },
      { status: 400 }
    );
  }
}
