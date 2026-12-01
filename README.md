# Muno DeskPilot (DeskPilot DE)

> **Intelligenter IT-Support. Einfach organisiert.**  
> Eine produktionsreife, KI-gestützte IT-Service-Desk-Plattform (ITSM) für kleine und mittelständische Unternehmen (KMU) in Deutschland.

---

## 1. Produktvision & Zielsetzung

**Muno DeskPilot** (**DeskPilot DE**) wurde als moderne B2B-SaaS-Anwendung entwickelt, um IT-Support-Teams im 1st- und 2nd-Level-Betrieb sowie Systemadministratoren bei der strukturierten Bearbeitung technischer Störungen und Service-Anfragen zu unterstützen.

Die Plattform kombiniert klassisches IT-Service-Management (Ticket-Lebenszyklus, SLA-Überwachung, geschützte interne Übergabenotizen, Wissensdatenbank und rollenbasierte Zugriffskontrolle) mit einem kontextsensitiven **KI-Support-Assistenten auf Basis der Google Gemini API (`@google/genai`)**.

### Typische Einsatzszenarien im deutschen Mittelstand
- **1st Level IT-Support / Helpdesk:** Schnelle Erfassung, Klassifizierung, Priorisierung und strukturierte Erstdiagnose von Störungen unter Windows 10/11, Microsoft 365, Outlook und Druckern.
- **2nd Level Support & Systemadministration:** Analyse von Active-Directory-Vertrauensstellungen, DHCP/DNS-Ausfällen (APIPA `169.254.x.x`), VLAN/Switch-Störungen, VPN-Abbrüchen und Gruppenrichtlinien.
- **Wissensmanagement (KCS):** Verknüpfung geprüfter interner Standardprozeduren (SOPs) direkt mit dem Ticket-Kontext und der KI-Diagnose.

---

## 2. Technologie-Stack

| Bereich | Eingesetzte Technologie |
|---|---|
| **Framework** | Next.js 15 (App Router, Server Components & Route Handlers) |
| **Sprache** | TypeScript (Strict Mode) |
| **Styling & Design System** | Tailwind CSS v4 + Natives CSS `light-dark()` Farbschema-System |
| **Icons & Charts** | Lucide Icons (`lucide-react`), Recharts (`recharts`) |
| **Formulare & Validierung** | React Hook Form + Zod (`zod`) für Client-, Server- und KI-Schema-Validierung |
| **Datenbank & Auth** | Supabase PostgreSQL (`@supabase/supabase-js`, `@supabase/ssr`) inkl. Row Level Security (RLS) |
| **KI-Integration** | Offizielles Google GenAI SDK (`@google/genai` >= 3.2.0, Interactions API mit JSON Schema) |
| **Deployment** | Vercel-kompatible Serverless-Architektur |

---

## 3. Hauptfunktionen & Seitenarchitektur

### A. Operatives Dashboard (`/dashboard`)
- Echtzeit-Kennzahlen (Gesamttickets, Neu, In Bearbeitung, Gelöst/Geschlossen, Kritische & Hohe Tickets, Ø Lösungszeit in Stunden, SLA-Erfüllungsquote).
- Interaktive Visualisierungen: **Tickets nach Status** (Donut-Chart mit Prozentverteilung) und **Tickets nach Kategorie** (Balkendiagramm).
- Übersicht kürzlich aktualisierter Tickets sowie ein Live-Aktivitätsprotokoll (`ticket_activity`).

### B. Ticket-Management (`/tickets`)
- Barrierefreie, responsive und sortierbare Datentabelle (`<table>` mit `<th scope="col" aria-sort="...">` und `@container`-Stacking für schmale Bildschirme).
- Volltextsuche nach Ticketnummer (`#TK-1001`), Betreff, Beschreibung, Anfragendem, Abteilung oder Gerätenamen (`NB-MUC-0142`).
- Kombinierbare Filter nach **Status**, **Priorität**, **Kategorie** und **Zugewiesenem IT-Agenten** sowie Seitennavigation (Pagination).
- Dialog zum Erstellen neuer Tickets inkl. automatischer SLA-Fristberechnung und Löschen mit Sicherheitsbestätigung.

### C. Ticket-Arbeitsbereich & Kontext-KI (`/tickets/[id]`)
- **Linke Spalte:** Direkte Steuerung von Status, Priorität und Agenten-Zuweisung, SLA-Zieldatum, Kontaktdaten des Anfragenden sowie automatisch verknüpfte Wissensdatenbank-Artikel.
- **Mittlere Spalte:** Vollständige Problembeschreibung, herunterladbare Diagnose-Anhänge (`ticket_attachments`) und drei Registerkarten:
  1. **Konversation (Öffentlich):** Kommunikation zwischen Mitarbeiter und IT-Support.
  2. **Interne Notizen (Vertraulich):** Nur für IT-Agents und Administratoren sichtbar (serverseitig für Mitarbeiter gesperrt).
  3. **Aktivitätsverlauf:** Lückenloses Audit-Log aller Status-, Prioritäts- und Zuweisungsänderungen.
