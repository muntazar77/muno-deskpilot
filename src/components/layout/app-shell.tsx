"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Bot,
  Building2,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { RoleBadge } from "@/components/ui/badges";
import { CreateTicketDialog } from "@/components/ui/create-ticket-dialog";
import { useToast } from "@/components/ui/toast-provider";
import { cn } from "@/lib/utils";
import {
  MembershipWithOrganization,
  Organization,
  ROLE_LABELS,
  UserProfile,
  UserRole,
} from "@/types/domain";

export function AppShell({
  profile,
  organization,
  memberships,
  role,
  agents,
  children,
}: {
  profile: UserProfile;
  organization: Organization;
  memberships: MembershipWithOrganization[];
  role: UserRole;
  agents: UserProfile[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [switchingOrg, setSwitchingOrg] = useState(false);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      router.push("/tickets");
      return;
    }
    router.push(`/tickets?search=${encodeURIComponent(trimmed)}`);
  };

  const handleSwitchOrganization = async (orgId: string) => {
    if (orgId === organization.id) return;
    setSwitchingOrg(true);
    try {
      const res = await fetch("/api/organizations/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: orgId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        organization?: { name: string };
        error?: string;
      };
      if (!res.ok || !data.organization) {
        throw new Error(data.error || "Arbeitsbereich konnte nicht gewechselt werden.");
      }
      toast({
        title: `Arbeitsbereich gewechselt`,
        description: data.organization.name,
        variant: "info",
      });
      router.refresh();
    } catch (err) {
      toast({
        title: "Fehler beim Wechsel",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setSwitchingOrg(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast({
      title: "Erfolgreich abgemeldet",
      description: "Ihre Sitzung wurde beendet.",
      variant: "info",
    });
    router.push("/login");
    router.refresh();
  };

  const isStaff = role === "admin" || role === "agent";
  const isAdmin = role === "admin";

  const operationalLinks = [
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      visible: true,
    },
    {
      href: "/tickets",
      label: "Tickets",
      icon: Ticket,
      visible: true,
    },
    {
      href: "/ai-assistant",
      label: "AI Assistant",
      icon: Bot,
      visible: isStaff,
      aiAccent: true,
    },
  ];

  const workspaceLinks = [
    {
      href: "/knowledge-base",
      label: "Wissensdatenbank",
      icon: BookOpen,
      visible: true,
    },
    {
      href: "/users",
      label: "Mitglieder",
      icon: Users,
      visible: isAdmin,
    },
    {
      href: "/settings",
      label: "Einstellungen",
      icon: Settings,
      visible: true,
    },
  ];

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <Link
            href="/dashboard"
            onClick={() => isMobile && setMobileOpen(false)}
            className="focus:outline-none"
          >
            <BrandLogo compact={collapsed && !isMobile} />
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Menü schließen"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={
                collapsed ? "Seitenleiste ausklappen" : "Seitenleiste einklappen"
              }
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              {collapsed ? (
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              ) : (
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Active Organization Pill */}
        {(!collapsed || isMobile) && (
          <div className="border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Building2 aria-hidden="true" className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-semibold text-slate-800">
                {organization.name}
              </span>
            </div>
          </div>
        )}

        <nav aria-label="Hauptnavigation" className="space-y-6 p-3">
          <div>
            {(!collapsed || isMobile) && (
              <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Service Desk
              </p>
            )}
            <ul className="space-y-1">
              {operationalLinks
                .filter((item) => item.visible)
                .map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => isMobile && setMobileOpen(false)}
                        title={collapsed && !isMobile ? item.label : undefined}
                        className={cn(
                          "group flex items-center gap-3 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                          active
                            ? item.aiAccent
                              ? "bg-violet-50 text-violet-700 font-semibold"
                              : "bg-blue-50 text-blue-700 font-semibold"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        )}
                      >
                        <Icon
                          aria-hidden="true"
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active
                              ? item.aiAccent
                                ? "text-violet-600"
                                : "text-blue-600"
                              : item.aiAccent
                                ? "text-violet-500 group-hover:text-violet-600"
                                : "text-slate-400 group-hover:text-slate-600"
                          )}
                        />
                        {(!collapsed || isMobile) && (
                          <span className="flex-1 truncate">{item.label}</span>
                        )}
                        {(!collapsed || isMobile) && item.aiAccent && (
                          <span className="inline-flex items-center gap-0.5 rounded border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700">
                            <Sparkles aria-hidden="true" className="h-2.5 w-2.5" />
                            KI
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>

          <div>
            {(!collapsed || isMobile) && (
              <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Wissen & Verwaltung
              </p>
            )}
            <ul className="space-y-1">
              {workspaceLinks
                .filter((item) => item.visible)
                .map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => isMobile && setMobileOpen(false)}
                        title={collapsed && !isMobile ? item.label : undefined}
                        className={cn(
                          "group flex items-center gap-3 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                          active
                            ? "bg-blue-50 text-blue-700 font-semibold"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        )}
                      >
                        <Icon
                          aria-hidden="true"
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active
                              ? "text-blue-600"
                              : "text-slate-400 group-hover:text-slate-600"
                          )}
                        />
                        {(!collapsed || isMobile) && (
                          <span className="flex-1 truncate">{item.label}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        </nav>
      </div>

      {/* User Card Footer */}
      <div className="border-t border-slate-200 p-3">
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2",
            collapsed && !isMobile ? "justify-center" : "justify-between"
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
              {profile.avatar_initials}
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {profile.full_name}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {ROLE_LABELS[role]}
                </p>
              </div>
            )}
          </div>
          {(!collapsed || isMobile) && (
            <button
              type="button"
              onClick={handleLogout}
              title="Abmelden"
              aria-label="Abmelden"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-rose-600 cursor-pointer"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--md-bg)] text-[var(--md-text)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden border-r border-slate-200 bg-white transition-all duration-200 lg:block",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] border-r border-slate-200 bg-white shadow-xl">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Navigationsmenü öffnen"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu aria-hidden="true" className="h-4 w-4" />
            </button>

            <form
              onSubmit={handleGlobalSearch}
              role="search"
              className="relative w-full max-w-md"
            >
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Tickets nach Nummer, Betreff oder Anfragendem durchsuchen"
                placeholder="Ticket suchen (z. B. MD-1001, Outlook, VPN)..."
                enterKeyHint="search"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            {memberships.length > 1 && (
              <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 md:flex">
                <Building2 aria-hidden="true" className="h-3.5 w-3.5 text-slate-500" />
                <select
                  aria-label="Arbeitsbereich wechseln"
                  disabled={switchingOrg}
                  value={organization.id}
                  onChange={(e) => handleSwitchOrganization(e.target.value)}
                  className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none cursor-pointer"
                >
                  {memberships.map((m) => (
                    <option key={m.organization_id} value={m.organization_id}>
                      {m.organization.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="hidden sm:block">
              <RoleBadge role={role} />
            </div>

            <CreateTicketDialog
              agents={agents}
              canAssignAgent={isStaff}
              buttonLabel="Neues Ticket"
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
