import { NextResponse } from "next/server";
import { getApiWorkspaceContext } from "@/lib/auth";
import { getTicketAttachment } from "@/lib/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface RouteParams {
  params: Promise<{ id: string; attachmentId: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  const { id: ticketId, attachmentId } = await params;
  const attachment = await getTicketAttachment(ctx, ticketId, attachmentId);

  if (!attachment) {
    return NextResponse.json(
      { error: "Anhang nicht gefunden oder Zugriff verweigert." },
      { status: 404 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage
    .from(attachment.storage_bucket || "ticket-attachments")
    .download(attachment.storage_path);

  if (error || !data) {
    return NextResponse.json(
      { error: "Datei konnte nicht aus dem privaten Speicher geladen werden." },
      { status: 404 }
    );
  }

  const arrayBuffer = await data.arrayBuffer();
  const safeFilename = attachment.file_name.replace(/"/g, "");

  return new NextResponse(arrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": attachment.mime_type || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeFilename}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
