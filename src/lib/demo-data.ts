import {
  KnowledgeArticle,
  TicketActivity,
  TicketAttachment,
  TicketComment,
  TicketRecord,
  UserProfile,
} from "@/types/domain";

export interface DemoDatabaseState {
  profiles: UserProfile[];
  tickets: TicketRecord[];
  comments: Omit<TicketComment, "author">[];
  activities: Omit<TicketActivity, "actor">[];
  attachments: TicketAttachment[];
  articles: KnowledgeArticle[];
}

export const INITIAL_PROFILES: UserProfile[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    email: "lukas.weber@deskpilot.de",
    full_name: "Lukas Weber",
    role: "admin",
    department: "IT-Infrastruktur & Betrieb",
    job_title: "Leiter IT-Service Desk",
    phone: "+49 89 4521 100",
    location: "München (Hauptsitz)",
    avatar_initials: "LW",
    is_active: true,
    created_at: "2026-01-10T08:00:00.000Z",
    updated_at: "2026-11-15T09:30:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    email: "max.mustermann@deskpilot.de",
    full_name: "Max Mustermann",
    role: "agent",
    department: "IT-Support (1st/2nd Level)",
    job_title: "Senior IT-Support Spezialist",
    phone: "+49 89 4521 112",
    location: "München (Hauptsitz)",
    avatar_initials: "MM",
    is_active: true,
    created_at: "2026-01-12T08:00:00.000Z",
    updated_at: "2026-11-16T14:20:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    email: "hannah.richter@deskpilot.de",
    full_name: "Hannah Richter",
    role: "agent",
    department: "Systemadministration",
    job_title: "System- & Netzwerkadministratorin",
    phone: "+49 30 9821 115",
    location: "Berlin (Niederlassung)",
    avatar_initials: "HR",
    is_active: true,
    created_at: "2026-02-01T08:30:00.000Z",
    updated_at: "2026-11-16T11:10:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    email: "karim.almansoor@deskpilot.de",
    full_name: "Karim Al-Mansoor",
    role: "agent",
    department: "IT-Workplace & Cloud",
    job_title: "Application Support Engineer",
    phone: "+49 40 7712 118",
    location: "Hamburg (Standort Nord)",
    avatar_initials: "KA",
    is_active: true,
    created_at: "2026-03-15T09:00:00.000Z",
    updated_at: "2026-11-14T16:45:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    email: "anna.schmidt@deskpilot.de",
    full_name: "Anna Schmidt",
    role: "employee",
    department: "Finanzen & Controlling",
    job_title: "Teamleiterin Rechnungswesen",
    phone: "+49 89 4521 210",
    location: "München (Hauptsitz)",
    avatar_initials: "AS",
    is_active: true,
    created_at: "2026-02-10T08:00:00.000Z",
    updated_at: "2026-11-10T10:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111106",
    email: "thomas.mueller@deskpilot.de",
    full_name: "Thomas Müller",
    role: "employee",
    department: "Vertrieb DACH",
    job_title: "Key Account Manager",
    phone: "+49 89 4521 304",
    location: "München (Hauptsitz)",
    avatar_initials: "TM",
    is_active: true,
    created_at: "2026-02-14T08:00:00.000Z",
    updated_at: "2026-11-12T12:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111107",
    email: "sarah.klein@deskpilot.de",
    full_name: "Sarah Klein",
    role: "employee",
    department: "Personalwesen (HR)",
    job_title: "HR Business Partnerin",
    phone: "+49 30 9821 402",
    location: "Berlin (Niederlassung)",
    avatar_initials: "SK",
    is_active: true,
    created_at: "2026-03-01T08:00:00.000Z",
    updated_at: "2026-11-11T15:30:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111108",
    email: "paul.wagner@deskpilot.de",
    full_name: "Paul Wagner",
    role: "employee",
    department: "Einkauf & Logistik",
    job_title: "Sachbearbeiter Materialwirtschaft",
    phone: "+49 40 7712 509",
    location: "Hamburg (Standort Nord)",
    avatar_initials: "PW",
    is_active: true,
    created_at: "2026-03-20T08:00:00.000Z",
    updated_at: "2026-11-13T09:15:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111109",
    email: "lisa.braun@deskpilot.de",
    full_name: "Lisa Braun",
    role: "employee",
    department: "Marketing & Kommunikation",
    job_title: "Digital Marketing Managerin",
    phone: "+49 30 9821 440",
    location: "Homeoffice / Remote",
    avatar_initials: "LB",
    is_active: true,
    created_at: "2026-04-05T08:00:00.000Z",
    updated_at: "2026-11-14T11:20:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111110",
    email: "markus.hoffmann@deskpilot.de",
    full_name: "Markus Hoffmann",
    role: "employee",
    department: "Produktentwicklung",
    job_title: "Konstruktionsingenieur CAD",
    phone: "+49 89 4521 605",
    location: "München (Hauptsitz)",
    avatar_initials: "MH",
    is_active: false,
    created_at: "2026-01-20T08:00:00.000Z",
    updated_at: "2026-10-31T17:00:00.000Z",
  },
];

