import React from "react";
import { cn } from "@/lib/utils";
import {
  ArticleStatus,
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
    Neu: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70",
    "In Bearbeitung":
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70",
    "Wartet auf Benutzer":
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
    Eskaliert:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
    Gelöst:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
    Geschlossen:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  };

  const dotColors: Record<TicketStatus, string> = {
    Neu: "bg-blue-600 dark:bg-blue-400",
    "In Bearbeitung": "bg-indigo-600 dark:bg-indigo-400",
    "Wartet auf Benutzer": "bg-amber-500 dark:bg-amber-400",
    Eskaliert: "bg-rose-600 dark:bg-rose-400",
    Gelöst: "bg-emerald-600 dark:bg-emerald-400",
    Geschlossen: "bg-slate-400 dark:bg-slate-500",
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
    Kritisch:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/70",
    Hoch: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70",
    Mittel:
      "bg-amber-50/80 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
    Niedrig:
      "bg-emerald-50/80 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
  };

  const dotColors: Record<TicketPriority, string> = {
    Kritisch: "bg-red-600 dark:bg-red-400",
    Hoch: "bg-orange-500 dark:bg-orange-400",
    Mittel: "bg-amber-500 dark:bg-amber-400",
    Niedrig: "bg-emerald-500 dark:bg-emerald-400",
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
        "inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300",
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
    admin:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
    agent:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
    employee:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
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
    <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
      Veröffentlicht
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Entwurf
    </span>
  );
}
