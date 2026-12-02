"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Loader2, LogOut, Plus } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useToast } from "@/components/ui/toast-provider";

export function OnboardingClient({
  userEmail,
  userName,
}: {
  userEmail: string;
  userName: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [orgName, setOrgName] = useState("");
  const [creating, setCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setCreating(true);

    try {
      const res = await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: orgName }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Arbeitsbereich konnte nicht erstellt werden."
        );
      }

      toast({
        title: `Arbeitsbereich „${data.organization.name}“ erstellt`,
        description: "Sie wurden als Administrator eingerichtet.",
        variant: "success",
      });
      // Full navigation so server components receive the fresh workspace cookie
      window.location.assign("/dashboard");
      return;
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Arbeitsbereich konnte nicht erstellt werden."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[var(--md-bg)] px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-6 flex items-center justify-between">
          <BrandLogo />
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Abmelden</span>
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-[var(--md-shadow-sm)] sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600">
              <Building2 aria-hidden="true" className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Willkommen, {userName}
              </h1>
              <p className="text-xs text-slate-500">
                Angemeldet als {userEmail}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-600">
            Ihr Konto ist noch keinem Unternehmens-Arbeitsbereich zugeordnet.
            Erstellen Sie einen neuen Arbeitsbereich für Ihr IT-Team oder öffnen
            Sie einen erhaltenen Einladungslink.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleCreateOrg} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="org-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Name Ihres Unternehmens / Arbeitsbereichs *
              </label>
              <input
                id="org-name"
                type="text"
                required
                minLength={2}
                placeholder="z. B. Musterbau GmbH"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {creating ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : (
                <Plus aria-hidden="true" className="h-4 w-4" />
              )}
              <span>Neuen Arbeitsbereich erstellen</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
