import React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { requireWorkspaceContext } from "@/lib/auth";
import { listSupportAgents } from "@/lib/repository";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireWorkspaceContext();
  const agents = await listSupportAgents(ctx);

  return (
    <AppShell
      profile={ctx.profile}
      organization={ctx.organization}
      memberships={ctx.memberships}
      role={ctx.role}
      agents={agents}
    >
      {children}
    </AppShell>
  );
}
