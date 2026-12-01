import { GoogleGenAI } from "@google/genai";
import { readDemoStore } from "@/lib/demo-store";
import { AIActionRequestInput, aiStructuredOutputSchema } from "@/lib/validations";
import {
  KnowledgeArticle,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TicketAIAnalysisResult,
  TicketCategory,
  TicketPriority,
} from "@/types/domain";

const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";

export function getConfiguredGeminiModel(): string {
  const raw = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
  // Enforce gemini-api-dev skill rule: never use deprecated 1.5 / 2.0 / 2.5 models
  if (
    raw.startsWith("gemini-1.5") ||
    raw.startsWith("gemini-2.0") ||
    raw.startsWith("gemini-2.5")
  ) {
    return DEFAULT_GEMINI_MODEL;
  }
  return raw;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 10 && !key.includes("your-"));
}

const AI_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    problemSummary: {
      type: "string",
      description: "Prägnante technische Zusammenfassung des gemeldeten IT-Problems auf Deutsch.",
    },
    suggestedCategory: {
      type: "string",
      enum: [...TICKET_CATEGORIES],
    },
    suggestedPriority: {
      type: "string",
      enum: [...TICKET_PRIORITIES],
    },
    classificationConfidence: {
      type: "number",
      description: "Konfidenzwert zwischen 0.0 und 1.0.",
    },
    rootCauses: {
      type: "array",
      items: { type: "string" },
      description: "Wahrscheinlichste technische Ursachen (3 bis 4 Punkte).",
    },
    missingInformation: {
      type: "array",
      items: { type: "string" },
      description: "Welche Rückfragen oder Telemetriedaten noch vom Benutzer benötigt werden.",
    },
    troubleshootingSteps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          stepNumber: { type: "integer" },
          title: { type: "string" },
          instruction: { type: "string" },
          technicalCommandOrPath: { type: "string", nullable: true },
          riskLevel: {
            type: "string",
            enum: [
              "Niedrig",
              "Mittel",
              "Hoch — Manuelle Freigabe erforderlich",
            ],
          },
          requiresVerification: { type: "boolean" },
          verificationNote: { type: "string", nullable: true },
        },
        required: [
          "stepNumber",
          "title",
          "instruction",
          "technicalCommandOrPath",
          "riskLevel",
          "requiresVerification",
          "verificationNote",
        ],
      },
    },
    draftReplyGerman: {
      type: "string",
      description:
        "Höflicher, professioneller deutscher Antwortentwurf an den Mitarbeiter (Sie-Form).",
    },
    escalationRecommendation: {
      type: "object",
      properties: {
        shouldEscalate: { type: "boolean" },
        targetTeam: { type: "string" },
        urgencyReason: { type: "string" },
        handoverChecklist: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: [
        "shouldEscalate",
        "targetTeam",
        "urgencyReason",
        "handoverChecklist",
      ],
    },
    safetyNotice: {
      type: "string",
      nullable: true,
      description:
        "Sicherheitshinweis bei administrativen Eingriffen, Berechtigungsänderungen oder potenziell destruktiven Befehlen.",
    },
  },
  required: [
    "problemSummary",
    "suggestedCategory",
    "suggestedPriority",
    "classificationConfidence",
    "rootCauses",
    "missingInformation",
    "troubleshootingSteps",
    "draftReplyGerman",
    "escalationRecommendation",
    "safetyNotice",
  ],
};

