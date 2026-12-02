"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bot,
  Building2,
  CheckCircle2,
  Database,
  Save,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { RoleBadge } from "@/components/ui/badges";
import { useToast } from "@/components/ui/toast-provider";
import { cn } from "@/lib/utils";
import { Organization, UserProfile, UserRole } from "@/types/domain";

export function SettingsClient({
  profile,
  organization,
  role,
  memberCount,
  isSupabaseReady,
  isGeminiLive,
  geminiModel,
}: {
  profile: UserProfile;
  organization: Organization;
  role: UserRole;
  memberCount: number;
  isSupabaseReady: boolean;
  isGeminiLive: boolean;
  geminiModel: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  // Personal Profile
  const [fullName, setFullName] = useState(profile.full_name);
  const [department, setDepartment] = useState(profile.department);
  const [jobTitle, setJobTitle] = useState(profile.job_title);
  const [phone, setPhone] = useState(profile.phone || "");
  const [location, setLocation] = useState(profile.location || "");
  const [savingProfile, setSavingProfile] = useState(false);

  // Organization Settings (Admin only)
  const [orgName, setOrgName] = useState(organization.name);
  const [ticketPrefix, setTicketPrefix] = useState(
    organization.settings?.ticket_prefix || "MD"
  );
  const [savingOrg, setSavingOrg] = useState(false);

  const isAdmin = role === "admin";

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
      const data = (await res.json().catch(() => ({}))) as { error?: string };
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

  const handleSaveOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      const res = await fetch("/api/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: orgName,
          ticketPrefix: ticketPrefix.toUpperCase(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        organization?: { name: string };
        error?: string;
      };
      if (!res.ok || !data.organization) {
        throw new Error(
          data.error || "Organisationseinstellungen konnten nicht gespeichert werden."
        );
      }
      toast({
        title: "Arbeitsbereich aktualisiert",
        description: `Einstellungen für „${data.organization.name}“ gespeichert.`,
        variant: "success",
      });
      router.refresh();
    } catch (err) {
      toast({
        title: "Fehler beim Speichern",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setSavingOrg(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Einstellungen
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          Persönliches Profil, Organisationseinstellungen, Mitgliederübersicht
          und Integrationsstatus.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-[var(--md-shadow-xs)]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <User aria-hidden="true" className="h-4 w-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Persönliches Benutzerprofil
                </h2>
              </div>
              <RoleBadge role={role} />
            </div>

            <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Vollständiger Name *
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    E-Mail-Adresse
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    disabled
                    value={profile.email}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-dept"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Abteilung *
                  </label>
                  <input
                    id="profile-dept"
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-title"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Position *
                  </label>
                  <input
                    id="profile-title"
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-phone"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Telefonnummer / Durchwahl
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-location"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Standort / Büro
                  </label>
                  <input
                    id="profile-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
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

          {/* Organization Settings */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-[var(--md-shadow-xs)]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Building2
                  aria-hidden="true"
                  className="h-4 w-4 text-blue-600"
                />
                <h2 className="text-sm font-bold text-slate-900">
                  Organisation & Arbeitsbereich
                </h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {organization.slug}
              </span>
            </div>

            <form onSubmit={handleSaveOrganization} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="org-name-input"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Organisationsname
                  </label>
                  <input
                    id="org-name-input"
                    type="text"
                    disabled={!isAdmin}
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="org-prefix-input"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Ticket-Präfix
                  </label>
                  <input
                    id="org-prefix-input"
                    type="text"
                    disabled={!isAdmin}
                    maxLength={5}
                    value={ticketPrefix}
                    onChange={(e) =>
                      setTicketPrefix(e.target.value.toUpperCase())
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              {isAdmin && (
                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={savingOrg}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Save aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>
                      {savingOrg
                        ? "Wird gespeichert..."
                        : "Arbeitsbereich speichern"}
                    </span>
                  </button>
                </div>
              )}
            </form>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-6 lg:col-span-5">
          {/* Members Summary Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-[var(--md-shadow-xs)] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users aria-hidden="true" className="h-4 w-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900">Mitglieder</h2>
              </div>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-700">
                {memberCount} aktiv
              </span>
            </div>
            <p className="text-xs text-slate-600">
              In Ihrem Arbeitsbereich <strong>{organization.name}</strong> sind
              derzeit {memberCount} Mitglieder registriert.
            </p>
            {isAdmin && (
              <Link
                href="/users"
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Mitglieder & Einladungen verwalten →
              </Link>
            )}
          </section>

          {/* AI Configuration Status */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-[var(--md-shadow-xs)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot aria-hidden="true" className="h-4 w-4 text-violet-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  KI-Integration (Google Gemini)
                </h2>
              </div>
              <span
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[10px] font-semibold",
                  isGeminiLive
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                )}
              >
                {isGeminiLive ? "Konfiguriert" : "Nicht konfiguriert"}
              </span>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <dt className="text-slate-500">SDK:</dt>
                <dd className="font-mono font-medium text-slate-900">
                  @google/genai
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Modell:</dt>
                <dd className="font-mono font-medium text-violet-700">
                  {geminiModel}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Schlüsselschutz:</dt>
                <dd className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                  Nur serverseitig
                </dd>
              </div>
            </dl>
          </section>

          {/* Application & Database Info */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-[var(--md-shadow-xs)] space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <Database aria-hidden="true" className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Anwendungsinformationen
              </h2>
            </div>
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt className="text-slate-500">Produkt:</dt>
                <dd className="font-semibold text-slate-900">MonoDesk</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Sprache:</dt>
                <dd className="text-slate-700">Deutsch (de-DE)</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Datenbank & Auth:</dt>
                <dd className="inline-flex items-center gap-1 font-medium text-slate-800">
                  <CheckCircle2
                    aria-hidden="true"
                    className={cn(
                      "h-3.5 w-3.5",
                      isSupabaseReady ? "text-emerald-600" : "text-amber-500"
                    )}
                  />
                  {isSupabaseReady
                    ? "Supabase PostgreSQL"
                    : "Nicht konfiguriert"}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
