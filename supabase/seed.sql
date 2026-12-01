-- ==============================================================================
-- Muno DeskPilot (DeskPilot DE) — Realistic German Enterprise IT Seed Data
-- ==============================================================================

-- 1. Seed Profiles
insert into public.profiles (id, email, full_name, role, department, job_title, phone, location, avatar_initials, is_active)
values
  ('11111111-1111-4111-8111-111111111101', 'lukas.weber@deskpilot.de', 'Lukas Weber', 'admin', 'IT-Infrastruktur & Betrieb', 'Leiter IT-Service Desk', '+49 89 4521 100', 'München (Hauptsitz)', 'LW', true),
  ('11111111-1111-4111-8111-111111111102', 'max.mustermann@deskpilot.de', 'Max Mustermann', 'agent', 'IT-Support (1st/2nd Level)', 'Senior IT-Support Spezialist', '+49 89 4521 112', 'München (Hauptsitz)', 'MM', true),
  ('11111111-1111-4111-8111-111111111103', 'hannah.richter@deskpilot.de', 'Hannah Richter', 'agent', 'Systemadministration', 'System- & Netzwerkadministratorin', '+49 89 4521 115', 'Berlin (Niederlassung)', 'HR', true),
  ('11111111-1111-4111-8111-111111111104', 'karim.almansoor@deskpilot.de', 'Karim Al-Mansoor', 'agent', 'IT-Workplace & Cloud', 'Junior Application Support Engineer', '+49 89 4521 118', 'Hamburg (Standort Nord)', 'KA', true),
  ('11111111-1111-4111-8111-111111111105', 'anna.schmidt@deskpilot.de', 'Anna Schmidt', 'employee', 'Finanzen & Controlling', 'Teamleiterin Rechnungswesen', '+49 89 4521 210', 'München (Hauptsitz)', 'AS', true),
  ('11111111-1111-4111-8111-111111111106', 'thomas.mueller@deskpilot.de', 'Thomas Müller', 'employee', 'Vertrieb DACH', 'Key Account Manager', '+49 89 4521 304', 'München (Hauptsitz)', 'TM', true),
  ('11111111-1111-4111-8111-111111111107', 'sarah.klein@deskpilot.de', 'Sarah Klein', 'employee', 'Personalwesen (HR)', 'HR Business Partnerin', '+49 30 9821 402', 'Berlin (Niederlassung)', 'SK', true),
  ('11111111-1111-4111-8111-111111111108', 'paul.wagner@deskpilot.de', 'Paul Wagner', 'employee', 'Einkauf & Logistik', 'Sachbearbeiter Materialwirtschaft', '+49 40 7712 509', 'Hamburg (Standort Nord)', 'PW', true),
  ('11111111-1111-4111-8111-111111111109', 'lisa.braun@deskpilot.de', 'Lisa Braun', 'employee', 'Marketing & Kommunikation', 'Digital Marketing Managerin', '+49 30 9821 440', 'Homeoffice / Remote', 'LB', true),
  ('11111111-1111-4111-8111-111111111110', 'markus.hoffmann@deskpilot.de', 'Markus Hoffmann', 'employee', 'Produktentwicklung', 'konstruktionsingenieur CAD', '+49 89 4521 605', 'München (Hauptsitz)', 'MH', false)
on conflict (id) do nothing;

