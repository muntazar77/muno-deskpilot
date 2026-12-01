"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { CreateTicketDialog } from "@/components/ui/create-ticket-dialog";
import { RoleBadge } from "@/components/ui/badges";
import { useToast } from "@/components/ui/toast-provider";
import { cn } from "@/lib/utils";
import { ROLE_LABELS, UserProfile } from "@/types/domain";

const DEMO_PERSONAS = [
  {
    id: "11111111-1111-4111-8111-111111111102",
    name: "Max Mustermann",
    roleLabel: "IT-Agent (1st/2nd Level)",
  },
  {
    id: "11111111-1111-4111-8111-111111111101",
    name: "Lukas Weber",
    roleLabel: "Administrator (IT-Leitung)",
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    name: "Anna Schmidt",
    roleLabel: "Mitarbeiterin (Finanzen)",
  },
];

export function AppShell({
  user,
  isDemoMode,
  agents,
  children,
}: {
  user: UserProfile;
  isDemoMode: boolean;
  agents: UserProfile[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [switchingPersona, setSwitchingPersona] = useState(false);
  const [renderedScheme, setRenderedScheme] = useState<"light" | "dark">("light");

  // Synchronize with <meta name="color-scheme"> and OS preference per modern-web-guidance: dark-mode-toggle
  useEffect(() => {
    const computeActiveScheme = (): "light" | "dark" => {
      const meta = document.querySelector<HTMLMetaElement>(
        'meta[name="color-scheme"]'
      );
      const stored = localStorage.getItem("color-scheme");
      if (stored === "dark" || meta?.content === "dark") return "dark";
      if (stored === "light" || meta?.content === "light") return "light";
      return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    };

    setRenderedScheme(computeActiveScheme());

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = () => setRenderedScheme(computeActiveScheme());
    const handleStorage = () => {
      const meta = document.querySelector<HTMLMetaElement>(
        'meta[name="color-scheme"]'
      );
      if (meta) {
        meta.content = localStorage.getItem("color-scheme") ?? "light dark";
      }
      setRenderedScheme(computeActiveScheme());
    };

    mql.addEventListener("change", handleMediaChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      mql.removeEventListener("change", handleMediaChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const toggleColorScheme = () => {
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const systemScheme: "light" | "dark" = systemDark ? "dark" : "light";
    const targetScheme: "light" | "dark" =
      renderedScheme === "dark" ? "light" : "dark";

    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="color-scheme"]'
    );

    if (targetScheme === systemScheme) {
      localStorage.removeItem("color-scheme");
      if (meta) meta.content = "light dark";
    } else {
      localStorage.setItem("color-scheme", targetScheme);
      if (meta) meta.content = targetScheme;
    }

    setRenderedScheme(targetScheme);
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      router.push("/tickets");
      return;
    }
    router.push(`/tickets?search=${encodeURIComponent(trimmed)}`);
  };

  const handlePersonaChange = async (targetUserId: string) => {
    if (targetUserId === user.id) return;
    setSwitchingPersona(true);
    try {
      const res = await fetch("/api/auth/switch-persona", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: targetUserId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Rollenwechsel fehlgeschlagen.");
      }
      toast({
        title: `Ansicht gewechselt: ${data.user.full_name}`,
        description: `Aktive Rolle: ${ROLE_LABELS[data.user.role as UserProfile["role"]]}`,
        variant: "info",
      });
      router.refresh();
    } catch (err) {
      toast({
        title: "Fehler beim Rollenwechsel",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setSwitchingPersona(false);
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

  const isStaff = user.role === "admin" || user.role === "agent";
  const isAdmin = user.role === "admin";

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
      label: "Benutzer",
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
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900">
      <div>
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
          <Link
            href="/dashboard"
            onClick={() => isMobile && setMobileOpen(false)}
            className="flex items-center gap-2.5 focus:outline-none"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs dark:bg-blue-600">
              <span className="text-sm font-bold tracking-tighter">D</span>
            </div>
            {(!collapsed || isMobile) && (
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                    DeskPilot
                  </span>
                  <span className="rounded bg-blue-600/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                    DE
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Muno IT Service Desk
                </span>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Menü schließen"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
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
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {collapsed ? (
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              ) : (
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Sections */}
        <nav aria-label="Hauptnavigation" className="space-y-6 p-3">
          <div>
            {(!collapsed || isMobile) && (
              <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Operativer Betrieb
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
                              ? "bg-violet-50 text-violet-700 font-semibold dark:bg-violet-950/60 dark:text-violet-300"
                              : "bg-blue-50 text-blue-700 font-semibold dark:bg-blue-950/60 dark:text-blue-300"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
                        )}
                      >
                        <Icon
                          aria-hidden="true"
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active
                              ? item.aiAccent
                                ? "text-violet-600 dark:text-violet-400"
                                : "text-blue-600 dark:text-blue-400"
                              : item.aiAccent
                                ? "text-violet-500 group-hover:text-violet-600"
                                : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
                          )}
                        />
                        {(!collapsed || isMobile) && (
                          <span className="flex-1 truncate">{item.label}</span>
                        )}
                        {(!collapsed || isMobile) && item.aiAccent && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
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
              <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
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
                            ? "bg-blue-50 text-blue-700 font-semibold dark:bg-blue-950/60 dark:text-blue-300"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
                        )}
                      >
                        <Icon
                          aria-hidden="true"
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active
                              ? "text-blue-600 dark:text-blue-400"
                              : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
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

      {/* User Footer Card */}
      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-lg bg-slate-50 p-2 dark:bg-slate-800/60",
            collapsed && !isMobile ? "justify-center" : "justify-between"
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
              {user.avatar_initials}
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {user.full_name}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {ROLE_LABELS[user.role]}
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
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-rose-600 dark:hover:bg-slate-700 dark:hover:text-rose-400 cursor-pointer"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--dp-bg)] text-[var(--dp-text)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden border-r border-slate-200 transition-all duration-200 lg:block dark:border-slate-800",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] shadow-xl">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Navigationsmenü öffnen"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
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
                aria-label="Tickets nach ID, Betreff oder Anfragendem durchsuchen"
                placeholder="Ticket suchen (z. B. #TK-1001, Outlook, VPN, Anna Schmidt)..."
                enterKeyHint="search"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-800"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Demo Persona Switcher for testing RBAC roles */}
            {isDemoMode && (
              <div className="hidden items-center gap-1.5 rounded-lg border border-amber-200/90 bg-amber-50/70 px-2.5 py-1 md:flex dark:border-amber-800/60 dark:bg-amber-950/40">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400"
                />
                <label
                  htmlFor="demo-persona-select"
                  className="text-[11px] font-semibold text-amber-800 dark:text-amber-300"
                >
                  Demo-Rolle:
                </label>
                <select
                  id="demo-persona-select"
                  value={user.id}
                  disabled={switchingPersona}
                  onChange={(e) => handlePersonaChange(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-900 focus:outline-none cursor-pointer dark:text-slate-100"
                >
                  {DEMO_PERSONAS.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {p.name} — {p.roleLabel}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="hidden sm:block">
              <RoleBadge role={user.role} />
            </div>

            {/* Two-state Theme Toggle */}
            <button
              type="button"
              onClick={toggleColorScheme}
              aria-label={
                renderedScheme === "dark"
                  ? "Zum hellen Erscheinungsbild wechseln"
                  : "Zum dunklen Erscheinungsbild wechseln"
              }
              title={
                renderedScheme === "dark"
                  ? "Helles Design aktivieren"
                  : "Dunkles Design aktivieren"
              }
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {renderedScheme === "dark" ? (
                <Sun aria-hidden="true" className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon aria-hidden="true" className="h-4 w-4" />
              )}
            </button>

            <CreateTicketDialog
              agents={agents}
              canAssignAgent={isStaff}
              buttonLabel="Neues Ticket"
            />
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
