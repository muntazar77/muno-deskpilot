import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = process.cwd();
const PORT = 3155;
const BASE_URL = `http://127.0.0.1:${PORT}`;

test("1. PostgreSQL Migration & Seed Scripts contain required tables and RLS security policies", () => {
  const migrationPath = path.join(
    ROOT,
    "supabase/migrations/0001_initial_schema.sql"
  );
  const seedPath = path.join(ROOT, "supabase/seed.sql");

  assert.equal(fs.existsSync(migrationPath), true, "Migration file must exist");
  assert.equal(fs.existsSync(seedPath), true, "Seed SQL file must exist");

  const sql = fs.readFileSync(migrationPath, "utf-8");

  for (const table of [
    "public.profiles",
    "public.tickets",
    "public.ticket_comments",
    "public.ticket_activity",
    "public.ticket_attachments",
    "public.knowledge_articles",
  ]) {
    assert.equal(
      sql.includes(`create table if not exists ${table}`),
      true,
      `Missing table definition: ${table}`
    );
  }

  assert.equal(
    sql.includes("enable row level security"),
    true,
    "RLS must be enabled"
  );
  assert.equal(
    sql.includes("prevent_self_role_escalation"),
    true,
    "Self-role-escalation prevention trigger must exist"
  );
  assert.equal(
    sql.includes("is_internal = false"),
    true,
    "Internal notes must be restricted in RLS policies"
  );
});

test("2. Realistic German Demo Dataset includes all required scenarios, roles, and KB articles", () => {
  const demoDataSource = fs.readFileSync(
    path.join(ROOT, "src/lib/demo-data.ts"),
    "utf-8"
  );

  const requiredScenarios = [
    "Outlook startet nicht nach Windows-Update",
    "Keine Internetverbindung im Büro",
    "Benutzer kann sich nicht bei Windows anmelden",
    "Drucker wird im Netzwerk nicht gefunden",
    "Microsoft Teams: Mikrofon funktioniert nicht",
    "VPN-Verbindung bricht im Homeoffice regelmäßig",
    "Passwort zurücksetzen",
    "Windows 11 Feature-Update",
    "Netzwerkordner L:\\\\",
    "Neuer Mitarbeiter benötigt ein Benutzerkonto",
  ];

  for (const scenario of requiredScenarios) {
    assert.equal(
      demoDataSource.includes(scenario),
      true,
      `Missing realistic German ticket scenario: ${scenario}`
    );
  }

  const requiredArticles = [
    "Windows 11: WLAN-Verbindung prüfen",
    "Outlook: Anmeldung funktioniert nicht",
    "Drucker: Druckauftrag bleibt in Warteschlange",
    "Benutzerkonto: Passwort zurücksetzen",
    "DNS: Grundlagen der Namensauflösung",
    "DHCP: IP-Adresse wird nicht bezogen",
  ];

  for (const title of requiredArticles) {
    assert.equal(
      demoDataSource.includes(title),
      true,
      `Missing starter KB article: ${title}`
    );
  }
});

test("3. Gemini AI Service uses current @google/genai SDK and never exposes API keys to client", () => {
  const aiServiceSource = fs.readFileSync(
    path.join(ROOT, "src/lib/ai-service.ts"),
    "utf-8"
  );

  assert.equal(
    aiServiceSource.includes('from "@google/genai"'),
    true,
    "Must use official @google/genai SDK"
  );
  assert.equal(
    aiServiceSource.includes("client.interactions.create"),
    true,
    "Must use Interactions API client.interactions.create"
  );
  assert.equal(
    aiServiceSource.includes("gemini-4-hydrogen"),
    true,
    "Default model must be current gemini-4-hydrogen"
  );
  assert.equal(
    aiServiceSource.includes("NEXT_PUBLIC_GEMINI"),
    false,
    "Must never reference NEXT_PUBLIC_GEMINI in AI service"
  );
});

test("4. All required application pages exist in the Next.js App Router", () => {
  const requiredRoutes = [
    "src/app/login/page.tsx",
    "src/app/register/page.tsx",
    "src/app/forgot-password/page.tsx",
    "src/app/reset-password/page.tsx",
    "src/app/(workspace)/dashboard/page.tsx",
    "src/app/(workspace)/tickets/page.tsx",
    "src/app/(workspace)/tickets/[id]/page.tsx",
    "src/app/(workspace)/ai-assistant/page.tsx",
    "src/app/(workspace)/knowledge-base/page.tsx",
    "src/app/(workspace)/knowledge-base/[slug]/page.tsx",
    "src/app/(workspace)/users/page.tsx",
    "src/app/(workspace)/settings/page.tsx",
  ];

  for (const routeFile of requiredRoutes) {
    assert.equal(
      fs.existsSync(path.join(ROOT, routeFile)),
      true,
      `Missing required page route: ${routeFile}`
    );
  }
});

