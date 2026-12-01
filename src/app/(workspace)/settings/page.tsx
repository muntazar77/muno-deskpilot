import React from "react";
import { SettingsClient } from "@/components/settings/settings-client";
import { getConfiguredGeminiModel, isGeminiConfigured } from "@/lib/ai-service";
import { getAuthSession, requireAuth } from "@/lib/auth";

export default async function SettingsPage() {
  const user = await requireAuth();
  const session = await getAuthSession();

  return (
    <SettingsClient
      user={user}
      isDemoMode={session.isDemoMode}
      isSupabaseReady={session.isSupabaseReady}
      isGeminiLive={isGeminiConfigured()}
      geminiModel={getConfiguredGeminiModel()}
    />
  );
}
