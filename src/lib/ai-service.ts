import { GoogleGenAI, Schema, Type } from "@google/genai";
import { WorkspaceContext } from "@/lib/auth";
import {
  getTicketDetail,
  listKnowledgeArticles,
  logAIDiagnostic,
} from "@/lib/repository";
import { AIActionRequestInput, aiStructuredOutputSchema } from "@/lib/validations";
import {
  KnowledgeArticle,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TicketAIAnalysisResult,
} from "@/types/domain";

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash-lite";
const GEMINI_TIMEOUT_MS = 20_000;
const NETWORK_RETRY_DELAY_MS = 400;
const MAX_DESCRIPTION_CHARS = 2_000;
const MAX_KB_CONTENT_CHARS = 500;

export class AINotConfiguredError extends Error {
  constructor(
    message = "Die Google Gemini KI-Integration ist noch nicht konfiguriert. Bitte hinterlegen Sie einen gültigen GEMINI_API_KEY in den Server-Umgebungsvariablen."
  ) {
    super(message);
    this.name = "AINotConfiguredError";
  }
}

export class AIRateLimitError extends Error {
  constructor(
    message = "Das KI-Kontingent (Rate Limit) wurde vorübergehend erreicht. Bitte warten Sie einen kurzen Moment und versuchen Sie es erneut."
  ) {
    super(message);
    this.name = "AIRateLimitError";
  }
}

export class AITimeoutError extends Error {
  constructor(
    message = "Die KI-Anfrage hat das Zeitlimit von 20 Sekunden überschritten. Bitte versuchen Sie es erneut."
  ) {
    super(message);
    this.name = "AITimeoutError";
  }
}

export function getConfiguredGeminiModel(): string {
  const raw = (process.env.GEMINI_MODEL || "").trim();
  return raw || DEFAULT_GEMINI_MODEL;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 10 && !key.includes("your-"));
}

const AI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    problemSummary: {
      type: Type.STRING,
      description: "Kurze technische Zusammenfassung auf Deutsch (1-3 Sätze).",
    },
    suggestedCategory: {
      type: Type.STRING,
      enum: [...TICKET_CATEGORIES],
    },
    suggestedPriority: {
      type: Type.STRING,
      enum: [...TICKET_PRIORITIES],
    },
    classificationConfidence: {
      type: Type.NUMBER,
      description: "Konfidenz zwischen 0.0 und 1.0.",
    },
    rootCauses: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2 bis 3 wahrscheinlichste technische Ursachen (kompakt).",
    },
    missingInformation: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Bis zu 3 offene Rückfragen an den Benutzer.",
    },
    troubleshootingSteps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          stepNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          instruction: { type: Type.STRING },
          technicalCommandOrPath: { type: Type.STRING, nullable: true },
          riskLevel: {
            type: Type.STRING,
            enum: [
              "Niedrig",
              "Mittel",
              "Hoch — Manuelle Freigabe erforderlich",
            ],
          },
          requiresVerification: { type: Type.BOOLEAN },
          verificationNote: { type: Type.STRING, nullable: true },
        },
        required: [
          "stepNumber",
          "title",
          "instruction",
          "technicalCommandOrPath",
          "riskLevel",
          "requiresVerification",
          "verificationNote",
        ],
      },
      description: "2 bis 4 konkrete, knappe Lösungsschritte.",
    },
    draftReplyGerman: {
      type: Type.STRING,
      description:
        "Höflicher, kompakter deutscher Antwortentwurf (Sie-Form).",
    },
    escalationRecommendation: {
      type: Type.OBJECT,
      properties: {
        shouldEscalate: { type: Type.BOOLEAN },
        targetTeam: { type: Type.STRING },
        urgencyReason: { type: Type.STRING },
        handoverChecklist: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [
        "shouldEscalate",
        "targetTeam",
        "urgencyReason",
        "handoverChecklist",
      ],
    },
    safetyNotice: {
      type: Type.STRING,
      nullable: true,
      description:
        "Kurzer Sicherheitshinweis bei Admin- oder Risiko-Eingriffen, sonst null.",
    },
  },
  required: [
    "problemSummary",
    "suggestedCategory",
    "suggestedPriority",
    "classificationConfidence",
    "rootCauses",
    "missingInformation",
    "troubleshootingSteps",
    "draftReplyGerman",
    "escalationRecommendation",
    "safetyNotice",
  ],
};