export const INITIAL_TICKETS: TicketRecord[] = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    ticket_number: "TK-1001",
    title: "Outlook startet nicht nach Windows-Update",
    description:
      "Nach dem heutigen kumulativen Windows 11 Update (KB5037771) startet Microsoft Outlook auf meinem Arbeitsplatzrechner nicht mehr. Beim Öffnen erscheint sofort die Fehlermeldung: „Microsoft Outlook kann nicht gestartet werden. Das Outlook-Fenster kann nicht geöffnet werden. Diese Ordnergruppe kann nicht geöffnet werden.“ Ein Neustart des Laptops hat leider keine Besserung gebracht. Ich benötige dringend Zugriff auf das Sammelpostfach der Buchhaltung (buchhaltung@deskpilot.de).",
    category: "Microsoft 365",
    priority: "Kritisch",
    status: "In Bearbeitung",
    requester_id: "11111111-1111-4111-8111-111111111105",
    assigned_agent_id: "11111111-1111-4111-8111-111111111102",
    sla_due_at: "2026-11-17T17:00:00.000Z",
    affected_device: "NB-MUC-0142 (Dell Latitude 5540)",
    created_at: "2026-11-17T09:15:00.000Z",
    updated_at: "2026-11-17T13:40:00.000Z",
    resolved_at: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    ticket_number: "TK-1002",
    title: "Keine Internetverbindung im Büro (3. OG Ostflügel)",
    description:
      "Seit heute Morgen ca. 08:45 Uhr haben alle Arbeitsplätze im 3. OG (Raum 3.12 bis 3.15, Vertrieb) weder Zugriff auf das Intranet noch auf das Internet. Über die USB-C-Dockingstation (LAN) wird unter Windows „Nicht identifiziertes Netzwerk – Kein Internetzugriff“ angezeigt. ipconfig zeigt eine 169.254.x.x Adresse. Auch das interne WLAN liefert auf dieser Etage kein Gateway.",
    category: "Netzwerk",
    priority: "Kritisch",
    status: "Eskaliert",
    requester_id: "11111111-1111-4111-8111-111111111106",
    assigned_agent_id: "11111111-1111-4111-8111-111111111103",
    sla_due_at: "2026-11-17T15:30:00.000Z",
    affected_device: "Switch-MUC-3OG-02 / VLAN 30 Vertrieb",
    created_at: "2026-11-17T08:50:00.000Z",
    updated_at: "2026-11-17T13:10:00.000Z",
    resolved_at: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    ticket_number: "TK-1003",
    title: "Benutzer kann sich nicht bei Windows anmelden (Domänen-Vertrauensstellung)",
    description:
      "Nach der Rückkehr aus meinem dreiwöchigen Urlaub erscheint bei der Anmeldung an meinem stationären Windows 11 PC die Meldung: „Die Vertrauensstellung zwischen dieser Arbeitsstation und der primären Domäne konnte nicht hergestellt werden.“ Eine Anmeldung mit meinem Active-Directory-Konto (paul.wagner) wird sofort blockiert.",
    category: "Benutzerkonto",
    priority: "Hoch",
    status: "In Bearbeitung",
    requester_id: "11111111-1111-4111-8111-111111111108",
    assigned_agent_id: "11111111-1111-4111-8111-111111111102",
    sla_due_at: "2026-11-17T18:00:00.000Z",
    affected_device: "PC-HAM-0089 (HP EliteDesk 800 G9)",
    created_at: "2026-11-17T08:10:00.000Z",
    updated_at: "2026-11-17T12:25:00.000Z",
    resolved_at: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222204",
    ticket_number: "TK-1004",
    title: "Drucker wird im Netzwerk nicht gefunden (Abteilungsdrucker Logistik)",
    description:
      "Der Netzwerkdrucker „PRN-HAM-LOG01“ (Kyocera TASKalfa 4053ci) wird auf mehreren Rechnern im Wareneingang als „Offline“ angezeigt. Lieferscheine und Palettenetiketten bleiben in der Windows-Druckwarteschlange hängen. Auf dem Display des Druckers selbst wird „Bereit“ angezeigt.",
    category: "Drucker",
    priority: "Hoch",
    status: "Wartet auf Benutzer",
    requester_id: "11111111-1111-4111-8111-111111111108",
    assigned_agent_id: "11111111-1111-4111-8111-111111111104",
    sla_due_at: "2026-11-18T10:00:00.000Z",
    affected_device: "PRN-HAM-LOG01 (IP: 10.20.40.55)",
    created_at: "2026-11-16T14:20:00.000Z",
    updated_at: "2026-11-17T11:45:00.000Z",
    resolved_at: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222205",
    ticket_number: "TK-1005",
    title: "Microsoft Teams: Mikrofon funktioniert nicht nach Headset-Wechsel",
    description:
      "Mein neues Jabra Evolve2 65 USB-Headset wird zwar unter Windows 11 als Wiedergabegerät erkannt und ich höre alle Gesprächspartner, aber in Microsoft Teams hören mich die Teilnehmer in Besprechungen nicht. Im Teams-Testanruf schlägt der Mikrofonpegel nicht aus.",
    category: "Microsoft 365",
    priority: "Mittel",
    status: "Neu",
    requester_id: "11111111-1111-4111-8111-111111111109",
    assigned_agent_id: "11111111-1111-4111-8111-111111111104",
    sla_due_at: "2026-11-18T14:00:00.000Z",
    affected_device: "NB-BER-0211 (Lenovo ThinkPad T14 Gen 4)",
    created_at: "2026-11-17T10:30:00.000Z",
    updated_at: "2026-11-17T10:30:00.000Z",
    resolved_at: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222206",
    ticket_number: "TK-1006",
    title: "VPN-Verbindung bricht im Homeoffice regelmäßig alle 15 Minuten ab",
    description:
      "Bei der Arbeit über FortiClient VPN aus dem Homeoffice trennt sich der Tunnel etwa alle 15 bis 20 Minuten automatisch oder bleibt beim Reconnect bei 98% hängen. Meine private Glasfaserverbindung (Telekom Dual-Stack Lite) ist währenddessen ohne Paketverlust online.",
    category: "Netzwerk",
    priority: "Hoch",
    status: "In Bearbeitung",
    requester_id: "11111111-1111-4111-8111-111111111109",
    assigned_agent_id: "11111111-1111-4111-8111-111111111103",
    sla_due_at: "2026-11-18T09:00:00.000Z",
    affected_device: "NB-BER-0211 (Lenovo ThinkPad T14 Gen 4)",
    created_at: "2026-11-16T09:15:00.000Z",
    updated_at: "2026-11-17T11:05:00.000Z",
    resolved_at: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222207",
    ticket_number: "TK-1007",
    title: "Passwort zurücksetzen und MFA-Authenticator auf neues Diensthandy übertragen",
    description:
      "Ich habe heute mein neues iPhone 15 als Diensthandy erhalten und mein altes Gerät bereits zurückgesetzt. Dadurch habe ich keinen Zugriff mehr auf die Microsoft Authenticator App für die 2-Faktor-Anmeldung. Zudem läuft mein Domänenpasswort heute ab.",
    category: "Benutzerkonto",
    priority: "Mittel",
    status: "Gelöst",
    requester_id: "11111111-1111-4111-8111-111111111106",
    assigned_agent_id: "11111111-1111-4111-8111-111111111102",
    sla_due_at: "2026-11-16T16:00:00.000Z",
    affected_device: "iPhone 15 Corporate / Entra ID",
    created_at: "2026-11-15T11:00:00.000Z",
    updated_at: "2026-11-15T14:15:00.000Z",
    resolved_at: "2026-11-15T14:15:00.000Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222208",
    ticket_number: "TK-1008",
    title: "Windows 11 Feature-Update 23H2 schlägt mit Fehlercode 0x800f081f fehl",
    description:
      "Die automatische Installation des Windows 11 Funktionsupdates bricht bei 75% mit dem Fehlercode 0x800f081f ab und macht die Änderungen rückgängig. Dadurch startet mein Laptop jeden Abend neu und blockiert morgens ca. 20 Minuten lang den Arbeitsbeginn.",
    category: "Windows",
    priority: "Mittel",
    status: "In Bearbeitung",
    requester_id: "11111111-1111-4111-8111-111111111107",
    assigned_agent_id: "11111111-1111-4111-8111-111111111102",
    sla_due_at: "2026-11-18T16:00:00.000Z",
    affected_device: "NB-BER-0190 (Dell Latitude 5430)",
    created_at: "2026-11-15T08:40:00.000Z",
    updated_at: "2026-11-17T09:50:00.000Z",
    resolved_at: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222209",
    ticket_number: "TK-1009",
    title: "Netzwerkordner L:\\ (Abteilungslaufwerk Finanzen) ist nicht erreichbar",
    description:
      "Beim Klick auf das verbundene Netzlaufwerk L:\\ (\\\\srv-muc-fs01\\finanzen$) erscheint im Windows Explorer die Fehlermeldung „Auf L:\\ kann nicht zugegriffen werden. Der lokale Gerätename wird bereits verwendet.“ Andere Netzlaufwerke wie G:\\ funktionieren problemlos.",
    category: "Netzwerk",
    priority: "Hoch",
    status: "Gelöst",
    requester_id: "11111111-1111-4111-8111-111111111105",
    assigned_agent_id: "11111111-1111-4111-8111-111111111103",
    sla_due_at: "2026-11-14T15:00:00.000Z",
    affected_device: "NB-MUC-0142 (Dell Latitude 5540)",
    created_at: "2026-11-14T09:00:00.000Z",
    updated_at: "2026-11-14T11:30:00.000Z",
    resolved_at: "2026-11-14T11:30:00.000Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222210",
    ticket_number: "TK-1010",
    title: "Neuer Mitarbeiter benötigt ein Benutzerkonto und Laptop-Setup zum Monatsbeginn",
    description:
      "Zum 01. des kommenden Monats startet Herr Jonas Bergmann als Controller im Team Finanzen (Standort München). Bitte ein Active-Directory-Konto, ein Exchange-Postfach (M365 Business Premium), Zugriff auf die Sicherheitsgruppe „SG-Finanzen-RW“ sowie ein Standard-Notebook vorbereiten.",
    category: "Benutzerkonto",
    priority: "Mittel",
    status: "Neu",
    requester_id: "11111111-1111-4111-8111-111111111107",
    assigned_agent_id: null,
    sla_due_at: "2026-11-20T17:00:00.000Z",
    affected_device: "Onboarding-Paket Standard München",
    created_at: "2026-11-17T09:45:00.000Z",
    updated_at: "2026-11-17T09:45:00.000Z",
    resolved_at: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222211",
    ticket_number: "TK-1011",
    title: "Verdächtige Phishing-E-Mail mit angeblicher DHL-Zollrechnung gemeldet",
    description:
      "Ich habe soeben eine E-Mail von „verzollung-express@dhl-paket-service-info.com“ mit einer passwortgeschützten ZIP-Datei im Anhang erhalten. Ich habe den Anhang NICHT geöffnet. Bitte prüfen Sie, ob weitere Kollegen die E-Mail erhalten haben, und sperren Sie den Absender im E-Mail-Gateway.",
    category: "Sicherheit",
    priority: "Hoch",
    status: "Gelöst",
    requester_id: "11111111-1111-4111-8111-111111111105",
    assigned_agent_id: "11111111-1111-4111-8111-111111111101",
    sla_due_at: "2026-11-13T14:00:00.000Z",
    affected_device: "Exchange Online / Defender for Office 365",
    created_at: "2026-11-13T10:15:00.000Z",
    updated_at: "2026-11-13T11:50:00.000Z",
    resolved_at: "2026-11-13T11:50:00.000Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222212",
    ticket_number: "TK-1012",
    title: "Installation von Adobe Acrobat Standard DC für Vertragsbearbeitung benötigt",
    description:
      "Für die digitale Schwärzung und Signatur von Lieferantenverträgen benötige ich auf meinem Arbeitsplatzrechner die Vollversion von Adobe Acrobat Standard DC. Eine Kostenstellenfreigabe durch die Abteilungsleitung Einkauf liegt vor (Kostenstelle 4400).",
    category: "Software",
    priority: "Niedrig",
    status: "Geschlossen",
    requester_id: "11111111-1111-4111-8111-111111111108",
    assigned_agent_id: "11111111-1111-4111-8111-111111111104",
    sla_due_at: "2026-11-14T17:00:00.000Z",
    affected_device: "PC-HAM-0089 (HP EliteDesk 800 G9)",
    created_at: "2026-11-12T09:20:00.000Z",
    updated_at: "2026-11-12T15:40:00.000Z",
    resolved_at: "2026-11-12T15:10:00.000Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222213",
    ticket_number: "TK-1013",
    title: "Zweiter externer 27-Zoll-Monitor flackert an USB-C-Dockingstation",
    description:
      "An meinem Arbeitsplatz in München schaltet sich der rechte Dell 27-Zoll-Monitor alle paar Minuten für ca. 3 Sekunden schwarz, wenn er über die Dell WD19TBS Dockingstation per DisplayPort angeschlossen ist. Das HDMI-Kabel habe ich bereits getauscht.",
    category: "Hardware",
    priority: "Niedrig",
    status: "Wartet auf Benutzer",
    requester_id: "11111111-1111-4111-8111-111111111106",
    assigned_agent_id: "11111111-1111-4111-8111-111111111102",
    sla_due_at: "2026-11-19T17:00:00.000Z",
    affected_device: "Dockingstation Dell WD19TBS / NB-MUC-0188",
    created_at: "2026-11-15T15:10:00.000Z",
    updated_at: "2026-11-16T16:00:00.000Z",
    resolved_at: null,
  },
  {
    id: "22222222-2222-4222-8222-222222222214",
    ticket_number: "TK-1014",
    title: "BitLocker-Wiederherstellungsschlüssel wird nach BIOS-Update abgefragt",
    description:
      "Nach einem automatischen Dell-Firmware/BIOS-Update zeigt mein Laptop beim Einschalten einen blauen BitLocker-Bildschirm und verlangt die Eingabe des 48-stelligen Wiederherstellungsschlüssels. Ich kann aktuell nicht starten.",
    category: "Sicherheit",
    priority: "Hoch",
    status: "Gelöst",
    requester_id: "11111111-1111-4111-8111-111111111107",
    assigned_agent_id: "11111111-1111-4111-8111-111111111102",
    sla_due_at: "2026-11-11T13:00:00.000Z",
    affected_device: "NB-BER-0190 (Dell Latitude 5430)",
    created_at: "2026-11-11T08:30:00.000Z",
    updated_at: "2026-11-11T09:15:00.000Z",
    resolved_at: "2026-11-11T09:15:00.000Z",
  },
];

