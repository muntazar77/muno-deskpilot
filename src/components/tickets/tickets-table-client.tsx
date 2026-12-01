"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  MessageSquare,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import {
  CategoryBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui/badges";
import { CreateTicketDialog } from "@/components/ui/create-ticket-dialog";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { useToast } from "@/components/ui/toast-provider";
import { formatGermanDateTime, formatRelativeTimeDe } from "@/lib/utils";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TicketWithRelations,
  UserProfile,
} from "@/types/domain";

const PRIORITY_RANK: Record<TicketPriority, number> = {
  Kritisch: 4,
  Hoch: 3,
  Mittel: 2,
  Niedrig: 1,
};

const STATUS_RANK: Record<TicketStatus, number> = {
  Eskaliert: 6,
  Neu: 5,
  "In Bearbeitung": 4,
  "Wartet auf Benutzer": 3,
  Gelöst: 2,
  Geschlossen: 1,
};

const collator = new Intl.Collator("de", { numeric: true, sensitivity: "base" });

export function TicketsTableClient({
  initialTickets,
  agents,
  isStaff,
  canDelete,
  initialSearch = "",
}: {
  initialTickets: TicketWithRelations[];
  agents: UserProfile[];
  isStaff: boolean;
  canDelete: boolean;
  initialSearch?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [search, setSearch] = useState(
    searchParams.get("search") ?? initialSearch
  );
  const [statusFilter, setStatusFilter] = useState<TicketStatus | "Alle">("Alle");
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | "Alle">(
    "Alle"
  );
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | "Alle">(
    "Alle"
  );
  const [agentFilter, setAgentFilter] = useState<string>("Alle");

  const [sortColumn, setSortColumn] = useState<
    "ticket_number" | "title" | "status" | "priority" | "created_at"
  >("created_at");
  const [sortDirection, setSortDirection] = useState<
    "ascending" | "descending"
  >("descending");
  const [sortAnnouncement, setSortAnnouncement] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [ticketToDelete, setTicketToDelete] =
    useState<TicketWithRelations | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleSort = (
    col: "ticket_number" | "title" | "status" | "priority" | "created_at",
    label: string
  ) => {
    let nextDir: "ascending" | "descending" = "ascending";
    if (sortColumn === col) {
      nextDir = sortDirection === "ascending" ? "descending" : "ascending";
    }
    setSortColumn(col);
    setSortDirection(nextDir);
    setSortAnnouncement(
      `Sortiert nach ${label}, ${
        nextDir === "ascending" ? "aufsteigend" : "absteigend"
      }`
    );
  };

  const filteredAndSorted = useMemo(() => {
    let list = [...initialTickets];

    if (statusFilter !== "Alle") {
      list = list.filter((t) => t.status === statusFilter);
    }
    if (priorityFilter !== "Alle") {
      list = list.filter((t) => t.priority === priorityFilter);
    }
    if (categoryFilter !== "Alle") {
      list = list.filter((t) => t.category === categoryFilter);
    }
    if (agentFilter !== "Alle") {
      if (agentFilter === "unassigned") {
        list = list.filter((t) => !t.assigned_agent_id);
      } else {
        list = list.filter((t) => t.assigned_agent_id === agentFilter);
      }
    }

    if (search.trim().length > 0) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.ticket_number.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.requester.full_name.toLowerCase().includes(q) ||
          t.requester.department.toLowerCase().includes(q) ||
          (t.affected_device && t.affected_device.toLowerCase().includes(q))
      );
    }

    const factor = sortDirection === "ascending" ? 1 : -1;
    list.sort((a, b) => {
      if (sortColumn === "priority") {
        return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * factor;
      }
      if (sortColumn === "status") {
        return (STATUS_RANK[a.status] - STATUS_RANK[b.status]) * factor;
      }
      if (sortColumn === "created_at") {
        return (
          (new Date(a.created_at).getTime() -
            new Date(b.created_at).getTime()) *
          factor
        );
      }
      if (sortColumn === "ticket_number") {
        return collator.compare(a.ticket_number, b.ticket_number) * factor;
      }
      return collator.compare(a.title, b.title) * factor;
    });

    return list;
  }, [
    initialTickets,
    statusFilter,
    priorityFilter,
    categoryFilter,
    agentFilter,
    search,
    sortColumn,
    sortDirection,
  ]);

  const totalCount = filteredAndSorted.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedItems = filteredAndSorted.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("Alle");
    setPriorityFilter("Alle");
    setCategoryFilter("Alle");
    setAgentFilter("Alle");
    setPage(1);
  };

  const confirmDeleteTicket = async () => {
    if (!ticketToDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/tickets/${ticketToDelete.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Ticket konnte nicht gelöscht werden.");
      }
      toast({
        title: `Ticket #${ticketToDelete.ticket_number} gelöscht`,
        description: "Das Ticket wurde dauerhaft aus dem System entfernt.",
        variant: "info",
      });
      setTicketToDelete(null);
      router.refresh();
    } catch (err) {
      toast({
        title: "Löschen fehlgeschlagen",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "Alle" ||
    priorityFilter !== "Alle" ||
    categoryFilter !== "Alle" ||
    agentFilter !== "Alle";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Tickets
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Zentrale Ticketverwaltung, SLA-Priorisierung und Zuweisung an
            IT-Support-Spezialisten.
          </p>
        </div>

        <CreateTicketDialog
          agents={agents}
          canAssignAgent={isStaff}
          buttonLabel="Neues Ticket"
        />
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="Tickets durchsuchen"
              placeholder="Tickets suchen (#TK-1001, Betreff, Anfragender, Gerät)..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Nach Status filtern"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as TicketStatus | "Alle");
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="Alle">Status: Alle</option>
              {TICKET_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Nach Priorität filtern"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value as TicketPriority | "Alle");
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="Alle">Priorität: Alle</option>
              {TICKET_PRIORITIES.map((pr) => (
                <option key={pr} value={pr}>
                  {pr}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Nach Kategorie filtern"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value as TicketCategory | "Alle");
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="Alle">Kategorie: Alle</option>
              {TICKET_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-2">
            <select
              aria-label="Nach zugewiesenem IT-Agent filtern"
              value={agentFilter}
              onChange={(e) => {
                setAgentFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="Alle">Agent: Alle</option>
              <option value="unassigned">Nicht zugewiesen</option>
              {agents.map((ag) => (
                <option key={ag.id} value={ag.id}>
                  {ag.full_name}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                title="Alle Filter zurücksetzen"
                aria-label="Filter zurücksetzen"
                className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Screen-reader live status region for sort announcements per modern-web-guidance: sortable-table */}
      <div role="status" className="sr-status-live">
        {sortAnnouncement}
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        {paginatedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800">
              <Filter aria-hidden="true" className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              Keine passenden Tickets gefunden
            </h2>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              Für Ihre aktuellen Such- und Filterkriterien liegen keine Einträge
              vor. Setzen Sie die Filter zurück oder erfassen Sie ein neues
              Support-Ticket.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Filter zurücksetzen
              </button>
            )}
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="tickets-table-caption"
            className="table-wrapper dp-scroller"
          >
            <table className="dp-table dp-table-responsive text-left text-xs">
              <caption id="tickets-table-caption" className="sr-only">
                IT-Support-Tickets mit Sortierung nach Ticketnummer, Betreff,
                Status, Priorität und Erstellungsdatum
              </caption>
              <thead className="border-b border-slate-200 bg-slate-50/95 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/90 dark:text-slate-400">
                <tr>
                  <th
                    scope="col"
                    aria-sort={
                      sortColumn === "ticket_number" ? sortDirection : undefined
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("ticket_number", "Ticket-ID")}
                    >
                      <span>Ticket</span>
                      {sortColumn === "ticket_number" ? (
                        sortDirection === "ascending" ? (
                          <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ArrowUpDown
                          aria-hidden="true"
                          className="h-3.5 w-3.5 opacity-40"
                        />
                      )}
                    </button>
                  </th>

                  <th
                    scope="col"
                    aria-sort={sortColumn === "title" ? sortDirection : undefined}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("title", "Betreff")}
                    >
                      <span>Betreff & System</span>
                      {sortColumn === "title" ? (
                        sortDirection === "ascending" ? (
                          <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ArrowUpDown
                          aria-hidden="true"
                          className="h-3.5 w-3.5 opacity-40"
                        />
                      )}
                    </button>
                  </th>

                  <th scope="col" className="px-3.5 py-2.5">
                    Anfragender
                  </th>

                  <th
                    scope="col"
                    aria-sort={
                      sortColumn === "status" ? sortDirection : undefined
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("status", "Status")}
                    >
                      <span>Status</span>
                      {sortColumn === "status" ? (
                        sortDirection === "ascending" ? (
                          <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ArrowUpDown
                          aria-hidden="true"
                          className="h-3.5 w-3.5 opacity-40"
                        />
                      )}
                    </button>
                  </th>

                  <th
                    scope="col"
                    aria-sort={
                      sortColumn === "priority" ? sortDirection : undefined
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("priority", "Priorität")}
                    >
                      <span>Priorität</span>
                      {sortColumn === "priority" ? (
                        sortDirection === "ascending" ? (
                          <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ArrowUpDown
                          aria-hidden="true"
                          className="h-3.5 w-3.5 opacity-40"
                        />
                      )}
                    </button>
                  </th>

                  <th scope="col" className="px-3.5 py-2.5">
                    Kategorie
                  </th>

                  <th scope="col" className="px-3.5 py-2.5">
                    Zugewiesen an
                  </th>

                  <th
                    scope="col"
                    aria-sort={
                      sortColumn === "created_at" ? sortDirection : undefined
                    }
                  >
                    <button
                      type="button"
                      onClick={() =>
                        handleSort("created_at", "Erstellungsdatum")
                      }
                    >
                      <span>Erstellt am</span>
                      {sortColumn === "created_at" ? (
                        sortDirection === "ascending" ? (
                          <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ArrowUpDown
                          aria-hidden="true"
                          className="h-3.5 w-3.5 opacity-40"
                        />
                      )}
                    </button>
                  </th>

                  {canDelete && (
                    <th scope="col" className="px-3.5 py-2.5 text-right">
                      Aktion
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {paginatedItems.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="group transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/50"
                  >
                    <th
                      scope="row"
                      className="px-3.5 py-3 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400"
                    >
                      <Link
                        href={`/tickets/${ticket.id}`}
                        className="hover:underline"
                      >
                        #{ticket.ticket_number}
                      </Link>
                    </th>

                    <td className="max-w-xs px-3.5 py-3">
                      <Link
                        href={`/tickets/${ticket.id}`}
                        className="block font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400"
                      >
                        <span className="line-clamp-1">{ticket.title}</span>
                      </Link>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {ticket.affected_device && (
                          <span className="truncate font-mono">
                            {ticket.affected_device}
                          </span>
                        )}
                        {ticket.comment_count > 0 && (
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <MessageSquare
                              aria-hidden="true"
                              className="h-3 w-3"
                            />
                            {ticket.comment_count}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-3.5 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {ticket.requester.full_name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {ticket.requester.department}
                      </p>
                    </td>

                    <td className="px-3.5 py-3">
                      <StatusBadge status={ticket.status} />
                    </td>

                    <td className="px-3.5 py-3">
                      <PriorityBadge priority={ticket.priority} />
                    </td>

                    <td className="px-3.5 py-3">
                      <CategoryBadge category={ticket.category} />
                    </td>

                    <td className="px-3.5 py-3">
                      {ticket.assigned_agent ? (
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                            {ticket.assigned_agent.avatar_initials}
                          </span>
                          <span className="text-slate-700 dark:text-slate-300">
                            {ticket.assigned_agent.full_name}
                          </span>
                        </div>
                      ) : (
                        <span className="italic text-slate-400">
                          Nicht zugewiesen
                        </span>
                      )}
                    </td>

                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                      <time
                        dateTime={ticket.created_at}
                        title={formatGermanDateTime(ticket.created_at)}
                      >
                        {formatRelativeTimeDe(ticket.created_at)}
                      </time>
                    </td>

                    {canDelete && (
                      <td className="px-3.5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setTicketToDelete(ticket)}
                          aria-label={`Ticket #${ticket.ticket_number} löschen`}
                          title="Ticket löschen"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs sm:flex-row dark:border-slate-800">
          <div className="text-slate-500 dark:text-slate-400">
            Zeige{" "}
            <strong className="text-slate-900 dark:text-white">
              {paginatedItems.length}
            </strong>{" "}
            von{" "}
            <strong className="text-slate-900 dark:text-white">
              {totalCount}
            </strong>{" "}
            Tickets
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="page-size-select"
                className="text-slate-500 dark:text-slate-400"
              >
                Zeilen pro Seite:
              </label>
              <select
                id="page-size-select"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Vorherige Seite"
                className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              </button>
              <span className="px-2 font-medium text-slate-700 dark:text-slate-300">
                Seite {currentPage} von {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Nächste Seite"
                className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Destructive Confirmation Dialog following modern-web-guidance: dialog (autofocus on safe Cancel action) */}
      <ModalDialog
        open={Boolean(ticketToDelete)}
        onClose={() => setTicketToDelete(null)}
        title={
          ticketToDelete
            ? `Ticket #${ticketToDelete.ticket_number} unwiderruflich löschen?`
            : "Ticket löschen?"
        }
        description="Diese Aktion entfernt das Ticket inklusive Konversationsverlauf, internen Notizen und Aktivitätsprotokoll dauerhaft."
        maxWidthClass="max-w-md"
      >
        {ticketToDelete && (
          <div className="space-y-4">
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              <p className="font-semibold">
                #{ticketToDelete.ticket_number}: {ticketToDelete.title}
              </p>
              <p className="mt-0.5 text-[11px] opacity-85">
                Anfragender: {ticketToDelete.requester.full_name} (
                {ticketToDelete.requester.department})
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              {/* MANDATORY per modern-web-guidance: dialog -> autofocus on safe action in destructive confirmation */}
              <button
                type="button"
                autoFocus
                onClick={() => setTicketToDelete(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeleteTicket}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? "Wird gelöscht..." : "Endgültig löschen"}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
