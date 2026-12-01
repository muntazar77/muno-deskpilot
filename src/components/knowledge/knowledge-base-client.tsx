"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Edit3,
  Eye,
  Plus,
  Search,
  Tag,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { ArticleStatusBadge, CategoryBadge } from "@/components/ui/badges";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { useToast } from "@/components/ui/toast-provider";
import {
  ArticleStatus,
  KnowledgeArticle,
  TICKET_CATEGORIES,
  TicketCategory,
} from "@/types/domain";

export function KnowledgeBaseClient({
  initialArticles,
  canManage,
}: {
  initialArticles: KnowledgeArticle[];
  canManage: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | "Alle">(
    "Alle"
  );
  const [statusFilter, setStatusFilter] = useState<ArticleStatus | "Alle">(
    "Alle"
  );

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<KnowledgeArticle | null>(
    null
  );
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<TicketCategory>("Windows");
  const [tagsInput, setTagsInput] = useState("Windows 11, Diagnose");
  const [status, setStatus] = useState<ArticleStatus>("Published");
  const [saving, setSaving] = useState(false);

  // Delete confirmation modal
  const [articleToDelete, setArticleToDelete] =
    useState<KnowledgeArticle | null>(null);

  const filteredArticles = useMemo(() => {
    return initialArticles.filter((art) => {
      if (categoryFilter !== "Alle" && art.category !== categoryFilter) {
        return false;
      }
      if (canManage && statusFilter !== "Alle" && art.status !== statusFilter) {
        return false;
      }
      if (search.trim().length > 0) {
        const q = search.trim().toLowerCase();
        const matchesText =
          art.title.toLowerCase().includes(q) ||
          art.excerpt.toLowerCase().includes(q) ||
          art.content.toLowerCase().includes(q) ||
          art.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesText) return false;
      }
      return true;
    });
  }, [initialArticles, categoryFilter, statusFilter, search, canManage]);

  const openCreateModal = () => {
    setEditingArticle(null);
    setTitle("");
    setExcerpt("");
    setContent("");
    setCategory("Windows");
    setTagsInput("Windows 11, Support, Anleitung");
    setStatus("Published");
    setModalOpen(true);
  };

  const openEditModal = (article: KnowledgeArticle) => {
    setEditingArticle(article);
    setTitle(article.title);
    setExcerpt(article.excerpt);
    setContent(article.content);
    setCategory(article.category);
    setTagsInput(article.tags.join(", "));
    setStatus(article.status);
    setModalOpen(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const endpoint = editingArticle
        ? `/api/knowledge-base/${editingArticle.id}`
        : "/api/knowledge-base";
      const method = editingArticle ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          excerpt,
          content,
          category,
          tags,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Wissensdatenbank-Artikel konnte nicht gespeichert werden."
        );
      }

      toast({
        title: editingArticle
          ? "Artikel aktualisiert"
          : "Neuer Wissensdatenbank-Artikel erstellt",
        description: `„${title}“ wurde erfolgreich gespeichert.`,
        variant: "success",
      });
      setModalOpen(false);
      router.refresh();
    } catch (err) {
      toast({
        title: "Fehler beim Speichern",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!articleToDelete) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/knowledge-base/${articleToDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Löschen fehlgeschlagen.");
      }
      toast({
        title: "Artikel gelöscht",
        description: `„${articleToDelete.title}“ wurde entfernt.`,
        variant: "info",
      });
      setArticleToDelete(null);
      router.refresh();
    } catch (err) {
      toast({
        title: "Fehler beim Löschen",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Wissensdatenbank
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Geprüfte interne Lösungswege, Standardprozeduren (SOPs) und
            Selbsthilfe-Anleitungen. Dient zugleich als Wissensbasis für den
            KI-Support-Assistenten.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            <span>Artikel erstellen</span>
          </button>
        )}
      </div>

      {/* Search & Category Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Wissensdatenbank durchsuchen"
              placeholder="Nach Titel, Stichwort, Befehl oder Fehlercode suchen (z. B. WLAN, OST, Spooler, DNS, DHCP)..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Nach Kategorie filtern"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as TicketCategory | "Alle")
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="Alle">Kategorie: Alle Fachbereiche</option>
              {TICKET_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {canManage && (
            <div className="md:col-span-3">
              <select
                aria-label="Nach Veröffentlichungsstatus filtern"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as ArticleStatus | "Alle")
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="Alle">Status: Veröffentlicht & Entwürfe</option>
                <option value="Published">Veröffentlicht (Published)</option>
                <option value="Draft">Entwurf (Draft)</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Articles Grid */}
      {filteredArticles.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <BookOpen
            aria-hidden="true"
            className="mx-auto h-8 w-8 text-slate-400"
          />
          <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            Keine Artikel gefunden
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Für Ihre aktuelle Suche wurden keine Wissensdatenbank-Einträge
            gefunden.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredArticles.map((article) => (
            <article
              key={article.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <CategoryBadge category={article.category} />
                  <ArticleStatusBadge status={article.status} />
                </div>

                <Link
                  href={`/knowledge-base/${article.slug}`}
                  className="mt-3 block text-base font-bold tracking-tight text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                >
                  {article.title}
                </Link>

                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {article.excerpt}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {article.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <Tag aria-hidden="true" className="h-2.5 w-2.5" />
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <div className="flex items-center gap-3">
                  <span>{article.author_name}</span>
                  <span className="inline-flex items-center gap-1">
                    <Eye aria-hidden="true" className="h-3 w-3" />
                    {article.view_count}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp aria-hidden="true" className="h-3 w-3" />
                    {article.helpful_count}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <Link
                    href={`/knowledge-base/${article.slug}`}
                    className="rounded px-2 py-1 font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800"
                  >
                    Lesen →
                  </Link>
                  {canManage && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(article)}
                        aria-label={`Artikel ${article.title} bearbeiten`}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setArticleToDelete(article)}
                        aria-label={`Artikel ${article.title} löschen`}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 cursor-pointer"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Article Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingArticle
            ? "Wissensdatenbank-Artikel bearbeiten"
            : "Neuen Wissensdatenbank-Artikel verfassen"
        }
        description="Dokumentieren Sie geprüfte Fehlerbehebungsschritte für das IT-Team und die KI-Kontextsuche."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveArticle} className="space-y-4">
          <div>
            <label
              htmlFor="kb-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Artikeltitel *
            </label>
            <input
              id="kb-title"
              type="text"
              required
              minLength={5}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z. B. Windows 11: BitLocker-Recovery nach BIOS-Update"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="kb-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Fachkategorie *
              </label>
              <select
                id="kb-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {TICKET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="kb-status"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Status *
              </label>
              <select
                id="kb-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ArticleStatus)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Published">Veröffentlicht (Published)</option>
                <option value="Draft">Entwurf (Draft — Nur intern)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="kb-tags"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Schlagwörter / Tags (kommagetrennt)
            </label>
            <input
              id="kb-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Windows 11, WLAN, DHCP, 802.1X"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="kb-excerpt"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Kurzbeschreibung (Excerpt) *
            </label>
            <input
              id="kb-excerpt"
              type="text"
              required
              minLength={10}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Kurze Zusammenfassung für die Artikelvorschau..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="kb-content"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Vollständige Anleitung (Markdown unterstützt) *
            </label>
            <textarea
              id="kb-content"
              rows={7}
              required
              minLength={30}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="## Symptome&#10;1. Erster Prüfschritt..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Wird gespeichert..." : "Artikel speichern"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Article Confirmation Modal */}
      <ModalDialog
        open={Boolean(articleToDelete)}
        onClose={() => setArticleToDelete(null)}
        title={
          articleToDelete
            ? `Artikel „${articleToDelete.title}“ löschen?`
            : "Artikel löschen?"
        }
        description="Der Artikel steht danach weder Mitarbeitern noch dem KI-Support-Assistenten mehr als Referenz zur Verfügung."
        maxWidthClass="max-w-md"
      >
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => setArticleToDelete(null)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Abbrechen
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleConfirmDelete}
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
          >
            Endgültig löschen
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