export const INITIAL_COMMENTS: Omit<TicketComment, "author">[] = [
  {
    id: "44444444-4444-4444-8444-444444444401",
    ticket_id: "22222222-2222-4222-8222-222222222201",
    author_id: "11111111-1111-4111-8111-111111111105",
    body: "Hallo IT-Team, ich habe zusätzlich einen Screenshot der genauen Fehlermeldung angehängt. Über Outlook Web App (Browser) komme ich noch an meine E-Mails, aber das DATEV-Add-In funktioniert nur im Desktop-Client.",
    is_internal: false,
    is_ai_assisted: false,
    created_at: "2026-11-17T09:22:00.000Z",
    updated_at: "2026-11-17T09:22:00.000Z",
  },
  {
    id: "44444444-4444-4444-8444-444444444402",
    ticket_id: "22222222-2222-4222-8222-222222222201",
    author_id: "11111111-1111-4111-8111-111111111102",
    body: "INTERNE NOTIZ: Laut Intune-Telemetrie ist nach KB5037771 bei Geräten mit aktivierter DATEV-Schnittstelle vereinzelt die lokale OST-Datendatei gesperrt oder der Navigationsbereich beschädigt. Zuerst `outlook.exe /safe` und `outlook.exe /resetnavpane` prüfen, bevor wir das OST-File unter `%localappdata%\\Microsoft\\Outlook` neu aufbauen.",
    is_internal: true,
    is_ai_assisted: false,
    created_at: "2026-11-17T10:05:00.000Z",
    updated_at: "2026-11-17T10:05:00.000Z",
  },
  {
    id: "44444444-4444-4444-8444-444444444403",
    ticket_id: "22222222-2222-4222-8222-222222222201",
    author_id: "11111111-1111-4111-8111-111111111102",
    body: "Guten Tag Frau Schmidt, vielen Dank für die Rückmeldung und den Screenshot. Ich habe das Ticket übernommen. Könnten Sie bitte einmal testen, ob sich Outlook im abgesicherten Modus öffnen lässt? Drücken Sie dazu die Tasten `Windows + R`, geben Sie `outlook.exe /safe` ein und bestätigen Sie mit Enter. Falls Sie kurz Zeit für eine Fernwartung über Quick Assist haben, rufe ich Sie gerne direkt über Teams an.",
    is_internal: false,
    is_ai_assisted: true,
    created_at: "2026-11-17T13:40:00.000Z",
    updated_at: "2026-11-17T13:40:00.000Z",
  },
  {
    id: "44444444-4444-4444-8444-444444444404",
    ticket_id: "22222222-2222-4222-8222-222222222202",
    author_id: "11111111-1111-4111-8111-111111111103",
    body: "INTERNE NOTIZ: Auf dem Access-Switch `Switch-MUC-3OG-02` ist nach einer nächtlichen Konfigurationsänderung das IP-Helper-Relay (DHCP-Relay auf `10.10.1.10`) für VLAN 30 herausgefallen. Ich spiele das Backup der Switch-Konfiguration ein.",
    is_internal: true,
    is_ai_assisted: false,
    created_at: "2026-11-17T11:20:00.000Z",
    updated_at: "2026-11-17T11:20:00.000Z",
  },
  {
    id: "44444444-4444-4444-8444-444444444405",
    ticket_id: "22222222-2222-4222-8222-222222222202",
    author_id: "11111111-1111-4111-8111-111111111103",
    body: "Hallo Herr Müller, wir haben die Ursache am Etagen-Switch im 3. OG identifiziert (fehlende DHCP-Weiterleitung für das Vertriebs-Subnetz). Die Netzwerkadministration spielt gerade die Korrektur ein. Ab ca. 15:15 Uhr sollten alle Arbeitsplätze wieder automatisch eine IP-Adresse beziehen.",
    is_internal: false,
    is_ai_assisted: false,
    created_at: "2026-11-17T13:10:00.000Z",
    updated_at: "2026-11-17T13:10:00.000Z",
  },
  {
    id: "44444444-4444-4444-8444-444444444406",
    ticket_id: "22222222-2222-4222-8222-222222222203",
    author_id: "11111111-1111-4111-8111-111111111102",
    body: "INTERNE NOTIZ: Lokales LAPS-Administratorpasswort für `PC-HAM-0089` aus dem Active Directory abgerufen. Wir führen `Test-ComputerSecureChannel -Repair -Credential (Get-Credential)` in einer administrativen PowerShell aus.",
    is_internal: true,
    is_ai_assisted: false,
    created_at: "2026-11-17T12:25:00.000Z",
    updated_at: "2026-11-17T12:25:00.000Z",
  },
  {
    id: "44444444-4444-4444-8444-444444444407",
    ticket_id: "22222222-2222-4222-8222-222222222204",
    author_id: "11111111-1111-4111-8111-111111111104",
    body: "Hallo Herr Wagner, ich habe auf dem Printserver `SRV-HAM-PRN01` den hängenden Druckauftrag gelöscht und die SNMP-Statusabfrage auf dem Standard-TCP/IP-Port korrigiert. Könnten Sie bitte testen, ob ein neuer Lieferschein jetzt normal gedruckt wird?",
    is_internal: false,
    is_ai_assisted: false,
    created_at: "2026-11-17T11:45:00.000Z",
    updated_at: "2026-11-17T11:45:00.000Z",
  },
];

