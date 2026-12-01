import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { TicketDetailWorkspace } from "@/components/tickets/ticket-detail-workspace";
import {
  canDeleteTicket,
  canStaffManageTickets,
  canUseAITools,
  canViewInternalNotes,
  requireAuth,
} from "@/lib/auth";
import { getTicketDetail, listSupportAgents } from "@/lib/repository";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAuth();
  const { id } = await params;

  const [bundle, agents] = await Promise.all([
    getTicketDetail(user, id),
    listSupportAgents(),
  ]);

  if (!bundle) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/60">
          <ShieldAlert aria-hidden="true" className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Ticket nicht gefunden oder keine Berechtigung
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Das angeforderte Ticket existiert nicht oder Sie haben mit Ihrer
          aktuellen Rolle keinen Zugriff auf fremde Mitarbeitertickets.
        </p>
        <div className="mt-6">
          <Link
            href="/tickets"
            className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Zurück zur Ticketübersicht
          </Link>
        </div>
      </div>
    );
  }

  return (
    <TicketDetailWorkspace
      bundle={bundle}
      currentUser={user}
      agents={agents}
      isStaff={canStaffManageTickets(user)}
      canDelete={canDeleteTicket(user)}
      canUseAI={canUseAITools(user)}
      canSeeInternal={canViewInternalNotes(user)}
    />
  );
}
