"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Bot,
  Check,
  Copy,
  HelpCircle,
  Loader2,
  Plus,
  RotateCcw,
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
      "Outlook startet nach einem Windows 11 Update nicht mehr und zeigt: „Diese Ordnergruppe kann nicht geöffnet werden.“",
  },
  {
    id: "printer",
    title: "Drucker im Netzwerk",
    prompt:
      "Abteilungsdrucker wird unter Windows 11 als Offline angezeigt und Druckaufträge bleiben in der Warteschlange hängen.",
  },
  {
    id: "vpn",
    title: "VPN-Verbindungsabbrüche",
    prompt:
      "VPN-Verbindung im Homeoffice trennt sich regelmäßig nach 15 Minuten trotz stabiler Internetverbindung.",
  },
  {
    id: "ad_trust",
    title: "AD-Vertrauensstellung",
    prompt:
      "Windows 11 meldet bei der Anmeldung: „Die Vertrauensstellung zwischen dieser Arbeitsstation und der primären Domäne konnte nicht hergestellt werden.“",
  },
  {
    id: "dhcp_dns",
    title: "DHCP & DNS Störung",
    prompt:
      "Arbeitsplätze erhalten eine 169.254.x.x APIPA-Adresse und können interne Servernamen nicht auflösen.",
  },
];

const CLIENT_AI_TIMEOUT_MS = 25_000;

function getGermanAIErrorMessage(status: number, serverError?: string): string {
  if (serverError && serverError.trim().length > 0) {
    return serverError;
  }
  if (status === 429) {
    return "Das KI-Kontingent (Rate Limit) wurde vorübergehend erreicht. Bitte warten Sie einen kurzen Moment und versuchen Sie es erneut.";
  }
  if (status === 504) {
    return "Die KI-Anfrage hat das Zeitlimit überschritten. Bitte versuchen Sie es erneut.";
  }
  if (status === 503) {
    return "Der KI-Dienst ist derzeit nicht konfiguriert oder nicht verfügbar.";
  }
  return "Die KI-Diagnose konnte nicht abgeschlossen werden. Bitte versuchen Sie es erneut.";
}