function truncateText(value: string, maxChars: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars).trimEnd()}…`;
}

function matchRelevantKnowledgeArticles(
  articles: KnowledgeArticle[],
  searchText: string,
  categoryHint?: string
): {
  matchedArticles: KnowledgeArticle[];
  references: TicketAIAnalysisResult["matchedKnowledgeArticles"];
} {
  const lower = searchText.toLowerCase();

  const scored = articles
    .filter((a) => a.status === "Published")
    .map((art) => {
      let score = 0;
      if (categoryHint && art.category.toLowerCase() === categoryHint.toLowerCase()) {
        score += 3;
      }
      for (const tag of art.tags) {
        if (lower.includes(tag.toLowerCase())) {
          score += 4;
        }
      }
      const words = art.title
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length > 3);
      for (const w of words) {
        if (lower.includes(w)) {
          score += 2;
        }
      }
      return { art, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  return {
    matchedArticles: scored.map((s) => s.art),
    references: scored.map((s) => ({
      id: s.art.id,
      title: s.art.title,
      slug: s.art.slug,
      relevanceNote: `Interne Wissensdatenbank (${s.art.category})`,
    })),
  };
}

function getErrorStatusCode(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const candidate = err as {
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
  };
  if (typeof candidate.status === "number") return candidate.status;
  if (typeof candidate.statusCode === "number") return candidate.statusCode;
  if (typeof candidate.code === "number") return candidate.code;
  return undefined;
}

function getErrorText(err: unknown): string {
  if (err instanceof Error) {
    const causeMsg =
      err.cause instanceof Error ? ` ${err.cause.message}` : "";
    return `${err.name}: ${err.message}${causeMsg}`;
  }
  return String(err ?? "");
}

function isRateLimitError(err: unknown): boolean {
  if (err instanceof AIRateLimitError) return true;
  if (getErrorStatusCode(err) === 429) return true;
  const text = getErrorText(err);
  return (
    /\b429\b/.test(text) ||
    /RESOURCE_EXHAUSTED/i.test(text) ||
    /too many requests/i.test(text) ||
    /rate[\s_-]?limit/i.test(text) ||
    /quota/i.test(text)
  );
}

function isTimeoutError(err: unknown): boolean {
  if (err instanceof AITimeoutError) return true;
  const status = getErrorStatusCode(err);
  if (status === 408 || status === 504) return true;
  if (err instanceof Error) {
    if (
      err.name === "AbortError" ||
      err.name === "TimeoutError" ||
      err.name === "RequestTimeoutError"
    ) {
      return true;
    }
  }
  const text = getErrorText(err);
  return /timed?\s*out|abort(ed)?|deadline exceeded/i.test(text);
}

function isThinkingConfigUnsupportedError(err: unknown): boolean {
  if (isRateLimitError(err) || isTimeoutError(err)) return false;
  const status = getErrorStatusCode(err);
  if (status !== undefined && status !== 400) return false;
  const text = getErrorText(err);
  return /thinking(?:_?config|_?budget)?|budget/i.test(text);
}

function isTransientNetworkError(err: unknown): boolean {
  if (isRateLimitError(err) || isTimeoutError(err)) return false;
  const status = getErrorStatusCode(err);
  if (status !== undefined && status >= 400 && status < 500) {
    return false;
  }
  const text = getErrorText(err);
  return /fetch failed|ECONNRESET|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|UND_ERR_SOCKET|socket hang up|network\s?error/i.test(
    text
  );
}

async function runWithTimeout<T>(
  fn: (signal: AbortSignal, remainingMs: number) => Promise<T>,
  deadlineMs: number
): Promise<T> {
  const remainingMs = deadlineMs - Date.now();
  if (remainingMs <= 0) {
    throw new AITimeoutError();
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new AITimeoutError());
    }, remainingMs);
  });

  try {
    return await Promise.race([fn(controller.signal, remainingMs), timeoutPromise]);
  } catch (err) {
    if (controller.signal.aborted || isTimeoutError(err)) {
      throw new AITimeoutError();
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callWithSingleNetworkRetry<T>(
  fn: () => Promise<T>,
  deadlineMs: number
): Promise<T> {
  for (let attempt = 0; attempt <= 1; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (isRateLimitError(err)) {
        throw new AIRateLimitError();
      }
      if (isTimeoutError(err)) {
        throw new AITimeoutError();
      }
      const canRetry =
        attempt === 0 &&
        isTransientNetworkError(err) &&
        deadlineMs - Date.now() > NETWORK_RETRY_DELAY_MS + 1_000;
      if (!canRetry) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, NETWORK_RETRY_DELAY_MS));
    }
  }
  throw new AITimeoutError();
}

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export async function runSupportAIAnalysis(
  ctx: WorkspaceContext,
  input: AIActionRequestInput
): Promise<TicketAIAnalysisResult> {
  if (!isGeminiConfigured()) {
    throw new AINotConfiguredError();
  }

  let title = input.ticketContext?.title || "IT-Support-Anfrage";
  let description = input.customQuery || input.ticketContext?.description || "";
  let requesterName = input.ticketContext?.requester_name || "Mitarbeiter/in";
  let affectedDevice = input.ticketContext?.affected_device || "Nicht angegeben";
  let categoryHint = input.ticketContext?.category;

  if (input.ticketId) {
    const bundle = await getTicketDetail(ctx, input.ticketId);
    if (!bundle) {
      throw new Error("Ticket nicht gefunden oder Zugriff verweigert.");
    }
    title = bundle.ticket.title;
    description = bundle.ticket.description;
    affectedDevice = bundle.ticket.affected_device || "Nicht angegeben";
    categoryHint = bundle.ticket.category;
    requesterName = bundle.ticket.requester.full_name;
  }

  const allOrgArticles = await listKnowledgeArticles(ctx, { status: "Published" });
  const combinedText = `${title}\n${description}\n${affectedDevice}`;
  const { matchedArticles, references } = matchRelevantKnowledgeArticles(
    allOrgArticles,
    combinedText,
    categoryHint
  );

  const modelName = getConfiguredGeminiModel();
  const startedAt = Date.now();
  const deadlineMs = startedAt + GEMINI_TIMEOUT_MS;
  const inputCharCount = title.length + description.length;

  const kbContextText =
    matchedArticles.length > 0
      ? matchedArticles
          .map(
            (a) =>
              `- [${a.category}] ${a.title}: ${a.excerpt} ${truncateText(a.content, MAX_KB_CONTENT_CHARS)}`
          )
          .join("\n")
      : "Keine passenden Artikel.";

  const systemInstruction =
    "Du bist ein deutscher 1st/2nd-Level IT-Support-Spezialist für MonoDesk. Antworte knapp, präzise und ausschließlich auf Deutsch als valides JSON gemäß Schema. Erfinde keine Befehle oder Fakten; nenne offene Punkte unter missingInformation. Markiere Admin- oder Risiko-Schritte mit requiresVerification=true.";

  const prompt = `Aktion: ${input.actionType}
