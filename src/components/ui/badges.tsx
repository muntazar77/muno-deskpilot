import React from "react";
import { cn } from "@/lib/utils";
import {
  ArticleStatus,
  InvitationStatus,
  ROLE_LABELS,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "@/types/domain";

export function StatusBadge({
  status,
  className,
}: {
  status: TicketStatus;
  className?: string;
}) {
  const styles: Record<TicketStatus, string> = {
    Neu: "bg-blue-50 text-blue-700 border-blue-200",
    "In Bearbeitung": "bg-indigo-50 text-indigo-700 border-indigo-200",
    "Wartet auf Benutzer": "bg-amber-50 text-amber-800 border-amber-200",
    Eskaliert: "bg-rose-50 text-rose-700 border-rose-200",
    Gelöst: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Geschlossen: "bg-slate-100 text-slate-700 border-slate-200",
  };

  const dotColors: Record<TicketStatus, string> = {
    Neu: "bg-blue-600",
    "In Bearbeitung": "bg-indigo-600",
    "Wartet auf Benutzer": "bg-amber-500",
    Eskaliert: "bg-rose-600",
    Gelöst: "bg-emerald-600",
    Geschlossen: "bg-slate-400",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        styles[status],
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotColors[status])}
      />
      {status}
    </span>
  );
}

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TicketPriority;
  className?: string;
}) {
  const styles: Record<TicketPriority, string> = {
    Kritisch: "bg-red-50 text-red-700 border-red-200",
    Hoch: "bg-orange-50 text-orange-700 border-orange-200",
    Mittel: "bg-amber-50/80 text-amber-800 border-amber-200",
    Niedrig: "bg-emerald-50/80 text-emerald-700 border-emerald-200",
  };

  const dotColors: Record<TicketPriority, string> = {
    Kritisch: "bg-red-600",
    Hoch: "bg-orange-500",
    Mittel: "bg-amber-500",
    Niedrig: "bg-emerald-500",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        styles[priority],
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotColors[priority])}
      />
      {priority}
    </span>
  );
}

export function CategoryBadge({
  category,
  className,
}: {
  category: TicketCategory;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 whitespace-nowrap",
        className
      )}
    >
      {category}
    </span>
  );
}

export function RoleBadge({
  role,
  className,
}: {
  role: UserRole;
  className?: string;
}) {
  const styles: Record<UserRole, string> = {
    admin: "bg-violet-50 text-violet-700 border-violet-200",
    agent: "bg-blue-50 text-blue-700 border-blue-200",
    employee: "bg-slate-100 text-slate-700 border-slate-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        styles[role],
        className
      )}
    >
      {ROLE_LABELS[role]}
    </span>
  );
}

export function ArticleStatusBadge({ status }: { status: ArticleStatus }) {
  return status === "Published" ? (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
      Veröffentlicht
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Entwurf
    </span>
  );
}

export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  const map: Record<InvitationStatus, { label: string; style: string }> = {
    pending: {
      label: "Ausstehend",
      style: "border-amber-200 bg-amber-50 text-amber-800",
    },
    accepted: {
      label: "Angenommen",
      style: "border-emerald-200 bg-emerald-50 text-emerald-700",
    },
    revoked: {
      label: "Widerrufen",
      style: "border-slate-200 bg-slate-100 text-slate-600",
    },
    expired: {
      label: "Abgelaufen",
      style: "border-rose-200 bg-rose-50 text-rose-700",
    },
  };
  const cfg = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        cfg.style
      )}
    >
      {cfg.label}
    </span>
  );
}
