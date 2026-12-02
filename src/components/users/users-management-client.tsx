"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Loader2,
  Mail,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  XCircle,
} from "lucide-react";
import { InvitationStatusBadge, RoleBadge } from "@/components/ui/badges";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { useToast } from "@/components/ui/toast-provider";
import { formatGermanDateTime } from "@/lib/utils";
import {
  InvitationRecord,
  MemberWithProfile,
  ROLE_LABELS,
  USER_ROLES,
  UserRole,
} from "@/types/domain";

export function UsersManagementClient({
  initialMembers,
  initialInvitations,
  currentUserId,
  organizationName,
}: {
  initialMembers: MemberWithProfile[];
  initialInvitations: InvitationRecord[];
  currentUserId: string;
  organizationName: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "Alle">("Alle");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Invite Member modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("agent");
  const [inviting, setInviting] = useState(false);
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(
    null
  );
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Remove member confirmation modal
  const [memberToRemove, setMemberToRemove] =
    useState<MemberWithProfile | null>(null);

  const filteredMembers = useMemo(() => {
    return initialMembers.filter((m) => {
      if (roleFilter !== "Alle" && m.role !== roleFilter) return false;
      if (search.trim().length > 0) {
        const q = search.trim().toLowerCase();
        return (
          m.profile.full_name.toLowerCase().includes(q) ||
          m.profile.email.toLowerCase().includes(q) ||
          m.profile.department.toLowerCase().includes(q) ||
          m.profile.job_title.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [initialMembers, roleFilter, search]);

  const handleUpdateMember = async (
    memberId: string,
    patch: { role?: UserRole; status?: "active" | "suspended" }
  ) => {
    setUpdatingId(memberId);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, ...patch }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        member?: {
          profile: { full_name: string };
          role: UserRole;
          status: "active" | "suspended";
        };
        error?: string;
      };
      if (!res.ok || !data.member) {
        throw new Error(
          data.error || "Mitglied konnte nicht aktualisiert werden."
        );
      }
      toast({
        title: "Mitglied aktualisiert",
        description: `${data.member.profile.full_name}: ${
          ROLE_LABELS[data.member.role as UserRole]
        } (${data.member.status === "active" ? "Aktiv" : "Gesperrt"}).`,
        variant: "success",
      });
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

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;
    setUpdatingId(memberToRemove.id);
    try {
      const res = await fetch(`/api/users/${memberToRemove.id}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Mitglied konnte nicht entfernt werden.");
      }
      toast({
        title: "Mitglied entfernt",
        description: `${memberToRemove.profile.full_name} hat keinen Zugriff mehr auf ${organizationName}.`,
        variant: "info",
      });
      setMemberToRemove(null);
      router.refresh();
    } catch (err) {
      toast({
        title: "Entfernen fehlgeschlagen",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSendInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setGeneratedInviteUrl(null);
    try {
      const res = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        inviteUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.inviteUrl) {
        throw new Error(data.error || "Einladung konnte nicht erstellt werden.");
      }
      setGeneratedInviteUrl(data.inviteUrl);
      toast({
        title: "Einladung erstellt",
        description: `Einladungslink für ${inviteEmail} generiert.`,
        variant: "success",
      });
      setInviteEmail("");
      router.refresh();
    } catch (err) {
      toast({
        title: "Einladung fehlgeschlagen",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setInviting(false);
    }
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    try {
      const res = await fetch(`/api/invitations/${invitationId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(d.error || "Widerrufen fehlgeschlagen.");
      }
      toast({
        title: "Einladung widerrufen",
        variant: "info",
      });
      router.refresh();
    } catch (err) {
      toast({
        title: "Fehler",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    }
  };

  const handleCopyInviteUrl = async () => {
    if (!generatedInviteUrl) return;
    try {
      await navigator.clipboard.writeText(generatedInviteUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      toast({
        title: "Kopieren fehlgeschlagen",
        description: "Bitte kopieren Sie den Einladungslink manuell.",
        variant: "error",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Mitglieder & Einladungen
            </h1>
            <span className="rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700">
              Administrator
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Verwalten Sie Mitglieder, Rollen und Einladungen für{" "}
            <strong>{organizationName}</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setGeneratedInviteUrl(null);
            setInviteOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
        >
          <UserPlus aria-hidden="true" className="h-4 w-4" />
          <span>Mitglied einladen</span>
        </button>
      </div>

      {/* Filter */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--md-shadow-xs)]">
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
              aria-label="Mitglieder durchsuchen"
              placeholder="Nach Name, E-Mail-Adresse oder Abteilung suchen..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              aria-label="Nach Rolle filtern"
              value={roleFilter}
              onChange={(e) =>
                setRoleFilter(e.target.value as UserRole | "Alle")
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="Alle">
                Rolle: Alle ({initialMembers.length})
              </option>
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Members Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[var(--md-shadow-xs)]">
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="members-table-caption"
          className="table-wrapper"
        >
          <table className="md-table text-left text-xs">
            <caption id="members-table-caption" className="sr-only">
              Mitglieder des Arbeitsbereichs
            </caption>
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Name & E-Mail
                </th>
                <th scope="col" className="px-4 py-3">
                  Abteilung & Position
                </th>
                <th scope="col" className="px-4 py-3">
                  Rolle
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Aktionen
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-xs text-slate-500"
                  >
                    Keine passenden Mitglieder gefunden.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((m) => {
                const isSelf = m.user_id === currentUserId;
                return (
                  <tr key={m.id} className="transition hover:bg-slate-50">
                    <th scope="row" className="px-4 py-3.5 font-normal">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-xs font-bold text-blue-700">
                          {m.profile.avatar_initials}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {m.profile.full_name}{" "}
                            {isSelf && (
                              <span className="ml-1 rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                Sie
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {m.profile.email}
                          </p>
                        </div>
                      </div>
                    </th>

                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">
                        {m.profile.department}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {m.profile.job_title}
                      </p>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <RoleBadge role={m.role} />
                        <select
                          aria-label={`Rolle für ${m.profile.full_name} ändern`}
                          disabled={isSelf || updatingId === m.id}
                          value={m.role}
                          onChange={(e) =>
                            handleUpdateMember(m.id, {
                              role: e.target.value as UserRole,
                            })
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 disabled:opacity-50 cursor-pointer"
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
                      {m.status === "active" ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                          <UserCheck aria-hidden="true" className="h-3 w-3" />
                          Aktiv
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          <UserX aria-hidden="true" className="h-3 w-3" />
                          Gesperrt
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      {!isSelf && (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={updatingId === m.id}
                            onClick={() =>
                              handleUpdateMember(m.id, {
                                status:
                                  m.status === "active"
                                    ? "suspended"
                                    : "active",
                              })
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {m.status === "active" ? "Sperren" : "Aktivieren"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setMemberToRemove(m)}
                            aria-label={`${m.profile.full_name} entfernen`}
                            className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending & Historical Invitations */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[var(--md-shadow-xs)]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Einladungen</h2>
            <p className="text-xs text-slate-500">
              Übersicht aller versendeten Arbeitsbereich-Einladungen
            </p>
          </div>
          <span className="text-xs text-slate-500">
            {initialInvitations.length} Einträge
          </span>
        </div>

        {initialInvitations.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            Noch keine Einladungen erstellt.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {initialInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <Mail aria-hidden="true" className="h-4 w-4 text-slate-400" />
                  <div>
                    <p className="font-semibold text-slate-900">{inv.email}</p>
                    <p className="text-[11px] text-slate-500">
                      Eingeladen von {inv.inviter_name} · Gültig bis{" "}
                      {formatGermanDateTime(inv.expires_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <RoleBadge role={inv.role} />
                  <InvitationStatusBadge status={inv.status} />
                  {inv.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleRevokeInvitation(inv.id)}
                      aria-label={`Einladung für ${inv.email} widerrufen`}
                      title="Einladung widerrufen"
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <XCircle aria-hidden="true" className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Invite Member Modal */}
      <ModalDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Neues Mitglied einladen"
        description={`Erstellen Sie einen persönlichen Einladungslink für ${organizationName}.`}
      >
        <form onSubmit={handleSendInvitation} className="space-y-4">
          <div>
            <label
              htmlFor="invite-email"
              className="block text-xs font-semibold text-slate-700"
            >
              Geschäftliche E-Mail-Adresse *
            </label>
            <input
              id="invite-email"
              type="email"
              required
              placeholder="kollege@unternehmen.de"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="invite-role"
              className="block text-xs font-semibold text-slate-700"
            >
              Zugewiesene Rolle *
            </label>
            <select
              id="invite-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as UserRole)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="employee">Mitarbeiter (Eigene Tickets)</option>
              <option value="agent">IT-Agent (Support & KI-Assistent)</option>
              <option value="admin">Administrator (Vollzugriff)</option>
            </select>
          </div>

          {generatedInviteUrl && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              <p className="font-semibold">
                Einladungslink erstellt (7 Tage gültig):
              </p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={generatedInviteUrl}
                  aria-label="Einladungslink"
                  className="w-full rounded border border-emerald-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-800"
                />
                <button
                  type="button"
                  onClick={handleCopyInviteUrl}
                  className="inline-flex shrink-0 items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  {copiedUrl ? (
                    <Check aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : (
                    <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedUrl ? "Kopiert" : "Kopieren"}</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Schließen
            </button>
            <button
              type="submit"
              disabled={inviting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              {inviting && (
                <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
              )}
              <span>Einladungslink generieren</span>
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Remove Member Confirmation */}
      <ModalDialog
        open={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        title={
          memberToRemove
            ? `${memberToRemove.profile.full_name} aus dem Arbeitsbereich entfernen?`
            : "Mitglied entfernen?"
        }
        description="Die Person verliert den Zugriff auf alle Tickets und Wissensartikel dieses Arbeitsbereichs."
        maxWidthClass="max-w-md"
      >
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => setMemberToRemove(null)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Abbrechen
          </button>
          <button
            type="button"
            disabled={Boolean(updatingId)}
            onClick={handleRemoveMember}
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
          >
            Mitglied entfernen
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
