import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Eye,
  Tag,
  ThumbsUp,
  User,
} from "lucide-react";
import { ArticleStatusBadge, CategoryBadge } from "@/components/ui/badges";
import { requireWorkspaceContext } from "@/lib/auth";
import { getKnowledgeArticle } from "@/lib/repository";
import { formatGermanDateTime } from "@/lib/utils";

export default async function KnowledgeArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const ctx = await requireWorkspaceContext();
  const { slug } = await params;

  const article = await getKnowledgeArticle(ctx, slug);

  if (!article) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center shadow-[var(--md-shadow-xs)]">
        <BookOpen
          aria-hidden="true"
          className="mx-auto h-10 w-10 text-slate-400"
        />
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          Artikel nicht gefunden
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Der gesuchte Artikel existiert nicht oder befindet sich im
          Entwurfsstatus.
        </p>
        <div className="mt-6">
          <Link
            href="/knowledge-base"
            className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Zurück zur Wissensdatenbank
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/knowledge-base"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Zurück zur Wissensdatenbank</span>
        </Link>
      </div>

      <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-[var(--md-shadow-xs)] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
          <div className="flex items-center gap-2">
            <CategoryBadge category={article.category} />
            <ArticleStatusBadge status={article.status} />
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <User aria-hidden="true" className="h-3.5 w-3.5" />
              {article.author_name}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
              {formatGermanDateTime(article.updated_at)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye aria-hidden="true" className="h-3.5 w-3.5" />
              {article.view_count} Aufrufe
            </span>
            <span className="inline-flex items-center gap-1">
              <ThumbsUp aria-hidden="true" className="h-3.5 w-3.5" />
              {article.helpful_count} Hilfreich
            </span>
          </div>
        </div>

        <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">
          {article.title}
        </h1>
        <p className="mt-2 rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-xs font-medium leading-relaxed text-blue-950">
          {article.excerpt}
        </p>

        <div className="mt-6 whitespace-pre-line font-sans text-sm leading-relaxed text-slate-800">
          {article.content}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-5">
          <span className="text-xs font-semibold text-slate-500">Tags:</span>
          {article.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              <Tag aria-hidden="true" className="h-3 w-3" />
              {tag}
            </span>
          ))}
        </div>
      </article>
    </div>
  );
}