-- 2. Seed Tickets
insert into public.tickets (
  id, ticket_number, title, description, category, priority, status,
  requester_id, assigned_agent_id, affected_device, created_at, updated_at, resolved_at
)
values
  (
    '22222222-2222-4222-8222-222222222201',
    'TK-1001',
    'Outlook startet nicht nach Windows-Update',
    'Nach dem heutigen kumulativen Windows 11 Update (KB5037771) startet Microsoft Outlook auf meinem Arbeitsplatzrechner nicht mehr. Beim Öffnen erscheint sofort die Fehlermeldung: „Microsoft Outlook kann nicht gestartet werden. Das Outlook-Fenster kann nicht geöffnet werden. Diese Ordnergruppe kann nicht geöffnet werden.“ Ein Neustart des Laptops hat leider keine Besserung gebracht. Ich benötige dringend Zugriff auf das Funktionspostfach der Buchhaltung.',
    'Microsoft 365',
    'Kritisch',
    'In Bearbeitung',
    '11111111-1111-4111-8111-111111111105',
    '11111111-1111-4111-8111-111111111102',
    'NB-MUC-0142 (Dell Latitude 5540)',
    now() - interval '3 hours',
    now() - interval '25 minutes',
    null
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'TK-1002',
    'Keine Internetverbindung im Büro (3. OG Ostflügel)',
    'Seit heute Morgen ca. 08:45 Uhr haben alle Arbeitsplätze im 3. OG (Raum 3.12 bis 3.15, Vertrieb) weder Zugriff auf das Intranet noch auf das Internet. Über die Dockingstation (LAN) wird „Nicht identifiziertes Netzwerk – Kein Internetzugriff“ angezeigt. Auch das interne Corporate-WLAN „Muno-Corp-5G“ verbindet sich zwar, liefert aber keine IP-Adresse.',
    'Netzwerk',
    'Kritisch',
    'Eskaliert',
    '11111111-1111-4111-8111-111111111106',
    '11111111-1111-4111-8111-111111111103',
    'Switch-MUC-3OG-02 / LAN-Dockingstations',
    now() - interval '5 hours',
    now() - interval '40 minutes',
    null
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'TK-1003',
    'Benutzer kann sich nicht bei Windows anmelden (Domänen-Vertrauensstellung)',
    'Nach der Rückkehr aus meinem Urlaub erscheint bei der Anmeldung an meinem Windows 11 PC die Meldung: „Die Vertrauensstellung zwischen dieser Arbeitsstation und der primären Domäne konnte nicht hergestellt werden.“ Eine Anmeldung mit meinem normalen Active-Directory-Konto ist nicht möglich.',
    'Benutzerkonto',
    'Hoch',
    'In Bearbeitung',
    '11111111-1111-4111-8111-111111111108',
    '11111111-1111-4111-8111-111111111102',
    'PC-HAM-0089 (HP EliteDesk 800 G9)',
    now() - interval '6 hours',
    now() - interval '1 hour',
    null
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    'TK-1004',
    'Drucker wird im Netzwerk nicht gefunden (Abteilungsdrucker Logistik)',
    'Der Netzwerkdrucker „PRN-HAM-LOG01“ (Kyocera TASKalfa 4053ci) wird auf mehreren Rechnern im Wareneingang als „Offline“ angezeigt. Lieferscheine bleiben in der Windows-Druckwarteschlange hängen. Auf dem Display des Druckers selbst wird keine Papierstau-Meldung angezeigt.',
    'Drucker',
    'Hoch',
    'Wartet auf Benutzer',
    '11111111-1111-4111-8111-111111111108',
    '11111111-1111-4111-8111-111111111104',
    'PRN-HAM-LOG01 (IP: 10.20.40.55)',
    now() - interval '1 day',
    now() - interval '2 hours',
    null
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    'TK-1005',
    'Microsoft Teams: Mikrofon funktioniert nicht nach Headset-Wechsel',
    'Mein neues Jabra Evolve2 65 USB-Headset wird zwar unter Windows als Wiedergabegerät erkannt, aber in Microsoft Teams hören mich die Teilnehmer in Besprechungen nicht. Im Teams-Testanruf wird kein Mikrofonpegel angezeigt.',
    'Microsoft 365',
    'Mittel',
    'Neu',
    '11111111-1111-4111-8111-111111111109',
    '11111111-1111-4111-8111-111111111104',
    'NB-BER-0211 (Lenovo ThinkPad T14 Gen 4)',
    now() - interval '4 hours',
    now() - interval '4 hours',
    null
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    'TK-1006',
    'VPN-Verbindung bricht im Homeoffice regelmäßig alle 15 Minuten ab',
    'Bei der Arbeit über FortiClient VPN aus dem Homeoffice trennt sich die Verbindung etwa alle 15 bis 20 Minuten automatisch bei 98% oder mitten während einer Remotedesktop-Sitzung. Meine normale Internetverbindung (Glasfaser Telekom) bleibt dabei stabil.',
    'Netzwerk',
    'Hoch',
    'In Bearbeitung',
    '11111111-1111-4111-8111-111111111109',
    '11111111-1111-4111-8111-111111111103',
    'NB-BER-0211 (Lenovo ThinkPad T14 Gen 4)',
    now() - interval '1 day 3 hours',
    now() - interval '3 hours',
    null
  ),
  (
    '22222222-2222-4222-8222-222222222207',
    'TK-1007',
    'Passwort zurücksetzen und MFA-Authenticator auf neues Diensthandy übertragen',
    'Ich habe heute mein neues iPhone 15 als Diensthandy erhalten und mein altes Gerät bereits zurückgesetzt. Dadurch habe ich keinen Zugriff mehr auf die Microsoft Authenticator App für den 2-Faktor-Login. Zudem läuft mein Domänenpasswort heute ab.',
    'Benutzerkonto',
    'Mittel',
    'Gelöst',
    '11111111-1111-4111-8111-111111111106',
    '11111111-1111-4111-8111-111111111102',
    'iPhone 15 Corporate / Entra ID Account',
    now() - interval '2 days',
    now() - interval '1 day 20 hours',
    now() - interval '1 day 20 hours'
  ),
  (
    '22222222-2222-4222-8222-222222222208',
    'TK-1008',
    'Windows 11 Feature-Update 23H2 schlägt mit Fehlercode 0x800f081f fehl',
    'Die automatische Installation des Windows 11 Funktionsupdates bricht bei 75% mit dem Fehlercode 0x800f081f ab und macht die Änderungen rückgängig. Dadurch startet mein Laptop jeden Abend neu und blockiert morgens ca. 20 Minuten lang den Arbeitsbeginn.',
    'Windows',
    'Mittel',
    'In Bearbeitung',
    '11111111-1111-4111-8111-111111111107',
    '11111111-1111-4111-8111-111111111102',
    'NB-BER-0190 (Dell Latitude 5430)',
    now() - interval '2 days 4 hours',
    now() - interval '5 hours',
    null
  ),
  (
    '22222222-2222-4222-8222-222222222209',
    'TK-1009',
    'Netzwerkordner L:\ (Abteilungslaufwerk Finanzen) ist nicht erreichbar',
    'Beim Klick auf das verbundene Netzlaufwerk L:\ (\\srv-muc-fs01\finanzen$) erscheint die Fehlermeldung „Auf L:\ kann nicht zugegriffen werden. Der lokale Gerätename wird bereits verwendet.“ Andere Netzlaufwerke wie G:\ funktionieren problemlos.',
    'Netzwerk',
    'Hoch',
    'Gelöst',
    '11111111-1111-4111-8111-111111111105',
    '11111111-1111-4111-8111-111111111103',
    'NB-MUC-0142 (Dell Latitude 5540)',
    now() - interval '3 days',
    now() - interval '2 days 19 hours',
    now() - interval '2 days 19 hours'
  ),
  (
    '22222222-2222-4222-8222-222222222210',
    'TK-1010',
    'Neuer Mitarbeiter benötigt AD-Benutzerkonto, M365-Lizenz und Laptop-Setup',
    'Zum 01. des kommenden Monats startet Herr Jonas Bergmann als Controller im Team Finanzen (Standort München). Bitte ein Active-Directory-Konto, ein Exchange-Postfach (M365 Business Premium), Zugriff auf die Sicherheitsgruppe „SG-Finanzen-RW“ sowie ein Standard-Notebook vorbereiten.',
    'Benutzerkonto',
    'Mittel',
    'Neu',
    '11111111-1111-4111-8111-111111111107',
    null,
    'Onboarding-Paket Standard München',
    now() - interval '5 hours',
    now() - interval '5 hours',
    null
  ),
  (
    '22222222-2222-4222-8222-222222222211',
    'TK-1011',
    'Verdächtige Phishing-E-Mail mit angeblicher DHL-Zollrechnung gemeldet',
    'Ich habe soeben eine E-Mail von „verzollung-express@dhl-paket-service-info.com“ mit einer ZIP-Datei im Anhang erhalten. Ich habe den Anhang NICHT geöffnet. Bitte prüfen Sie, ob weitere Kollegen die E-Mail erhalten haben, und sperren Sie den Absender im Gateway.',
    'Sicherheit',
    'Hoch',
    'Gelöst',
    '11111111-1111-4111-8111-111111111105',
    '11111111-1111-4111-8111-111111111101',
    'Exchange Online / Defender for Office 365',
    now() - interval '4 days',
    now() - interval '3 days 21 hours',
    now() - interval '3 days 21 hours'
  ),
  (
    '22222222-2222-4222-8222-222222222212',
    'TK-1012',
    'Installation von Adobe Acrobat Standard DC für Vertragsbearbeitung benötigt',
    'Für die digitale Schwärzung und Signatur von Lieferantenverträgen benötige ich auf meinem Arbeitsplatzrechner die Vollversion von Adobe Acrobat Standard DC. Eine Kostenstellenfreigabe durch die Abteilungsleitung Einkauf liegt vor (Kostenstelle 4400).',
    'Software',
    'Niedrig',
    'Geschlossen',
    '11111111-1111-4111-8111-111111111108',
    '11111111-1111-4111-8111-111111111104',
    'PC-HAM-0089 (HP EliteDesk 800 G9)',
    now() - interval '5 days',
    now() - interval '4 days 16 hours',
    now() - interval '4 days 18 hours'
  )
