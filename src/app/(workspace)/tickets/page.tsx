import React, { Suspense } from "react";
import { TicketsTableClient } from "@/components/tickets/tickets-table-client";
import {
  canDeleteTicket,
  canStaffManageTickets,
  requireAuth,
} from "@/lib/auth";
import { listSupportAgents, listTickets } from "@/lib/repository";

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const user = await requireAuth();
  const resolvedParams = await searchParams;

  const [ticketsResult, agents] = await Promise.all([
    listTickets(user, { pageSize: 50 }),
    listSupportAgents(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      }
    >
      <TicketsTableClient
        initialTickets={ticketsResult.items}
        agents={agents}
        isStaff={canStaffManageTickets(user)}
        canDelete={canDeleteTicket(user)}
        initialSearch={resolvedParams.search || ""}
      />
    </Suspense>
  );
}
