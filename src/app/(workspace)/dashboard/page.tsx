import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Clock,
  Flame,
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
import { canStaffManageTickets, requireAuth } from "@/lib/auth";
import { getDashboardMetrics, listSupportAgents } from "@/lib/repository";
import { formatRelativeTimeDe } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await requireAuth();
  const [metrics, agents] = await Promise.all([
    getDashboardMetrics(user),
    listSupportAgents(),
  ]);

  const isStaff = canStaffManageTickets(user);
  const firstName = user.full_name.split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Page Header & Operational Pulse Strip */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Dashboard
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
              />
              SLA-Erfüllung {metrics.slaCompliancePercent}%
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Willkommen zurück, <strong>{firstName}</strong>! Hier ist die
            aktuelle operative Übersicht des IT-Service-Desks ({user.location}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isStaff && (
            <Link
              href="/ai-assistant"
              className="inline-flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50/80 px-3.5 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300"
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

      {/* Primary KPI Strip + SLA Command Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Gesamt Tickets</span>
            <TicketIcon aria-hidden="true" className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {metrics.totalTickets}
          </p>
          <p className="mt-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            +12% seit letzter Woche
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Neu (Eingang)</span>
            <Inbox aria-hidden="true" className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {metrics.newTickets}
          </p>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {metrics.unassignedCount} unzugewiesen
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>In Bearbeitung</span>
            <Activity aria-hidden="true" className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {metrics.inProgressTickets}
          </p>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            +{metrics.waitingTickets} warten auf Rückmeldung
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Gelöst & Geschlossen</span>
            <CheckCircle2
              aria-hidden="true"
              className="h-4 w-4 text-emerald-600"
            />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {metrics.resolvedTickets + metrics.closedTickets}
          </p>
          <p className="mt-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            +15% Lösungsquote
          </p>
        </div>

        <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-4 shadow-2xs dark:border-rose-900/60 dark:bg-rose-950/25">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700 dark:text-rose-300">
            <span>Kritisch & Hoch</span>
            <Flame aria-hidden="true" className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-rose-700 dark:text-rose-300">
            {metrics.criticalAndHighCount}
          </p>
          <p className="mt-1.5 text-[11px] text-rose-600/90 dark:text-rose-400">
            {metrics.escalatedTickets} eskaliert an 2nd Level
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Ø Lösungszeit</span>
            <Clock aria-hidden="true" className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {metrics.avgResolutionHours} Std.
          </p>
          <p className="mt-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            Zielwert &lt; 4,0 Std. erreicht
          </p>
        </div>
      </div>

      {/* Charts Section */}
      <DashboardCharts
        totalTickets={metrics.totalTickets}
        byStatus={metrics.byStatus}
        byCategory={metrics.byCategory}
      />

      {/* Lower Operational Workspace: Recent Tickets & Live Audit Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Updated Tickets */}
        <section
          aria-labelledby="recent-tickets-heading"
          className="rounded-xl border border-slate-200 bg-white shadow-2xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h2
                id="recent-tickets-heading"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Kürzlich aktualisierte Tickets
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Direktzugriff auf aktive Supportfälle und kritische Störungen
              </p>
            </div>
            <Link
              href="/tickets"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              <span>Alle anzeigen</span>
              <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {metrics.recentTickets.map((ticket) => (
              <Link
                key={ticket.id}
                href={`/tickets/${ticket.id}`}
                className="flex flex-col justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/90 sm:flex-row sm:items-center dark:hover:bg-slate-800/50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                      #{ticket.ticket_number}
                    </span>
                    <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {ticket.title}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{ticket.requester.full_name}</span>
                    <span>·</span>
                    <span>{ticket.requester.department}</span>
                    {ticket.affected_device && (
                      <>
                        <span>·</span>
                        <span className="font-mono text-[11px]">
                          {ticket.affected_device}
                        </span>
                      </>
                    )}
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

        {/* Activity Timeline & AI Readiness Card */}
        <div className="space-y-6 lg:col-span-5">
          <section
            aria-labelledby="activity-timeline-heading"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h2
                id="activity-timeline-heading"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Aktivitätsverlauf
              </h2>
              <span className="text-[11px] text-slate-400">Echtzeit-Protokoll</span>
            </div>

            <ol className="mt-4 space-y-3.5">
              {metrics.recentActivities.map((act) => (
                <li key={act.id} className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-1 flex h-2 w-2 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400"
                    />
                    <div className="text-xs">
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        {act.summary}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {act.actor ? act.actor.full_name : "System"}
                        {act.ticket_number ? ` · #${act.ticket_number}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {formatRelativeTimeDe(act.created_at)}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {/* AI Co-Pilot Operational Callout */}
          {isStaff && (
            <section className="rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50/90 via-white to-blue-50/60 p-5 shadow-2xs dark:border-violet-900/60 dark:from-violet-950/40 dark:via-slate-900 dark:to-slate-900">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white">
                    <Bot aria-hidden="true" className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                      KI-Support-Assistent bereit
                    </h3>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Verknüpft mit interner Wissensdatenbank
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
                  1st/2nd Level
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Analysieren Sie komplexe Windows-, Active-Directory-, DNS/DHCP-
                oder Outlook-Störungen in Sekunden und generieren Sie geprüfte
                deutsche Antwortentwürfe.
              </p>
              <div className="mt-3.5 flex items-center gap-3">
                <Link
                  href="/tickets/22222222-2222-4222-8222-222222222201"
                  className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
                >
                  #TK-1001 mit KI prüfen
                </Link>
                <Link
                  href="/ai-assistant"
                  className="text-xs font-semibold text-violet-700 hover:underline dark:text-violet-300"
                >
                  Freie Diagnose öffnen →
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
