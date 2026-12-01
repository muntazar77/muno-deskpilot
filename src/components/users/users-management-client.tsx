"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Mail,
  MapPin,
  Search,
  Ticket as TicketIcon,
  UserCheck,
  UserX,
} from "lucide-react";
import { RoleBadge } from "@/components/ui/badges";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { useToast } from "@/components/ui/toast-provider";
import { formatGermanDateTime } from "@/lib/utils";
import {
  ROLE_LABELS,
  TicketWithRelations,
  USER_ROLES,
  UserProfile,
  UserRole,
} from "@/types/domain";

export function UsersManagementClient({
  initialUsers,
  currentAdmin,
  openTickets,
}: {
  initialUsers: UserProfile[];
  currentAdmin: UserProfile;
  openTickets: TicketWithRelations[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "Alle">("Alle");
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [assignTicketId, setAssignTicketId] = useState<string>("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    return initialUsers.filter((u) => {
      if (roleFilter !== "Alle" && u.role !== roleFilter) return false;
      if (search.trim().length > 0) {
        const q = search.trim().toLowerCase();
        return (
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q) ||
          u.job_title.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [initialUsers, roleFilter, search]);

  const handleUpdateUser = async (
    userId: string,
    patch: { role?: UserRole; is_active?: boolean }
  ) => {
    setUpdatingId(userId);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Benutzer konnte nicht aktualisiert werden."
        );
      }
      toast({
        title: "Benutzerberechtigung aktualisiert",
        description: `${data.user.full_name} ist nun ${
          ROLE_LABELS[data.user.role as UserRole]
        } (${data.user.is_active ? "Aktiv" : "Deaktiviert"}).`,
        variant: "success",
      });
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser(data.user);
      }
      router.refresh();
    } catch (err) {
      toast({
        title: "Änderung abgelehnt",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAssignAgentToTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !assignTicketId) return;
    setUpdatingId(selectedUser.id);
    try {
      const res = await fetch(`/api/tickets/${assignTicketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assigned_agent_id: selectedUser.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Ticket-Zuweisung fehlgeschlagen.");
      }
      toast({
        title: `Ticket #${data.ticket.ticket_number} zugewiesen`,
        description: `Zuständig: ${selectedUser.full_name}`,
        variant: "success",
      });
      setAssignTicketId("");
      router.refresh();
    } catch (err) {
      toast({
        title: "Fehler bei Ticket-Zuweisung",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Benutzerverwaltung
            </h1>
            <span className="rounded-md bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              Nur Administratoren
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Verwalten Sie Rollenberechtigungen (Administrator, IT-Agent,
            Mitarbeiter), Kontostatus und direkte Ticket-Zuweisungen.
          </p>
        </div>
      </div>

      {/* Search & Role Filter */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Benutzer durchsuchen"
              placeholder="Nach Name, E-Mail-Adresse, Abteilung oder Position suchen..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              aria-label="Nach Rolle filtern"
              value={roleFilter}
              onChange={(e) =>
                setRoleFilter(e.target.value as UserRole | "Alle")
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="Alle">Rolle: Alle Benutzer ({initialUsers.length})</option>
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="users-table-caption"
          className="table-wrapper dp-scroller"
        >
          <table className="dp-table text-left text-xs">
            <caption id="users-table-caption" className="sr-only">
              Verzeichnis aller Unternehmensbenutzer und IT-Support-Spezialisten
            </caption>
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-400">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Name & E-Mail
                </th>
                <th scope="col" className="px-4 py-3">
                  Abteilung & Position
                </th>
                <th scope="col" className="px-4 py-3">
                  Systemrolle
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Verwaltung
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentAdmin.id;
                return (
                  <tr
                    key={u.id}
                    className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <th scope="row" className="px-4 py-3.5 font-normal">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600/10 text-xs font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                          {u.avatar_initials}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {u.full_name}{" "}
                            {isSelf && (
                              <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                Sie
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </th>

                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        {u.department}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {u.job_title} · {u.location}
                      </p>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <RoleBadge role={u.role} />
                        <select
                          aria-label={`Rolle für ${u.full_name} ändern`}
                          disabled={isSelf || updatingId === u.id}
                          value={u.role}
                          onChange={(e) =>
                            handleUpdateUser(u.id, {
                              role: e.target.value as UserRole,
                            })
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          {USER_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      {u.is_active ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          <UserCheck aria-hidden="true" className="h-3 w-3" />
                          Aktiv
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          <UserX aria-hidden="true" className="h-3 w-3" />
                          Deaktiviert
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {!isSelf && (
                          <button
                            type="button"
                            disabled={updatingId === u.id}
                            onClick={() =>
                              handleUpdateUser(u.id, {
                                is_active: !u.is_active,
                              })
                            }
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {u.is_active ? "Deaktivieren" : "Aktivieren"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedUser(u)}
                          className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 cursor-pointer"
                        >
                          Details & Zuweisung
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Details & Direct Ticket Assignment Modal */}
      <ModalDialog
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={
          selectedUser
            ? `Benutzerdetails: ${selectedUser.full_name}`
            : "Benutzerdetails"
        }
        description="Stammdaten, Rollenberechtigungen und direkte Ticket-Zuweisung für IT-Agents."
      >
        {selectedUser && (
          <div className="space-y-5 text-xs">
            <div className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                {selectedUser.avatar_initials}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {selectedUser.full_name}
                  </p>
                  <RoleBadge role={selectedUser.role} />
                </div>
                <p className="mt-0.5 text-slate-500">
                  {selectedUser.job_title} · {selectedUser.department}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <dt className="text-[11px] text-slate-400">E-Mail-Adresse</dt>
                <dd className="mt-1 flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                  <Mail aria-hidden="true" className="h-3.5 w-3.5 text-slate-400" />
                  {selectedUser.email}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <dt className="text-[11px] text-slate-400">Standort & Telefon</dt>
                <dd className="mt-1 flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                  <MapPin
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-slate-400"
                  />
                  {selectedUser.location || "München"} ·{" "}
                  {selectedUser.phone || "Keine Durchwahl"}
                </dd>
              </div>
            </dl>

            {(selectedUser.role === "agent" || selectedUser.role === "admin") &&
              selectedUser.is_active && (
                <form
                  onSubmit={handleAssignAgentToTicket}
                  className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3 dark:border-blue-900/50 dark:bg-blue-950/20"
                >
                  <div className="flex items-center gap-2 font-semibold text-blue-950 dark:text-blue-200">
                    <TicketIcon aria-hidden="true" className="h-4 w-4" />
                    <span>
                      Offenes Ticket direkt an {selectedUser.full_name} zuweisen
                    </span>
                  </div>
                  <select
                    aria-label="Ticket zur Zuweisung auswählen"
                    value={assignTicketId}
                    onChange={(e) => setAssignTicketId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="">Bitte offenes Ticket wählen...</option>
                    {openTickets.map((t) => (
                      <option key={t.id} value={t.id}>
                        #{t.ticket_number} — {t.title} ({t.priority})
                      </option>
                    ))}
                  </select>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!assignTicketId}
                      className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                    >
                      Ticket jetzt zuweisen
                    </button>
                  </div>
                </form>
              )}

            <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-400 dark:border-slate-800">
              <span>
                Registriert am: {formatGermanDateTime(selectedUser.created_at)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Schließen
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
