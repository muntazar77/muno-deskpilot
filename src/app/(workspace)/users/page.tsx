import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { UsersManagementClient } from "@/components/users/users-management-client";
import { canManageUsers, requireAuth } from "@/lib/auth";
import { listAllProfiles, listTickets } from "@/lib/repository";

export default async function UsersPage() {
  const user = await requireAuth();

  if (!canManageUsers(user)) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/60">
          <ShieldAlert aria-hidden="true" className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Administrator-Berechtigung erforderlich
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Die Benutzer- und Rollenverwaltung (`/users`) ist ausschließlich
          Administratoren vorbehalten. Im Demo-Modus können Sie oben rechts im
          Rollenwechsler jederzeit zu <strong>Lukas Weber (Administrator)</strong>{" "}
          wechseln.
        </p>
        <div className="mt-6">
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Zurück zum Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const [profiles, ticketsResult] = await Promise.all([
    listAllProfiles(user),
    listTickets(user, { pageSize: 50 }),
  ]);

  const openTickets = ticketsResult.items.filter(
    (t) => t.status !== "Geschlossen"
  );

  return (
    <UsersManagementClient
      initialUsers={profiles}
      currentAdmin={user}
      openTickets={openTickets}
    />
  );
}
