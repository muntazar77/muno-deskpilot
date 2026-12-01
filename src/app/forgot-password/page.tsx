"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[var(--dp-bg)] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Passwort zurücksetzen
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Geben Sie Ihre geschäftliche E-Mail-Adresse ein, um einen sicheren
          Wiederherstellungslink zu erhalten.
        </p>

        {submitted ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-900 dark:bg-emerald-950/50">
            <div className="flex items-start gap-3">
              <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
              />
              <div className="text-xs text-emerald-900 dark:text-emerald-200">
                <p className="font-semibold">Wiederherstellungslink gesendet</p>
                <p className="mt-1">
                  Sofern ein Konto für <strong>{email}</strong> existiert, wurde
                  eine Anleitung zum Zurücksetzen des Passworts versendet.
                </p>
                <div className="mt-3">
                  <Link
                    href="/reset-password"
                    className="font-semibold text-blue-700 underline dark:text-blue-300"
                  >
                    Direkt zur Passwort-Neuvergabe (Demo-Vorschau) →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                E-Mail-Adresse *
              </label>
              <input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                required
                placeholder="name@deskpilot.de"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Mail aria-hidden="true" className="h-4 w-4" />
              <span>Link zum Zurücksetzen senden</span>
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-slate-200 pt-4 text-center dark:border-slate-800">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            Zurück zur Anmeldung
          </Link>
        </div>
      </div>
    </div>
  );
}
