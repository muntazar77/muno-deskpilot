import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ACTIVE_ORG_COOKIE, getAuthContext } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const acceptSchema = z.object({
  token: z.string().trim().min(16, "Ungültiges Einladungstoken."),
});

export async function POST(request: Request) {
  const auth = await getAuthContext();
  if (!auth.isSupabaseReady || !auth.userId) {
    return NextResponse.json(
      { error: "Bitte melden Sie sich an, um die Einladung anzunehmen." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = acceptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Ungültiges Einladungstoken." },
        { status: 400 }
      );
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(parsed.data.token)
      .digest("hex");

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("accept_organization_invitation", {
      raw_token_hash: tokenHash,
    });

    if (error || !data) {
      return NextResponse.json(
        {
          error:
            error?.message ||
            "Diese Einladung ist ungültig, abgelaufen oder für eine andere E-Mail-Adresse bestimmt.",
        },
        { status: 400 }
      );
    }

    const orgId = String((data as Record<string, unknown>).organization_id);
    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, orgId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return NextResponse.json({
      organizationId: orgId,
      role: (data as Record<string, unknown>).role,
    });
  } catch {
    return NextResponse.json(
      { error: "Einladung konnte nicht angenommen werden." },
      { status: 500 }
    );
  }
}
