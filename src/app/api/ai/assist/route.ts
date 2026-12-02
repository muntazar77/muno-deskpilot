import { NextResponse } from "next/server";
import {
  AINotConfiguredError,
  AIRateLimitError,
  AITimeoutError,
  runSupportAIAnalysis,
} from "@/lib/ai-service";
import { canUseAITools, getApiWorkspaceContext } from "@/lib/auth";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { aiActionRequestSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  if (!canUseAITools(ctx.role)) {
    return NextResponse.json(
      {
        error:
          "Berechtigungsfehler: Der KI-Support-Assistent steht nur IT-Agents und Administratoren zur Verfügung.",
      },
      { status: 403 }
    );
  }

  const rl = checkRateLimit(`ai:assist:${ctx.userId}`, 15, 60_000);
  if (!rl.allowed) {
    return rateLimitResponse(rl.resetAtMs);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Ungültiges JSON-Format in der Anfrage." },
      { status: 400 }
    );
  }

  const parsed = aiActionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Ungültige Anfrage an den KI-Support-Assistenten.",
      },
      { status: 400 }
    );
  }

  try {
    const analysis = await runSupportAIAnalysis(ctx, parsed.data);
    return NextResponse.json({ analysis });
  } catch (err) {
    if (err instanceof AINotConfiguredError) {
      return NextResponse.json(
        {
          code: "AI_NOT_CONFIGURED",
          error: err.message,
        },
        { status: 503 }
      );
    }

    if (err instanceof AIRateLimitError) {
      return NextResponse.json(
        {
          code: "AI_RATE_LIMITED",
          error: err.message,
        },
        { status: 429 }
      );
    }

    if (err instanceof AITimeoutError) {
      return NextResponse.json(
        {
          code: "AI_TIMEOUT",
          error: err.message,
        },
        { status: 504 }
      );
    }

    if (
      err instanceof Error &&
      err.message.includes("Ticket nicht gefunden")
    ) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }

    const rawMessage = err instanceof Error ? err.message : "";
    const isCleanGermanMessage =
      rawMessage.length > 0 &&
      rawMessage.length < 220 &&
      !rawMessage.trimStart().startsWith("{");

    return NextResponse.json(
      {
        error: isCleanGermanMessage
          ? rawMessage
          : "Die KI-Analyse konnte derzeit nicht abgeschlossen werden. Bitte versuchen Sie es in einem Moment erneut.",
      },
      { status: 500 }
    );
  }
}
