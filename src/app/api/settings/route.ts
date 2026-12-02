import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { updateOwnUserProfile } from "@/lib/repository";
import { updateProfileSchema } from "@/lib/validations";

export async function PATCH(request: Request) {
  const auth = await getAuthContext();
  if (!auth.isSupabaseReady || !auth.userId) {
    return NextResponse.json({ error: "Nicht authentifiziert." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Ungültige Profildaten.",
        },
        { status: 400 }
      );
    }

    const updated = await updateOwnUserProfile(auth.userId, parsed.data);
    return NextResponse.json({ user: updated });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Profil konnte nicht aktualisiert werden.",
      },
      { status: 400 }
    );
  }
}
