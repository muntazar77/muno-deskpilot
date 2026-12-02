import React, { Suspense } from "react";
import { TicketsTableClient } from "@/components/tickets/tickets-table-client";
import {
  canDeleteTicket,
  canStaffManageTickets,
  requireWorkspaceContext,
} from "@/lib/auth";
import { listSupportAgents, listTickets } from "@/lib/repository";

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const ctx = await requireWorkspaceContext();
  const resolvedParams = await searchParams;

  const [ticketsResult, agents] = await Promise.all([
    listTickets(ctx, { pageSize: 50 }),
    listSupportAgents(ctx),
  ]);

  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-xl bg-slate-100" />
      }
    >
      <TicketsTableClient
        initialTickets={ticketsResult.items}
        agents={agents}
        isStaff={canStaffManageTickets(ctx.role)}
        canDelete={canDeleteTicket(ctx.role)}
        initialSearch={resolvedParams.search || ""}
      />
    </Suspense>
  );
}
