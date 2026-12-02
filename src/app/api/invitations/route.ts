import { NextResponse } from "next/server";
import { canManageWorkspace, getApiWorkspaceContext } from "@/lib/auth";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import {
  createOrganizationInvitation,
  listOrganizationInvitations,
} from "@/lib/repository";
import { createInvitationSchema } from "@/lib/validations";

export async function GET() {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  if (!canManageWorkspace(ctx.role)) {
    return NextResponse.json(
      { error: "Berechtigungsfehler: Nur Administratoren dürfen Einladungen einsehen." },
      { status: 403 }
    );
  }

  const invitations = await listOrganizationInvitations(ctx);
  return NextResponse.json({ invitations });
}

export async function POST(request: Request) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  if (!canManageWorkspace(ctx.role)) {
    return NextResponse.json(
      { error: "Berechtigungsfehler: Nur Administratoren dürfen Mitglieder einladen." },
      { status: 403 }
    );
  }

  const rl = checkRateLimit(`invitations:create:${ctx.userId}`, 20, 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.resetAtMs);
  }

  try {
    const body = await request.json();
    const parsed = createInvitationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Ungültige Einladungsdaten.",
        },
        { status: 400 }
      );
    }

    const { invitation, rawToken } = await createOrganizationInvitation(
      ctx,
      parsed.data.email,
      parsed.data.role
    );

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const inviteUrl = `${appUrl}/invite/${rawToken}`;

    return NextResponse.json({ invitation, inviteUrl }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Einladung konnte nicht erstellt werden.",
      },
      { status: 400 }
    );
  }
}