export const INITIAL_ACTIVITIES: Omit<TicketActivity, "actor">[] = [
  {
    id: "55555555-5555-4555-8555-555555555501",
    ticket_id: "22222222-2222-4222-8222-222222222201",
    ticket_number: "TK-1001",
    actor_id: "11111111-1111-4111-8111-111111111105",
    action_type: "ticket_created",
    summary: "Ticket #TK-1001 erstellt (Kategorie: Microsoft 365, Priorität: Kritisch)",
    metadata: { priority: "Kritisch", category: "Microsoft 365" },
    created_at: "2026-11-17T09:15:00.000Z",
  },
  {
    id: "55555555-5555-4555-8555-555555555502",
    ticket_id: "22222222-2222-4222-8222-222222222201",
    ticket_number: "TK-1001",
    actor_id: "11111111-1111-4111-8111-111111111102",
    action_type: "agent_assigned",
    summary: "Zugewiesen an Max Mustermann (Senior IT-Support Spezialist)",
    metadata: { agent: "Max Mustermann" },
    created_at: "2026-11-17T09:30:00.000Z",
  },
  {
    id: "55555555-5555-4555-8555-555555555503",
    ticket_id: "22222222-2222-4222-8222-222222222201",
    ticket_number: "TK-1001",
    actor_id: "11111111-1111-4111-8111-111111111102",
    action_type: "status_changed",
    summary: "Status geändert von „Neu“ auf „In Bearbeitung“",
    metadata: { from: "Neu", to: "In Bearbeitung" },
    created_at: "2026-11-17T09:31:00.000Z",
  },
  {
    id: "55555555-5555-4555-8555-555555555504",
    ticket_id: "22222222-2222-4222-8222-222222222201",
    ticket_number: "TK-1001",
    actor_id: "11111111-1111-4111-8111-111111111102",
    action_type: "internal_note_added",
    summary: "Interne technische Diagnose-Notiz hinzugefügt",
    metadata: {},
    created_at: "2026-11-17T10:05:00.000Z",
  },
  {
    id: "55555555-5555-4555-8555-555555555505",
    ticket_id: "22222222-2222-4222-8222-222222222201",
    ticket_number: "TK-1001",
    actor_id: "11111111-1111-4111-8111-111111111102",
    action_type: "comment_added",
    summary: "Öffentliche Antwort an Anna Schmidt gesendet",
    metadata: { ai_assisted: true },
    created_at: "2026-11-17T13:40:00.000Z",
  },
  {
    id: "55555555-5555-4555-8555-555555555506",
    ticket_id: "22222222-2222-4222-8222-222222222202",
    ticket_number: "TK-1002",
    actor_id: "11111111-1111-4111-8111-111111111103",
    action_type: "status_changed",
    summary: "Ticket #TK-1002 eskaliert an 2nd-Level Netzwerkadministration",
    metadata: { from: "In Bearbeitung", to: "Eskaliert" },
    created_at: "2026-11-17T11:25:00.000Z",
  },
  {
    id: "55555555-5555-4555-8555-555555555507",
    ticket_id: "22222222-2222-4222-8222-222222222210",
    ticket_number: "TK-1010",
    actor_id: "11111111-1111-4111-8111-111111111107",
    action_type: "ticket_created",
    summary: "Neues Onboarding-Ticket #TK-1010 durch HR eingereicht",
    metadata: { category: "Benutzerkonto" },
    created_at: "2026-11-17T09:45:00.000Z",
  },
  {
    id: "55555555-5555-4555-8555-555555555508",
    ticket_id: "22222222-2222-4222-8222-222222222204",
    ticket_number: "TK-1004",
    actor_id: "11111111-1111-4111-8111-111111111104",
    action_type: "status_changed",
    summary: "Ticket #TK-1004 auf „Wartet auf Benutzer“ gesetzt nach Spooler-Reset",
    metadata: { from: "In Bearbeitung", to: "Wartet auf Benutzer" },
    created_at: "2026-11-17T11:45:00.000Z",
  },
];

