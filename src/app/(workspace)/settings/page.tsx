import React from "react";
import { SettingsClient } from "@/components/settings/settings-client";
import { getConfiguredGeminiModel, isGeminiConfigured } from "@/lib/ai-service";
import { requireWorkspaceContext } from "@/lib/auth";
import { listOrganizationMembers } from "@/lib/repository";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const ctx = await requireWorkspaceContext();
  const members = await listOrganizationMembers(ctx);

  return (
    <SettingsClient
      profile={ctx.profile}
      organization={ctx.organization}
      role={ctx.role}
      memberCount={members.length}
      isSupabaseReady={isSupabaseConfigured()}
      isGeminiLive={isGeminiConfigured()}
      geminiModel={getConfiguredGeminiModel()}
    />
  );
}