on conflict (id) do nothing;

-- 3. Seed Knowledge Base Articles
insert into public.knowledge_articles (
  id, slug, title, excerpt, content, category, tags, status, author_id, helpful_count, view_count
)
values
  (
    '33333333-3333-4333-8333-333333333301',
    'windows-11-wlan-verbindung-pruefen',
    'Windows 11: WLAN-Verbindung und Corporate-Zertifikat prüfen',
    'Standard-Checkliste zur Diagnose von WLAN-Verbindungsabbrüchen, fehlender IP-Zuweisung und 802.1X-Authentifizierungsfehlern unter Windows 11.',
    '## Problembeschreibung
Mitarbeiter melden, dass das Unternehmens-WLAN (`Muno-Corp-5G`) entweder keine Verbindung herstellt oder den Status „Verbunden, kein Internet“ anzeigt.

## Schritt-für-Schritt-Diagnose (1st Level Support)
1. **Flugmodus und physische Adapter prüfen**: Stellen Sie sicher, dass der Flugmodus deaktiviert ist und in den Adapteroptionen (`ncpa.cpl`) der Wi-Fi-Adapter aktiviert ist.
2. **IP-Konfiguration abfragen**: Öffnen Sie `cmd.exe` und führen Sie `ipconfig /all` aus. Prüfen Sie, ob eine gültige IPv4-Adresse aus dem Subnetz `10.10.x.x` oder eine APIPA-Adresse (`169.254.x.x`) zugewiesen wurde.
3. **WLAN-Profil und Computerzertifikat erneuern**:
   - Führen Sie `gpupdate /force` aus, um das Gruppenrichtlinien-Zertifikat für 802.1X zu aktualisieren.
   - Starten Sie den Dienst **Automatische WLAN-Konfiguration (WlanSvc)** neu.
4. **Netzwerk-Stack zurücksetzen (bei Treiberhängern)**:
   - `ipconfig /release && ipconfig /renew`
   - `ipconfig /flushdns`

## Wann eskalieren?
Wenn mehrere Clients im selben Gebäudebereich eine `169.254.x.x` Adresse erhalten, liegt ein Ausfall des DHCP-Relays oder Access Points vor → Eskalation an **Netzwerkadministration (2nd Level)**.',
    'Netzwerk',
    ARRAY['Windows 11', 'WLAN', '802.1X', 'DHCP', 'Netzwerk'],
    'Published',
    '11111111-1111-4111-8111-111111111103',
    42,
    318
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    'outlook-anmeldung-und-profil-reparieren',
    'Outlook: Startprobleme, Profilfehler und Anmeldeschleifen beheben',
    'Anleitung zur Behebung von beschädigten OST-Datendateien, fehlerhaften COM-Add-Ins und Modern-Authentication-Token-Problemen in Microsoft 365 Outlook.',
    '## Typische Symptome
- Fehlermeldung: *„Microsoft Outlook kann nicht gestartet werden. Das Outlook-Fenster kann nicht geöffnet werden.“*
- Anmeldefenster schließt sich sofort oder fordert wiederholt das Passwort an.

## Lösungsweg im 1st Level Support
1. **Start im abgesicherten Modus testen**:
   - Drücken Sie `Win + R` und geben Sie `outlook.exe /safe` ein.
   - Startet Outlook erfolgreich, deaktivieren Sie unter *Datei → Optionen → Add-Ins → COM-Add-Ins* Drittanbieter-Add-Ins (z. B. veraltete PDF- oder CRM-Plugins).
2. **Navigationsbereich zurücksetzen**:
   - Führen Sie `outlook.exe /resetnavpane` über `Win + R` aus.
3. **OST-Cache-Datei neu aufbauen**:
   - Schließen Sie Outlook vollständig (im Task-Manager auf verbleibende `OUTLOOK.EXE` Prozesse prüfen).
   - Öffnen Sie `%localappdata%\Microsoft\Outlook` und benennen Sie die `.ost`-Datei in `.ost.bak` um. Beim nächsten Start synchronisiert Exchange Online das Postfach automatisch neu.
4. **Neues Outlook-Profil über Systemsteuerung anlegen**:
   - Systemsteuerung → `Mail (Microsoft Outlook)` → *Profile anzeigen* → *Hinzufügen*.',
    'Microsoft 365',
    ARRAY['Outlook', 'OST', 'Microsoft 365', 'Abgesicherter Modus', 'Profil'],
    'Published',
    '11111111-1111-4111-8111-111111111102',
    67,
    512
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    'drucker-druckauftrag-bleibt-in-warteschlange',
    'Drucker: Druckauftrag bleibt in Warteschlange hängen oder Drucker ist Offline',
    'Bereinigung des Windows-Druckerspoolers, Prüfung des TCP/IP-Ports (Port 9100) und Behebung von Printserver-Verbindungsproblemen.',
    '## Diagnose-Schritte
1. **Erreichbarkeit des Netzwerkdruckers prüfen**:
   - Testen Sie per `ping <Drucker-IP>` oder öffnen Sie das Webinterface des Druckers im Browser, um Papierstau oder Toner-Stopp auszuschließen.
2. **Lokale Druckwarteschlange (Spooler) auf dem Client bereinigen**:
   - Öffnen Sie eine administrative Eingabeaufforderung (erfordert lokale Admin-Rechte / LAPS):
   - `net stop spooler`
   - Löschen Sie hängende Dateien in `C:\Windows\System32\spool\PRINTERS\*`
   - `net start spooler`
3. **SNMP-Status im Standard-TCP/IP-Port prüfen**:
   - Wenn der Drucker trotz erfolgreichem Ping als „Offline“ angezeigt wird: *Druckereigenschaften → Anschlüsse → Konfigurieren* → Haken bei **„SNMP-Status aktiviert“** testweise entfernen.',
    'Drucker',
    ARRAY['Drucker', 'Spooler', 'Warteschlange', 'Offline', 'Kyocera'],
    'Published',
    '11111111-1111-4111-8111-111111111104',
    38,
    245
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    'benutzerkonto-passwort-zuruecksetzen-und-mfa',
    'Benutzerkonto: Passwort zurücksetzen, Kontosperrung aufheben & MFA neu registrieren',
    'Sicherheitsrichtlinie zur Identitätsprüfung, Entsperrung in Active Directory und Zurücksetzen von Microsoft Entra ID (Azure AD) Multifaktor-Methoden.',
    '## Verbindliche Sicherheitsrichtlinie (Vor jeder Änderung!)
> **WICHTIG:** Vor dem Zurücksetzen eines Passworts oder MFA-Tokens MUSS die Identität des Anfragenden zweifelsfrei per Video-Anruf (Teams) mit Dienstausweis oder durch Rückruf bei der Führungskraft verifiziert werden!

## Durchführung
1. **Active Directory Konto entsperren**:
   - In *Active Directory-Benutzer und -Computer (`dsa.msc`)* den Benutzer suchen → Reiter *Konto* → **„Konto entsperren“** aktivieren.
2. **Temporäres Einmalpasswort vergeben**:
   - Haken bei *„Benutzer muss Kennwort bei der nächsten Anmeldung ändern“* setzen (Ausnahme: reine VPN-Mitarbeiter müssen das Passwort über das Self-Service-Portal ändern).
3. **MFA in Microsoft Entra ID zurücksetzen (bei Gerätewechsel)**:
   - Entra Admin Center → *Benutzer → Authentifizierungsmethoden* → **„Erneute Registrierung für MFA anfordern“** auswählen.',
    'Benutzerkonto',
    ARRAY['Active Directory', 'Passwort', 'MFA', 'Entra ID', 'Sicherheit'],
    'Published',
    '11111111-1111-4111-8111-111111111101',
    54,
    410
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    'dns-grundlagen-der-namensaufloesung',
    'DNS: Grundlagen der Namensauflösung im Unternehmensnetzwerk',
    'Diagnose von internen FQDN-Auflösungsfehlern, Split-DNS über VPN und Prüfung der Active-Directory-DNS-Server mit nslookup und Resolve-DnsName.',
    '## Wann liegt ein DNS-Problem vor?
Ein klassisches Symptom: Ein Server oder Netzlaufwerk ist über seine IP-Adresse (`\\10.10.20.15\finanzen$`) erreichbar, aber nicht über den Hostnamen (`\\srv-muc-fs01.corp.deskpilot.de\finanzen$`).

## Wichtige Diagnosebefehle (ohne Risiko ausführbar)
- `ipconfig /all` → Prüfen, ob die internen Domänen-DNS-Server (`10.10.1.10` und `10.10.1.11`) eingetragen sind.
- `nslookup srv-muc-fs01.corp.deskpilot.de` → Zeigt, welcher DNS-Server antwortet und welche IP zurückgeliefert wird.
- `Resolve-DnsName -Name srv-muc-fs01.corp.deskpilot.de -Type A` (PowerShell).
- `ipconfig /flushdns` → Leert den lokalen DNS-Resolver-Cache.',
    'Netzwerk',
    ARRAY['DNS', 'nslookup', 'Active Directory', 'Netzlaufwerk', 'VPN'],
    'Published',
    '11111111-1111-4111-8111-111111111103',
    31,
    198
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    'dhcp-ip-adresse-wird-nicht-bezogen',
    'DHCP: IP-Adresse wird nicht bezogen (APIPA 169.254.x.x Fehlerbehebung)',
    'Ursachenanalyse bei fehlender DHCP-Lease-Zuweisung, Prüfung von VLAN-Portkonfiguration, DHCP-Scope-Auslastung und IP-Helper-Adressen.',
    '## Erkennung eines DHCP-Fehlers
Erhält ein Windows-Client eine IPv4-Adresse im Bereich `169.254.0.1` bis `169.254.255.254` (APIPA) und ist kein Standardgateway eingetragen, hat der DHCP-Discover-Broadcast keine Antwort vom DHCP-Server erhalten.

## Prüfschritte
1. **Einzelplatz oder Etagenproblem?**
   - Einzelplatz: Patchkabel am Bodentank/Dockingstation prüfen, `ipconfig /release` und `ipconfig /renew` testen.
   - Mehrere Arbeitsplätze: Verdacht auf erschöpften DHCP-Scope oder ausgefallenes DHCP-Relay am Etagen-Switch.
2. **Switch-Port & 802.1X-VLAN prüfen**:
   - Ist der Client ohne gültiges Maschinen-Zertifikat ins Quarantäne-VLAN gefallen?',
    'Netzwerk',
    ARRAY['DHCP', 'APIPA', '169.254', 'Switch', 'IP-Adresse'],
    'Published',
    '11111111-1111-4111-8111-111111111103',
    29,
    176
  )
on conflict (id) do nothing;