export const INITIAL_ATTACHMENTS: TicketAttachment[] = [
  {
    id: "66666666-6666-4666-8666-666666666601",
    ticket_id: "22222222-2222-4222-8222-222222222201",
    uploaded_by: "11111111-1111-4111-8111-111111111105",
    uploader_name: "Anna Schmidt",
    file_name: "Outlook_Fehlermeldung_KB5037771.png",
    file_size_bytes: 1845200,
    mime_type: "image/png",
    storage_path: "/attachments/TK-1001/Outlook_Fehlermeldung_KB5037771.png",
    created_at: "2026-11-17T09:22:00.000Z",
  },
  {
    id: "66666666-6666-4666-8666-666666666602",
    ticket_id: "22222222-2222-4222-8222-222222222201",
    uploaded_by: "11111111-1111-4111-8111-111111111102",
    uploader_name: "Max Mustermann",
    file_name: "EventViewer_Application_Log_1000.txt",
    file_size_bytes: 42800,
    mime_type: "text/plain",
    storage_path: "/attachments/TK-1001/EventViewer_Application_Log_1000.txt",
    created_at: "2026-11-17T10:02:00.000Z",
  },
  {
    id: "66666666-6666-4666-8666-666666666603",
    ticket_id: "22222222-2222-4222-8222-222222222202",
    uploaded_by: "11111111-1111-4111-8111-111111111106",
    uploader_name: "Thomas Müller",
    file_name: "ipconfig_all_Raum312.txt",
    file_size_bytes: 18400,
    mime_type: "text/plain",
    storage_path: "/attachments/TK-1002/ipconfig_all_Raum312.txt",
    created_at: "2026-11-17T08:55:00.000Z",
  },
];

