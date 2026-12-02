import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getApiWorkspaceContext } from "@/lib/auth";
import {
  createTicketAttachmentRecord,
  getPermittedTicketForAttachment,
} from "@/lib/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  isAllowedAttachmentMimeType,
  MAX_ATTACHMENT_BYTES,
} from "@/lib/validations";

interface RouteParams {
  params: Promise<{ id: string }>;
}

function sanitizeFileName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() || "datei";
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}

export async function POST(request: Request, { params }: RouteParams) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  const { id: ticketId } = await params;
  const ticket = await getPermittedTicketForAttachment(ctx, ticketId);
  if (!ticket) {
    return NextResponse.json(
      { error: "Ticket nicht gefunden oder Zugriff verweigert." },
      { status: 404 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Bitte wählen Sie eine gültige Datei zum Hochladen aus." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_ATTACHMENT_BYTES) {
      return NextResponse.json(
        {
          error:
            "Die Dateigröße muss zwischen 1 Byte und maximal 10 MB liegen.",
        },
        { status: 400 }
      );
    }

    const mimeType = file.type || "application/octet-stream";
    if (!isAllowedAttachmentMimeType(mimeType)) {
      return NextResponse.json(
        {
          error:
            "Dateityp nicht zulässig. Erlaubt sind PNG, JPEG, WebP, PDF, TXT, CSV und JSON.",
        },
        { status: 400 }
      );
    }

    const cleanName = sanitizeFileName(file.name);
    const storagePath = `${ctx.organization.id}/${ticket.id}/${crypto.randomUUID()}-${cleanName}`;

    const supabase = await createSupabaseServerClient();
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from("ticket-attachments")
      .upload(storagePath, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        {
          error:
            "Datei konnte nicht im privaten Speicher abgelegt werden. Bitte prüfen Sie den Storage-Bucket.",
        },
        { status: 500 }
      );
    }

    const attachment = await createTicketAttachmentRecord(ctx, {
      ticketId: ticket.id,
      ticketNumber: ticket.ticket_number,
      fileName: cleanName,
      fileSizeBytes: file.size,
      mimeType,
      storagePath,
    });

    return NextResponse.json({ attachment }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Fehler beim Hochladen des Anhangs.",
      },
      { status: 500 }
    );
  }
}
