import { NextResponse } from "next/server";
import { getApiWorkspaceContext } from "@/lib/auth";
import { createTicket, listTickets } from "@/lib/repository";
import { createTicketSchema } from "@/lib/validations";
import { TicketCategory, TicketPriority, TicketStatus } from "@/types/domain";

export async function GET(request: Request) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const result = await listTickets(ctx, {
    search: searchParams.get("search") || undefined,
    status: (searchParams.get("status") as TicketStatus | "Alle") || "Alle",
    priority: (searchParams.get("priority") as TicketPriority | "Alle") || "Alle",
    category: (searchParams.get("category") as TicketCategory | "Alle") || "Alle",
    assignedAgentId: searchParams.get("assignedAgentId") || "Alle",
    sortBy:
      (searchParams.get("sortBy") as
        | "created_at"
        | "updated_at"
        | "priority"
        | "status") || "created_at",
    sortOrder: (searchParams.get("sortOrder") as "asc" | "desc") || "desc",
    page: Number(searchParams.get("page") || 1),
    pageSize: Number(searchParams.get("pageSize") || 10),
  });

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createTicketSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Ungültige Eingabedaten für das Ticket.",
        },
        { status: 400 }
      );
    }

    const created = await createTicket(ctx, parsed.data);
    return NextResponse.json({ ticket: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Ticket konnte nicht erstellt werden.",
      },
      { status: 500 }
    );
  }
}
