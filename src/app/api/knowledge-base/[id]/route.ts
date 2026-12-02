import { NextResponse } from "next/server";
import { getApiWorkspaceContext } from "@/lib/auth";
import {
  deleteKnowledgeArticle,
  updateKnowledgeArticle,
} from "@/lib/repository";
import { knowledgeArticleSchema } from "@/lib/validations";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = knowledgeArticleSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Ungültige Artikeländerungen.",
        },
        { status: 400 }
      );
    }

    const article = await updateKnowledgeArticle(ctx, id, parsed.data);
    return NextResponse.json({ article });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Artikel konnte nicht aktualisiert werden.";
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
    await deleteKnowledgeArticle(ctx, id);
    return NextResponse.json({ success: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Artikel konnte nicht gelöscht werden.";
    const status = message.includes("Berechtigung") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
