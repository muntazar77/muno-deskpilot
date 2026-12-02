import React from "react";
import { LoginFormClient } from "@/components/auth/login-form-client";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  return (
    <LoginFormClient
      isSupabaseReady={isSupabaseConfigured()}
      initialError={params.error}
      nextPath={params.next}
    />
  );
}
