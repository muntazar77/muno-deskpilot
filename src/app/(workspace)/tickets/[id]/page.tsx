import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { TicketDetailWorkspace } from "@/components/tickets/ticket-detail-workspace";
import { isGeminiConfigured } from "@/lib/ai-service";
import {
  canDeleteTicket,
  canStaffManageTickets,
  canUseAITools,
  canViewInternalNotes,
  requireWorkspaceContext,
} from "@/lib/auth";
import { getTicketDetail, listSupportAgents } from "@/lib/repository";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireWorkspaceContext();
  const { id } = await params;

  const [bundle, agents] = await Promise.all([
    getTicketDetail(ctx, id),
    listSupportAgents(ctx),
  ]);

  if (!bundle) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center shadow-[var(--md-shadow-xs)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600">
          <ShieldAlert aria-hidden="true" className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          Ticket nicht gefunden oder keine Berechtigung
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          Das angeforderte Ticket existiert in diesem Arbeitsbereich nicht oder
          Sie haben mit Ihrer Rolle keinen Zugriff darauf.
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
      agents={agents}
      isStaff={canStaffManageTickets(ctx.role)}
      canDelete={canDeleteTicket(ctx.role)}
      canUseAI={canUseAITools(ctx.role)}
      canSeeInternal={canViewInternalNotes(ctx.role)}
      isGeminiLive={isGeminiConfigured()}
    />
  );
}