- **Rechte Spalte (AI Assistant Panel):**
  - 6 spezialisierte KI-Aktionen: *Ticket analysieren*, *Problem zusammenfassen*, *Ticket klassifizieren*, *Lösungsvorschläge*, *Antwort entwerfen* und *Eskalation empfehlen*.
  - Nummerierte Fehlerbehebungsschritte mit **Risiko-Indikatoren** (*Niedrig*, *Mittel*, *Hoch — Manuelle Freigabe erforderlich*) und technischen Befehlen.
  - **Kein automatischer Versand:** KI-Antwortentwürfe werden zur Prüfung in das Antwortfeld geladen und müssen vom IT-Agenten manuell freigegeben werden.

### D. Dedizierter KI-Support-Assistent (`/ai-assistant`)
- Eigenständiger Diagnose-Arbeitsbereich für technische Fragestellungen auf Deutsch oder Englisch.
- Vorgefertigte Praxis-Szenarien (Outlook-Startfehler nach KB-Update, Netzwerkdrucker-Spooler, FortiClient VPN DS-Lite MTU, Active Directory Vertrauensstellung, DHCP APIPA) sowie freie Eingabe.

### E. Interne IT-Wissensdatenbank (`/knowledge-base` & `/knowledge-base/[slug]`)
- Durchsuchbare Sammlung interner IT-Standardprozeduren mit Kategorie- und Statusfiltern (`Published` vs. `Draft`).
- Vollständige Erstellung, Bearbeitung und Löschung von Artikeln durch berechtigte IT-Agents und Administratoren.

### F. Rollenbasierte Benutzerverwaltung (`/users`)
- Exklusiv für Administratoren (`role = 'admin'`).
- Rollenänderung (*Administrator*, *IT-Agent*, *Mitarbeiter*), Aktivierung/Deaktivierung von Konten (inkl. Selbstschutz-Regel gegen versehentliche Eigendeaktivierung) und direkte Ticket-Zuweisung.

### G. Einstellungen (`/settings`)
- Pflege des eigenen Benutzerprofils, dreistufige Darstellungswahl (*Hell*, *Dunkel*, *Systemstandard*), Statusanzeige der Gemini-KI- und Supabase-Integration (ohne Offenlegung von API-Schlüsseln) sowie Zurücksetzen des Demo-Datenbestands.

---

## 4. Datenbankarchitektur & Row Level Security (Supabase)

