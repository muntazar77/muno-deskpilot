"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, Plus } from "lucide-react";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { useToast } from "@/components/ui/toast-provider";
import { CreateTicketInput, createTicketSchema } from "@/lib/validations";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  UserProfile,
} from "@/types/domain";

export function CreateTicketDialog({
  agents = [],
  canAssignAgent = false,
  buttonLabel = "Neues Ticket",
  buttonClassName,
}: {
  agents?: UserProfile[];
  canAssignAgent?: boolean;
  buttonLabel?: string;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateTicketInput>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "Microsoft 365",
      priority: "Mittel",
      affected_device: "",
      assigned_agent_id: null,
    },
  });

  const onSubmit = async (values: CreateTicketInput) => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          assigned_agent_id: values.assigned_agent_id || null,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ticket konnte nicht angelegt werden.");
      }

      toast({
        title: `Ticket #${data.ticket.ticket_number} erstellt`,
        description: `„${data.ticket.title}“ wurde erfolgreich im Service Desk erfasst.`,
        variant: "success",
      });
      reset();
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast({
        title: "Fehler beim Erstellen",
        description:
          err instanceof Error ? err.message : "Bitte prüfen Sie Ihre Eingaben.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          buttonClassName ||
          "inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
        }
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
        <span>{buttonLabel}</span>
      </button>

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Neues IT-Support-Ticket erfassen"
        description="Beschreiben Sie die technische Störung oder Service-Anfrage möglichst präzise. Unsere SLA-Fristen berechnen sich automatisch nach der Priorität."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="ticket-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Betreff der Störung / Anfrage *
            </label>
            <input
              id="ticket-title"
              type="text"
              autoFocus
              placeholder="z. B. Outlook startet nicht nach Windows 11 Update"
              {...register("title")}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {errors.title && (
              <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ticket-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Kategorie *
              </label>
              <select
                id="ticket-category"
                {...register("category")}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {TICKET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ticket-priority"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Dringlichkeit / Priorität *
              </label>
              <select
                id="ticket-priority"
                {...register("priority")}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {TICKET_PRIORITIES.map((prio) => (
                  <option key={prio} value={prio}>
                    {prio}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ticket-device"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Betroffenes Gerät / Inventarname (optional)
              </label>
              <input
                id="ticket-device"
                type="text"
                placeholder="z. B. NB-MUC-0142 oder PRN-HAM-LOG01"
                {...register("affected_device")}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            {canAssignAgent && agents.length > 0 && (
              <div>
                <label
                  htmlFor="ticket-agent"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Zuständiger IT-Agent (optional)
                </label>
                <select
                  id="ticket-agent"
                  {...register("assigned_agent_id")}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">Nicht zugewiesen (Eingangskorb)</option>
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.full_name} ({ag.department})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="ticket-description"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Detaillierte Fehlerbeschreibung *
            </label>
            <textarea
              id="ticket-description"
              rows={4}
              placeholder="Welche Fehlermeldung erscheint? Seit wann tritt das Problem auf? Was wurde bereits getestet?"
              {...register("description")}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {errors.description && (
              <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting && (
                <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
              )}
              <span>Ticket jetzt erstellen</span>
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
