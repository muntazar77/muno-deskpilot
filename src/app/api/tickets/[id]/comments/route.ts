import { NextResponse } from "next/server";
import { getApiWorkspaceContext } from "@/lib/auth";
import { addTicketComment } from "@/lib/repository";
import { createCommentSchema } from "@/lib/validations";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: RouteParams) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = createCommentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Bitte geben Sie einen gültigen Kommentar ein.",
        },
        { status: 400 }
      );
    }

    const comment = await addTicketComment(ctx, id, parsed.data);
    return NextResponse.json({ comment }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Kommentar konnte nicht gespeichert werden.";
    const status = message.includes("Berechtigung") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
