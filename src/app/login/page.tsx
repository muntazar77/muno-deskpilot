"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";

const DEMO_ACCOUNTS = [
  {
    id: "11111111-1111-4111-8111-111111111102",
    name: "Max Mustermann",
    email: "max.mustermann@deskpilot.de",
    role: "IT-Agent (1st/2nd Level)",
    badge: "Empfohlen",
  },
  {
    id: "11111111-1111-4111-8111-111111111101",
    name: "Lukas Weber",
    email: "lukas.weber@deskpilot.de",
    role: "Administrator (IT-Leitung)",
    badge: "Vollzugriff",
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    name: "Anna Schmidt",
    email: "anna.schmidt@deskpilot.de",
    role: "Mitarbeiterin (Finanzen)",
    badge: "Self-Service",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState("max.mustermann@deskpilot.de");
  const [password, setPassword] = useState("DeskPilot2026!");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Anmeldung fehlgeschlagen.");
      }

      toast({
        title: `Willkommen zurück, ${data.user.full_name}!`,
        description: "Sie wurden erfolgreich bei Muno DeskPilot angemeldet.",
        variant: "success",
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Anmeldung fehlgeschlagen."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (accountEmail: string) => {
    setEmail(accountEmail);
    setPassword("DeskPilot2026!");
    setErrorMessage(null);
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: accountEmail,
          password: "DeskPilot2026!",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Demo-Anmeldung fehlgeschlagen.");
      }
      toast({
        title: `Angemeldet als ${data.user.full_name}`,
        description: `Aktive Rolle: ${data.user.job_title}`,
        variant: "success",
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Demo-Anmeldung fehlgeschlagen."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[var(--dp-bg)] lg:grid-cols-12">
      {/* Left Side: Sign-In Form (Prioritized at top on mobile per modern-web-guidance: autofill-sign-in-form) */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:col-span-5 xl:px-16">
        <div className="mx-auto w-full max-w-md">
          {/* Brand Logo */}
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm dark:bg-blue-600">
              <span className="text-base font-bold">D</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  DeskPilot
                </span>
                <span className="rounded bg-blue-600/10 px-1.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                  DE
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Intelligenter IT-Support. Einfach organisiert.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Willkommen zurück!
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Melden Sie sich mit Ihrem Unternehmenskonto am IT-Service-Desk an.
            </p>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Geschäftliche E-Mail-Adresse
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  required
                  enterKeyHint="next"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="current-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Passwort
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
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
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={
                      showPassword ? "Passwort verbergen" : "Passwort anzeigen"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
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
                disabled={loading}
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

            <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
              Noch kein Unternehmenskonto?{" "}
              <Link
                href="/register"
                className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Jetzt registrieren
              </Link>
            </p>
          </div>

          {/* 1-Click Demo Persona Access */}
          <div className="mt-6 rounded-xl border border-slate-200 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Schnellzugang für Portfolio-Demo (1-Klick-Login)
              </span>
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                Aktiv
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickDemoLogin(acc.email)}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs transition hover:border-blue-400 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-blue-500/60 cursor-pointer"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {acc.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {acc.role} · {acc.email}
                    </p>
                  </div>
                  <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-blue-700 shadow-2xs dark:bg-slate-900 dark:text-blue-300">
                    {acc.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Architectural B2B Product Showcase */}
      <div className="hidden flex-col justify-between border-l border-slate-200 bg-slate-900 p-12 text-white lg:col-span-7 lg:flex">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-300">
            <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-blue-400" />
            ISO/IEC 20000 & DSGVO-konforme Architektur
          </span>
          <span className="text-xs text-slate-400">
            Release 2026.4 · Standort München / Berlin / Hamburg
          </span>
        </div>

        <div className="my-auto max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-lg bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-300">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            Integrierte KI-Diagnose für 1st & 2nd Level Support
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Präzises IT-Service-Management für den deutschen Mittelstand.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Muno DeskPilot verbindet strukturiertes Ticket-Routing, SLA-Überwachung
            und eine interne IT-Wissensdatenbank mit einem kontextsensitiven
            KI-Assistenten für Windows 11, Active Directory, Microsoft 365 und
            Unternehmensnetzwerke.
          </p>

          {/* Live Operational Preview Card */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Terminal aria-hidden="true" className="h-4 w-4 text-blue-400" />
                <span className="font-mono text-xs font-semibold text-slate-200">
                  Diagnose-Protokoll #TK-1001 · NB-MUC-0142
                </span>
              </div>
              <span className="rounded bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-300">
                KI-Verifiziert
              </span>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-800/90 bg-slate-900/90 p-3">
                <p className="text-[11px] text-slate-400">Klassifizierung</p>
                <p className="mt-1 text-xs font-semibold text-white">
                  Microsoft 365 · Kritisch
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-400">
                  94% Konfidenz
                </p>
              </div>
              <div className="rounded-lg border border-slate-800/90 bg-slate-900/90 p-3">
                <p className="text-[11px] text-slate-400">Wissensdatenbank</p>
                <p className="mt-1 text-xs font-semibold text-white">
                  OST-Cache & Safe-Mode
                </p>
                <p className="mt-0.5 text-[11px] text-blue-400">
                  KB-Artikel verknüpft
                </p>
              </div>
              <div className="rounded-lg border border-slate-800/90 bg-slate-900/90 p-3">
                <p className="text-[11px] text-slate-400">Sicherheitsprüfung</p>
                <p className="mt-1 text-xs font-semibold text-white">
                  Manuelle Agent-Freigabe
                </p>
                <p className="mt-0.5 text-[11px] text-amber-400">
                  Kein Auto-Versand
                </p>
              </div>
            </div>
          </div>

          <ul className="grid grid-cols-1 gap-2.5 pt-2 text-xs text-slate-300 sm:grid-cols-2">
            <li className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-emerald-400" />
              Rollenbasierte Zugriffskontrolle (Admin, Agent, Mitarbeiter)
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-emerald-400" />
              Geschützte interne IT-Notizen & Audit-Log
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-emerald-400" />
              Strukturierte Fehlerbehebung mit Risiko-Indikatoren
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-emerald-400" />
              Antwortentwürfe in professionellem Deutsch
            </li>
          </ul>
        </div>

        <div className="flex items-center justify-between border-t border-slate-800 pt-6 text-xs text-slate-400">
          <span>Muno DeskPilot · Enterprise IT Service Management</span>
          <span>Alle Systeme betriebsbereit (SLA 99,9%)</span>
        </div>
      </div>
    </div>
  );
}
