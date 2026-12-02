import { createBrowserClient } from "@supabase/ssr";

export function createSupabaseBrowserClient() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const url = rawUrl.trim().replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (
    !url ||
    !anonKey ||
    !url.startsWith("http") ||
    url.includes("your-project-id.supabase.co")
  ) {
    return null;
  }

  return createBrowserClient(url, anonKey);
}
