"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Bot,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  FileText,
  Laptop,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  Paperclip,
  Phone,
  Send,
  ShieldAlert,
  Sparkles,
  Terminal,
  Trash2,
} from "lucide-react";
import {
  CategoryBadge,
  PriorityBadge,
  RoleBadge,
  StatusBadge,
} from "@/components/ui/badges";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { useToast } from "@/components/ui/toast-provider";
import {
  cn,
  formatFileSize,
  formatGermanDateTime,
  formatRelativeTimeDe,
} from "@/lib/utils";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketAIAnalysisResult,
  TicketCategory,
  TicketDetailBundle,
  TicketPriority,
  TicketStatus,
  UserProfile,
} from "@/types/domain";

const AI_QUICK_ACTIONS: {
  id: TicketAIAnalysisResult["actionType"];
  label: string;
  subtitle: string;
}[] = [
  {
    id: "summarize",
    label: "Problem zusammenfassen",
    subtitle: "Kernstörung & Kontext kompakt extrahieren",
  },
  {
    id: "classify",
    label: "Ticket klassifizieren",
    subtitle: "Kategorie, Priorität & Konfidenz prüfen",
  },
  {
    id: "troubleshoot",
    label: "Lösungsvorschläge",
    subtitle: "Schritt-für-Schritt-Diagnose mit Risiko-Stufen",
  },
  {
    id: "draft_reply",
    label: "Antwort entwerfen",
    subtitle: "Professionelle deutsche Antwort vorformulieren",
  },
  {
    id: "escalation",
    label: "Eskalation empfehlen",
    subtitle: "Prüfung auf 2nd/3rd-Level-Übergabe & Checkliste",
  },
];

