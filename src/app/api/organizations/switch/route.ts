import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ACTIVE_ORG_COOKIE, getAuthContext } from "@/lib/auth";

const switchSchema = z.object({
  organizationId: z.string().uuid(),
});

export async function POST(request: Request) {
  const auth = await getAuthContext();
  if (!auth.isSupabaseReady || !auth.userId) {
    return NextResponse.json(
      { error: "Nicht authentifiziert." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = switchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Ungültige Arbeitsbereich-ID." },
        { status: 400 }
      );
    }

    const membership = auth.memberships.find(
      (m) => m.organization_id === parsed.data.organizationId
    );
    if (!membership) {
      return NextResponse.json(
        { error: "Sie sind kein aktives Mitglied dieses Arbeitsbereichs." },
        { status: 403 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, membership.organization_id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return NextResponse.json({ organization: membership.organization });
  } catch {
    return NextResponse.json(
      { error: "Arbeitsbereich konnte nicht gewechselt werden." },
      { status: 500 }
    );
  }
}
