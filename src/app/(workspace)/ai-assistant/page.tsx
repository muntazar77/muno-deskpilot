import React from "react";
import { AIWorkspaceClient } from "@/components/ai/ai-workspace-client";
import { getConfiguredGeminiModel, isGeminiConfigured } from "@/lib/ai-service";
import { requireWorkspaceRole } from "@/lib/auth";

export default async function AIAssistantPage() {
  await requireWorkspaceRole(["admin", "agent"]);

  return (
    <AIWorkspaceClient
      isGeminiLive={isGeminiConfigured()}
      geminiModel={getConfiguredGeminiModel()}
    />
  );
}