Mitarbeiter: ${requesterName} | Gerät: ${affectedDevice}
Betreff: ${truncateText(title, 200)}
Problem: ${truncateText(description, MAX_DESCRIPTION_CHARS)}
Wissensdatenbank:
${kbContextText}`;

  const invokeModel = async (includeThinkingConfig: boolean): Promise<string> => {
    return runWithTimeout(async (abortSignal, remainingMs) => {
      const client = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        apiVersion: "v1beta",
        httpOptions: {
          timeout: remainingMs,
          retryOptions: { attempts: 1 },
        },
      });

      const response = await client.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: AI_RESPONSE_SCHEMA,
          temperature: 0.2,
          abortSignal,
          ...(includeThinkingConfig
            ? { thinkingConfig: { thinkingBudget: 0 } }
            : {}),
        },
      });

      const text = response.text;
      if (!text) {
        throw new Error(
          "Das KI-Modell hat keine strukturierte Antwort zurückgegeben."
        );
      }
      return text;
    }, deadlineMs);
  };

  try {
    const rawText = await callWithSingleNetworkRetry(async () => {
      try {
        return await invokeModel(true);
      } catch (err) {
        if (isThinkingConfigUnsupportedError(err)) {
          return await invokeModel(false);
        }
        throw err;
      }
    }, deadlineMs);

    const parsed = aiStructuredOutputSchema.parse(
      JSON.parse(extractJsonText(rawText))
    );

    try {
      await logAIDiagnostic(ctx, {
        ticketId: input.ticketId,
        actionType: input.actionType,
        modelUsed: modelName,
        kbArticleIds: matchedArticles.map((a) => a.id),
        status: "success",
        inputCharCount,
        latencyMs: Date.now() - startedAt,
      });
    } catch {
      // Non-fatal diagnostic logging failure
    }

    return {
      ...parsed,
      actionType: input.actionType,
      sourceMode: "live_gemini",
      modelUsed: modelName,
      generatedAt: new Date().toISOString(),
      matchedKnowledgeArticles: references,
    };
  } catch (err) {
    try {
      await logAIDiagnostic(ctx, {
        ticketId: input.ticketId,
        actionType: input.actionType,
        modelUsed: modelName,
        kbArticleIds: matchedArticles.map((a) => a.id),
        status: "error",
        inputCharCount,
        latencyMs: Date.now() - startedAt,
      });
    } catch {
      // Non-fatal diagnostic logging failure
    }

    if (err instanceof AINotConfiguredError || err instanceof AIRateLimitError || err instanceof AITimeoutError) {
      throw err;
    }
    if (isRateLimitError(err)) {
      throw new AIRateLimitError();
    }
    if (isTimeoutError(err)) {
      throw new AITimeoutError();
    }
    throw err;
  }
}
