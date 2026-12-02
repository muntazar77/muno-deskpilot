import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Clock,
  Flame,
  Hourglass,
  Inbox,
  Sparkles,
  Ticket as TicketIcon,
} from "lucide-react";
import { DashboardCharts } from "@/components/dashboard/dashboard-charts";
import {
  CategoryBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui/badges";
import { CreateTicketDialog } from "@/components/ui/create-ticket-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { canStaffManageTickets, requireWorkspaceContext } from "@/lib/auth";
import { getDashboardMetrics, listSupportAgents } from "@/lib/repository";
import { formatRelativeTimeDe } from "@/lib/utils";

export default async function DashboardPage() {
  const ctx = await requireWorkspaceContext();
  const [metrics, agents] = await Promise.all([
    getDashboardMetrics(ctx),
    listSupportAgents(ctx),
  ]);

  const isStaff = canStaffManageTickets(ctx.role);
  const firstName = ctx.profile.full_name.split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Willkommen zurück, <strong>{firstName}</strong>. Operative Übersicht
            für <strong>{ctx.organization.name}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isStaff && (
            <Link
              href="/ai-assistant"
              className="inline-flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
            >
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
              <span>KI-Diagnose starten</span>
            </Link>
          )}
          <CreateTicketDialog
            agents={agents}
            canAssignAgent={isStaff}
            buttonLabel="Neues Ticket"
          />
        </div>
      </div>

      {/* KPI Strip (100% DB-derived) */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--md-shadow-xs)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Gesamt Tickets</span>
            <TicketIcon aria-hidden="true" className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {metrics.totalTickets}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {metrics.unassignedCount} unzugewiesen
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--md-shadow-xs)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Neu</span>
            <Inbox aria-hidden="true" className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {metrics.newTickets}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Offener Eingang</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--md-shadow-xs)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>In Bearbeitung</span>
            <Activity aria-hidden="true" className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {metrics.inProgressTickets}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Aktive Diagnose</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--md-shadow-xs)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Wartet auf Benutzer</span>
            <Hourglass aria-hidden="true" className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {metrics.waitingTickets}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Rückfrage offen</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--md-shadow-xs)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Eskaliert</span>
            <Flame aria-hidden="true" className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-rose-700">
            {metrics.escalatedTickets}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {metrics.criticalAndHighCount} Kritisch / Hoch offen
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--md-shadow-xs)]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Gelöst</span>
            <CheckCircle2
              aria-hidden="true"
              className="h-4 w-4 text-emerald-600"
            />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {metrics.resolvedTickets + metrics.closedTickets}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
            <Clock aria-hidden="true" className="h-3 w-3" />
            {metrics.avgResolutionHours !== null
              ? `Ø ${metrics.avgResolutionHours} Std.`
              : "Noch keine Messdaten"}
          </p>
        </div>
      </div>

      {metrics.totalTickets === 0 ? (
        <EmptyState
          icon={TicketIcon}
          title="Noch keine Tickets in diesem Arbeitsbereich"
          description="Erfassen Sie Ihr erstes IT-Support-Ticket, um Störungen zu verfolgen, Kommentare zu dokumentieren und den KI-Assistenten zu nutzen."
          action={
            <CreateTicketDialog
              agents={agents}
              canAssignAgent={isStaff}
              buttonLabel="Erstes Ticket erstellen"
            />
          }
        />
      ) : (
        <>
          <DashboardCharts
            totalTickets={metrics.totalTickets}
            byStatus={metrics.byStatus}
            byCategory={metrics.byCategory}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Recently Updated Tickets */}
            <section
              aria-labelledby="recent-tickets-heading"
              className="rounded-xl border border-slate-200 bg-white shadow-[var(--md-shadow-xs)] lg:col-span-7"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div>
                  <h2
                    id="recent-tickets-heading"
                    className="text-sm font-semibold text-slate-900"
                  >
                    Kürzlich aktualisierte Tickets
                  </h2>
                  <p className="text-xs text-slate-500">
                    Direktzugriff auf aktuelle Support-Vorgänge
                  </p>
                </div>
                <Link
                  href="/tickets"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <span>Alle anzeigen</span>
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-200">
                {metrics.recentTickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    href={`/tickets/${ticket.id}`}
                    className="flex flex-col justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-600">
                          #{ticket.ticket_number}
                        </span>
                        <span className="truncate text-sm font-semibold text-slate-900">
                          {ticket.title}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{ticket.requester.full_name}</span>
                        <span>·</span>
                        <span>{ticket.requester.department}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <CategoryBadge category={ticket.category} />
                      <PriorityBadge priority={ticket.priority} />
                      <StatusBadge status={ticket.status} />
                      <span className="w-20 text-right text-[11px] text-slate-400">
                        {formatRelativeTimeDe(ticket.updated_at)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Activity Timeline + Quick AI Card */}
            <div className="space-y-6 lg:col-span-5">
              <section
                aria-labelledby="activity-timeline-heading"
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-[var(--md-shadow-xs)]"
              >
                <div className="flex items-center justify-between">
                  <h2
                    id="activity-timeline-heading"
                    className="text-sm font-semibold text-slate-900"
                  >
                    Aktivitätsverlauf
                  </h2>
                  <span className="text-[11px] text-slate-400">
                    Letzte Ereignisse
                  </span>
                </div>

                {metrics.recentActivities.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-400">
                    Noch keine Aktivitäten protokolliert.
                  </p>
                ) : (
                  <ol className="mt-4 space-y-3.5">
                    {metrics.recentActivities.map((act) => (
                      <li
                        key={act.id}
                        className="flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 flex h-2 w-2 shrink-0 rounded-full bg-blue-600"
                          />
                          <div className="text-xs">
                            <p className="font-medium text-slate-800">
                              {act.summary}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {act.actor ? act.actor.full_name : "System"}
                              {act.ticket_number
                                ? ` · #${act.ticket_number}`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatRelativeTimeDe(act.created_at)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              {isStaff && (
                <section className="rounded-xl border border-violet-200 bg-white p-5 shadow-[var(--md-shadow-xs)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-200 bg-violet-50 text-violet-600">
                        <Bot aria-hidden="true" className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-slate-900">
                          KI-Support-Assistent
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Strukturierte Diagnose & Antwortentwürfe
                        </p>
                      </div>
                    </div>
                    <span className="rounded border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                      1st/2nd Level
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">
                    Analysieren Sie komplexe Windows-, Active-Directory-,
                    DNS/DHCP- oder Microsoft-365-Störungen auf Basis Ihrer
                    internen Wissensdatenbank.
                  </p>
                  <div className="mt-3.5 flex items-center gap-3">
                    <Link
                      href="/ai-assistant"
                      className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
                    >
                      KI-Diagnose öffnen
                    </Link>
                    <Link
                      href="/knowledge-base"
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline"
                    >
                      Wissensdatenbank →
                    </Link>
                  </div>
                </section>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
