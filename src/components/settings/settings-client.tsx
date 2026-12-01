"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  CheckCircle2,
  Database,
  Globe,
  Monitor,
  Moon,
  RotateCcw,
  Save,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import { RoleBadge } from "@/components/ui/badges";
import { useToast } from "@/components/ui/toast-provider";
import { cn } from "@/lib/utils";
import { UserProfile } from "@/types/domain";

type ThemePreference = "light dark" | "light" | "dark";

export function SettingsClient({
  user,
  isDemoMode,
  isSupabaseReady,
  isGeminiLive,
  geminiModel,
}: {
  user: UserProfile;
  isDemoMode: boolean;
  isSupabaseReady: boolean;
  isGeminiLive: boolean;
  geminiModel: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  // Profile form state
  const [fullName, setFullName] = useState(user.full_name);
  const [department, setDepartment] = useState(user.department);
  const [jobTitle, setJobTitle] = useState(user.job_title);
  const [phone, setPhone] = useState(user.phone || "");
  const [location, setLocation] = useState(
    user.location || "München (Hauptsitz)"
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);

  // Three-state theme control per modern-web-guidance: dark-mode-toggle
  const [themePref, setThemePref] = useState<ThemePreference>("light dark");
  const [osIsDark, setOsIsDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("color-scheme");
    if (stored === "light" || stored === "dark") {
      setThemePref(stored);
    } else {
      setThemePref("light dark");
    }

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    setOsIsDark(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setOsIsDark(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const applyThemePreference = (nextPref: ThemePreference) => {
    setThemePref(nextPref);
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]'
    );
    if (nextPref === "light dark") {
      localStorage.removeItem("color-scheme");
      if (meta) meta.content = "light dark";
    } else {
      localStorage.setItem("color-scheme", nextPref);
      if (meta) meta.content = nextPref;
    }
    toast({
      title: "Darstellung aktualisiert",
      description:
        nextPref === "light dark"
          ? "Folgt nun automatisch der Betriebssystem-Einstellung."
          : nextPref === "dark"
            ? "Dunkles Erscheinungsbild dauerhaft aktiviert."
            : "Helles Erscheinungsbild dauerhaft aktiviert.",
      variant: "info",
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          department,
          job_title: jobTitle,
          phone: phone || null,
          location: location || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Profil konnte nicht gespeichert werden.");
      }
      toast({
        title: "Profil gespeichert",
        description: "Ihre persönlichen Angaben wurden aktualisiert.",
        variant: "success",
      });
      router.refresh();
    } catch (err) {
      toast({
        title: "Speichern fehlgeschlagen",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResetDemoData = async () => {
    setResettingDemo(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_demo_data" }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Zurücksetzen fehlgeschlagen.");
      }
      toast({
        title: "Demo-Datenbestand zurückgesetzt",
        description: data.message,
        variant: "info",
      });
      router.refresh();
    } catch (err) {
      toast({
        title: "Fehler beim Zurücksetzen",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setResettingDemo(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Einstellungen
        </h1>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Benutzerprofil, Erscheinungsbild, Spracheinstellungen sowie Status der
          KI- und Datenbank-Integrationen.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: User Profile & Appearance (7 cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. User Profile Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <User aria-hidden="true" className="h-4 w-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Persönliches Benutzerprofil
                </h2>
              </div>
              <RoleBadge role={user.role} />
            </div>

            <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Vollständiger Name *
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Geschäftliche E-Mail (Schreibgeschützt)
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    disabled
                    value={user.email}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-dept"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Abteilung *
                  </label>
                  <input
                    id="profile-dept"
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-title"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Position / Funktion *
                  </label>
                  <input
                    id="profile-title"
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-phone"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Telefonnummer / Durchwahl
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-location"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Standort
                  </label>
                  <input
                    id="profile-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  <Save aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>
                    {savingProfile ? "Wird gespeichert..." : "Profil speichern"}
                  </span>
                </button>
              </div>
            </form>
          </section>

          {/* 2. Appearance & Language Preferences (Tri-State Theme Toggle per modern-web-guidance: dark-mode-toggle) */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Erscheinungsbild & Sprache
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Steuern Sie das Farbschema der Benutzeroberfläche (Hell, Dunkel
                oder Systemstandard).
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => applyThemePreference("light")}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left text-xs transition cursor-pointer",
                  themePref === "light"
                    ? "border-blue-600 bg-blue-50/50 font-semibold text-blue-900 dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200"
                    : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                )}
              >
                <Sun aria-hidden="true" className="h-4 w-4 text-amber-500" />
                <div>
                  <p>Helles Design</p>
                  <p className="text-[11px] font-normal text-slate-500">
                    Standard B2B-Ansicht
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => applyThemePreference("dark")}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left text-xs transition cursor-pointer",
                  themePref === "dark"
                    ? "border-blue-600 bg-blue-50/50 font-semibold text-blue-900 dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200"
                    : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                )}
              >
                <Moon aria-hidden="true" className="h-4 w-4 text-indigo-500" />
                <div>
                  <p>Dunkles Design</p>
                  <p className="text-[11px] font-normal text-slate-500">
                    Reduzierte Leuchtdichte
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => applyThemePreference("light dark")}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left text-xs transition cursor-pointer",
                  themePref === "light dark"
                    ? "border-blue-600 bg-blue-50/50 font-semibold text-blue-900 dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200"
                    : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                )}
              >
                <Monitor aria-hidden="true" className="h-4 w-4 text-slate-600" />
                <div>
                  <p>Systemstandard</p>
                  <p className="text-[11px] font-normal text-slate-500">
                    Aktuell: {osIsDark ? "Dunkel" : "Hell"}
                  </p>
                </div>
              </button>
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <label
                htmlFor="lang-select"
                className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <Globe aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Arbeitssprache der Oberfläche</span>
              </label>
              <select
                id="lang-select"
                defaultValue="de-DE"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="de-DE">
                  Deutsch (Deutschland) — Primäre Unternehmenssprache
                </option>
                <option value="en-US" disabled>
                  English (International) — In Vorbereitung
                </option>
              </select>
            </div>
          </section>
        </div>

        {/* Right Column: AI Status, Demo Mode Status & System Info (5 cols) */}
        <div className="space-y-6 lg:col-span-5">
          {/* AI Integration Status Card (Never exposes API keys) */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot aria-hidden="true" className="h-4 w-4 text-violet-600" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  KI-Integration (Google Gemini)
                </h2>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                  isGeminiLive
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                )}
              >
                {isGeminiLive ? "Live API verbunden" : "Demo-Fallback aktiv"}
              </span>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">SDK-Architektur:</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-white">
                  @google/genai (Interactions API)
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">Konfiguriertes Modell:</dt>
                <dd className="font-mono font-medium text-violet-700 dark:text-violet-300">
                  {geminiModel}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">API-Schlüsselschutz:</dt>
                <dd className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                  Nur Server-seitig (Verborgen)
                </dd>
              </div>
            </dl>
          </section>

          {/* Database & Demo Mode Status Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database
                  aria-hidden="true"
                  className="h-4 w-4 text-blue-600"
                />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Datenbank & Demo-Modus
                </h2>
              </div>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                {isDemoMode ? "Expliziter Demo-Modus" : "Supabase Produktiv"}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {isDemoMode
                ? "Die Anwendung läuft im explizit aktivierten lokalen Demo-Modus (NEXT_PUBLIC_DEMO_MODE=true). Alle Änderungen an Tickets, Notizen und Artikeln werden lokal gespeichert."
                : "Die Anwendung ist mit Supabase PostgreSQL und Row Level Security (RLS) verbunden."}
            </p>

            {isDemoMode && (
              <button
                type="button"
                disabled={resettingDemo}
                onClick={handleResetDemoData}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                <span>
                  {resettingDemo
                    ? "Wird zurückgesetzt..."
                    : "Demo-Datenbestand auf Ausgangszustand zurücksetzen"}
                </span>
              </button>
            )}
          </section>

          {/* Application Info Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-3 text-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Anwendungsinformationen
            </h2>
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt className="text-slate-500">Produktname:</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  Muno DeskPilot (DeskPilot DE)
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Version:</dt>
                <dd className="font-mono text-slate-700 dark:text-slate-300">
                  v1.0.0-enterprise
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Stack:</dt>
                <dd className="text-slate-700 dark:text-slate-300">
                  Next.js App Router · TypeScript · Supabase · Gemini
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Supabase konfiguriert:</dt>
                <dd className="inline-flex items-center gap-1 font-medium">
                  <CheckCircle2
                    aria-hidden="true"
                    className={cn(
                      "h-3.5 w-3.5",
                      isSupabaseReady ? "text-emerald-600" : "text-slate-400"
                    )}
                  />
                  {isSupabaseReady ? "Ja" : "Nein (Lokaler Speicher)"}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
