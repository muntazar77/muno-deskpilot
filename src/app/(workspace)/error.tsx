"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-auto my-12 max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm dark:border-rose-900/60 dark:bg-slate-900"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/60">
        <AlertTriangle aria-hidden="true" className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
        Ein unerwarteter Fehler ist aufgetreten
      </h2>
      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {error.message ||
          "Die angeforderte Ansicht konnte nicht geladen werden. Bitte versuchen Sie es erneut."}
      </p>
      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
        >
          <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Ansicht neu laden</span>
        </button>
      </div>
    </div>
  );
}
