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
import { EmptyState } from "@/components/ui/empty-state";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { useToast } from "@/components/ui/toast-provider";
import {
  ArticleStatus,
  KnowledgeArticle,
  TICKET_CATEGORIES,
  TicketCategory,
} from "@/types/domain";

const STARTER_KB_TEMPLATES: {
  label: string;
  title: string;
  category: TicketCategory;
  tags: string;
  excerpt: string;
  content: string;
}[] = [
  {
    label: "Windows 11: WLAN-Verbindung prüfen",
    title: "Windows 11: WLAN-Verbindung prüfen",
    category: "Netzwerk",
    tags: "Windows 11, WLAN, 802.1X, DHCP",
    excerpt:
      "Checkliste zur Diagnose von WLAN-Verbindungsabbrüchen und fehlender IP-Adresse unter Windows 11.",
    content:
      "## Schritt-für-Schritt-Diagnose\n1. Flugmodus und Wi-Fi-Adapter unter `ncpa.cpl` prüfen.\n2. `ipconfig /all` in `cmd.exe` ausführen und prüfen, ob eine APIPA-Adresse (`169.254.x.x`) vorliegt.\n3. Gruppenrichtlinien und Computerzertifikat mit `gpupdate /force` erneuern.\n4. Netzwerk-Lease testen: `ipconfig /release && ipconfig /renew`.",
  },
  {
    label: "Outlook: Anmeldung funktioniert nicht",
    title: "Outlook: Anmeldung funktioniert nicht & Profil reparieren",
    category: "Microsoft 365",
    tags: "Outlook, OST, Microsoft 365, Abgesicherter Modus",
    excerpt:
      "Behebung von Startfehlern, beschädigten OST-Dateien und Anmeldeschleifen in Microsoft Outlook.",
    content:
      "## Lösungsweg\n1. Abgesicherten Start prüfen: `outlook.exe /safe` über `Win + R`.\n2. Navigationsbereich zurücksetzen: `outlook.exe /resetnavpane`.\n3. Outlook vollständig schließen und `.ost`-Datei in `%localappdata%\\Microsoft\\Outlook` in `.ost.bak` umbenennen.",
  },
  {
    label: "Drucker: Druckauftrag bleibt in Warteschlange",
    title: "Drucker: Druckauftrag bleibt in Warteschlange",
    category: "Drucker",
    tags: "Drucker, Spooler, Warteschlange, SNMP",
    excerpt:
      "Bereinigung des Windows-Druckerspoolers und Prüfung der TCP/IP-Anschlusskonfiguration.",
    content:
      "## Diagnose\n1. Drucker-IP per `ping <IP>` prüfen.\n2. Druckerspooler mit Admin-Rechten neu starten (`net stop spooler` / `net start spooler`).\n3. In den Anschlusseigenschaften bei Bedarf „SNMP-Status aktiviert“ deaktivieren.",
  },
  {
    label: "Benutzerkonto: Passwort zurücksetzen",
    title: "Benutzerkonto: Passwort zurücksetzen & MFA prüfen",
    category: "Benutzerkonto",
    tags: "Active Directory, Passwort, MFA, Sicherheit",
    excerpt:
      "Verbindliche Identitätsprüfung vor dem Zurücksetzen von Kennwörtern oder MFA-Methoden.",
    content:
      "## Sicherheitsrichtlinie\nVor jeder Kennwortänderung oder MFA-Zurücksetzung ist die Identität über einen bestätigten Zweitkanal (z. B. Videoanruf oder Rückruf) zu verifizieren.\n\n1. Konto in Active Directory entsperren.\n2. Einmalpasswort mit Pflicht zur Änderung bei nächster Anmeldung setzen.",
  },
  {
    label: "DNS: Grundlagen der Namensauflösung",
    title: "DNS: Grundlagen der Namensauflösung",
    category: "Netzwerk",
    tags: "DNS, nslookup, Active Directory, VPN",
    excerpt:
      "Diagnose von Hostnamen-Auflösungsfehlern im internen Netz und über VPN.",
    content:
      "## Diagnosebefehle\n- `ipconfig /all` (Eingetragene DNS-Server prüfen)\n- `nslookup <hostname>`\n- `Resolve-DnsName -Name <fqdn> -Type A`\n- `ipconfig /flushdns`",
  },
  {
    label: "DHCP: IP-Adresse wird nicht bezogen",
    title: "DHCP: IP-Adresse wird nicht bezogen",
    category: "Netzwerk",
    tags: "DHCP, APIPA, 169.254, Switch",
    excerpt:
      "Fehlerbehebung bei APIPA-Adressen (169.254.x.x) und fehlender DHCP-Lease-Zuweisung.",
    content:
      "## Prüfschritte\n1. Einzelplatz oder gesamter Büroabschnitt betroffen?\n2. Patchkabel / Dockingstation prüfen und `ipconfig /release && ipconfig /renew` ausführen.\n3. Bei Flächenstörung DHCP-Scope und Switch-VLAN prüfen.",
  },
];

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
    setTagsInput("Windows 11, Support");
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

  const applyTemplate = (templateTitle: string) => {
    const tpl = STARTER_KB_TEMPLATES.find((t) => t.label === templateTitle);
    if (!tpl) return;
    setTitle(tpl.title);
    setCategory(tpl.category);
    setTagsInput(tpl.tags);
    setExcerpt(tpl.excerpt);
    setContent(tpl.content);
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
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(
          data.error ||
            "Wissensdatenbank-Artikel konnte nicht gespeichert werden."
        );
      }

      toast({
        title: editingArticle
          ? "Artikel aktualisiert"
          : "Wissensdatenbank-Artikel erstellt",
        description: `„${title}“ wurde gespeichert.`,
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
        const d = (await res.json().catch(() => ({}))) as { error?: string };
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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Wissensdatenbank
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Interne IT-Anleitungen und Standardprozeduren. Veröffentlichte
            Artikel werden automatisch als Kontext für die KI-Diagnose genutzt.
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

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--md-shadow-xs)]">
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
              placeholder="Nach Titel, Stichwort, Befehl oder Fehlercode suchen..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Nach Kategorie filtern"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as TicketCategory | "Alle")
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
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
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
              >
                <option value="Alle">Status: Alle</option>
                <option value="Published">Veröffentlicht</option>
                <option value="Draft">Entwurf</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {filteredArticles.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Keine Wissensdatenbank-Artikel gefunden"
          description={
            canManage
              ? "Erstellen Sie Ihren ersten internen Leitfaden (z. B. über eine unserer IT-Vorlagen), um Wissen zu dokumentieren."
              : "In diesem Arbeitsbereich wurden noch keine passenden Artikel veröffentlicht."
          }
          action={
            canManage ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
                <span>Ersten Artikel erstellen</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredArticles.map((article) => (
            <article
              key={article.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-[var(--md-shadow-xs)] transition hover:border-blue-300"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <CategoryBadge category={article.category} />
                  <ArticleStatusBadge status={article.status} />
                </div>

                <Link
                  href={`/knowledge-base/${article.slug}`}
                  className="mt-3 block text-base font-bold tracking-tight text-slate-900 hover:text-blue-600"
                >
                  {article.title}
                </Link>

                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                  {article.excerpt}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {article.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                    >
                      <Tag aria-hidden="true" className="h-2.5 w-2.5" />
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-[11px] text-slate-500">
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
                    className="rounded px-2 py-1 font-semibold text-blue-600 hover:bg-blue-50"
                  >
                    Lesen →
                  </Link>
                  {canManage && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(article)}
                        aria-label={`Artikel ${article.title} bearbeiten`}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      >
                        <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setArticleToDelete(article)}
                        aria-label={`Artikel ${article.title} löschen`}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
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

      {/* Create / Edit Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingArticle
            ? "Wissensdatenbank-Artikel bearbeiten"
            : "Neuen Wissensdatenbank-Artikel verfassen"
        }
        description="Dokumentieren Sie geprüfte Lösungswege für Ihr Team und die KI-Kontextsuche."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveArticle} className="space-y-4">
          {!editingArticle && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3">
              <label
                htmlFor="kb-template-select"
                className="block text-[11px] font-semibold text-blue-900"
              >
                Optional: Deutsche IT-Vorlage übernehmen
              </label>
              <select
                id="kb-template-select"
                defaultValue=""
                onChange={(e) => applyTemplate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="">Vorlage auswählen...</option>
                {STARTER_KB_TEMPLATES.map((tpl) => (
                  <option key={tpl.label} value={tpl.label}>
                    {tpl.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="kb-title"
              className="block text-xs font-semibold text-slate-700"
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
              placeholder="z. B. Windows 11: WLAN-Verbindung prüfen"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="kb-category"
                className="block text-xs font-semibold text-slate-700"
              >
                Kategorie *
              </label>
              <select
                id="kb-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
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
                className="block text-xs font-semibold text-slate-700"
              >
                Status *
              </label>
              <select
                id="kb-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ArticleStatus)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="Published">Veröffentlicht (Published)</option>
                <option value="Draft">Entwurf (Draft — Nur intern)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="kb-tags"
              className="block text-xs font-semibold text-slate-700"
            >
              Schlagwörter (kommagetrennt)
            </label>
            <input
              id="kb-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="kb-excerpt"
              className="block text-xs font-semibold text-slate-700"
            >
              Kurzbeschreibung *
            </label>
            <input
              id="kb-excerpt"
              type="text"
              required
              minLength={10}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="kb-content"
              className="block text-xs font-semibold text-slate-700"
            >
              Anleitung / Inhalt *
            </label>
            <textarea
              id="kb-content"
              rows={7}
              required
              minLength={30}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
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

      {/* Delete Confirmation */}
      <ModalDialog
        open={Boolean(articleToDelete)}
        onClose={() => setArticleToDelete(null)}
        title={
          articleToDelete
            ? `Artikel „${articleToDelete.title}“ löschen?`
            : "Artikel löschen?"
        }
        description="Der Artikel steht anschließend nicht mehr zur Verfügung."
        maxWidthClass="max-w-md"
      >
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => setArticleToDelete(null)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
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
