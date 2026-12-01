import { NextResponse } from "next/server";
import { runSupportAIAnalysis } from "@/lib/ai-service";
import { canUseAITools, getCurrentUser } from "@/lib/auth";
import { aiActionRequestSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  if (!canUseAITools(user)) {
    return NextResponse.json(
      {
        error:
          "Berechtigungsfehler: Der KI-Support-Assistent steht nur IT-Agents und Administratoren zur Verfügung.",
      },
      { status: 403 }
    );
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

    const analysis = await runSupportAIAnalysis(parsed.data);
    return NextResponse.json({ analysis });
  } catch (err) {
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
