"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  HelpCircle,
  Loader2,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Terminal,
} from "lucide-react";
import { CategoryBadge, PriorityBadge } from "@/components/ui/badges";
import { useToast } from "@/components/ui/toast-provider";
import { cn } from "@/lib/utils";
import { TicketAIAnalysisResult } from "@/types/domain";

const PRESET_SCENARIOS = [
  {
    id: "outlook",
    title: "Outlook startet nicht",
    prompt:
      "Outlook startet nicht nach einem Windows 11 Update (KB5037771) und zeigt die Fehlermeldung „Das Outlook-Fenster kann nicht geöffnet werden. Diese Ordnergruppe kann nicht geöffnet werden.“ an.",
  },
  {
    id: "printer",
    title: "Drucker im Netzwerk",
    prompt:
      "Abteilungsdrucker Kyocera TASKalfa wird unter Windows 11 als Offline angezeigt und Lieferscheine bleiben in der Druckwarteschlange hängen, obwohl das Gerät am Display Bereit anzeigt.",
  },
  {
    id: "vpn",
    title: "VPN Probleme",
    prompt:
      "FortiClient VPN-Verbindung im Homeoffice (Glasfaser Dual-Stack Lite) bricht regelmäßig alle 15 Minuten ab oder bleibt beim Verbindungsaufbau bei 98% stehen.",
  },
  {
    id: "ad_trust",
    title: "Active Directory Vertrauensstellung",
    prompt:
      "Windows 11 PC meldet beim Domänen-Login: „Die Vertrauensstellung zwischen dieser Arbeitsstation und der primären Domäne konnte nicht hergestellt werden.“",
  },
  {
    id: "dhcp_dns",
    title: "DHCP & DNS Störung",
    prompt:
      "Mehrere Arbeitsplätze im 3. OG erhalten eine 169.254.x.x APIPA-Adresse und können weder auf das Intranet-Netzlaufwerk noch auf das Internet zugreifen.",
  },
];

