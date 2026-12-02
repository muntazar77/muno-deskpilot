# MonoDesk

> **IT-Support. Klar organisiert. Intelligent unterstützt.**  
> Multi-mandantenfähiger, KI-gestützter IT-Service-Desk auf Basis von Next.js, Supabase (Auth, PostgreSQL, Private Storage) und Google Gemini.

---

## 1. Überblick & Funktionsumfang

**MonoDesk** ist eine deutschsprachige B2B-Anwendung für IT-Support-Teams, Systemadministratoren und interne Mitarbeiter. Jeder Mandant (Organisation / Arbeitsbereich) arbeitet strikt isoliert in seinen eigenen Tickets, Kommentaren, Wissensartikeln, Dateianhängen und Diagnosedaten.

### Kernfunktionen
- **Reale Authentifizierung & Mandanten-Onboarding (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`, `/invite/[token]`):**
  - E-Mail/Passwort-Registrierung mit Passwortbestätigung, E-Mail-Verifizierung und Passwort-Zurücksetzung über Supabase Auth.
  - Geführte Erstellung des ersten Unternehmens-Arbeitsbereichs oder Beitritt über kryptografisch signierte Einladungslinks (`/invite/[token]`).
- **Operatives Dashboard (`/dashboard`):**
  - Alle Kennzahlen (Gesamt, Neu, In Bearbeitung, Wartet auf Benutzer, Eskaliert, Gelöst, Ø Lösungszeit) sowie Status- und Kategorie-Diagramme werden direkt aus PostgreSQL berechnet.
- **Ticket-Management (`/tickets` & `/tickets/[id]`):**
  - Suche, Filter nach Status, Priorität, Kategorie und zugewiesenem IT-Agenten, Sortierung und Pagination.
  - Dreispaltiger Ticket-Arbeitsbereich mit öffentlichen Antworten, geschützten **internen Notizen** (für Mitarbeiter nicht einsehbar), Revisionsprotokoll (`ticket_activity`), privatem Datei-Upload/-Download (`ticket-attachments`) und kontextuellem KI-Panel.
- **KI-Support-Assistent (`/ai-assistant`):**
  - Server-seitige Google-Gemini-Integration (`@google/genai`) für 1st/2nd-Level-Analyse (Windows 10/11, Active Directory, DNS, DHCP, VPN, Drucker, Microsoft 365/Outlook, Sicherheit).
  - Strukturierte Ausgabe über Zod-Schemas mit Risiko-Indikatoren und manueller Prüffreigabe vor dem Versand von Antwortentwürfen.
- **Interne Wissensdatenbank (`/knowledge-base` & `/knowledge-base/[slug]`):**
  - Suche, Kategorien, Entwurfs-/Veröffentlichungsstatus und deutsche IT-Vorlagen. Veröffentlichte Artikel dienen als Kontext für den KI-Assistenten.
- **Mitglieder- & Rollenverwaltung (`/users`):**
  - Exklusiv für Administratoren: Rollenverwaltung (`Administrator`, `IT-Agent`, `Mitarbeiter`), Einladungen erstellen/widerrufen und Mitglieder sperren/entfernen.
- **Einstellungen (`/settings`):**
  - Profilpflege, Organisationseinstellungen (Name & Ticket-Präfix), Integrationsstatus von Supabase und Gemini.

---

## 2. Technologie-Stack & Portabilität

| Komponente | Technologie | Hinweise zur Portabilität |
|---|---|---|
| Frontend & API | Next.js 15 (App Router, TypeScript) | Standard-React / HTTP Route Handlers |
| Styling & UI | Tailwind CSS v4, Lucide Icons, Recharts | Reines Light-Designsystem über CSS-Tokens |
| Validierung | Zod & React Hook Form | Provider-unabhängig |
| Datenbank | Supabase PostgreSQL + SQL-Migrationen | Normale PostgreSQL-Tabellen & RLS (`supabase/migrations/`) |
| Auth & Session | Supabase Auth (`@supabase/ssr`) | **Supabase-spezifisch:** `auth.users`, `signUp`, `resetPasswordForEmail`, `exchangeCodeForSession`, `auth.uid()` in RLS |
| Dateispeicher | Supabase Storage (Private Bucket) | **Supabase-spezifisch:** Bucket `ticket-attachments` über Storage SDK; Metadaten liegen separat in `public.ticket_attachments` |
| KI-Dienst | Google GenAI SDK (`@google/genai`) | Gekapselt in `src/lib/ai-service.ts` |

*Hinweis: Eine spätere Migration auf einen anderen PostgreSQL- oder S3-kompatiblen Anbieter ist durch die Trennung in `src/lib/repository.ts` und SQL-Migrationen vorbereitet, erfordert aber das Ersetzen der Supabase-Auth- und Storage-Aufrufe (keine automatische Migration).*

---

## 3. Umgebungsvariablen

Kopieren Sie `.env.example` nach `.env.local` und befüllen Sie alle erforderlichen Werte:

| Variable | Sichtbarkeit | Beschreibung |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Öffentlich | URL Ihres Supabase-Projekts (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Öffentlich | Anon/Public Key Ihres Supabase-Projekts |
| `SUPABASE_SERVICE_ROLE_KEY` | **Nur Server** | Optionaler Service-Role-Key (niemals mit `NEXT_PUBLIC_` präfixen!) |
| `GEMINI_API_KEY` | **Nur Server** | Google Gemini API-Schlüssel (ohne Schlüssel bleibt KI im Konfigurationshinweis) |
| `GEMINI_MODEL` | **Nur Server** | Standardmäßig `gemini-4-hydrogen` |
| `NEXT_PUBLIC_APP_URL` | Öffentlich | Basis-URL der App für Auth-Redirects (z. B. `http://localhost:3000` oder `https://ihre-domain.vercel.app`) |

---

## 4. Lokale Entwicklung & Einrichtung

### Voraussetzungen
- Node.js `>= 20.x`
- Ein kostenloses oder produktives [Supabase](https://supabase.com)-Projekt
- Optional: Google AI Studio API-Key für Gemini

### Schritt 1: Abhängigkeiten installieren
```bash
npm install
cp .env.example .env.local
```

### Schritt 2: Datenbank-Migrationen ausführen
Führen Sie im **Supabase SQL Editor** (oder über `supabase db push`) die Migrationen in exakt dieser Reihenfolge aus:
1. [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
2. [`supabase/migrations/0002_multitenant_monodesk.sql`](supabase/migrations/0002_multitenant_monodesk.sql)

Damit werden alle 10 Tabellen (`profiles`, `organizations`, `organization_members`, `invitations`, `tickets`, `ticket_comments`, `ticket_activity`, `ticket_attachments`, `knowledge_articles`, `ai_diagnostics`), die Row-Level-Security-Richtlinien, der Trigger `on_auth_user_created`, die `SECURITY DEFINER`-RPCs sowie der private Storage-Bucket `ticket-attachments` angelegt.

### Schritt 3: Entwicklungs-Seed-Daten (Optional, nur lokal/Test)
1. Starten Sie die App (`npm run dev`) und registrieren Sie unter `/register` Ihren ersten Testbenutzer.
2. Führen Sie anschließend [`supabase/seed.sql`](supabase/seed.sql) im Supabase SQL Editor aus, um eine Testorganisation mit deutschen Beispiel-Tickets und 6 Wissensdatenbank-Artikeln anzulegen.

### Schritt 4: Server starten & Qualitätsprüfungen
```bash
npm run dev
```

Prüfungen vor dem Deployment:
```bash
npm run typecheck
npm run lint
npm run build
npm test
```

---

## 5. Supabase Auth & E-Mail-Zustellung konfigurieren

1. Öffnen Sie im Supabase Dashboard **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` (bzw. Ihre Vercel-Produktions-URL)
   - **Redirect URLs:** `http://localhost:3000/auth/callback` und `https://<ihre-domain>/auth/callback`
2. Unter **Authentication → Providers → Email**:
   - Aktivieren Sie **Confirm email** für reale E-Mail-Verifizierung im Produktivbetrieb.
3. **Custom SMTP (für Produktion empfohlen):**
   - Konfigurieren Sie unter **Project Settings → Authentication → SMTP Settings** Ihren eigenen SMTP-Anbieter (z. B. Postmark, Resend, Mailgun oder Unternehmens-SMTP), da der integrierte Supabase-Mailer stark ratenlimitiert ist.
4. **Einladungs-Links:**
   - Administratoren erzeugen unter `/users` kryptografisch gehashte Einladungslinks (`/invite/<token>`), deren Gültigkeit serverseitig auf 7 Tage begrenzt ist und beim Annehmen gegen die E-Mail-Adresse des angemeldeten Kontos geprüft wird.

---

## 6. Sicherheit, Datenschutz, Hosting-Region & Backups

### Implementierte Sicherheitsmaßnahmen
- **Mandantenisolation via PostgreSQL RLS:** Jede Tabelle erzwingt `organization_id`-Isolierung durch `is_org_member()` und `get_org_role()`.
- **Interne Notizen:** `ticket_comments` mit `visibility = 'internal'` werden durch RLS und Repository-Abfragen strikt vor `employee`-Konten verborgen.
- **Schutz vor Rechteausweitung:** Trigger `trg_prevent_member_escalation` verhindert eigenmächtige Rollenänderungen sowie das Herabstufen des letzten aktiven Administrators.
- **Rate Limiting:** Anmelde-, Registrierungs-, Passwort-Reset-, Einladungs- und KI-Endpunkte sind gegen Brute-Force und Missbrauch limitiert.
- **Privater Dateispeicher:** Uploads werden nach MIME-Typ (PNG, JPEG, WebP, PDF, TXT, CSV, JSON) und Größe (max. 10 MB) validiert, im privaten Bucket `ticket-attachments` abgelegt und über berechtigungsgeprüfte Server-Routen ausgeliefert.

### Betriebshinweise für Produktion
- **Hosting-Region:** Wählen Sie bei der Erstellung Ihres Supabase-Projekts sowie in den Vercel-Projekteinstellungen eine EU-Region (z. B. **Frankfurt `eu-central-1` / `fra1`**), wenn eine Verarbeitung innerhalb der EU erforderlich ist.
- **Datenspeicherung & Löschkonzept:** Gelöschte Tickets kaskadieren zugehörige Kommentare und Aktivitäten. Bei entfernten Benutzerkonten bleiben Ticket-Referenzen durch `ON DELETE SET NULL` nachvollziehbar. Definieren Sie Aufbewahrungsfristen für `ai_diagnostics` und abgeschlossene Tickets gemäß Ihrer internen IT-Richtlinie.
- **Datenbank-Backups & Export:**
  - Nutzen Sie automatische tägliche Backups / Point-in-Time-Recovery (PITR) in Supabase oder erstellen Sie logische Sicherungen mit `pg_dump`:
    ```bash
    pg_dump "$SUPABASE_DB_URL" --schema=public --no-owner --no-acl -f monodesk_backup_$(date +%F).sql
    ```
  - Sichern Sie parallel den privaten Storage-Bucket `ticket-attachments` über die Supabase Storage API oder CLI.

---

## 7. Deployment auf Vercel

1. Verbinden Sie das Repository mit einem neuen Projekt auf **Vercel**.
2. Hinterlegen Sie unter **Settings → Environment Variables** alle produktiven Variablen (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `NEXT_PUBLIC_APP_URL`).
3. Stellen Sie sicher, dass die Vercel-Domain in Supabase unter **Authentication → URL Configuration → Redirect URLs** eingetragen ist (`https://<ihre-domain>/auth/callback`).
4. Führen Sie das Deployment aus (`git push` oder Vercel Dashboard).
