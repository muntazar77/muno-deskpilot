"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useToast } from "@/components/ui/toast-provider";

function getSafeNext(raw?: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/dashboard";
  }
  return raw;
}

export function LoginFormClient({
  isSupabaseReady,
  initialError,
  nextPath,
}: {
  isSupabaseReady: boolean;
  initialError?: string;
  nextPath?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (initialError === "unconfigured") {
      return "Supabase ist noch nicht konfiguriert. Bitte tragen Sie NEXT_PUBLIC_SUPABASE_URL und NEXT_PUBLIC_SUPABASE_ANON_KEY in der Server-Konfiguration ein.";
    }
    if (initialError === "auth_callback_failed") {
      return "Der Bestätigungs- oder Wiederherstellungslink ist ungültig oder abgelaufen.";
    }
    if (
      initialError === "auth_error" ||
      initialError === "session_unavailable"
    ) {
      return "Ihre Sitzung konnte derzeit nicht überprüft werden. Bitte melden Sie sich erneut an.";
    }
    return null;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "Anmeldung fehlgeschlagen.");
      }

      toast({
        title: "Erfolgreich angemeldet",
        description: "Willkommen bei MonoDesk.",
        variant: "success",
      });
      router.push(getSafeNext(nextPath));
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Anmeldung fehlgeschlagen."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[var(--md-bg)] px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo />
          <p className="mt-2 text-xs text-slate-500">
            IT-Support. Klar organisiert. Intelligent unterstützt.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-[var(--md-shadow-sm)] sm:p-8">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Willkommen zurück!
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Melden Sie sich bei Ihrem MonoDesk-Konto an.
          </p>

          {!isSupabaseReady && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              />
              <div>
                <p className="font-semibold">Backend-Konfiguration erforderlich</p>
                <p className="mt-0.5 text-[11px] leading-relaxed">
                  Hinterlegen Sie <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> und{" "}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
                  <code className="font-mono">.env.local</code>, um sich anzumelden.
                </p>
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-700"
              >
                E-Mail-Adresse
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                required
                enterKeyHint="next"
                placeholder="name@unternehmen.de"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="current-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Passwort
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Passwort vergessen?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="current-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={
                    showPassword ? "Passwort verbergen" : "Passwort anzeigen"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <Eye aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isSupabaseReady}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : (
                <Lock aria-hidden="true" className="h-4 w-4" />
              )}
              <span>Anmelden</span>
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Noch kein Konto?{" "}
            <Link
              href={
                nextPath
                  ? `/register?next=${encodeURIComponent(nextPath)}`
                  : "/register"
              }
              className="font-semibold text-blue-600 hover:underline"
            >
              Registrieren Sie sich
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
