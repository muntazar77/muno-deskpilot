-- ==============================================================================
-- MonoDesk — Local Development & Controlled Test Environment Seed Script
-- ==============================================================================
-- HINWEIS: Dieses Skript ist ausschließlich für lokale Entwicklungs- und
-- Testumgebungen bestimmt. Führen Sie es NICHT in einer leeren Produktions-DB aus,
-- wenn Sie mit einem realen Mandanten starten möchten.
--
-- Voraussetzung: Legen Sie vorab einen ersten Benutzer über die Registrierung
-- oder das Supabase Auth Dashboard an (z. B. admin@musterbetrieb.de), dessen
-- UUID anschließend in diesem Skript automatisch ermittelt wird.
-- ==============================================================================

do $$
declare
  v_owner_id uuid;
  v_org_id uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  v_tk1_id uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01';
  v_tk2_id uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02';
  v_tk3_id uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03';
begin
  -- Wählt den ersten vorhandenen Auth-Benutzer als Entwicklungs-Eigentümer
  select id into v_owner_id from public.profiles order by created_at asc limit 1;

  if v_owner_id is null then
    raise notice 'Kein Benutzer in public.profiles gefunden. Bitte zuerst über /register einen Benutzer anlegen.';
    return;
  end if;

  -- 1. Entwicklungs-Organisation anlegen
  insert into public.organizations (id, name, slug, owner_id, ticket_seq)
  values (v_org_id, 'Musterbetrieb GmbH (Dev)', 'musterbetrieb-dev', v_owner_id, 1003)
  on conflict (id) do nothing;

  insert into public.organization_members (organization_id, user_id, role, status)
  values (v_org_id, v_owner_id, 'admin', 'active')
  on conflict (organization_id, user_id) do nothing;

  -- 2. Starter-Wissensdatenbankartikel (Deutsch)
  insert into public.knowledge_articles (
    organization_id, slug, title, excerpt, content, category, tags, status, author_id, helpful_count, view_count
  )
  values
    (
      v_org_id,
      'windows-11-wlan-verbindung-pruefen',
      'Windows 11: WLAN-Verbindung und 802.1X-Zertifikat prüfen',
      'Checkliste zur Diagnose von WLAN-Verbindungsabbrüchen, fehlender IP-Zuweisung und Authentifizierungsfehlern unter Windows 11.',
      E'## Schritt-für-Schritt-Diagnose\n1. Flugmodus und Wi-Fi-Adapter unter `ncpa.cpl` prüfen.\n2. `ipconfig /all` in `cmd.exe` ausführen und auf APIPA (`169.254.x.x`) prüfen.\n3. Gruppenrichtlinien und Computerzertifikat mit `gpupdate /force` aktualisieren.\n4. Bei Bedarf `ipconfig /release && ipconfig /renew` testen.',
      'Netzwerk',
      ARRAY['Windows 11', 'WLAN', '802.1X', 'DHCP'],
      'Published',
      v_owner_id,
      14,
      82
    ),
    (
      v_org_id,
      'outlook-anmeldung-und-profil-reparieren',
      'Outlook: Startprobleme, OST-Cache und Anmeldefehler beheben',
      'Anleitung bei blockiertem Outlook-Start, beschädigter OST-Datei oder wiederholter Modern-Auth-Passwortabfrage.',
      E'## 1st-Level-Lösungsweg\n1. Abgesicherten Start testen: `outlook.exe /safe` über `Win + R`.\n2. Navigationsbereich zurücksetzen: `outlook.exe /resetnavpane`.\n3. Outlook beenden, unter `%localappdata%\\Microsoft\\Outlook` die `.ost`-Datei in `.ost.bak` umbenennen und neu synchronisieren.',
      'Microsoft 365',
      ARRAY['Outlook', 'OST', 'Microsoft 365', 'Abgesicherter Modus'],
      'Published',
      v_owner_id,
      21,
      115
    ),
    (
      v_org_id,
      'drucker-druckauftrag-bleibt-in-warteschlange',
      'Drucker: Druckauftrag bleibt in Warteschlange hängen',
      'Bereinigung des Windows-Druckerspoolers und Prüfung der SNMP-Statusabfrage auf TCP/IP-Ports.',
      E'## Diagnose-Schritte\n1. Erreichbarkeit per `ping <Drucker-IP>` prüfen.\n2. Druckwarteschlange mit administrativen Rechten neu starten (`net stop spooler` / `net start spooler`).\n3. In den Anschlusseigenschaften des Standard-TCP/IP-Ports testweise „SNMP-Status aktiviert“ deaktivieren.',
      'Drucker',
      ARRAY['Drucker', 'Spooler', 'Warteschlange', 'SNMP'],
      'Published',
      v_owner_id,
      9,
      64
    ),
    (
      v_org_id,
      'benutzerkonto-passwort-zuruecksetzen-und-mfa',
      'Benutzerkonto: Passwort zurücksetzen & MFA neu registrieren',
      'Verbindliche Identitätsprüfung vor Kontowiederherstellung in Active Directory und Microsoft Entra ID.',
      E'## Sicherheitsrichtlinie\nVor dem Zurücksetzen eines Kennworts oder MFA-Tokens muss die Identität zweifelsfrei über einen bestätigten Zweitkanal (Videoanruf mit Dienstausweis oder Rückruf über die Führungskraft) geprüft werden.',
      'Benutzerkonto',
      ARRAY['Active Directory', 'Passwort', 'MFA', 'Entra ID'],
      'Published',
      v_owner_id,
      18,
      94
    ),
    (
      v_org_id,
      'dns-grundlagen-der-namensaufloesung',
      'DNS: Grundlagen der Namensauflösung im Unternehmensnetzwerk',
      'Diagnose von FQDN-Auflösungsfehlern, Split-DNS über VPN und Prüfung der DNS-Server mittels nslookup.',
      E'## Diagnosebefehle\n- `ipconfig /all` (Eingetragene DNS-Server prüfen)\n- `nslookup <hostname>`\n- `Resolve-DnsName -Name <fqdn> -Type A`\n- `ipconfig /flushdns`',
      'Netzwerk',
      ARRAY['DNS', 'nslookup', 'VPN', 'Active Directory'],
      'Published',
      v_owner_id,
      11,
      58
    ),
    (
      v_org_id,
      'dhcp-ip-adresse-wird-nicht-bezogen',
      'DHCP: IP-Adresse wird nicht bezogen (APIPA 169.254.x.x)',
      'Ursachenanalyse bei fehlender DHCP-Lease-Zuweisung, Scope-Auslastung und IP-Helper-Konfiguration.',
      E'## Prüfschritte\n1. Prüfen, ob nur ein Einzelplatz oder ein ganzer Büroabschnitt betroffen ist.\n2. Patchkabel / Dockingstation testen und `ipconfig /release && ipconfig /renew` ausführen.\n3. Bei Flächenstörung Eskalation an Netzwerkadministration (DHCP-Relay / Switch-VLAN prüfen).',
      'Netzwerk',
      ARRAY['DHCP', 'APIPA', '169.254', 'Switch'],
      'Published',
      v_owner_id,
      8,
      47
    )
  on conflict (organization_id, slug) do nothing;

  -- 3. Beispiel-Tickets für Entwicklungs-Tests
  insert into public.tickets (
    id, organization_id, ticket_number, title, description, category, priority, status, requester_id, assigned_agent_id, affected_device
  )
  values
    (
      v_tk1_id, v_org_id, 'MD-1001',
      'Outlook startet nach Windows 11 Update nicht mehr',
      'Nach dem heutigen Windows-Update erscheint beim Start von Microsoft Outlook die Meldung „Diese Ordnergruppe kann nicht geöffnet werden“. Über Outlook im Browser sind die E-Mails erreichbar.',
      'Microsoft 365', 'Hoch', 'In Bearbeitung', v_owner_id, v_owner_id, 'NB-BUCH-012'
    ),
    (
      v_tk2_id, v_org_id, 'MD-1002',
      'Netzwerkdrucker im Lager wird als Offline angezeigt',
      'Mehrere Lieferscheine bleiben seit 09:30 Uhr in der lokalen Warteschlange hängen. Auf dem Display des Druckers ist kein Fehler sichtbar.',
      'Drucker', 'Mittel', 'Neu', v_owner_id, null, 'PRN-LAGER-01'
    ),
    (
      v_tk3_id, v_org_id, 'MD-1003',
      'VPN-Verbindung trennt sich im Homeoffice regelmäßig',
      'Der VPN-Client trennt die Verbindung alle 15 bis 20 Minuten, während die normale Internetverbindung stabil bleibt.',
      'Netzwerk', 'Mittel', 'Gelöst', v_owner_id, v_owner_id, 'NB-VERTRIEB-04'
    )
  on conflict (id) do nothing;

  insert into public.ticket_activity (organization_id, ticket_id, actor_id, action_type, summary)
  values
    (v_org_id, v_tk1_id, v_owner_id, 'ticket_created', 'Ticket #MD-1001 erstellt (Microsoft 365 · Hoch)'),
    (v_org_id, v_tk2_id, v_owner_id, 'ticket_created', 'Ticket #MD-1002 erstellt (Drucker · Mittel)'),
    (v_org_id, v_tk3_id, v_owner_id, 'ticket_resolved', 'Ticket #MD-1003 als gelöst markiert')
  on conflict do nothing;
end $$;
