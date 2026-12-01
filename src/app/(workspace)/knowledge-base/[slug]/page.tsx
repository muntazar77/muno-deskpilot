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
import { requireAuth } from "@/lib/auth";
import { getKnowledgeArticle } from "@/lib/repository";
import { formatGermanDateTime } from "@/lib/utils";

export default async function KnowledgeArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await requireAuth();
  const { slug } = await params;

  const article = await getKnowledgeArticle(user, slug);

  if (!article) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <BookOpen
          aria-hidden="true"
          className="mx-auto h-10 w-10 text-slate-400"
        />
        <h1 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Artikel nicht gefunden
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          Der gesuchte Wissensdatenbank-Artikel existiert nicht oder befindet
          sich im internen Entwurfsstatus.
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
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Zurück zur Wissensdatenbank</span>
        </Link>
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CategoryBadge category={article.category} />
            <ArticleStatusBadge status={article.status} />
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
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

        <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {article.title}
        </h1>
        <p className="mt-2 rounded-xl border border-blue-200/80 bg-blue-50/50 p-4 text-xs font-medium leading-relaxed text-blue-950 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
          {article.excerpt}
        </p>

        <div className="mt-6 whitespace-pre-line font-sans text-sm leading-relaxed text-slate-800 dark:text-slate-200">
          {article.content}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-5 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-500">Tags:</span>
          {article.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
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
