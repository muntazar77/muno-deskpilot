import { NextResponse } from "next/server";
import { getApiWorkspaceContext } from "@/lib/auth";
import { createKnowledgeArticle, listKnowledgeArticles } from "@/lib/repository";
import { knowledgeArticleSchema } from "@/lib/validations";
import { TicketCategory } from "@/types/domain";

export async function GET(request: Request) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const articles = await listKnowledgeArticles(ctx, {
    search: searchParams.get("search") || undefined,
    category: (searchParams.get("category") as TicketCategory | "Alle") || "Alle",
    status:
      (searchParams.get("status") as "Draft" | "Published" | "Alle") || "Alle",
  });

  return NextResponse.json({ articles });
}

export async function POST(request: Request) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = knowledgeArticleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Ungültige Daten für den Wissensdatenbank-Artikel.",
        },
        { status: 400 }
      );
    }

    const article = await createKnowledgeArticle(ctx, parsed.data);
    return NextResponse.json({ article }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Artikel konnte nicht erstellt werden.";
    const status = message.includes("Berechtigung") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