Die vollständige PostgreSQL-Schemadefinition befindet sich in:
- [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
- [`supabase/seed.sql`](supabase/seed.sql)

### Tabellenübersicht
1. `public.profiles` — Benutzerprofile mit Rolle (`admin`, `agent`, `employee`), Abteilung, Standort und Aktivierungsstatus.
2. `public.tickets` — Support-Tickets mit `ticket_number`, `category`, `priority`, `status`, `requester_id`, `assigned_agent_id`, `sla_due_at`, `affected_device` und automatischem `resolved_at`-Trigger.
3. `public.ticket_comments` — Öffentliche Antworten und geschützte interne Notizen (`is_internal`, `is_ai_assisted`).
4. `public.ticket_activity` — Revisionssicheres Audit-Log aller Ticket-Ereignisse.
5. `public.ticket_attachments` — Metadaten zu Dateianhängen und Diagnose-Logs.
6. `public.knowledge_articles` — Interne Wissensdatenbank-Artikel (`Draft` / `Published`).

### Sicherheitsregeln (RLS & Trigger)
- **Mitarbeiter (`employee`):** Sehen ausschließlich ihre eigenen Tickets (`requester_id = auth.uid()`) und niemals interne Notizen (`is_internal = false`).
- **IT-Agents (`agent`):** Verwalten alle Tickets, interne Notizen, Wissensdatenbank-Artikel und nutzen die KI-Werkzeuge.
- **Administratoren (`admin`):** Vollzugriff inklusive Benutzer- und Rollenverwaltung (`/users`).
- **Schutz vor Rechteausweitung:** Der PostgreSQL-Trigger `trg_prevent_role_escalation` sowie die Server-Validierung verhindern, dass Benutzer ihre eigene Rolle auf `admin` setzen.

---

## 5. Expliziter Demo-Modus vs. Produktiv-Modus

Um eine sofortige, reibungslose Vorführung im Bewerbungsgespräch zu ermöglichen und gleichzeitig höchste Produktionssicherheit zu gewährleisten, unterstützt Muno DeskPilot zwei klar getrennte Betriebsmodi:

1. **Expliziter Demo-Modus (`NEXT_PUBLIC_DEMO_MODE=true`):**
   - Muss ausdrücklich über die Umgebungsvariable `NEXT_PUBLIC_DEMO_MODE=true` aktiviert werden.
   - Lädt automatisch einen realistischen deutschen Unternehmensdatenbestand (10 Benutzerprofile, 14 praxisnahe IT-Tickets, Konversationen, interne Notizen, Anhänge und 7 Wissensdatenbank-Artikel).
   - Alle Änderungen (neue Tickets, Statuswechsel, Kommentare, Artikel, Rollenwechsel) werden lokal in `.data/demo-store.json` persistiert.
   - Über den **Demo-Rollenwechsler** in der oberen Kopfleiste kann mit einem Klick live zwischen **Max Mustermann (IT-Agent)**, **Lukas Weber (Administrator)** und **Anna Schmidt (Mitarbeiterin)** gewechselt werden.
2. **Produktiv-Modus (`NEXT_PUBLIC_DEMO_MODE=false` oder nicht gesetzt):**
   - Erzwingt eine echte Supabase-Authentifizierung (`NEXT_PUBLIC_SUPABASE_URL` und `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
   - Fehlen die Supabase-Zugangsdaten im Produktiv-Modus, findet **kein stillschweigender Bypass** statt — der Server verweigert den Zugriff mit einer klaren Sicherheitsmeldung.

---

## 6. Konfiguration der Google Gemini API

Die KI-Integration befindet sich vollständig auf dem Server (`src/lib/ai-service.ts` und `/api/ai/assist`) und nutzt das offizielle `@google/genai` SDK (`client.interactions.create` mit JSON-Schema-Validierung).

- **`GEMINI_API_KEY`**: Ihr serverseitiger Google Gemini API-Schlüssel (wird niemals an den Browser ausgeliefert).
- **`GEMINI_MODEL`**: Standardmäßig `gemini-4-hydrogen` (konfigurierbar z. B. auf `gemini-4-argon` oder `gemini-3.5-flash-lite`).
- **Sicherer Demo-Fallback:** Wenn kein `GEMINI_API_KEY` hinterlegt ist, arbeitet der KI-Assistent im transparent gekennzeichneten **Lokalen Demo-Diagnosemodus** (`sourceMode: "demo_fallback"`) und liefert kontextgenaue, strukturierte deutsche Diagnosen für alle Ticketkategorien.

---

## 7. Lokale Installation & Ausführung

### Voraussetzungen
- Node.js `>= 20.x` (getestet mit Node.js `v24.11.1`)
- `npm`

### Schritt-für-Schritt-Start
```bash
# 1. Abhängigkeiten installieren
npm install

# 2. Umgebungsvariablen kopieren (standardmäßig ist NEXT_PUBLIC_DEMO_MODE=true aktiviert)
cp .env.example .env.local

# 3. Entwicklungsserver starten
npm run dev
```

Öffnen Sie anschließend [http://localhost:3000](http://localhost:3000) im Browser.

### Qualitätsprüfungen & Tests ausführen
```bash
# TypeScript-Typprüfung
npm run typecheck

# ESLint Code-Prüfung
npm run lint

# Automatisierte Architektur- & Sicherheitstests
npm test

# Produktions-Build erstellen
npm run build
```

---

## 8. Supabase-Einrichtung (Optional für Produktivbetrieb)

1. Erstellen Sie ein neues Projekt unter [supabase.com](https://supabase.com).
2. Öffnen Sie den **SQL Editor** im Supabase Dashboard und führen Sie nacheinander folgende Dateien aus:
   - [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
   - [`supabase/seed.sql`](supabase/seed.sql)
3. Tragen Sie `NEXT_PUBLIC_SUPABASE_URL` und `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` ein und setzen Sie `NEXT_PUBLIC_DEMO_MODE=false`.

---

## 9. Deployment auf Vercel

1. Repository mit einem neuen Projekt in **Vercel** verbinden.
2. Unter **Settings → Environment Variables** folgende Variablen hinterlegen:
   - Für eine öffentliche Portfolio-Demo ohne externe Datenbank:
     - `NEXT_PUBLIC_DEMO_MODE=true`
     - `GEMINI_API_KEY=<Ihr-Gemini-API-Key>` (optional)
     - `GEMINI_MODEL=gemini-4-hydrogen`
   - Für den Produktivbetrieb mit Supabase:
     - `NEXT_PUBLIC_DEMO_MODE=false`
     - `NEXT_PUBLIC_SUPABASE_URL=<Ihre-Supabase-URL>`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY=<Ihr-Supabase-Anon-Key>`
     - `GEMINI_API_KEY=<Ihr-Gemini-API-Key>`
     - `GEMINI_MODEL=gemini-4-hydrogen`
3. Mit `git push` oder über das Vercel Dashboard deployen.

---

## 10. Screenshots & Ansichten

- **Login & 1-Klick-Demo-Zugang (`/login`):** Gebrandete Anmeldeseite mit Schnellauswahl für IT-Agent, Administrator und Mitarbeiterin.
- **Operatives Dashboard (`/dashboard`):** KPI-Übersicht, SLA-Erfüllung, Status-Donut-Chart, Kategorien-Verteilung und Echtzeit-Aktivitätsverlauf.
- **Ticket-Management (`/tickets`):** Dichte B2B-Tabelle mit Suche, Filtern, Sortierung und responsiver Container-Darstellung.
- **Ticket-Details & KI-Panel (`/tickets/[id]`):** Dreispaltiger Arbeitsbereich mit Konversation, geschützten internen Notizen und strukturiertem Gemini-KI-Assistenten.
- **KI-Diagnose-Workspace (`/ai-assistant`):** Dedizierter Assistent für Windows-, Active-Directory-, Netzwerk- und Microsoft-365-Störungen.
