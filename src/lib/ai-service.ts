import { GoogleGenAI } from "@google/genai";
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

const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";

export class AINotConfiguredError extends Error {
  constructor(
    message = "Die Google Gemini KI-Integration ist noch nicht konfiguriert. Bitte hinterlegen Sie einen gültigen GEMINI_API_KEY in den Server-Umgebungsvariablen."
  ) {
    super(message);
    this.name = "AINotConfiguredError";
  }
}

export function getConfiguredGeminiModel(): string {
  const raw = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
  if (
    raw.startsWith("gemini-1.5") ||
    raw.startsWith("gemini-2.0") ||
    raw.startsWith("gemini-2.5")
  ) {
    return DEFAULT_GEMINI_MODEL;
  }
  return raw;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 10 && !key.includes("your-"));
}

const AI_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    problemSummary: {
      type: "string",
      description:
        "Prägnante technische Zusammenfassung des gemeldeten IT-Problems auf Deutsch.",
    },
    suggestedCategory: {
      type: "string",
      enum: [...TICKET_CATEGORIES],
    },
    suggestedPriority: {
      type: "string",
      enum: [...TICKET_PRIORITIES],
    },
    classificationConfidence: {
      type: "number",
      description: "Konfidenzwert zwischen 0.0 und 1.0.",
    },
    rootCauses: {
      type: "array",
      items: { type: "string" },
      description: "Wahrscheinlichste technische Ursachen (3 bis 4 Punkte).",
    },
    missingInformation: {
      type: "array",
      items: { type: "string" },
      description:
        "Welche Rückfragen oder Telemetriedaten noch vom Benutzer benötigt werden.",
    },
    troubleshootingSteps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          stepNumber: { type: "integer" },
          title: { type: "string" },
          instruction: { type: "string" },
          technicalCommandOrPath: { type: "string", nullable: true },
          riskLevel: {
            type: "string",
            enum: [
              "Niedrig",
              "Mittel",
              "Hoch — Manuelle Freigabe erforderlich",
            ],
          },
          requiresVerification: { type: "boolean" },
          verificationNote: { type: "string", nullable: true },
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
    },
    draftReplyGerman: {
      type: "string",
      description:
        "Höflicher, professioneller deutscher Antwortentwurf an den Mitarbeiter (Sie-Form).",
    },
    escalationRecommendation: {
      type: "object",
      properties: {
        shouldEscalate: { type: "boolean" },
        targetTeam: { type: "string" },
        urgencyReason: { type: "string" },
        handoverChecklist: {
          type: "array",
          items: { type: "string" },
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
      type: "string",
      nullable: true,
      description:
        "Sicherheitshinweis bei administrativen Eingriffen, Berechtigungsänderungen oder potenziell destruktiven Befehlen.",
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
    .slice(0, 3);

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

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries) break;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  throw lastError;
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
  const inputCharCount = title.length + description.length;

  const kbContextText =
    matchedArticles.length > 0
      ? matchedArticles
          .map(
            (a) =>
              `[Interne Wissensdatenbank: "${a.title}" | Kategorie: ${a.category}]\n${a.excerpt}\n${a.content}`
          )
          .join("\n\n---\n\n")
      : "Keine direkt passenden internen Wissensdatenbank-Artikel gefunden.";

  const systemInstruction = `Du bist ein erfahrener deutscher 1st- und 2nd-Level IT-Support-Spezialist für MonoDesk.
Analysiere das vorliegende IT-Ticket oder technische Problem präzise, strukturiert und praxisnah.
WICHTIGE REGELN:
1. Antworte ausschließlich auf Deutsch in professioneller IT-Service-Desk-Sprache.
2. Erfinde niemals fiktive Befehle, Richtlinien oder geprüfte Fakten. Wenn Informationen fehlen oder unsicher sind, benenne diese offen unter "missingInformation".
3. Führe niemals Befehle automatisch aus. Kennzeichne potenziell risikobehaftete Aktionen (z. B. Admin-Befehle, Registry-/Firewall-Änderungen, Kontolöschungen oder Berechtigungsänderungen) mit "Mittel" oder "Hoch — Manuelle Freigabe erforderlich" sowie "requiresVerification": true und erkläre die Risiken.
4. Nutze bereitgestellte interne Wissensdatenbank-Artikel als Kontext, aber stelle allgemeine Empfehlungen getrennt davon dar.`;

  const prompt = `Aktionstyp: ${input.actionType}
Anfragender Mitarbeiter: ${requesterName}
Betroffenes System/Gerät: ${affectedDevice}
Betreff: ${title}
Problembeschreibung:
${description}

Relevante interne Wissensdatenbank-Artikel der Organisation:
${kbContextText}`;

  try {
    const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const interaction = await withRetry(() =>
      client.interactions.create({
        model: modelName,
        system_instruction: systemInstruction,
        input: prompt,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: AI_RESPONSE_JSON_SCHEMA,
        },
      })
    );

    const rawText = interaction.output_text;
    if (!rawText) {
      throw new Error("Das KI-Modell hat keine strukturierte Antwort zurückgegeben.");
    }

    const parsed = aiStructuredOutputSchema.parse(JSON.parse(rawText));

    await logAIDiagnostic(ctx, {
      ticketId: input.ticketId,
      actionType: input.actionType,
      modelUsed: modelName,
      kbArticleIds: matchedArticles.map((a) => a.id),
      status: "success",
      inputCharCount,
      latencyMs: Date.now() - startedAt,
    });

    return {
      ...parsed,
      actionType: input.actionType,
      sourceMode: "live_gemini",
      modelUsed: modelName,
      generatedAt: new Date().toISOString(),
      matchedKnowledgeArticles: references,
    };
  } catch (err) {
    await logAIDiagnostic(ctx, {
      ticketId: input.ticketId,
      actionType: input.actionType,
      modelUsed: modelName,
      kbArticleIds: matchedArticles.map((a) => a.id),
      status: "error",
      inputCharCount,
      latencyMs: Date.now() - startedAt,
    });
    throw err;
  }
}
