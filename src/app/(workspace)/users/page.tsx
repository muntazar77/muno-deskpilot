import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { UsersManagementClient } from "@/components/users/users-management-client";
import { canManageWorkspace, requireWorkspaceContext } from "@/lib/auth";
import {
  listOrganizationInvitations,
  listOrganizationMembers,
} from "@/lib/repository";

export default async function UsersPage() {
  const ctx = await requireWorkspaceContext();

  if (!canManageWorkspace(ctx.role)) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center shadow-[var(--md-shadow-xs)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600">
          <ShieldAlert aria-hidden="true" className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          Administrator-Berechtigung erforderlich
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          Die Mitglieder- und Einladungsverwaltung ist ausschließlich
          Administratoren dieses Arbeitsbereichs vorbehalten.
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

  const [members, invitations] = await Promise.all([
    listOrganizationMembers(ctx),
    listOrganizationInvitations(ctx),
  ]);

  return (
    <UsersManagementClient
      initialMembers={members}
      initialInvitations={invitations}
      currentUserId={ctx.userId}
      organizationName={ctx.organization.name}
    />
  );
}