function findMatchingKnowledgeArticles(
  searchText: string,
  categoryHint?: string
): {
  articles: KnowledgeArticle[];
  matches: TicketAIAnalysisResult["matchedKnowledgeArticles"];
} {
  const state = readDemoStore();
  const published = state.articles.filter((a) => a.status === "Published");
  const lower = searchText.toLowerCase();

  const scored = published
    .map((art) => {
      let score = 0;
      if (categoryHint && art.category.toLowerCase() === categoryHint.toLowerCase()) {
        score += 3;
      }
      for (const tag of art.tags) {
        if (lower.includes(tag.toLowerCase())) {
          score += 4;
        }
      }
      const words = art.title
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length > 3);
      for (const w of words) {
        if (lower.includes(w)) {
          score += 2;
        }
      }
      return { art, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return {
    articles: scored.map((s) => s.art),
    matches: scored.map((s) => ({
      id: s.art.id,
      title: s.art.title,
      slug: s.art.slug,
      relevanceNote: `Interne Wissensdatenbank (${s.art.category}) — Geprüfte Standardprozedur`,
    })),
  };
}

export async function runSupportAIAnalysis(
  input: AIActionRequestInput
): Promise<TicketAIAnalysisResult> {
  const state = readDemoStore();
  let title = input.ticketContext?.title || "Allgemeine IT-Support-Anfrage";
  let description = input.customQuery || input.ticketContext?.description || "";
  let requesterName = input.ticketContext?.requester_name || "Mitarbeiter/in";
  let affectedDevice = input.ticketContext?.affected_device || "Nicht angegeben";
  let categoryHint = input.ticketContext?.category;

  if (input.ticketId) {
    const found = state.tickets.find((t) => t.id === input.ticketId);
    if (found) {
      title = found.title;
      description = found.description;
      affectedDevice = found.affected_device || "Nicht angegeben";
      categoryHint = found.category;
      const reqProfile = state.profiles.find((p) => p.id === found.requester_id);
      if (reqProfile) {
        requesterName = reqProfile.full_name;
      }
    }
  }

  const combinedText = `${title}\n${description}\n${affectedDevice}`;
  const { articles: kbArticles, matches: kbMatches } = findMatchingKnowledgeArticles(
    combinedText,
    categoryHint
  );

  const modelName = getConfiguredGeminiModel();

  if (isGeminiConfigured()) {
    try {
      const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const kbContextText =
        kbArticles.length > 0
          ? kbArticles
              .map(
                (a) =>
                  `[KB-Artikel: "${a.title}" | Kategorie: ${a.category}]\n${a.excerpt}\n${a.content}`
              )
              .join("\n\n---\n\n")
          : "Keine direkt passenden internen Wissensdatenbank-Artikel gefunden.";

      const systemInstruction = `Du bist ein erfahrener deutscher 1st- und 2nd-Level IT-Support-Spezialist für Muno DeskPilot (DeskPilot DE).
Analysiere das vorliegende IT-Ticket oder technische Problem präzise, strukturiert und praxisnah.
WICHTIGE REGELN:
1. Antworte ausschließlich auf Deutsch in professioneller IT-Service-Desk-Sprache.
2. Erfinde niemals fiktive Windows-Befehle oder Unternehmensrichtlinien. Wenn Informationen fehlen, nenne diese unter "missingInformation".
3. Kennzeichne Befehle mit administrativen Rechten, Registry-/Firewall-Änderungen oder Konto-Entsperrungen mit dem passenden Risiko ("Mittel" oder "Hoch — Manuelle Freigabe erforderlich") und "requiresVerification": true.
4. Nutze die bereitgestellten internen Wissensdatenbank-Artikel als primäre Referenz, trenne diese aber gedanklich klar von allgemeinen Empfehlungen.`;

      const prompt = `Aktionstyp: ${input.actionType}
Anfragender Mitarbeiter: ${requesterName}
Betroffenes System/Gerät: ${affectedDevice}
Betreff: ${title}
Problembeschreibung:
${description}

Relevante interne Wissensdatenbank-Artikel:
${kbContextText}`;

      const interaction = await client.interactions.create({
        model: modelName,
        system_instruction: systemInstruction,
        input: prompt,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: AI_RESPONSE_JSON_SCHEMA,
        },
      });

      const rawText = interaction.output_text;
      if (rawText) {
        const parsed = aiStructuredOutputSchema.parse(JSON.parse(rawText));
        return {
          ...parsed,
          actionType: input.actionType,
          sourceMode: "live_gemini",
          modelUsed: modelName,
          generatedAt: new Date().toISOString(),
          matchedKnowledgeArticles: kbMatches,
        };
      }
    } catch (error) {
      console.warn(
        "[DeskPilot AI] Live Gemini call failed, falling back to labeled Demo Diagnostic Engine:",
        error instanceof Error ? error.message : error
      );
    }
  }

  // Context-Aware Deterministic Demo Diagnostic Engine (clearly labeled as demo_fallback)
  return buildContextualDemoAIResponse({
    actionType: input.actionType,
    title,
    description,
    requesterName,
    affectedDevice,
    kbMatches,
    modelName,
  });
}

function buildContextualDemoAIResponse(params: {
  actionType: AIActionRequestInput["actionType"];
  title: string;
  description: string;
  requesterName: string;
  affectedDevice: string;
  kbMatches: TicketAIAnalysisResult["matchedKnowledgeArticles"];
  modelName: string;
}): TicketAIAnalysisResult {
  const text = `${params.title} ${params.description}`.toLowerCase();
  const lastName = params.requesterName.trim().split(/\s+/).pop() || params.requesterName;

  let suggestedCategory: TicketCategory = "Sonstiges";
  let suggestedPriority: TicketPriority = "Mittel";
  let problemSummary = "";
  let rootCauses: string[] = [];
  let missingInformation: string[] = [];
  let troubleshootingSteps: TicketAIAnalysisResult["troubleshootingSteps"] = [];
  let draftReplyGerman = "";
  let escalationRecommendation: TicketAIAnalysisResult["escalationRecommendation"] = {
    shouldEscalate: false,
    targetTeam: "1st Level IT-Support (Kein Eskalationsbedarf)",
    urgencyReason:
      "Standard-Störungsbild, das mit dokumentierten 1st-Level-Werkzeugen behoben werden kann.",
    handoverChecklist: [
      "Ereignisanzeige (Event-ID) dokumentieren",
      "Ergebnis des abgesicherten Starts vermerken",
    ],
  };
  let safetyNotice: string | null = null;

  if (text.includes("outlook") || text.includes("ost") || text.includes("postfach")) {
    suggestedCategory = "Microsoft 365";
    suggestedPriority = text.includes("buchhaltung") || text.includes("dringend") ? "Kritisch" : "Hoch";
    problemSummary =
      "Microsoft Outlook startet nach der Installation des kumulativen Windows 11 Updates (KB5037771) nicht mehr und bricht beim Laden der Ordnergruppe ab. Der Webzugriff (OWA) ist weiterhin funktionsfähig.";
    rootCauses = [
      "Beschädigte lokale Exchange-Offline-Datendatei (.ost) infolge eines unsauberen Neustarts beim Windows-Update",
      "Inkompatibles Drittanbieter-COM-Add-In (z. B. DATEV- oder PDF-Add-In), das den Startprozess blockiert",
      "Defekte Navigationsbereich-Konfigurationsdatei (profilename.xml)",
      "Veraltetes Modern-Authentication-Token im Windows Web Account Manager (WAM)",
    ];
    missingInformation = [
      "Lässt sich Outlook über `outlook.exe /safe` ohne Fehlermeldung öffnen?",
      "Welche genaue Office-Build-Version ist installiert (Monatlicher Enterprise-Kanal)?",
    ];
    troubleshootingSteps = [
      {
        stepNumber: 1,
        title: "Abgesicherten Modus und Navigationsbereich testen",
        instruction:
          "Starten Sie Outlook ohne Add-Ins und setzen Sie die Ansichtseinstellungen des Navigationsbereichs zurück.",
        technicalCommandOrPath: "outlook.exe /resetnavpane  bzw.  outlook.exe /safe",
        riskLevel: "Niedrig",
        requiresVerification: false,
        verificationNote: null,
      },
      {
        stepNumber: 2,
        title: "Hängende Prozesse prüfen und lokale OST-Cache-Datei umbenennen",
        instruction:
          "Beenden Sie alle verbleibenden OUTLOOK.EXE-Prozesse und benennen Sie die lokale OST-Datei in `.ost.bak` um, damit Exchange Online den Cache frisch aufbaut.",
        technicalCommandOrPath: "%localappdata%\\Microsoft\\Outlook",
        riskLevel: "Mittel",
        requiresVerification: true,
        verificationNote:
          "Vor dem Umbenennen prüfen, dass keine rein lokalen, nicht synchronisierten Kalendereinträge vorliegen.",
      },
      {
        stepNumber: 3,
        title: "COM-Add-Ins isolieren und Office-Schnellreparatur ausführen",
        instruction:
          "Deaktivieren Sie unter Datei → Optionen → Add-Ins testweise das Drittanbieter-Add-In und starten Sie Outlook normal neu.",
        technicalCommandOrPath: "appwiz.cpl → Microsoft 365 Apps → Ändern → Schnellreparatur",
        riskLevel: "Niedrig",
        requiresVerification: false,
        verificationNote: null,
      },
    ];
    draftReplyGerman = `Guten Tag ${params.requesterName},\n\nvielen Dank für Ihre Meldung bezüglich des Outlook-Startfehlers nach dem Windows-Update.\n\nIch habe Ihr Ticket mit hoher Priorität übernommen. Bitte testen Sie als ersten schnellen Schritt Folgendes:\n1. Drücken Sie auf Ihrer Tastatur gleichzeitig die Tasten **Windows + R**.\n2. Geben Sie \`outlook.exe /resetnavpane\` ein und klicken Sie auf **OK**.\n3. Falls der Fehler weiterhin erscheint, testen Sie bitte \`outlook.exe /safe\`.\n\nSollte sich Outlook auch im abgesicherten Modus nicht öffnen, rufe ich Sie gerne direkt über Microsoft Teams für eine kurze Fernwartung an, um die lokale Cache-Datei neu zu synchronisieren.\n\nMit freundlichen Grüßen\nIhr IT-Service Desk`;
    safetyNotice =
      "Hinweis: Beim Löschen oder Umbenennen von OST-Dateien niemals PST-Archivdateien entfernen. Lokale Archive vorab sichern.";
  } else if (
    text.includes("internet") ||
    text.includes("169.254") ||
    text.includes("dhcp") ||
    text.includes("etage") ||
    text.includes("3. og") ||
    text.includes("switch")
  ) {
    suggestedCategory = "Netzwerk";
    suggestedPriority = "Kritisch";
    problemSummary =
      "Mehrere Arbeitsplätze eines Büroabschnitts erhalten weder über LAN (Dockingstation) noch über das Corporate-WLAN eine gültige IPv4-Konfiguration (APIPA 169.254.x.x / Kein Standardgateway).";
    rootCauses = [
      "Ausgefallenes DHCP-Relay (ip helper-address) auf dem Etagen-Switch oder Core-Router nach Konfigurationsänderung",
      "Erschöpfter DHCP-Adresspool (Scope Exhaustion) im betroffenen Abteilungs-VLAN",
      "Fehlerhafte VLAN-Tagging-Konfiguration auf dem Uplink-Trunk-Port des Etagen-Switches",
    ];
    missingInformation = [
      "Ist der Etagen-Switch über das Management-VLAN per ICMP/SSH erreichbar?",
      "Zeigt der Windows-DHCP-Server freie Leases im zugehörigen Subnetz-Scope?",
    ];
    troubleshootingSteps = [
      {
        stepNumber: 1,
        title: "IP-Konfiguration und VLAN-Zuweisung an einem Referenz-Client verifizieren",
        instruction:
          "Prüfen Sie über die Eingabeaufforderung, ob eine APIPA-Adresse (169.254.x.x) vorliegt und ob 802.1X-Authentifizierung erfolgreich war.",
        technicalCommandOrPath: "ipconfig /all  &&  netsh lan show interfaces",
        riskLevel: "Niedrig",
        requiresVerification: false,
        verificationNote: null,
      },
      {
        stepNumber: 2,
        title: "DHCP-Server-Scope und Lease-Status auf dem Domänencontroller prüfen",
        instruction:
          "Kontrollieren Sie in der DHCP-Management-Konsole, ob der Scope aktiv ist und genügend freie Adressen aufweist.",
        technicalCommandOrPath: "dhcpmgmt.msc → IPv4 → Bereichsstatistik",
        riskLevel: "Mittel",
        requiresVerification: true,
        verificationNote: "Nur Lesezugriff im 1st Level; Änderungen am DHCP-Scope nur durch 2nd Level.",
      },
      {
        stepNumber: 3,
        title: "IP-Helper-Konfiguration am Access-Switch wiederherstellen",
        instruction:
          "Prüfen Sie durch die Netzwerkadministration die VLAN-Schnittstelle und das DHCP-Relay auf den zentralen DHCP-Server.",
        technicalCommandOrPath: "show running-config interface vlan 30 (Nur durch Netzwerkteams)",
        riskLevel: "Hoch — Manuelle Freigabe erforderlich",
        requiresVerification: true,
        verificationNote:
          "Änderungen an produktiven Etagen-Switches erfordern Vier-Augen-Freigabe durch die Netzwerkadministration.",
      },
    ];
    escalationRecommendation = {
      shouldEscalate: true,
      targetTeam: "2nd Level Netzwerk- & Infrastrukturbetrieb",
      urgencyReason:
        "Flächenstörung: Mehrere Arbeitsplätze einer kompletten Abteilung sind gleichzeitig vom Netzwerkausfall betroffen.",
      handoverChecklist: [
        "Betroffener Switch / Raumnummern (3. OG, Raum 3.12–3.15)",
        "ipconfig /all Ausgabe eines betroffenen Clients",
        "Zeitpunkt des Ausfalls (08:45 Uhr)",
      ],
    };
    draftReplyGerman = `Guten Tag Herr ${lastName},\n\nvielen Dank für die umgehende Meldung der Netzwerkstörung im 3. OG.\n\nDa mehrere Arbeitsplätze gleichzeitig keine gültige IP-Adresse erhalten, handelt es sich um eine Störung an der zentralen Netzwerkverteilung auf Ihrer Etage. Wir haben das Ticket bereits mit der Priorität **Kritisch** an unsere Netzwerkadministration eskaliert, die aktuell die Switch-Konfiguration prüft.\n\nWir informieren Sie umgehend in diesem Ticket, sobald die Verbindung wiederhergestellt ist.\n\nMit freundlichen Grüßen\nIhr IT-Service Desk`;
    safetyNotice =
      "KRITISCHER HINWEIS: Keine eigenmächtigen Switch-Neustarts während der Geschäftszeiten ohne Freigabe der Infrastrukturleitung durchführen.";
  } else if (
    text.includes("vertrauensstellung") ||
    text.includes("domäne") ||
    text.includes("anmelden") ||
    text.includes("passwort") ||
    text.includes("mfa") ||
    text.includes("authenticator")
  ) {
    suggestedCategory = "Benutzerkonto";
    suggestedPriority = "Hoch";
    problemSummary =
      "Anmelde- oder Authentifizierungsproblem am Active-Directory-Domänenkonto bzw. der Computer-Domänenvertrauensstellung oder Multifaktor-Registrierung.";
    rootCauses = [
      "Maschinenkonto-Kennwort des PCs ist nach längerer Offline-Zeit (Urlaub) nicht mehr synchron mit dem Domain Controller",
      "Abgelaufenes Active-Directory-Benutzerkennwort oder gesperrtes Benutzerkonto nach Fehlversuchen",
      "Fehlende MFA-Geräteregistrierung in Microsoft Entra ID nach Smartphone-Wechsel",
    ];
    missingInformation = [
      "Wurde die Identität des Mitarbeiters bereits per Video-Call oder Rückruf verifiziert?",
      "Besteht am betroffenen PC eine aktive LAN-Verbindung zum internen Firmennetz?",
    ];
    troubleshootingSteps = [
      {
        stepNumber: 1,
        title: "Verbindliche Identitätsprüfung & Kontostatus im Active Directory prüfen",
        instruction:
          "Verifizieren Sie den Anfragenden gemäß Sicherheitsrichtlinie und prüfen Sie in `dsa.msc`, ob das Konto gesperrt oder abgelaufen ist.",
        technicalCommandOrPath: "Get-ADUser -Identity <SAMAccountName> -Properties LockedOut,PasswordExpired",
        riskLevel: "Mittel",
        requiresVerification: true,
        verificationNote:
          "Passwort- oder MFA-Reset darf ausschließlich nach erfolgreicher Identitätsprüfung erfolgen.",
      },
      {
        stepNumber: 2,
        title: "Domänen-Vertrauensstellung per LAPS und PowerShell reparieren",
        instruction:
          "Melden Sie sich lokal per LAPS-Administrator an und setzen Sie den sicheren Kanal zur Domäne ohne Datenverlust zurück.",
        technicalCommandOrPath: "Test-ComputerSecureChannel -Repair -Credential (Get-Credential)",
        riskLevel: "Hoch — Manuelle Freigabe erforderlich",
        requiresVerification: true,
        verificationNote:
          "Erfordert LAPS-Lokales-Admin-Passwort und Domänen-Berechtigung zum Zurücksetzen des Computerkontos.",
      },
    ];
    draftReplyGerman = `Guten Tag ${params.requesterName},\n\nvielen Dank für Ihre Nachricht. Wir können die Anmeldung bzw. die Domänenverbindung kurzfristig für Sie wiederherstellen.\n\nAus Sicherheitsgründen rufe ich Sie in wenigen Minuten kurz telefonisch bzw. per Teams an, um die Identitätsprüfung durchzuführen und gemeinsam mit Ihnen die Anmeldung wieder freizuschalten.\n\nMit freundlichen Grüßen\nIhr IT-Service Desk`;
    safetyNotice =
      "SICHERHEITSRICHTLINIE: Niemals Passwörter oder MFA-Methoden allein auf Basis einer E-Mail oder Ticketnachricht zurücksetzen. Identitätsprüfung ist zwingend erforderlich.";
  } else if (text.includes("drucker") || text.includes("spooler") || text.includes("warteschlange")) {
    suggestedCategory = "Drucker";
    suggestedPriority = "Hoch";
    problemSummary =
      "Der Abteilungsdrucker wird unter Windows als „Offline“ geführt und Druckaufträge verbleiben in der Warteschlange, obwohl das Gerät physisch betriebsbereit ist.";
    rootCauses = [
      "Blockierter Druckerspooler-Dienst durch einen beschädigten Druckauftrag auf dem Printserver oder Client",
      "Fehlerhafte SNMP-Statusabfrage auf dem Standard-TCP/IP-Druckerport meldet fälschlich „Offline“",
      "Geänderte IPv4-Adresse des Druckers durch fehlende DHCP-Reservierung",
    ];
    missingInformation = [
      "Antwortet der Drucker unter seiner dokumentierten IP-Adresse auf einen Ping?",
      "Tritt das Problem über die zentrale Printserver-Freigabe oder bei direkter IP-Anbindung auf?",
    ];
    troubleshootingSteps = [
      {
        stepNumber: 1,
        title: "Netzwerkerreichbarkeit und Webinterface des Druckers prüfen",
        instruction:
          "Prüfen Sie per ICMP-Ping und im Browser über die Drucker-IP, ob das Gerät online ist und keinen Hardware-Fehler meldet.",
        technicalCommandOrPath: "ping 10.20.40.55",
        riskLevel: "Niedrig",
        requiresVerification: false,
        verificationNote: null,
      },
      {
        stepNumber: 2,
        title: "Druckwarteschlange (Spooler) neu starten und bereinigen",
        instruction:
          "Beenden Sie den Dienst „Druckwarteschlange“, leeren Sie das Spool-Verzeichnis und starten Sie den Dienst neu.",
        technicalCommandOrPath: "net stop spooler && del /Q \"%systemroot%\\System32\\Spool\\Printers\\*.*\" && net start spooler",
        riskLevel: "Mittel",
        requiresVerification: true,
        verificationNote:
          "Auf einem zentralen Printserver löscht dies alle aktuell offenen Druckjobs im Spool-Ordner.",
      },
      {
        stepNumber: 3,
        title: "SNMP-Status am Standard-TCP/IP-Port deaktivieren",
        instruction:
          "Öffnen Sie die Druckereigenschaften → Anschlüsse → Konfigurieren und entfernen Sie den Haken bei „SNMP-Status aktiviert“.",
        technicalCommandOrPath: "printmanagement.msc → Anschlüsse → TCP/IP-Port konfigurieren",
        riskLevel: "Niedrig",
        requiresVerification: false,
        verificationNote: null,
      },
    ];
    draftReplyGerman = `Guten Tag ${params.requesterName},\n\nvielen Dank für den Hinweis zum Abteilungsdrucker. Ich habe die hängenden Aufträge in der Druckwarteschlange bereinigt und die Port-Statusabfrage korrigiert.\n\nKönnten Sie bitte einmal testen, ob Ihr Druckauftrag jetzt wie gewohnt ausgegeben wird?\n\nMit freundlichen Grüßen\nIhr IT-Service Desk`;
  } else if (text.includes("vpn") || text.includes("forticlient") || text.includes("homeoffice")) {
    suggestedCategory = "Netzwerk";
    suggestedPriority = "Hoch";
    problemSummary =
      "Regelmäßige Verbindungsabbrüche der VPN-Sitzung im Homeoffice nach ca. 15–20 Minuten sowie Hänger beim Verbindungsaufbau bei 98%.";
    rootCauses = [
      "MTU-Fragmentierung bei Dual-Stack-Lite (DS-Lite / IPv6-Tunneling) Anschlüssen im Heimnetzwerk",
      "Energiesparmodus des WLAN-/Netzwerkadapters unter Windows 11 trennt kurze Idle-Sessions",
      "Konflikt zwischen DTLS (UDP) und IPSec/SSL-Fallback im FortiClient VPN",
    ];
    missingInformation = [
      "Wird der Laptop im Homeoffice über WLAN oder per LAN-Kabel am Router betrieben?",
      "Welche FortiClient-Version ist aktuell installiert?",
    ];
    troubleshootingSteps = [
      {
        stepNumber: 1,
        title: "MTU-Paketgröße auf der VPN-Schnittstelle prüfen",
        instruction:
          "Testen Sie, ab welcher Paketgröße eine Fragmentierung auftritt, und senken Sie bei DS-Lite-Anschlüssen die VPN-MTU auf 1350 Bytes.",
        technicalCommandOrPath: "ping srv-muc-fs01.corp.deskpilot.de -f -l 1350",
        riskLevel: "Niedrig",
        requiresVerification: false,
        verificationNote: null,
      },
      {
        stepNumber: 2,
        title: "Bevorzugtes DTLS im FortiClient deaktivieren (Fallback auf TLS)",
        instruction:
          "Deaktivieren Sie in den FortiClient-Einstellungen testweise „Bevorzugtes DTLS Tunneling“, um UDP-Timeouts des Heimrouters zu umgehen.",
        technicalCommandOrPath: "FortiClient Konsole → Einstellungen → Bevorzugtes DTLS deaktivieren",
        riskLevel: "Niedrig",
        requiresVerification: false,
        verificationNote: null,
      },
    ];
    draftReplyGerman = `Guten Tag ${params.requesterName},\n\nvielen Dank für Ihre Meldung zu den VPN-Abbrüchen im Homeoffice. Dieses Verhalten tritt häufig bei Glasfaser-Anschlüssen mit Dual-Stack-Lite durch eine abweichende Paketgröße (MTU) auf.\n\nIch passe diese Einstellung gerne kurz per Fernwartung in Ihrem VPN-Client an. Wann passt es Ihnen heute für einen 5-minütigen Teams-Anruf?\n\nMit freundlichen Grüßen\nIhr IT-Service Desk`;
  } else {
    suggestedCategory = (params.kbMatches[0] ? "Windows" : "Software") as TicketCategory;
    suggestedPriority = "Mittel";
    problemSummary = `Strukturierte Erstanalyse für „${params.title}“ auf System ${params.affectedDevice}.`;
    rootCauses = [
      "Lokaler Konfigurations- oder Treiberkonflikt unter Windows 11",
      "Fehlende Gruppenrichtlinien-Aktualisierung oder ausstehender Systemneustart",
      "Berechtigungs- oder Dienstabhängigkeitsproblem auf dem Client",
    ];
    missingInformation = [
      "Seit wann genau tritt das Verhalten auf und gab es vorab eine Änderung?",
      "Tritt der Fehler auch bei anderen Mitarbeitern derselben Abteilung auf?",
    ];
    troubleshootingSteps = [
      {
        stepNumber: 1,
        title: "Ereignisanzeige und Systemstatus prüfen",
        instruction:
          "Kontrollieren Sie die Windows-Ereignisanzeige (Anwendung & System) auf Fehlermeldungen zum gemeldeten Zeitpunkt.",
        technicalCommandOrPath: "eventvwr.msc → Windows-Protokolle → Anwendung / System",
        riskLevel: "Niedrig",
        requiresVerification: false,
        verificationNote: null,
      },
      {
        stepNumber: 2,
        title: "Gruppenrichtlinien und Systemdateien überprüfen",
        instruction:
          "Aktualisieren Sie die Domänenrichtlinien und prüfen Sie die Systemintegrität in einer administrativen Konsole.",
        technicalCommandOrPath: "gpupdate /force  &&  sfc /scannow",
        riskLevel: "Mittel",
        requiresVerification: true,
        verificationNote: "sfc /scannow erfordert lokale Administratorrechte (LAPS).",
      },
    ];
    draftReplyGerman = `Guten Tag ${params.requesterName},\n\nvielen Dank für Ihre Anfrage („${params.title}“). Wir haben Ihr Ticket im IT-Service Desk aufgenommen und mit der Analyse begonnen.\n\nKönnten Sie uns bitte kurz mitteilen, wann Sie heute für eine kurze Rückfrage oder Fernwartung über Microsoft Teams erreichbar sind?\n\nMit freundlichen Grüßen\nIhr IT-Service Desk`;
  }

  return {
    actionType: params.actionType,
    sourceMode: "demo_fallback",
    modelUsed: `${params.modelName} (Lokaler Demo-Diagnosemodus — Kein API-Key gesetzt)`,
    generatedAt: new Date().toISOString(),
    problemSummary,
    suggestedCategory,
    suggestedPriority,
    classificationConfidence: 0.92,
    rootCauses,
    missingInformation,
    troubleshootingSteps,
    draftReplyGerman,
    escalationRecommendation,
    matchedKnowledgeArticles: params.kbMatches,
    safetyNotice,
  };
}