test("5. Live Server End-to-End Integration: Auth, RBAC, Private Internal Notes, Ticket CRUD, AI Assistant & Navigation", async () => {
  const serverProc = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: ROOT,
    env: {
      ...process.env,
      NEXT_PUBLIC_DEMO_MODE: "true",
      GEMINI_MODEL: "gemini-4-hydrogen",
    },
    stdio: "pipe",
  });

  try {
    // Wait for server readiness
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`${BASE_URL}/login`);
        if (res.status === 200) {
          ready = true;
          break;
        }
      } catch {
        // wait
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    assert.equal(ready, true, "Next.js server must start and serve /login");

    // A. Verify all primary routes return HTTP 200
    for (const route of [
      "/login",
      "/register",
      "/forgot-password",
      "/reset-password",
      "/dashboard",
      "/tickets",
      "/tickets/22222222-2222-4222-8222-222222222201",
      "/ai-assistant",
      "/knowledge-base",
      "/knowledge-base/outlook-anmeldung-funktioniert-nicht",
      "/users",
      "/settings",
    ]) {
      const resp = await fetch(`${BASE_URL}${route}`);
      assert.equal(
        resp.status,
        200,
        `Route ${route} must render with HTTP 200`
      );
    }

    // B. Verify IT-Agent (Max Mustermann) can see internal notes on #TK-1001 and invoke AI Assistant
    const agentCookie =
      "deskpilot_demo_user_id=11111111-1111-4111-8111-111111111102";
    const tkAgentRes = await fetch(
      `${BASE_URL}/api/tickets/22222222-2222-4222-8222-222222222201`,
      { headers: { Cookie: agentCookie } }
    );
    assert.equal(tkAgentRes.status, 200);
    const tkAgentData = await tkAgentRes.json();
    assert.equal(
      tkAgentData.comments.some((c) => c.is_internal === true),
      true,
      "IT-Agent must see private internal notes on #TK-1001"
    );

    // C. Verify AI Assistant endpoint as IT-Agent
    const aiRes = await fetch(`${BASE_URL}/api/ai/assist`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: agentCookie,
      },
      body: JSON.stringify({
        actionType: "analyze",
        ticketId: "22222222-2222-4222-8222-222222222201",
      }),
    });
    assert.equal(aiRes.status, 200, "IT-Agent must be authorized for /api/ai/assist");
    const aiJson = await aiRes.json();
    assert.equal(aiJson.analysis.suggestedCategory, "Microsoft 365");
    assert.equal(aiJson.analysis.troubleshootingSteps.length >= 2, true);
    assert.equal(typeof aiJson.analysis.draftReplyGerman, "string");

    // D. Verify Employee (Anna Schmidt) privacy & RBAC restrictions
    const employeeCookie =
      "deskpilot_demo_user_id=11111111-1111-4111-8111-111111111105";
    const tkEmpRes = await fetch(
      `${BASE_URL}/api/tickets/22222222-2222-4222-8222-222222222201`,
      { headers: { Cookie: employeeCookie } }
    );
    assert.equal(tkEmpRes.status, 200);
    const tkEmpData = await tkEmpRes.json();
    assert.equal(
      tkEmpData.comments.some((c) => c.is_internal === true),
      false,
      "CRITICAL SECURITY: Employee must NEVER receive internal notes"
    );

    // Employee trying to post an internal note must receive HTTP 403
    const empInternalAttempt = await fetch(
      `${BASE_URL}/api/tickets/22222222-2222-4222-8222-222222222201/comments`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: employeeCookie,
        },
        body: JSON.stringify({
          body: "Versuch einer internen Notiz",
          is_internal: true,
        }),
      }
    );
    assert.equal(
      empInternalAttempt.status,
      403,
      "Employee must be forbidden from creating internal notes"
    );

    // Employee trying to access another employee's ticket (#TK-1002 belongs to Thomas Müller) must receive 404
    const empOtherTicketRes = await fetch(
      `${BASE_URL}/api/tickets/22222222-2222-4222-8222-222222222202`,
      { headers: { Cookie: employeeCookie } }
    );
    assert.equal(
      empOtherTicketRes.status,
      404,
      "Employee must not access another employee's ticket"
    );

    // Employee trying to call /api/ai/assist or /api/users must receive 403
    const empAiRes = await fetch(`${BASE_URL}/api/ai/assist`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: employeeCookie,
      },
      body: JSON.stringify({
        actionType: "analyze",
        customQuery: "Testanfrage",
      }),
    });
    assert.equal(empAiRes.status, 403, "Employee cannot use staff AI tools");

    const empUsersRes = await fetch(`${BASE_URL}/api/users`, {
      headers: { Cookie: employeeCookie },
    });
    assert.equal(empUsersRes.status, 403, "Employee cannot access /api/users");

    // E. Verify Admin (Lukas Weber) can access /api/users
    const adminCookie =
      "deskpilot_demo_user_id=11111111-1111-4111-8111-111111111101";
    const adminUsersRes = await fetch(`${BASE_URL}/api/users`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(adminUsersRes.status, 200, "Admin can access /api/users");

    // F. Verify Ticket Creation, Editing & Deletion lifecycle + Demo Reset
    const createRes = await fetch(`${BASE_URL}/api/tickets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: agentCookie,
      },
      body: JSON.stringify({
        title: "Test-Ticket: WLAN-Zertifikat auf Notebook abgelaufen",
        description:
          "Das 802.1X Computerzertifikat auf NB-MUC-0999 ist abgelaufen und verhindert die Anmeldung am Corporate-WLAN.",
        category: "Netzwerk",
        priority: "Hoch",
        affected_device: "NB-MUC-0999",
      }),
    });
    assert.equal(createRes.status, 201, "Ticket creation must succeed");
    const createdTicket = (await createRes.json()).ticket;
    assert.equal(createdTicket.ticket_number, "TK-1015");

    const patchRes = await fetch(
      `${BASE_URL}/api/tickets/${createdTicket.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Cookie: agentCookie,
        },
        body: JSON.stringify({ status: "Gelöst", priority: "Mittel" }),
      }
    );
    assert.equal(patchRes.status, 200, "Ticket update must succeed");
    const patchedTicket = (await patchRes.json()).ticket;
    assert.equal(patchedTicket.status, "Gelöst");
    assert.equal(Boolean(patchedTicket.resolved_at), true);

    // Reset demo store back to clean 14-ticket seed state
    const resetRes = await fetch(`${BASE_URL}/api/settings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({ action: "reset_demo_data" }),
    });
    assert.equal(resetRes.status, 200, "Demo data reset must succeed");
  } finally {
    serverProc.kill("SIGTERM");
  }
});
