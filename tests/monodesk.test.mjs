import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = process.cwd();
const PORT = 3157;
const BASE_URL = `http://127.0.0.1:${PORT}`;

test("1. Multi-Tenant PostgreSQL Migration includes all 10 tables, RLS, Private Storage & RPCs", () => {
  const migration1 = path.join(
    ROOT,
    "supabase/migrations/0001_initial_schema.sql"
  );
  const migration2 = path.join(
    ROOT,
    "supabase/migrations/0002_multitenant_monodesk.sql"
  );
  const seedPath = path.join(ROOT, "supabase/seed.sql");

  assert.equal(fs.existsSync(migration1), true);
  assert.equal(fs.existsSync(migration2), true);
  assert.equal(fs.existsSync(seedPath), true);

  const sql1 = fs.readFileSync(migration1, "utf-8");
  const sql2 = fs.readFileSync(migration2, "utf-8");
  const combined = `${sql1}\n${sql2}`;

  for (const table of [
    "public.profiles",
    "public.organizations",
    "public.organization_members",
    "public.invitations",
    "public.tickets",
    "public.ticket_comments",
    "public.ticket_activity",
    "public.ticket_attachments",
    "public.knowledge_articles",
    "public.ai_diagnostics",
  ]) {
    assert.equal(
      combined.includes(`create table if not exists ${table}`),
      true,
      `Missing table definition: ${table}`
    );
  }

  for (const requiredConstruct of [
    "public.create_organization_with_owner",
    "public.accept_organization_invitation",
    "public.next_ticket_number",
    "public.prevent_member_self_escalation",
    "public.is_org_member",
    "public.get_org_role",
    "'ticket-attachments'",
    "visibility = 'public'",
  ]) {
    assert.equal(
      sql2.includes(requiredConstruct),
      true,
      `Missing multi-tenant SQL construct: ${requiredConstruct}`
    );
  }
});

test("2. Strict Light Theme & MonoDesk Branding: No dark: classes, no DeskPilot, no Demo Bypass", () => {
  const srcFiles = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|css)$/.test(entry.name)) srcFiles.push(full);
    }
  }
  walk(path.join(ROOT, "src"));

  for (const file of srcFiles) {
    const content = fs.readFileSync(file, "utf-8");
    assert.equal(
      content.includes("dark:"),
      false,
      `Found forbidden dark: utility in ${file}`
    );
    assert.equal(
      content.includes("DeskPilot"),
      false,
      `Found legacy DeskPilot branding in ${file}`
    );
    assert.equal(
      content.includes("NEXT_PUBLIC_DEMO_MODE"),
      false,
      `Found forbidden demo bypass variable in ${file}`
    );
    assert.equal(
      content.includes("ISO/IEC 20000"),
      false,
      `Found unverified compliance claim in ${file}`
    );
  }

  assert.equal(
    fs.existsSync(path.join(ROOT, "src/lib/demo-store.ts")),
    false,
    "demo-store.ts must be removed"
  );
  assert.equal(
    fs.existsSync(path.join(ROOT, "src/lib/demo-data.ts")),
    false,
    "demo-data.ts must be removed"
  );
});

test("3. Gemini AI Service uses @google/genai, enforces server-only API key & no fake fallback", () => {
  const aiSource = fs.readFileSync(
    path.join(ROOT, "src/lib/ai-service.ts"),
    "utf-8"
  );
  const aiPageSource = fs.readFileSync(
    path.join(ROOT, "src/app/(workspace)/ai-assistant/page.tsx"),
    "utf-8"
  );

  assert.equal(aiSource.includes('from "@google/genai"'), true);
  assert.equal(aiSource.includes("client.models.generateContent"), true);
  assert.equal(aiSource.includes("AINotConfiguredError"), true);
  assert.equal(aiSource.includes("demo_fallback"), false);
  assert.equal(aiSource.includes("NEXT_PUBLIC_GEMINI"), false);

  // Ensure /ai-assistant does NOT call Gemini automatically on page load
  assert.equal(aiPageSource.includes("runSupportAIAnalysis"), false);
});