export function AIWorkspaceClient({
  isGeminiLive,
  geminiModel,
}: {
  isGeminiLive: boolean;
  geminiModel: string;
}) {
  const { toast } = useToast();
  const abortRef = useRef<AbortController | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [queryInput, setQueryInput] = useState("");
  const [submittedPrompt, setSubmittedPrompt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TicketAIAnalysisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedReply, setCopiedReply] = useState(false);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const runDiagnosis = async (promptText: string, scenarioId = "custom") => {
    const trimmed = promptText.trim();
    if (trimmed.length < 5 || loading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), CLIENT_AI_TIMEOUT_MS);

    setActiveScenarioId(scenarioId);
    setSubmittedPrompt(trimmed);
    setErrorMessage(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          actionType: "workspace_query",
          customQuery: trimmed,
          ticketContext: {
            title: trimmed.slice(0, 90),
            description: trimmed,
          },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        analysis?: TicketAIAnalysisResult;
        error?: string;
      };
      if (!res.ok || !data.analysis) {
        throw new Error(getGermanAIErrorMessage(res.status, data.error));
      }
      setResult(data.analysis);
    } catch (err) {
      const isAbort =
        controller.signal.aborted ||
        (err instanceof Error && err.name === "AbortError");
      const msg = isAbort
        ? "Die KI-Anfrage hat das Zeitlimit überschritten. Bitte versuchen Sie es erneut."
        : err instanceof Error
          ? err.message
          : "Ein unerwarteter Fehler ist aufgetreten.";
      setErrorMessage(msg);
      toast({
        title: "KI-Diagnose nicht möglich",
        description: msg,
        variant: "error",
      });
    } finally {
      clearTimeout(timeoutId);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setLoading(false);
    }
  };

  const handleCopyReply = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.draftReplyGerman);
      setCopiedReply(true);
      toast({
        title: "Antwortentwurf kopiert",
        description: "Der Text wurde in die Zwischenablage kopiert.",
        variant: "info",
      });
      setTimeout(() => setCopiedReply(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              AI Assistant
            </h1>
            <span className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
              <Sparkles aria-hidden="true" className="h-3 w-3" />
              1st & 2nd Level Diagnose
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Beschreiben Sie ein technisches Problem auf Deutsch oder Englisch für
            eine strukturierte Analyse.
          </p>
        </div>

        <span
          className={cn(
            "rounded-lg border px-3 py-1.5 text-xs font-medium",
            isGeminiLive
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          )}
        >
          {isGeminiLive
            ? `Verbunden: ${geminiModel}`
            : "GEMINI_API_KEY nicht konfiguriert"}
        </span>
      </div>

      {!isGeminiLive && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
          />
          <div>
            <p className="font-semibold">
              KI-Integration erfordert Server-Konfiguration
            </p>
            <p className="mt-0.5 leading-relaxed">
              In dieser Umgebung ist kein <code className="font-mono">GEMINI_API_KEY</code>{" "}
              hinterlegt. MonoDesk gibt in der Produktion keine simulierten
              KI-Antworten aus. Hinterlegen Sie einen Schlüssel in der
              Server-Konfiguration, um Analysen auszuführen.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Sidebar */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--md-shadow-xs)]">
            <button
              type="button"
              onClick={() => {
                setActiveScenarioId(null);
                setSubmittedPrompt(null);
                setResult(null);
                setErrorMessage(null);
                setQueryInput("");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 cursor-pointer"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              <span>Neue Anfrage starten</span>
            </button>

            <div className="mt-5">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Praxis-Szenarien
              </p>
              <ul className="mt-2 space-y-1">
                {PRESET_SCENARIOS.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      disabled={loading || !isGeminiLive}
                      onClick={() => runDiagnosis(item.prompt, item.id)}
                      className={cn(
                        "w-full rounded-lg px-3 py-2 text-left text-xs font-medium transition disabled:opacity-50 cursor-pointer",
                        activeScenarioId === item.id
                          ? "bg-violet-50 text-violet-700 font-semibold"
                          : "text-slate-600 hover:bg-slate-100"
                      )}
                    >
                      {item.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
              <p className="font-semibold text-slate-700">Fachgebiete:</p>
              <p className="mt-1 leading-relaxed">
                Windows 10/11 · Windows Server · Active Directory · DNS & DHCP ·
                WLAN & VPN · Drucker · Microsoft 365 & Teams · IT-Sicherheit
              </p>
            </div>
          </div>
        </aside>

        {/* Right Area */}
        <section className="flex flex-col justify-between space-y-5 lg:col-span-9">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-[var(--md-shadow-xs)] space-y-6">
            {!submittedPrompt && !loading && !result && (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-violet-200 bg-violet-50 text-violet-600">
                  <Bot aria-hidden="true" className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-sm font-bold text-slate-900">
                  Bereit für Ihre technische Störungsanalyse
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
                  Geben Sie unten ein IT-Support-Problem ein oder wählen Sie
                  links ein Szenario. Die KI prüft dabei automatisch Ihre
                  veröffentlichten Wissensdatenbank-Artikel.
                </p>
              </div>
            )}

            {submittedPrompt && (
              <div className="flex justify-end">
                <div className="max-w-2xl rounded-2xl rounded-tr-xs bg-blue-600 px-4 py-3 text-xs leading-relaxed text-white shadow-2xs">
                  {submittedPrompt}
                </div>
              </div>
            )}

            {errorMessage && !loading && (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                  />
                  <div>
                    <p className="font-semibold text-rose-900">
                      KI-Diagnose fehlgeschlagen
                    </p>
                    <p className="mt-0.5 leading-relaxed">{errorMessage}</p>
                  </div>
                </div>
                {submittedPrompt && isGeminiLive && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      runDiagnosis(
                        submittedPrompt,
                        activeScenarioId || "custom"
                      )
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Erneut versuchen</span>
                  </button>
                )}
              </div>
            )}

            {loading && (
              <div className="space-y-4 rounded-xl border border-violet-200 bg-violet-50/40 p-6">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-violet-700">
                  <Loader2
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin"
                  />
                  <span>
                    KI-Assistent analysiert das Problem und gleicht die
                    Wissensdatenbank ab...
                  </span>
                </div>
                <div className="h-4 w-3/4 animate-pulse rounded bg-violet-200/60" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-violet-200/60" />
              </div>
            )}

            {result && !loading && (
              <div className="space-y-5 rounded-xl border border-violet-200 bg-violet-50/25 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-200/70 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-violet-200 bg-violet-600 text-white">
                      <Bot aria-hidden="true" className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-bold text-slate-900">
                      Strukturierte Diagnose ({result.modelUsed})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CategoryBadge category={result.suggestedCategory} />
                    <PriorityBadge priority={result.suggestedPriority} />
                  </div>
                </div>

                {result.safetyNotice && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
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

                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <h2 className="text-xs font-bold text-slate-900">
                    Problemzusammenfassung
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                    {result.problemSummary}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 bg-white p-4">
                    <h3 className="text-xs font-bold text-slate-900">
                      Mögliche Ursachen
                    </h3>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs text-slate-700">
                      {result.rootCauses.map((cause, idx) => (
                        <li key={idx}>{cause}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-1.5">
                      <HelpCircle
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-blue-600"
                      />
                      <h3 className="text-xs font-bold text-slate-900">
                        Fehlende Informationen / Rückfragen
                      </h3>
                    </div>
                    <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-700">
                      {result.missingInformation.map((info, idx) => (
                        <li key={idx}>{info}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-900">
                    Schritt-für-Schritt-Fehlerbehebung
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    {result.troubleshootingSteps.map((step) => (
                      <div
                        key={step.stepNumber}
                        className="rounded-lg border border-slate-200 bg-white p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            Schritt {step.stepNumber}: {step.title}
                          </span>
                          <span
                            className={cn(
                              "rounded border px-2 py-0.5 text-[10px] font-semibold",
                              step.riskLevel === "Niedrig"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : step.riskLevel === "Mittel"
                                  ? "border-amber-200 bg-amber-50 text-amber-800"
                                  : "border-rose-200 bg-rose-50 text-rose-700"
                            )}
                          >
                            Risiko: {step.riskLevel}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-700">
                          {step.instruction}
                        </p>
                        {step.technicalCommandOrPath && (
                          <div className="mt-2.5 flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800">
                            <Terminal
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-violet-600"
                            />
                            <code>{step.technicalCommandOrPath}</code>
                          </div>
                        )}
                        {step.verificationNote && (
                          <p className="mt-2 text-[11px] font-medium text-amber-700">
                            Verifikation erforderlich: {step.verificationNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900">
                        Nächste Aktion & Eskalation
                      </h3>
                      <span
                        className={cn(
                          "rounded border px-2 py-0.5 text-[10px] font-semibold",
                          result.escalationRecommendation.shouldEscalate
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        )}
                      >
                        {result.escalationRecommendation.shouldEscalate
                          ? "Eskalation empfohlen"
                          : "Kein Eskalationsbedarf"}
                      </span>
                    </div>
                    <p className="mt-1.5 font-semibold text-slate-800">
                      Zuständigkeit: {result.escalationRecommendation.targetTeam}
                    </p>
                    <p className="mt-1 text-slate-600">
                      {result.escalationRecommendation.urgencyReason}
                    </p>
                  </div>

                  <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 text-xs">
                    <div className="flex items-center gap-2">
                      <BookOpen
                        aria-hidden="true"
                        className="h-4 w-4 text-blue-600"
                      />
                      <h3 className="font-bold text-blue-950">
                        Interne Wissensdatenbank (Verifiziert)
                      </h3>
                    </div>
                    {result.matchedKnowledgeArticles.length === 0 ? (
                      <p className="mt-2 text-slate-600">
                        Kein passender interner Artikel verknüpft (Allgemeine
                        KI-Empfehlung).
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1.5">
                        {result.matchedKnowledgeArticles.map((kb) => (
                          <li key={kb.id}>
                            <Link
                              href={`/knowledge-base/${kb.slug}`}
                              className="font-semibold text-blue-700 hover:underline"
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

                <div className="rounded-lg border border-violet-200 bg-white p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900">
                      Deutscher Antwortentwurf
                    </h3>
                    <button
                      type="button"
                      onClick={handleCopyReply}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {copiedReply ? (
                        <Check
                          aria-hidden="true"
                          className="h-3.5 w-3.5 text-emerald-600"
                        />
                      ) : (
                        <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedReply ? "Kopiert" : "Entwurf kopieren"}</span>
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-line rounded-md border border-slate-200 bg-slate-50 p-3 text-slate-700">
                    {result.draftReplyGerman}
                  </p>
                </div>
              </div>
            )}

            {/* Prompt Input */}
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
                disabled={!isGeminiLive}
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Beschreiben Sie Ihr IT-Problem (Deutsch oder Englisch)..."
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={
                  loading || !isGeminiLive || queryInput.trim().length < 5
                }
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