export function TicketDetailWorkspace({
  bundle,
  agents,
  isStaff,
  canDelete,
  canUseAI,
  canSeeInternal,
}: {
  bundle: TicketDetailBundle;
  currentUser: UserProfile;
  agents: UserProfile[];
  isStaff: boolean;
  canDelete: boolean;
  canUseAI: boolean;
  canSeeInternal: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { ticket, comments, activities, attachments, relatedArticles } = bundle;

  const [activeTab, setActiveTab] = useState<
    "conversation" | "internal" | "activity"
  >("conversation");

  // Comment composer state
  const [replyText, setReplyText] = useState("");
  const [isAiDraftLoaded, setIsAiDraftLoaded] = useState(false);
  const [internalNoteText, setInternalNoteText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  // Ticket property mutation states
  const [updatingField, setUpdatingField] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(ticket.title);
  const [editDescription, setEditDescription] = useState(ticket.description);
  const [editCategory, setEditCategory] = useState<TicketCategory>(
    ticket.category
  );
  const [editDevice, setEditDevice] = useState(ticket.affected_device || "");

  // AI Assistant state
  const [aiLoading, setAiLoading] = useState(false);
  const [activeAiAction, setActiveAiAction] =
    useState<TicketAIAnalysisResult["actionType"]>("analyze");
  const [aiResult, setAiResult] = useState<TicketAIAnalysisResult | null>(null);

  const publicComments = comments.filter((c) => !c.is_internal);
  const internalNotes = comments.filter((c) => c.is_internal);

  const handleFieldUpdate = async (
    patch: Partial<{
      status: TicketStatus;
      priority: TicketPriority;
      assigned_agent_id: string | null;
      category: TicketCategory;
      title: string;
      description: string;
      affected_device: string | null;
    }>,
    successLabel: string
  ) => {
    setUpdatingField(true);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Aktualisierung fehlgeschlagen.");
      }
      toast({
        title: successLabel,
        description: `Ticket #${ticket.ticket_number} wurde aktualisiert.`,
        variant: "success",
      });
      router.refresh();
    } catch (err) {
      toast({
        title: "Fehler beim Speichern",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setUpdatingField(false);
    }
  };

  const handleSaveTicketEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleFieldUpdate(
      {
        title: editTitle,
        description: editDescription,
        category: editCategory,
        affected_device: editDevice || null,
      },
      "Ticketdetails gespeichert"
    );
    setEditModalOpen(false);
  };

  const handleSubmitComment = async (isInternal: boolean) => {
    const bodyText = isInternal ? internalNoteText.trim() : replyText.trim();
    if (bodyText.length < 2) return;

    setSendingComment(true);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: bodyText,
          is_internal: isInternal,
          is_ai_assisted: !isInternal && isAiDraftLoaded,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Nachricht konnte nicht gesendet werden.");
      }

      if (isInternal) {
        setInternalNoteText("");
        toast({
          title: "Interne Notiz gespeichert",
          description: "Nur für IT-Agents und Administratoren sichtbar.",
          variant: "info",
        });
      } else {
        setReplyText("");
        setIsAiDraftLoaded(false);
        toast({
          title: "Öffentliche Antwort gesendet",
          description: `Antwort an ${ticket.requester.full_name} wurde protokolliert.`,
          variant: "success",
        });
      }
      router.refresh();
    } catch (err) {
      toast({
        title: "Senden fehlgeschlagen",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setSendingComment(false);
    }
  };

  const handleRunAIAction = async (
    actionType: TicketAIAnalysisResult["actionType"]
  ) => {
    setActiveAiAction(actionType);
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actionType,
          ticketId: ticket.id,
          ticketContext: {
            ticket_number: ticket.ticket_number,
            title: ticket.title,
            description: ticket.description,
            category: ticket.category,
            priority: ticket.priority,
            status: ticket.status,
            requester_name: ticket.requester.full_name,
            affected_device: ticket.affected_device,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "KI-Analyse fehlgeschlagen.");
      }
      setAiResult(data.analysis);
    } catch (err) {
      toast({
        title: "KI-Assistent Fehler",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleLoadDraftIntoComposer = (draft: string) => {
    setActiveTab("conversation");
    setReplyText(draft);
    setIsAiDraftLoaded(true);
    toast({
      title: "KI-Entwurf in das Antwortfeld übernommen",
      description:
        "Bitte prüfen und passen Sie den Entwurf vor dem manuellen Senden an.",
      variant: "info",
    });
  };

  const handleDeleteTicket = async () => {
    setUpdatingField(true);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Ticket konnte nicht gelöscht werden.");
      }
      toast({
        title: `Ticket #${ticket.ticket_number} gelöscht`,
        variant: "info",
      });
      router.push("/tickets");
      router.refresh();
    } catch (err) {
      toast({
        title: "Löschen fehlgeschlagen",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
      setUpdatingField(false);
    }
  };

  const handleDownloadAttachment = (fileName: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Top Bar */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            href="/tickets"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Tickets</span>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                #{ticket.ticket_number}
              </span>
              <span className="text-slate-300 dark:text-slate-700">/</span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Ticket Details
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
          >
            <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Ticket bearbeiten</span>
          </button>

          {canDelete && (
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 cursor-pointer"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Ticket löschen</span>
            </button>
          )}
        </div>
      </div>

      {/* 3-Column Enterprise Service Desk Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT COLUMN: Metadata, SLA, Requester & Quick Actions (3 cols) */}
        <aside className="space-y-5 xl:col-span-3">
          {/* Status, Priority, Category & Agent Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <label
                htmlFor="detail-status-select"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Status
              </label>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <StatusBadge status={ticket.status} />
                {isStaff && (
                  <select
                    id="detail-status-select"
                    disabled={updatingField}
                    value={ticket.status}
                    onChange={(e) =>
                      handleFieldUpdate(
                        { status: e.target.value as TicketStatus },
                        `Status auf „${e.target.value}“ geändert`
                      )
                    }
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    {TICKET_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <label
                htmlFor="detail-priority-select"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Priorität
              </label>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <PriorityBadge priority={ticket.priority} />
                {isStaff && (
                  <select
                    id="detail-priority-select"
                    disabled={updatingField}
                    value={ticket.priority}
                    onChange={(e) =>
                      handleFieldUpdate(
                        { priority: e.target.value as TicketPriority },
                        `Priorität auf „${e.target.value}“ geändert`
                      )
                    }
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    {TICKET_PRIORITIES.map((pr) => (
                      <option key={pr} value={pr}>
                        {pr}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Kategorie
              </span>
              <div className="mt-1.5">
                <CategoryBadge category={ticket.category} />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <label
                htmlFor="detail-agent-select"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Zugewiesen an
              </label>
              {isStaff ? (
                <select
                  id="detail-agent-select"
                  disabled={updatingField}
                  value={ticket.assigned_agent_id || ""}
                  onChange={(e) =>
                    handleFieldUpdate(
                      { assigned_agent_id: e.target.value || null },
                      "Ticket-Zuweisung aktualisiert"
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <option value="">Nicht zugewiesen</option>
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.full_name} ({ag.department})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="mt-1.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                  {ticket.assigned_agent
                    ? ticket.assigned_agent.full_name
                    : "Wird einem IT-Agenten zugewiesen"}
                </p>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3.5 text-xs space-y-2 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">
                  Erstellt am:
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {formatGermanDateTime(ticket.created_at)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">
                  Aktualisiert:
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {formatGermanDateTime(ticket.updated_at)}
                </span>
              </div>
              {ticket.sla_due_at && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    SLA-Zieldatum:
                  </span>
                  <span className="font-medium text-blue-700 dark:text-blue-400">
                    {formatGermanDateTime(ticket.sla_due_at)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Requester Details Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Anfragender Mitarbeiter
            </h2>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600/10 text-xs font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                {ticket.requester.avatar_initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {ticket.requester.full_name}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {ticket.requester.job_title} · {ticket.requester.department}
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <Mail aria-hidden="true" className="h-3.5 w-3.5 text-slate-400" />
                <span className="truncate">{ticket.requester.email}</span>
              </div>
              {ticket.requester.phone && (
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <Phone
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-slate-400"
                  />
                  <span>{ticket.requester.phone}</span>
                </div>
              )}
              {ticket.affected_device && (
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <Laptop
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-slate-400"
                  />
                  <span className="font-mono text-[11px]">
                    {ticket.affected_device}
                  </span>
                </div>
              )}
            </dl>
          </div>

          {/* Matching Knowledge Base Articles */}
          {relatedArticles.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <BookOpen
                  aria-hidden="true"
                  className="h-4 w-4 text-blue-600 dark:text-blue-400"
                />
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Passende Wissensdatenbank-Artikel
                </h2>
              </div>
              <ul className="mt-3 space-y-2">
                {relatedArticles.map((art) => (
                  <li key={art.id}>
                    <Link
                      href={`/knowledge-base/${art.slug}`}
                      className="block rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs transition hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {art.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {art.excerpt}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        {/* CENTER COLUMN: Subject, Description, Attachments & Tabbed Conversation (5 cols) */}
        <section
          className={cn(
            "space-y-5",
            canUseAI ? "xl:col-span-5" : "xl:col-span-9"
          )}
        >
          {/* Main Problem Statement & Attachments Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {ticket.title}
            </h1>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {ticket.description}
            </p>

            {/* Attachments Section */}
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <Paperclip aria-hidden="true" className="h-3.5 w-3.5" />
                  Anhänge ({attachments.length})
                </span>
              </div>

              {attachments.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400">
                  Keine Dateianhänge zu diesem Ticket hinterlegt.
                </p>
              ) : (
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/70"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                            {att.file_name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatFileSize(att.file_size_bytes)} ·{" "}
                            {att.uploader_name}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadAttachment(
                            att.file_name,
                            `Muno DeskPilot Diagnose-Anhang\nTicket: #${ticket.ticket_number}\nDatei: ${att.file_name}\nHochgeladen von: ${att.uploader_name}\nZeitstempel: ${att.created_at}`
                          )
                        }
                        aria-label={`Anhang ${att.file_name} herunterladen`}
                        title="Herunterladen"
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Download aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Conversation, Internal Notes & Activity Tabs */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex border-b border-slate-200 px-5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab("conversation")}
                className={cn(
                  "flex items-center gap-2 border-b-2 px-3 py-3.5 text-xs font-semibold transition cursor-pointer",
                  activeTab === "conversation"
                    ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                )}
              >
                <MessageSquare aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Konversation ({publicComments.length})</span>
              </button>

              {canSeeInternal && (
                <button
                  type="button"
                  onClick={() => setActiveTab("internal")}
                  className={cn(
                    "flex items-center gap-2 border-b-2 px-3 py-3.5 text-xs font-semibold transition cursor-pointer",
                    activeTab === "internal"
                      ? "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-300"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  )}
                >
                  <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Interne Notizen ({internalNotes.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab("activity")}
                className={cn(
                  "flex items-center gap-2 border-b-2 px-3 py-3.5 text-xs font-semibold transition cursor-pointer",
                  activeTab === "activity"
                    ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                )}
              >
                <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Aktivitätsverlauf ({activities.length})</span>
              </button>
            </div>

            {/* TAB 1: Public Conversation */}
            {activeTab === "conversation" && (
              <div className="p-5 space-y-5">
                <div className="space-y-4">
                  {publicComments.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      Noch keine öffentlichen Antworten vorhanden.
                    </p>
                  ) : (
                    publicComments.map((comment) => {
                      const isAgentAuthor =
                        comment.author.role === "agent" ||
                        comment.author.role === "admin";
                      return (
                        <article
                          key={comment.id}
                          className={cn(
                            "rounded-xl border p-4 text-xs",
                            isAgentAuthor
                              ? "border-blue-200/80 bg-blue-50/35 dark:border-blue-900/50 dark:bg-blue-950/20"
                              : "border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/50"
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white dark:bg-blue-600">
                                {comment.author.avatar_initials}
                              </span>
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {comment.author.full_name}
                              </span>
                              <RoleBadge role={comment.author.role} />
                              {comment.is_ai_assisted && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                                  <Sparkles
                                    aria-hidden="true"
                                    className="h-2.5 w-2.5"
                                  />
                                  KI-unterstützt & geprüft
                                </span>
                              )}
                            </div>
                            <time
                              dateTime={comment.created_at}
                              className="text-[11px] text-slate-400"
                            >
                              {formatGermanDateTime(comment.created_at)}
                            </time>
                          </div>

                          <p className="mt-2.5 whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-200">
                            {comment.body}
                          </p>
                        </article>
                      );
                    })
                  )}
                </div>

                {/* Public Reply Composer */}
                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                  {isAiDraftLoaded && (
                    <div className="mb-2.5 flex items-center justify-between rounded-lg border border-violet-200 bg-violet-50/80 px-3 py-2 text-xs text-violet-800 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200">
                      <div className="flex items-center gap-2">
                        <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                        <span className="font-medium">
                          KI-generierter Entwurf geladen — Bitte vor dem Senden
                          prüfen und bei Bedarf anpassen.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAiDraftLoaded(false)}
                        className="text-[11px] font-semibold underline"
                      >
                        Hinweis ausblenden
                      </button>
                    </div>
                  )}

                  <label htmlFor="public-reply-input" className="sr-only">
                    Öffentlicher Kommentar hinzufügen
                  </label>
                  <textarea
                    id="public-reply-input"
                    rows={4}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Öffentliche Antwort an ${ticket.requester.full_name} verfassen...`}
                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      Sichtbar für Anfragenden und IT-Support
                    </span>
                    <button
                      type="button"
                      disabled={sendingComment || replyText.trim().length < 2}
                      onClick={() => handleSubmitComment(false)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                    >
                      {sendingComment ? (
                        <Loader2
                          aria-hidden="true"
                          className="h-3.5 w-3.5 animate-spin"
                        />
                      ) : (
                        <Send aria-hidden="true" className="h-3.5 w-3.5" />
                      )}
                      <span>Antwort senden</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Private Internal Notes (Strictly Staff Only) */}
            {activeTab === "internal" && canSeeInternal && (
              <div className="p-5 space-y-5">
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                  <span className="font-semibold">Vertraulicher Bereich:</span>{" "}
                  Interne technische Notizen sind für Mitarbeiter (Rolle:
                  Mitarbeiter) niemals sichtbar.
                </div>

                <div className="space-y-3">
                  {internalNotes.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      Noch keine internen technischen Notizen hinterlegt.
                    </p>
                  ) : (
                    internalNotes.map((note) => (
                      <article
                        key={note.id}
                        className="rounded-xl border border-amber-200/90 bg-amber-50/35 p-4 text-xs dark:border-amber-900/50 dark:bg-amber-950/20"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Lock
                              aria-hidden="true"
                              className="h-3.5 w-3.5 text-amber-600"
                            />
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {note.author.full_name}
                            </span>
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                              Interne IT-Notiz
                            </span>
                          </div>
                          <time className="text-[11px] text-slate-400">
                            {formatGermanDateTime(note.created_at)}
                          </time>
                        </div>
                        <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-800 dark:text-slate-200">
                          {note.body}
                        </p>
                      </article>
                    ))
                  )}
                </div>

                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                  <label htmlFor="internal-note-input" className="sr-only">
                    Interne technische Notiz hinzufügen
                  </label>
                  <textarea
                    id="internal-note-input"
                    rows={3}
                    value={internalNoteText}
                    onChange={(e) => setInternalNoteText(e.target.value)}
                    placeholder="Interne Diagnose, LAPS-Hinweis, Switch-Port oder Übergabenotiz für Kollegen..."
                    className="w-full rounded-lg border border-amber-300 bg-amber-50/20 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none dark:border-amber-800 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <div className="mt-2.5 flex justify-end">
                    <button
                      type="button"
                      disabled={
                        sendingComment || internalNoteText.trim().length < 2
                      }
                      onClick={() => handleSubmitComment(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                    >
                      <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>Interne Notiz speichern</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Activity Audit Timeline */}
            {activeTab === "activity" && (
              <div className="p-5">
                <ol className="space-y-4">
                  {activities.map((act) => (
                    <li
                      key={act.id}
                      className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 last:border-0 dark:border-slate-800"
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 shrink-0"
                        />
                        <div className="text-xs">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {act.summary}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Durchgeführt von:{" "}
                            {act.actor ? act.actor.full_name : "System"}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {formatRelativeTimeDe(act.created_at)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Contextual AI Support Assistant Panel (4 cols) */}
        {canUseAI && (
          <aside className="space-y-5 xl:col-span-4">
            <div className="rounded-xl border border-violet-200/90 bg-white p-5 shadow-xs dark:border-violet-900/60 dark:bg-slate-900">
              {/* AI Panel Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-white">
                    <Sparkles aria-hidden="true" className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      AI Assistant
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Kontextsensitive 1st/2nd-Level-Diagnose
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                  Gemini AI
                </span>
              </div>

              {/* Primary CTA: Analyze Ticket */}
              <div className="mt-4 rounded-xl bg-violet-50/70 p-3.5 dark:bg-violet-950/30">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Ticket analysieren
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                  Lassen Sie die KI dieses Ticket vollständig auswerten,
                  Ursachen eingrenzen und Lösungsschritte generieren.
                </p>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleRunAIAction("analyze")}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-violet-700 disabled:opacity-60 cursor-pointer"
                >
                  {aiLoading && activeAiAction === "analyze" ? (
                    <Loader2
                      aria-hidden="true"
                      className="h-3.5 w-3.5 animate-spin"
                    />
                  ) : (
                    <Bot aria-hidden="true" className="h-4 w-4" />
                  )}
                  <span>Analyse starten</span>
                </button>
              </div>

              {/* 5 Specific Quick Actions */}
              <div className="mt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Schnellaktionen
                </p>
                <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {AI_QUICK_ACTIONS.map((action) => (
                    <button
                      key={action.id}
                      type="button"
                      disabled={aiLoading}
                      onClick={() => handleRunAIAction(action.id)}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition hover:bg-violet-50/50 disabled:opacity-50 dark:hover:bg-slate-800/70 cursor-pointer"
                    >
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {action.label}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {action.subtitle}
                        </p>
                      </div>
                      <ChevronRight
                        aria-hidden="true"
                        className="h-4 w-4 text-slate-400"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Loading Skeleton */}
              {aiLoading && (
                <div className="mt-5 space-y-3 rounded-xl border border-violet-200/70 bg-violet-50/30 p-4 dark:border-violet-900/50 dark:bg-violet-950/20">
                  <div className="flex items-center gap-2 text-xs font-semibold text-violet-700 dark:text-violet-300">
                    <Loader2
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin"
                    />
                    <span>
                      KI-Assistent wertet Ticket & Wissensdatenbank aus...
                    </span>
                  </div>
                  <div className="h-3 w-4/5 animate-pulse rounded bg-violet-200/60 dark:bg-violet-900/50" />
                  <div className="h-3 w-2/3 animate-pulse rounded bg-violet-200/60 dark:bg-violet-900/50" />
                </div>
              )}

              {/* Structured AI Result Display (Visually distinct from ordinary comments) */}
              {aiResult && !aiLoading && (
                <div className="mt-5 space-y-4 border-t border-violet-200/80 pt-4 text-xs dark:border-violet-900/60">
                  {/* Source Transparency Banner */}
                  <div className="flex items-center justify-between rounded-lg bg-violet-100/80 px-3 py-1.5 text-[11px] font-medium text-violet-900 dark:bg-violet-950/80 dark:text-violet-200">
                    <span>
                      Quelle:{" "}
                      <strong>
                        {aiResult.sourceMode === "live_gemini"
                          ? `Live Gemini API (${aiResult.modelUsed})`
                          : "Demo-Diagnose-Engine (Kein API-Key)"}
                      </strong>
                    </span>
                    <span>
                      {Math.round(aiResult.classificationConfidence * 100)}%
                      Konfidenz
                    </span>
                  </div>

                  {/* Safety Notice if present */}
                  {aiResult.safetyNotice && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                      <ShieldAlert
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                      />
                      <p className="text-[11px] leading-relaxed">
                        {aiResult.safetyNotice}
                      </p>
                    </div>
                  )}

                  {/* 1. Problem Summary */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      Problemzusammenfassung
                    </h3>
                    <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                      {aiResult.problemSummary}
                    </p>
                  </div>

                  {/* 2. Classification Recommendation */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        Empfohlene Klassifizierung
                      </h3>
                      {isStaff &&
                        (aiResult.suggestedCategory !== ticket.category ||
                          aiResult.suggestedPriority !== ticket.priority) && (
                          <button
                            type="button"
                            onClick={() =>
                              handleFieldUpdate(
                                {
                                  category: aiResult.suggestedCategory,
                                  priority: aiResult.suggestedPriority,
                                },
                                "KI-Klassifizierung übernommen"
                              )
                            }
                            className="text-[11px] font-semibold text-violet-700 hover:underline dark:text-violet-300 cursor-pointer"
                          >
                            Übernehmen
                          </button>
                        )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <CategoryBadge category={aiResult.suggestedCategory} />
                      <PriorityBadge priority={aiResult.suggestedPriority} />
                    </div>
                  </div>

                  {/* 3. Root Causes & Missing Info */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        Wahrscheinliche Ursachen
                      </h3>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-300">
                        {aiResult.rootCauses.map((cause, i) => (
                          <li key={i}>{cause}</li>
                        ))}
                      </ul>
                    </div>
                    {aiResult.missingInformation.length > 0 && (
                      <div className="border-t border-slate-200 pt-2 dark:border-slate-700">
                        <h4 className="font-semibold text-slate-900 dark:text-white">
                          Offene Rückfragen an den Benutzer
                        </h4>
                        <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                          {aiResult.missingInformation.map((info, i) => (
                            <li key={i}>{info}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* 4. Numbered Troubleshooting Steps with Risk Indicators */}
                  <div className="space-y-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      Strukturierte Lösungsschritte
                    </h3>
                    {aiResult.troubleshootingSteps.map((step) => (
                      <div
                        key={step.stepNumber}
                        className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-800/60"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {step.stepNumber}. {step.title}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold",
                              step.riskLevel === "Niedrig"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : step.riskLevel === "Mittel"
                                  ? "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                  : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            )}
                          >
                            Risiko: {step.riskLevel}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600 dark:text-slate-300">
                          {step.instruction}
                        </p>
                        {step.technicalCommandOrPath && (
                          <div className="mt-2 flex items-center gap-1.5 rounded bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-slate-100">
                            <Terminal
                              aria-hidden="true"
                              className="h-3 w-3 shrink-0 text-violet-400"
                            />
                            <code className="overflow-x-auto">
                              {step.technicalCommandOrPath}
                            </code>
                          </div>
                        )}
                        {step.verificationNote && (
                          <p className="mt-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                            Prüfhinweis: {step.verificationNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* 5. Escalation Recommendation */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        Eskalationsprüfung
                      </h3>
                      <span
                        className={cn(
                          "rounded px-2 py-0.5 text-[10px] font-semibold",
                          aiResult.escalationRecommendation.shouldEscalate
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        )}
                      >
                        {aiResult.escalationRecommendation.shouldEscalate
                          ? "Eskalation empfohlen"
                          : "1st Level lösbar"}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">
                      Zielteam: {aiResult.escalationRecommendation.targetTeam}
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                      {aiResult.escalationRecommendation.urgencyReason}
                    </p>
                  </div>

                  {/* 6. Grounded Knowledge Base Distinction */}
                  {aiResult.matchedKnowledgeArticles.length > 0 && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-900/50 dark:bg-blue-950/30">
                      <p className="text-[11px] font-semibold text-blue-900 dark:text-blue-200">
                        Verifizierte Wissensdatenbank-Referenzen (Interne Doku):
                      </p>
                      <ul className="mt-1.5 space-y-1">
                        {aiResult.matchedKnowledgeArticles.map((kb) => (
                          <li key={kb.id}>
                            <Link
                              href={`/knowledge-base/${kb.slug}`}
                              className="font-semibold text-blue-700 hover:underline dark:text-blue-300"
                            >
                              → {kb.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 7. AI German Reply Draft Card (Requires Human Review) */}
                  <div className="rounded-xl border border-violet-300 bg-violet-50/50 p-3.5 dark:border-violet-800 dark:bg-violet-950/30">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-violet-950 dark:text-violet-200">
                        AI Antwort Entwurf (Deutsch)
                      </span>
                      <span className="text-[10px] font-medium text-violet-700 dark:text-violet-400">
                        KI-Generiert · Bitte überprüfen
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-line rounded-lg border border-violet-200/80 bg-white p-2.5 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                      {aiResult.draftReplyGerman}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handleLoadDraftIntoComposer(aiResult.draftReplyGerman)
                      }
                      className="mt-2.5 w-full rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700 cursor-pointer"
                    >
                      Entwurf zur Prüfung in Antwortfeld übernehmen
                    </button>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Edit Ticket Modal */}
      <ModalDialog
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={`Ticket #${ticket.ticket_number} bearbeiten`}
        description="Aktualisieren Sie Betreff, Beschreibung, Fachkategorie oder betroffenes Inventargerät."
      >
        <form onSubmit={handleSaveTicketEdit} className="space-y-4">
          <div>
            <label
              htmlFor="edit-ticket-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Betreff *
            </label>
            <input
              id="edit-ticket-title"
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-ticket-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Kategorie
              </label>
              <select
                id="edit-ticket-category"
                value={editCategory}
                onChange={(e) =>
                  setEditCategory(e.target.value as TicketCategory)
                }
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
                htmlFor="edit-ticket-device"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Betroffenes Gerät
              </label>
              <input
                id="edit-ticket-device"
                type="text"
                value={editDevice}
                onChange={(e) => setEditDevice(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-ticket-desc"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Beschreibung *
            </label>
            <textarea
              id="edit-ticket-desc"
              rows={5}
              required
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={updatingField}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              Änderungen speichern
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Confirmation Modal */}
      <ModalDialog
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={`Ticket #${ticket.ticket_number} unwiderruflich löschen?`}
        description="Dieser Vorgang kann nicht rückgängig gemacht werden."
        maxWidthClass="max-w-md"
      >
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => setDeleteModalOpen(false)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Abbrechen
          </button>
          <button
            type="button"
            disabled={updatingField}
            onClick={handleDeleteTicket}
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
          >
            Endgültig löschen
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
