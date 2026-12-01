import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getAuthSession } from "@/lib/auth";
import { listSupportAgents } from "@/lib/repository";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAuthSession();

  if (!session.user) {
    redirect("/login");
  }

  const agents = await listSupportAgents();

  return (
    <AppShell
      user={session.user}
      isDemoMode={session.isDemoMode}
      agents={agents}
    >
      {children}
    </AppShell>
  );
}
