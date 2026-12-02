import { NextResponse } from "next/server";
import { AINotConfiguredError, runSupportAIAnalysis } from "@/lib/ai-service";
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

  try {
    const body = await request.json();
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

    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Fehler bei der KI-Analyse aufgetreten.",
      },
      { status: 500 }
    );
  }
}
