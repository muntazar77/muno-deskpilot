import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACTIVE_ORG_COOKIE,
  getApiWorkspaceContext,
  getAuthContext,
} from "@/lib/auth";
import { updateOrganizationSettings } from "@/lib/repository";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import {
  createOrganizationSchema,
  updateOrganizationSchema,
} from "@/lib/validations";

function slugifyOrg(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
  const suffix = crypto.randomBytes(2).toString("hex");
  return `${base || "workspace"}-${suffix}`;
}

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
    const parsed = createOrganizationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Bitte geben Sie einen gültigen Namen für den Arbeitsbereich ein.",
        },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    // Ensure profile row exists before creating organization (owner_id FK -> profiles.id)
    if (auth.profile) {
      const profilePayload = {
        id: auth.userId,
        email: auth.profile.email,
        full_name: auth.profile.full_name,
        department: auth.profile.department || "Allgemein",
        job_title: auth.profile.job_title || "Mitarbeiter",
        avatar_initials: auth.profile.avatar_initials || "MD",
      };
      const adminClient = createSupabaseAdminClient();
      if (adminClient) {
        await adminClient
          .from("profiles")
          .upsert(profilePayload, { onConflict: "id" });
      } else {
        await supabase
          .from("profiles")
          .upsert(profilePayload, { onConflict: "id" });
      }
    }

    const slug = slugifyOrg(parsed.data.name);

    const { data: rpcData, error } = await supabase.rpc(
      "create_organization_with_owner",
      {
        org_name: parsed.data.name.trim(),
        org_slug: slug,
      }
    );

    const org = Array.isArray(rpcData) ? rpcData[0] : rpcData;

    if (error || !org || !org.id) {
      return NextResponse.json(
        {
          error:
            error?.message ||
            "Arbeitsbereich konnte nicht erstellt werden.",
        },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, String(org.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return NextResponse.json(
      {
        organization: {
          id: String(org.id),
          name: String(org.name),
          slug: String(org.slug),
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Fehler beim Erstellen des Arbeitsbereichs." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const ctx = await getApiWorkspaceContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Nicht authentifiziert." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateOrganizationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Ungültige Organisationsdaten.",
        },
        { status: 400 }
      );
    }

    const updated = await updateOrganizationSettings(ctx, parsed.data);
    return NextResponse.json({ organization: updated });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Aktualisierung fehlgeschlagen.";
    return NextResponse.json(
      { error: msg },
      { status: msg.includes("Berechtigungsfehler") ? 403 : 400 }
    );
  }
}