export const INITIAL_ARTICLES: KnowledgeArticle[] = [
  {
    id: "33333333-3333-4333-8333-333333333301",
    slug: "windows-11-wlan-verbindung-pruefen",
    title: "Windows 11: WLAN-Verbindung prüfen",
    excerpt:
      "Standard-Checkliste zur Diagnose von WLAN-Verbindungsabbrüchen, fehlender IP-Zuweisung und 802.1X-Authentifizierungsfehlern unter Windows 11.",
    content: `## Problembeschreibung
Mitarbeiter melden, dass das Unternehmens-WLAN (\`Muno-Corp-5G\`) entweder keine Verbindung herstellt oder den Status „Verbunden, kein Internet“ anzeigt.

## Schritt-für-Schritt-Diagnose (1st Level Support)
1. **Flugmodus und physische Adapter prüfen**:
   Stellen Sie sicher, dass der Flugmodus deaktiviert ist und in den Adapteroptionen (\`ncpa.cpl\`) der Wi-Fi-Adapter aktiviert ist.
2. **IP-Konfiguration abfragen**:
   Öffnen Sie \`cmd.exe\` und führen Sie \`ipconfig /all\` aus. Prüfen Sie, ob eine gültige IPv4-Adresse aus dem Subnetz \`10.10.x.x\` oder eine APIPA-Adresse (\`169.254.x.x\`) zugewiesen wurde.
3. **WLAN-Profil und Computerzertifikat erneuern**:
   - Führen Sie \`gpupdate /force\` aus, um das Gruppenrichtlinien-Zertifikat für 802.1X zu aktualisieren.
   - Starten Sie den Dienst **Automatische WLAN-Konfiguration (WlanSvc)** neu.
4. **Netzwerk-Stack zurücksetzen (bei Treiberhängern)**:
   \`\`\`cmd
   ipconfig /release
   ipconfig /renew
   ipconfig /flushdns
   \`\`\`

## Eskalationskriterien
Wenn mehrere Clients im selben Gebäudebereich eine \`169.254.x.x\` Adresse erhalten, liegt ein Ausfall des DHCP-Relays oder Access Points vor → Eskalation an **Netzwerkadministration (2nd Level)**.`,
    category: "Netzwerk",
    tags: ["Windows 11", "WLAN", "802.1X", "DHCP", "Netzwerk"],
    status: "Published",
    author_id: "11111111-1111-4111-8111-111111111103",
    author_name: "Hannah Richter",
    helpful_count: 42,
    view_count: 318,
    created_at: "2026-06-15T10:00:00.000Z",
    updated_at: "2026-11-02T14:20:00.000Z",
  },
  {
    id: "33333333-3333-4333-8333-333333333302",
    slug: "outlook-anmeldung-funktioniert-nicht",
    title: "Outlook: Anmeldung funktioniert nicht & Startfehler beheben",
    excerpt:
      "Anleitung zur Behebung von beschädigten OST-Datendateien, fehlerhaften COM-Add-Ins und Modern-Authentication-Token-Problemen in Microsoft 365 Outlook.",
    content: `## Typische Symptome
- Fehlermeldung beim Start: *„Microsoft Outlook kann nicht gestartet werden. Das Outlook-Fenster kann nicht geöffnet werden. Diese Ordnergruppe kann nicht geöffnet werden.“*
- Anmeldefenster schließt sich sofort oder fordert wiederholt das Passwort an.

## Lösungsweg im 1st Level Support
1. **Start im abgesicherten Modus testen**:
   - Drücken Sie \`Win + R\` und geben Sie \`outlook.exe /safe\` ein.
   - Startet Outlook erfolgreich, deaktivieren Sie unter *Datei → Optionen → Add-Ins → COM-Add-Ins* Drittanbieter-Add-Ins (insbesondere veraltete DATEV-, PDF- oder CRM-Add-Ins).
2. **Navigationsbereich zurücksetzen**:
   - Führen Sie \`outlook.exe /resetnavpane\` über den Ausführen-Dialog (\`Win + R\`) aus.
3. **OST-Cache-Datei neu aufbauen**:
   - Schließen Sie Outlook vollständig (im Task-Manager auf verbleibende \`OUTLOOK.EXE\` Prozesse prüfen).
   - Öffnen Sie \`%localappdata%\\Microsoft\\Outlook\` und benennen Sie die lokale \`.ost\`-Datei in \`.ost.bak\` um. Beim nächsten Start synchronisiert Exchange Online das Postfach automatisch neu.
4. **Anmeldeinformationsverwaltung & WAM-Token bereinigen**:
   - Öffnen Sie die *Windows-Anmeldeinformationsverwaltung* und entfernen Sie veraltete \`MicrosoftOffice16_Data:ADAL\` Einträge.`,
    category: "Microsoft 365",
    tags: ["Outlook", "OST", "Microsoft 365", "Abgesicherter Modus", "Profil"],
    status: "Published",
    author_id: "11111111-1111-4111-8111-111111111102",
    author_name: "Max Mustermann",
    helpful_count: 67,
    view_count: 512,
    created_at: "2026-05-20T09:00:00.000Z",
    updated_at: "2026-11-10T11:30:00.000Z",
  },
  {
    id: "33333333-3333-4333-8333-333333333303",
    slug: "drucker-druckauftrag-bleibt-in-warteschlange",
    title: "Drucker: Druckauftrag bleibt in Warteschlange",
    excerpt:
      "Bereinigung des Windows-Druckerspoolers, Prüfung des TCP/IP-Ports (Port 9100 / SNMP-Status) und Behebung von Printserver-Verbindungsproblemen.",
    content: `## Diagnose-Schritte
1. **Erreichbarkeit des Netzwerkdruckers prüfen**:
   - Testen Sie per \`ping <Drucker-IP>\` oder öffnen Sie das Webinterface des Druckers im Browser, um Papierstau oder Toner-Stopp auszuschließen.
2. **Lokale Druckwarteschlange (Spooler) bereinigen**:
   - Öffnen Sie eine administrative Eingabeaufforderung (erfordert lokale Admin-Rechte / LAPS-Freigabe):
   \`\`\`cmd
   net stop spooler
   del /Q /F /S "%systemroot%\\System32\\Spool\\Printers\\*.*"
   net start spooler
   \`\`\`
3. **SNMP-Status im Standard-TCP/IP-Port prüfen**:
   - Wenn der Drucker trotz erfolgreichem Ping als „Offline“ angezeigt wird: *Druckereigenschaften → Anschlüsse → Konfigurieren* → Haken bei **„SNMP-Status aktiviert“** testweise deaktivieren.`,
    category: "Drucker",
    tags: ["Drucker", "Spooler", "Warteschlange", "Offline", "SNMP"],
    status: "Published",
    author_id: "11111111-1111-4111-8111-111111111104",
    author_name: "Karim Al-Mansoor",
    helpful_count: 38,
    view_count: 245,
    created_at: "2026-07-08T13:00:00.000Z",
    updated_at: "2026-10-28T16:15:00.000Z",
  },
  {
    id: "33333333-3333-4333-8333-333333333304",
    slug: "benutzerkonto-passwort-zuruecksetzen",
    title: "Benutzerkonto: Passwort zurücksetzen & MFA neu registrieren",
    excerpt:
      "Sicherheitsrichtlinie zur Identitätsprüfung, Konto-Entsperrung in Active Directory und Zurücksetzen von Microsoft Entra ID Multifaktor-Methoden.",
    content: `## Verbindliche Sicherheitsrichtlinie (Vor jeder Änderung!)
> **SICHERHEITSHINWEIS:** Vor dem Zurücksetzen eines Passworts oder MFA-Tokens MUSS die Identität des Anfragenden zweifelsfrei per Video-Anruf (Microsoft Teams) mit Dienstausweis oder durch Rückruf bei der Abteilungsleitung verifiziert werden!

## Durchführung
1. **Active Directory Konto entsperren**:
   - In *Active Directory-Benutzer und -Computer (\`dsa.msc\`)* den Benutzer suchen → Reiter *Konto* → **„Konto entsperren“** aktivieren.
2. **Temporäres Einmalpasswort vergeben**:
   - Haken bei *„Benutzer muss Kennwort bei der nächsten Anmeldung ändern“* setzen (Hinweis: Bei reinen Homeoffice-Nutzern vorab prüfen, dass VPN vor der Windows-Anmeldung aufgebaut werden kann oder SSPR genutzt wird).
3. **MFA in Microsoft Entra ID zurücksetzen (bei Smartphone-Wechsel)**:
   - Entra Admin Center → *Benutzer → Authentifizierungsmethoden* → **„Erneute Registrierung für MFA anfordern“** auswählen.`,
    category: "Benutzerkonto",
    tags: ["Active Directory", "Passwort", "MFA", "Entra ID", "Sicherheit"],
    status: "Published",
    author_id: "11111111-1111-4111-8111-111111111101",
    author_name: "Lukas Weber",
    helpful_count: 54,
    view_count: 410,
    created_at: "2026-04-12T08:30:00.000Z",
    updated_at: "2026-11-05T10:00:00.000Z",
  },
  {
    id: "33333333-3333-4333-8333-333333333305",
    slug: "dns-grundlagen-der-namensaufloesung",
    title: "DNS: Grundlagen der Namensauflösung",
    excerpt:
      "Diagnose von internen FQDN-Auflösungsfehlern, Split-DNS über VPN und Prüfung der Active-Directory-DNS-Server mit nslookup und Resolve-DnsName.",
    content: `## Wann liegt ein DNS-Problem vor?
Ein klassisches Symptom: Ein Dateiserver oder Netzlaufwerk ist über seine IPv4-Adresse (\`\\\\10.10.20.15\\finanzen$\`) erreichbar, aber nicht über den vollqualifizierten Hostnamen (\`\\\\srv-muc-fs01.corp.deskpilot.de\\finanzen$\`).

## Wichtige Diagnosebefehle (ohne Risiko ausführbar)
- \`ipconfig /all\` → Prüfen, ob die internen Domänen-DNS-Server (\`10.10.1.10\` und \`10.10.1.11\`) eingetragen sind.
- \`nslookup srv-muc-fs01.corp.deskpilot.de\` → Zeigt, welcher DNS-Server antwortet und welche IP zurückgeliefert wird.
- \`Resolve-DnsName -Name srv-muc-fs01.corp.deskpilot.de -Type A\` (PowerShell).
- \`ipconfig /flushdns\` → Leert den lokalen DNS-Resolver-Cache nach einem Standort- oder VPN-Wechsel.`,
    category: "Netzwerk",
    tags: ["DNS", "nslookup", "Active Directory", "Netzlaufwerk", "VPN"],
    status: "Published",
    author_id: "11111111-1111-4111-8111-111111111103",
    author_name: "Hannah Richter",
    helpful_count: 31,
    view_count: 198,
    created_at: "2026-08-01T11:00:00.000Z",
    updated_at: "2026-10-19T09:45:00.000Z",
  },
  {
    id: "33333333-3333-4333-8333-333333333306",
    slug: "dhcp-ip-adresse-wird-nicht-bezogen",
    title: "DHCP: IP-Adresse wird nicht bezogen",
    excerpt:
      "Ursachenanalyse bei fehlender DHCP-Lease-Zuweisung (APIPA 169.254.x.x), Prüfung von VLAN-Portkonfiguration, DHCP-Scope-Auslastung und IP-Helper-Adressen.",
    content: `## Erkennung eines DHCP-Fehlers
Erhält ein Windows-Client eine IPv4-Adresse im Bereich \`169.254.0.1\` bis \`169.254.255.254\` (APIPA) und ist kein Standardgateway eingetragen, hat der DHCP-Discover-Broadcast keine Antwort vom DHCP-Server erhalten.

## Prüfschritte für 1st & 2nd Level Support
1. **Einzelplatz- oder Etagenproblem eingrenzen**:
   - **Einzelplatz**: Patchkabel an Bodentank/Dockingstation prüfen, \`ipconfig /release\` und \`ipconfig /renew\` testen.
   - **Mehrere Arbeitsplätze im selben Flügel**: Verdacht auf erschöpften DHCP-Scope oder fehlendes DHCP-Relay (\`ip helper-address\`) am Etagen-Switch.
2. **Switch-Port & 802.1X-VLAN prüfen**:
   - Ist der Client wegen eines abgelaufenen Maschinen-Zertifikats in das isolierte Gäste-/Quarantäne-VLAN gefallen?`,
    category: "Netzwerk",
    tags: ["DHCP", "APIPA", "169.254", "Switch", "IP-Adresse"],
    status: "Published",
    author_id: "11111111-1111-4111-8111-111111111103",
    author_name: "Hannah Richter",
    helpful_count: 29,
    view_count: 176,
    created_at: "2026-08-19T14:00:00.000Z",
    updated_at: "2026-11-01T15:10:00.000Z",
  },
  {
    id: "33333333-3333-4333-8333-333333333307",
    slug: "windows-domaenen-vertrauensstellung-reparieren",
    title: "Active Directory: Vertrauensstellung zwischen Arbeitsstation und Domäne reparieren",
    excerpt:
      "Interne Anleitung für IT-Agents zur Wiederherstellung des Computer-Maschinenkontokennworts mit Test-ComputerSecureChannel ohne kompletten Domänen-Rejoin.",
    content: `## Hintergrund
Wenn ein Firmenrechner länger als 30–60 Tage ohne Kontakt zum Domain Controller offline war, stimmt das lokal gespeicherte Maschinenkonto-Kennwort u. U. nicht mehr mit dem Active Directory überein.

## Reparatur per LAPS & PowerShell (Risiko: Mittel — Admin-Rechte erforderlich)
1. Melden Sie sich mit dem lokalen **LAPS-Administratorkonto** (\`.\\LocalAdmin\`) an der Arbeitsstation an.
2. Stellen Sie sicher, dass eine LAN-Verbindung zum internen Unternehmensnetz besteht.
3. Öffnen Sie PowerShell als Administrator und führen Sie folgenden Befehl aus:
   \`\`\`powershell
   Test-ComputerSecureChannel -Repair -Credential (Get-Credential)
   \`\`\`
4. Geben Sie ein Konto mit Berechtigung zum Zurücksetzen von Computerkonten in der entsprechenden OU ein.
5. Starten Sie den PC neu und testen Sie die Domänenanmeldung.`,
    category: "Windows",
    tags: ["Active Directory", "Domäne", "LAPS", "PowerShell", "Windows 11"],
    status: "Draft",
    author_id: "11111111-1111-4111-8111-111111111102",
    author_name: "Max Mustermann",
    helpful_count: 15,
    view_count: 64,
    created_at: "2026-11-10T16:00:00.000Z",
    updated_at: "2026-11-16T10:30:00.000Z",
  },
];

export function createInitialDemoState(): DemoDatabaseState {
  return {
    profiles: structuredClone(INITIAL_PROFILES),
    tickets: structuredClone(INITIAL_TICKETS),
    comments: structuredClone(INITIAL_COMMENTS),
    activities: structuredClone(INITIAL_ACTIVITIES),
    attachments: structuredClone(INITIAL_ATTACHMENTS),
    articles: structuredClone(INITIAL_ARTICLES),
  };
}
