import React from "react";
import { InviteAcceptClient } from "@/components/auth/invite-accept-client";
import { getAuthContext } from "@/lib/auth";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const auth = await getAuthContext();

  return (
    <InviteAcceptClient
      token={token}
      isAuthenticated={Boolean(auth.userId)}
      userEmail={auth.profile?.email ?? null}
    />
  );
}
