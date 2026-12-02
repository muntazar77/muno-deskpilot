"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, UserPlus } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useToast } from "@/components/ui/toast-provider";

export function InviteAcceptClient({
  token,
  isAuthenticated,
  userEmail,
}: {
  token: string;
  isAuthenticated: boolean;
  userEmail: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAccept = async () => {
    setErrorMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Einladung konnte nicht angenommen werden."
        );
      }

      toast({
        title: "Einladung angenommen",
        description: "Sie sind dem Arbeitsbereich beigetreten.",
        variant: "success",
      });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Einladung konnte nicht angenommen werden."
      );
    } finally {
      setLoading(false);
    }
  };

  const nextUrl = encodeURIComponent(`/invite/${token}`);

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[var(--md-bg)] px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <BrandLogo />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-[var(--md-shadow-sm)] sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-blue-600">
            <UserPlus aria-hidden="true" className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Einladung zum MonoDesk-Arbeitsbereich
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Sie wurden eingeladen, einem Unternehmens-Arbeitsbereich in MonoDesk
            beizutreten. Aus Sicherheitsgründen muss Ihre angemeldete
            E-Mail-Adresse mit der Einladung übereinstimmen.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-left text-xs font-medium text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          {isAuthenticated ? (
            <div className="mt-6 space-y-3">
              <p className="text-xs text-slate-500">
                Angemeldet als{" "}
                <strong className="text-slate-900">{userEmail}</strong>
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={handleAccept}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                )}
                <span>Einladung jetzt annehmen</span>
              </button>
            </div>
          ) : (
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href={`/login?next=${nextUrl}`}
                className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Mit bestehendem Konto anmelden
              </Link>
              <Link
                href={`/register?next=${nextUrl}`}
                className="flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Neues Konto registrieren
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
