import { NextResponse } from "next/server";
import { getApiWorkspaceContext } from "@/lib/auth";
import { deleteTicket, getTicketDetail, updateTicket } from "@/lib/repository";
import { updateTicketSchema } from "@/lib/validations";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  const { id } = await params;
  const bundle = await getTicketDetail(ctx, id);
  if (!bundle) {
    return NextResponse.json(
      { error: "Ticket nicht gefunden oder Zugriff verweigert." },
      { status: 404 }
    );
  }

  return NextResponse.json(bundle);
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = updateTicketSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Ungültige Änderungen für das Ticket.",
        },
        { status: 400 }
      );
    }

    const updated = await updateTicket(ctx, id, parsed.data);
    return NextResponse.json({ ticket: updated });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Fehler beim Aktualisieren des Tickets.";
    const status = message.includes("Berechtigung") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  try {
    const { id } = await params;
    await deleteTicket(ctx, id);
    return NextResponse.json({ success: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Fehler beim Löschen des Tickets.";
    const status = message.includes("Berechtigung") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
