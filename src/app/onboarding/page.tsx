import React from "react";
import { redirect } from "next/navigation";
import { OnboardingClient } from "@/components/auth/onboarding-client";
import { requireAuthenticatedUser } from "@/lib/auth";

export default async function OnboardingPage() {
  const ctx = await requireAuthenticatedUser();
  if (
    ctx.memberships.length > 0 &&
    ctx.activeMembership &&
    ctx.activeOrganization
  ) {
    redirect("/dashboard");
  }

  return (
    <OnboardingClient
      userEmail={ctx.profile?.email || ""}
      userName={ctx.profile?.full_name || "Benutzer"}
    />
  );
}