test("4. Required Routes & API Endpoints exist in App Router", () => {
  const requiredFiles = [
    "src/middleware.ts",
    "src/app/login/page.tsx",
    "src/app/register/page.tsx",
    "src/app/forgot-password/page.tsx",
    "src/app/reset-password/page.tsx",
    "src/app/onboarding/page.tsx",
    "src/app/invite/[token]/page.tsx",
    "src/app/auth/callback/route.ts",
    "src/app/(workspace)/dashboard/page.tsx",
    "src/app/(workspace)/tickets/page.tsx",
    "src/app/(workspace)/tickets/[id]/page.tsx",
    "src/app/(workspace)/ai-assistant/page.tsx",
    "src/app/(workspace)/knowledge-base/page.tsx",
    "src/app/(workspace)/knowledge-base/[slug]/page.tsx",
    "src/app/(workspace)/users/page.tsx",
    "src/app/(workspace)/settings/page.tsx",
    "src/app/api/organizations/route.ts",
    "src/app/api/organizations/switch/route.ts",
    "src/app/api/invitations/route.ts",
    "src/app/api/invitations/accept/route.ts",
    "src/app/api/tickets/[id]/attachments/route.ts",
    "src/app/api/tickets/[id]/attachments/[attachmentId]/route.ts",
  ];

  for (const rel of requiredFiles) {
    assert.equal(
      fs.existsSync(path.join(ROOT, rel)),
      true,
      `Missing required file: ${rel}`
    );
  }
});

test("5. Live Production Build Security Check: Protected Routes & APIs Fail Closed without Auth", async () => {
  const nextBin = path.join(ROOT, "node_modules", ".bin", "next");
  const serverProc = spawn(nextBin, ["start", "-p", String(PORT)], {
    cwd: ROOT,
    detached: true,
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      GEMINI_API_KEY: "",
    },
    stdio: "ignore",
  });
  serverProc.unref();

  try {
    // Await readiness
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`${BASE_URL}/login`, {
          headers: { Connection: "close" },
        });
        if (res.status === 200) {
          ready = true;
          break;
        }
      } catch {
        // wait
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    assert.equal(ready, true, "Production server must start and serve /login");

    // Public Auth pages render with 200 and MonoDesk branding
    for (const publicRoute of [
      "/login",
      "/register",
      "/forgot-password",
      "/reset-password",
    ]) {
      const resp = await fetch(`${BASE_URL}${publicRoute}`, {
        headers: { Connection: "close" },
      });
      assert.equal(resp.status, 200, `${publicRoute} must return 200`);
      const html = await resp.text();
      assert.equal(
        html.includes("MonoDesk"),
        true,
        `${publicRoute} must render MonoDesk branding`
      );
      assert.equal(
        html.includes("DeskPilot"),
        false,
        `${publicRoute} must not reference DeskPilot`
      );
    }

    // Protected workspace routes must redirect to /login when unauthenticated/unconfigured
    for (const protectedRoute of [
      "/dashboard",
      "/tickets",
      "/ai-assistant",
      "/knowledge-base",
      "/users",
      "/settings",
      "/onboarding",
    ]) {
      const resp = await fetch(`${BASE_URL}${protectedRoute}`, {
        redirect: "manual",
        headers: { Connection: "close" },
      });
      assert.equal(
        resp.status === 307 || resp.status === 302,
        true,
        `${protectedRoute} must redirect unauthenticated requests (got ${resp.status})`
      );
      const location = resp.headers.get("location") || "";
      assert.equal(
        location.includes("/login"),
        true,
        `${protectedRoute} must redirect to /login (got ${location})`
      );
    }

    // Protected APIs must return 401
    for (const apiRoute of [
      "/api/tickets",
      "/api/users",
      "/api/invitations",
      "/api/knowledge-base",
    ]) {
      const resp = await fetch(`${BASE_URL}${apiRoute}`, {
        headers: { Connection: "close" },
      });
      assert.equal(
        resp.status,
        401,
        `${apiRoute} must return HTTP 401 when unauthenticated`
      );
    }

    const aiResp = await fetch(`${BASE_URL}/api/ai/assist`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Connection: "close" },
      body: JSON.stringify({ actionType: "analyze", customQuery: "Test" }),
    });
    assert.equal(aiResp.status, 401);

    // Login must fail closed (401 on invalid credentials or 503 if unconfigured)
    const loginResp = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Connection: "close" },
      body: JSON.stringify({
        email: "user@example.de",
        password: "Password123!",
      }),
    });
    assert.equal(
      loginResp.status === 401 || loginResp.status === 503,
      true,
      `Login must fail closed with 401 or 503 (got ${loginResp.status})`
    );
  } finally {
    if (serverProc.pid) {
      try {
        process.kill(-serverProc.pid, "SIGKILL");
      } catch {
        try {
          serverProc.kill("SIGKILL");
        } catch {
          // already exited
        }
      }
    }
  }
});