export function AIWorkspaceClient({
  initialAnalysis,
}: {
  initialAnalysis: TicketAIAnalysisResult;
}) {
  const { toast } = useToast();
  const [activeScenarioId, setActiveScenarioId] = useState<string>("outlook");
  const [queryInput, setQueryInput] = useState("");
  const [submittedPrompt, setSubmittedPrompt] = useState(
    PRESET_SCENARIOS[0].prompt
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] =
    useState<TicketAIAnalysisResult>(initialAnalysis);
  const [copiedReply, setCopiedReply] = useState(false);

  const runDiagnosis = async (promptText: string, scenarioId = "custom") => {
    const trimmed = promptText.trim();
    if (trimmed.length < 5) return;

    setActiveScenarioId(scenarioId);
    setSubmittedPrompt(trimmed);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actionType: "workspace_query",
          customQuery: trimmed,
          ticketContext: {
            title: trimmed.slice(0, 90),
            description: trimmed,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Diagnose fehlgeschlagen.");
      }
      setResult(data.analysis);
    } catch (err) {
      toast({
        title: "Fehler bei der KI-Diagnose",
        description: err instanceof Error ? err.message : "Unbekannter Fehler",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopyReply = async () => {
    try {
      await navigator.clipboard.writeText(result.draftReplyGerman);
      setCopiedReply(true);
      toast({
        title: "Antwortentwurf kopiert",
        description: "Der deutsche Antworttext befindet sich in der Zwischenablage.",
        variant: "info",
      });
      setTimeout(() => setCopiedReply(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              AI Assistant
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              <Sparkles aria-hidden="true" className="h-3 w-3" />
              1st & 2nd Level Diagnose
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Wie kann ich Ihnen heute helfen? Geben Sie ein technisches Problem
            auf Deutsch oder Englisch ein.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            Status:{" "}
            <strong className="text-slate-900 dark:text-white">
              {result.sourceMode === "live_gemini"
                ? `Live Gemini (${result.modelUsed})`
                : "Demo-Diagnose-Modus"}
            </strong>
          </span>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Scenarios & History (3 cols) */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => {
                setActiveScenarioId("new");
                setQueryInput("");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-200 bg-violet-50/80 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300 cursor-pointer"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              <span>Neuer Diagnose-Chat</span>
            </button>

            <div className="mt-5">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Verlauf & Typische Fälle
              </p>
              <ul className="mt-2 space-y-1">
                {PRESET_SCENARIOS.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => runDiagnosis(item.prompt, item.id)}
                      className={cn(
                        "w-full rounded-lg px-3 py-2 text-left text-xs font-medium transition cursor-pointer",
                        activeScenarioId === item.id
                          ? "bg-violet-50 text-violet-700 font-semibold dark:bg-violet-950/60 dark:text-violet-300"
                          : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      )}
                    >
                      {item.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                Unterstützte Fachgebiete:
              </p>
              <p className="mt-1 leading-relaxed">
                Windows 10/11 · Windows Server · Active Directory · DNS & DHCP ·
                WLAN & VPN · Drucker · Microsoft 365 & Outlook · IT-Sicherheit
              </p>
            </div>
          </div>
        </aside>

        {/* Right Area: Active Diagnosis & Input Bar (9 cols) */}
        <section className="flex flex-col justify-between space-y-5 lg:col-span-9">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs space-y-6 dark:border-slate-800 dark:bg-slate-900">
            {/* User Prompt Bubble */}
            <div className="flex justify-end">
              <div className="max-w-2xl rounded-2xl rounded-tr-xs bg-blue-600 px-4 py-3 text-xs leading-relaxed text-white shadow-2xs">
                {submittedPrompt}
              </div>
            </div>

            {/* AI Response Area */}
            {loading ? (
              <div className="space-y-4 rounded-xl border border-violet-200 bg-violet-50/30 p-6 dark:border-violet-900/50 dark:bg-violet-950/20">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-violet-700 dark:text-violet-300">
                  <Loader2
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin"
                  />
                  <span>
                    KI-Assistent analysiert Störungsbild und gleicht interne
                    Wissensdatenbank ab...
                  </span>
                </div>
                <div className="h-4 w-3/4 animate-pulse rounded bg-violet-200/60 dark:bg-violet-900/50" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-violet-200/60 dark:bg-violet-900/50" />
              </div>
            ) : (
              <div className="space-y-5 rounded-xl border border-violet-200/80 bg-violet-50/20 p-5 dark:border-violet-900/50 dark:bg-slate-800/40">
                {/* Assistant Greeting Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-200/60 pb-3 dark:border-slate-700">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-white">
                      <Bot aria-hidden="true" className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Ich verstehe das Problem. Hier ist meine strukturierte
                      1st/2nd-Level-Analyse:
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CategoryBadge category={result.suggestedCategory} />
                    <PriorityBadge priority={result.suggestedPriority} />
                  </div>
                </div>

                {/* Safety Warning Banner */}
                {result.safetyNotice && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                    <ShieldAlert
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                    />
                    <div>
                      <p className="font-semibold">
                        Sicherheits- & Verifikationshinweis
                      </p>
                      <p className="mt-0.5 text-[11px]">{result.safetyNotice}</p>
                    </div>
                  </div>
                )}

                {/* 1. Problem Summary */}
                <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                  <h2 className="text-xs font-bold text-slate-900 dark:text-white">
                    Problemzusammenfassung
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {result.problemSummary}
                  </p>
                </div>

                {/* 2. Root Causes & Missing Info Grid */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                      Wahrscheinliche Ursachen
                    </h3>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs text-slate-700 dark:text-slate-300">
                      {result.rootCauses.map((cause, idx) => (
                        <li key={idx}>{cause}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex items-center gap-1.5">
                      <HelpCircle
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-blue-600"
                      />
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                        Noch fehlende Informationen / Rückfragen
                      </h3>
                    </div>
                    <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-700 dark:text-slate-300">
                      {result.missingInformation.map((info, idx) => (
                        <li key={idx}>{info}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 3. Step-by-Step Troubleshooting */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    Schritt-für-Schritt-Fehlerbehebung (Manuelle Ausführung)
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    {result.troubleshootingSteps.map((step) => (
                      <div
                        key={step.stepNumber}
                        className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            Schritt {step.stepNumber}: {step.title}
                          </span>
                          <span
                            className={cn(
                              "rounded-md px-2 py-0.5 text-[10px] font-semibold",
                              step.riskLevel === "Niedrig"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : step.riskLevel === "Mittel"
                                  ? "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                  : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            )}
                          >
                            Risiko: {step.riskLevel}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">
                          {step.instruction}
                        </p>
                        {step.technicalCommandOrPath && (
                          <div className="mt-2.5 flex items-center gap-2 rounded-md bg-slate-900 px-3 py-2 font-mono text-xs text-slate-100">
                            <Terminal
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-violet-400"
                            />
                            <code>{step.technicalCommandOrPath}</code>
                          </div>
                        )}
                        {step.verificationNote && (
                          <p className="mt-2 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                            Verifikation erforderlich: {step.verificationNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4. Escalation & Next Action + KB Grounding */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 dark:text-white">
                        Empfohlene nächste Aktion & Eskalation
                      </h3>
                      <span
                        className={cn(
                          "rounded px-2 py-0.5 text-[10px] font-semibold",
                          result.escalationRecommendation.shouldEscalate
                            ? "bg-rose-100 text-rose-700"
                            : "bg-emerald-100 text-emerald-700"
                        )}
                      >
                        {result.escalationRecommendation.shouldEscalate
                          ? "Eskalation notwendig"
                          : "Kein Eskalationsbedarf"}
                      </span>
                    </div>
                    <p className="mt-1.5 font-semibold text-slate-800 dark:text-slate-200">
                      Zuständigkeit: {result.escalationRecommendation.targetTeam}
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">
                      {result.escalationRecommendation.urgencyReason}
                    </p>
                  </div>

                  <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-4 text-xs dark:border-blue-900/50 dark:bg-blue-950/20">
                    <div className="flex items-center gap-2">
                      <BookOpen
                        aria-hidden="true"
                        className="h-4 w-4 text-blue-600"
                      />
                      <h3 className="font-bold text-blue-950 dark:text-blue-200">
                        Interne Wissensdatenbank (Verifizierte Quellen)
                      </h3>
                    </div>
                    {result.matchedKnowledgeArticles.length === 0 ? (
                      <p className="mt-2 text-slate-600 dark:text-slate-400">
                        Kein direkter interner KB-Artikel verknüpft (Allgemeine
                        KI-Fachempfehlung).
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1.5">
                        {result.matchedKnowledgeArticles.map((kb) => (
                          <li key={kb.id}>
                            <Link
                              href={`/knowledge-base/${kb.slug}`}
                              className="font-semibold text-blue-700 hover:underline dark:text-blue-300"
                            >
                              → {kb.title}
                            </Link>
                            <p className="text-[11px] text-slate-500">
                              {kb.relevanceNote}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* 5. Draft Reply Box */}
                <div className="rounded-lg border border-violet-200 bg-white p-4 text-xs dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 dark:text-white">
                      Vorgeschlagener deutscher Antwortentwurf an Mitarbeiter
                    </h3>
                    <button
                      type="button"
                      onClick={handleCopyReply}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {copiedReply ? (
                        <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedReply ? "Kopiert" : "Entwurf kopieren"}</span>
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-line rounded-md bg-slate-50 p-3 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {result.draftReplyGerman}
                  </p>
                </div>
              </div>
            )}

            {/* Prompt Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!queryInput.trim()) return;
                runDiagnosis(queryInput, "custom");
                setQueryInput("");
              }}
              className="flex items-center gap-2.5 pt-2"
            >
              <label htmlFor="ai-problem-input" className="sr-only">
                Technisches Problem beschreiben
              </label>
              <input
                id="ai-problem-input"
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Beschreiben Sie Ihr IT-Problem (z. B. „DNS löst internen Dateiserver nicht auf“ oder „BitLocker fragt nach Key“)..."
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={loading || queryInput.trim().length < 5}
                aria-label="Diagnose absenden"
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-xs font-semibold text-white shadow-xs hover:bg-violet-700 disabled:opacity-50 cursor-pointer"
              >
                <Send aria-hidden="true" className="h-4 w-4" />
                <span>Analysieren</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
