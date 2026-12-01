"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return;
    toast({
      title: "Passwort erfolgreich aktualisiert",
      description: "Sie können sich nun mit Ihrem neuen Passwort anmelden.",
      variant: "success",
    });
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[var(--dp-bg)] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Neues Passwort festlegen
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Wählen Sie ein sicheres Passwort mit mindestens 8 Zeichen für Ihr
          DeskPilot-Konto.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="new-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Neues Passwort *
            </label>
            <div className="relative mt-1.5">
              <input
                id="new-password"
                name="new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={
                  showPassword ? "Passwort verbergen" : "Passwort anzeigen"
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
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
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            <KeyRound aria-hidden="true" className="h-4 w-4" />
            <span>Passwort speichern</span>
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          <Link href="/login" className="font-semibold text-blue-600 hover:underline">
            Abbrechen und zur Anmeldung
          </Link>
        </p>
      </div>
    </div>
  );
}
