import React from "react";
import { AIWorkspaceClient } from "@/components/ai/ai-workspace-client";
import { runSupportAIAnalysis } from "@/lib/ai-service";
import { requireRole } from "@/lib/auth";

export default async function AIAssistantPage() {
  await requireRole(["admin", "agent"]);

  const initialAnalysis = await runSupportAIAnalysis({
    actionType: "workspace_query",
    customQuery:
      "Outlook startet nicht nach einem Windows 11 Update (KB5037771) und zeigt eine Fehlermeldung beim Öffnen der Ordnergruppe an.",
    ticketContext: {
      title: "Outlook startet nicht nach Windows-Update",
      description:
        "Outlook startet nicht nach einem Windows 11 Update (KB5037771) und zeigt eine Fehlermeldung beim Öffnen der Ordnergruppe an.",
    },
  });

  return <AIWorkspaceClient initialAnalysis={initialAnalysis} />;
}
