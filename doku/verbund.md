# KI-Verbund: Betriebswege, Grenzen, Entscheidung (Stand 11.12.2026)

Ziel (Fabian): Mehrere KIs arbeiten rund um die Uhr in der Cloud zusammen, Aufträge laufen ohne Kopieren von KI zu KI, der PC bleibt aus, **keine Modell-API-Schlüssel**; Abos und Konten werden genutzt.

## 1. Was die Annahmen des Konzepts waren und was nicht mehr stimmt
- Konzept „Gemini-Arbeiter über Netlify“ (live): Er ruft Gemini über den **API-Schlüssel** (GEMINI_API_KEY) auf. Das widerspricht der Regel „keine Anbieter-APIs“. Er bleibt vorerst unverändert (nur für Aufträge „für Gemini/automatisch“ in der Konsole), sollte aber abgeschaltet werden, sobald der Verbund Gemini ohne Schlüssel bedient.
- „Gemini CLI mit Google-Abo“: Gemini CLI und die Code-Assist-Erweiterungen bedienen Google-AI-Pro/Ultra-Abos und kostenlose Konten seit **18.6.2026 nicht mehr** (Nachfolger: Antigravity CLI, `agy`). Ob `agy` unbeaufsichtigt (ohne Bildschirm) mit Abo-Anmeldung läuft, konnte ich aus der Dokumentation nicht bestätigen. Der Gemini-Adapter ist deshalb vorbereitet, aber **ungeprüft** (`node server/pruefen.mjs` zeigt es auf dem Server).
- „Claude-Abholer als geplante Sitzung“ (Konzept): Die Abo-Sitzungen von Claude Code in der Cloud sind kein Dauerbetrieb; ein eigener Arbeiter mit `claude -p` ist verlässlicher und gibt dem Auftrag Wiederholungen, Grenzen und Protokoll.
- „Ein Auftrag = ein Eintrag mit Stand“: reicht nicht für Weitergabe/Gegenprüfung. Neu: Aufträge mit Schritten (Warteschlange `verbund`, siehe unten). Die alten Aufträge (`auftraege`) und der Router laufen unverändert weiter.

## 2. Vergleich der Betriebswege

| | Weg 1: nur Netlify + Firebase | Weg 2: Netlify/Firebase + gemieteter Server |
|---|---|---|
| Konsole, Warteschlange, Speicher | ja | ja (unverändert auf Netlify/Firestore) |
| Dauerhaft laufende Agentenprozesse | **nein**: Funktionen laufen kurz. Hintergrundfunktionen höchstens 15 Minuten, ohne Streaming, ohne Rückgabe; geplante Funktionen frühestens minütlich | ja, systemd-Dienst, Neustart automatisch |
| Angemeldetes Browserprofil / angemeldete CLI-Programme dauerhaft | **nein**: kein dauerhaftes Dateisystem, kein Prozess, der ein Profil offen hält (Netlify Blobs speichern Dateien, aber keinen laufenden Browser) | ja, Profilordner und `~/.claude`, `~/.codex` bleiben |
| Claude Code / Codex als Programme | nicht installierbar/lauffähig | ja |
| Firebase Spark | Cloud Functions brauchen nach meinem Kenntnisstand den bezahlten Blaze-Tarif (nicht neu geprüft); Firestore Spark reicht für die Warteschlange (50 000 Lesevorgänge/Tag, der Arbeiter nutzt etwa 4 000–17 000) | wie links |
| Kosten | 0 € | Server ab etwa 5,50 € im Monat (Hetzner CX23, 2 vCPU/4 GB, Stand Preiserhöhung 15.6.2026, ohne Mehrwertsteuer, IPv4 +0,50 €; Bestellbarkeit schwankt, ähnliche Server anderer Anbieter gehen auch) |
| Wartung | keine | etwa 10 Minuten im Monat (Updates laufen automatisch; Anmeldungen der Programme gelegentlich erneuern) |

**Entscheidung: Weg 2.** Konsole, Speicher und Ausweis bleiben auf Netlify/Firebase (kostenlos, vorhanden), die Agenten laufen auf einem kleinen Server. Weg 1 kann nur den Teil „Konsole + Warteschlange“ und trägt die Agenten nicht.

## 3. Bedienung der Anbieter-Webseiten per Browser (ausdrücklich geprüft)
Technisch geht es: Playwright startet auf dem Server einen Browser mit gespeichertem Anmeldeprofil, tippt den Auftrag in die Chat-Seite und liest die Antwort. Das ist als Adapter gebaut (`server/adapter/web.mjs`, **standardmäßig aus**, gegen eine Testseite geprüft, nicht gegen echte Anbieterseiten).

Die echten Grenzen:
- **Nutzungsbedingungen.** Anthropic (Consumer-Bedingungen, Abschnitt 3): verboten ist der Zugriff „through automated or non-human means, whether through a bot, script, or otherwise“, außer mit API-Schlüssel oder ausdrücklicher Erlaubnis; Anthropic darf Zugänge „without notice“ sperren. OpenAI (Nutzungsbedingungen): verboten ist, Daten oder Antworten „automatically or programmatically“ zu extrahieren; Sperrung bei Verstoß möglich. Für Google habe ich die Bedingungen nicht geprüft. Ein Verstoß kann das Konto samt Abo kosten.
- **Technik.** Bot-Erkennung, Captchas und Zwei-Faktor-Abfragen beim Anmelden; Sitzungen sind oft an Gerät, Netz und Browser-Fingerabdruck gebunden und laufen ab (Server-Adresse eines Rechenzentrums wird häufiger geprüft); jede Umgestaltung der Seite bricht die Auswahlregeln; Antwortende erkennt man nur indirekt (Text wird still). Nicht verlässlich für Dauerbetrieb.
- **Kein Vorteil beim Kontingent.** Die Seiten zählen gegen dasselbe Abo-Kontingent wie die offiziellen Programme.

Empfehlung: Web-Bedienung **nicht** als Hauptweg. Nur als letzter Ausweg und bewusst auf eigenes Risiko (`"web_erlaubt": true` in `server/konfig.json`).

## 4. Offizielle Wege mit Abo, ohne API-Schlüssel (gewählt)
- **Claude Code** (`claude -p`, unveränderte Original-Programm-Datei, angemeldet mit dem Abo über `claude auth login`; für Skripte gibt `claude setup-token` ein einjähriges Token für `CLAUDE_CODE_OAUTH_TOKEN`). Anthropic erlaubt, dass man sich mit dem eigenen Abo im unveränderten Programm anmeldet, auch auf einem gemieteten Server; die Grenzen der Pläne „gehen von gewöhnlicher, persönlicher Nutzung aus“; Dritten Abo-Zugänge zu vermitteln ist verboten. Hier: nur Fabian, nur seine Aufträge, ein Schritt nach dem anderen, Tagesgrenze einstellbar. Der Adapter entfernt `ANTHROPIC_API_KEY`, damit nie versehentlich ein Schlüssel abgerechnet wird. Hinweis: Anthropic empfiehlt Entwicklern von Produkten API-Schlüssel; für persönliche Automatisierung gibt es keine ausdrückliche Regel. Rest-Risiko bleibt, klein halten.
- **Codex** (`codex exec`, Anmeldung mit ChatGPT-Konto per `codex login --device-auth`, funktioniert auf Servern ohne Browser). Tokens werden automatisch erneuert (`~/.codex/auth.json`). OpenAIs Dokumentation nennt dies für vertrauenswürdige private Läufer als fortgeschrittenen Weg und empfiehlt für CI sonst API-Schlüssel; eine `auth.json` darf nur von einem Läufer genutzt werden (nicht auf zwei Rechner kopieren).
- **Gemini/Antigravity**: siehe Abschnitt 1, ungeprüft.

## 5. Aufbau (umgesetzt)
```
Konsole /verbund (Netlify, Browser)  ──schreibt Aufträge, liest live──►  Firestore nutzer/<uid>/daten/verbund  (Warteschlange, Zustände, Einstellungen)
                                                                              ▲ liest/schreibt mit Vorbedingung (updateTime)
Netlify /api/verbund/token  ──kurzlebiger Ausweis (nur mit VERBUND_GEHEIM)──►  Server-Arbeiter (server/arbeiter.mjs, systemd)
                                                                              ├─ Adapter claude → `claude -p`   (Abo)
                                                                              ├─ Adapter codex  → `codex exec`  (Abo)
                                                                              ├─ Adapter gemini → `agy`         (ungeprüft)
                                                                              └─ Adapter web    → Browser       (aus, Risiko)
```
- **Trennung:** Konsole (`konsole/verbund.js`), Warteschlange/Ablaufsteuerung (`kern/verbund.mjs`, reine Logik, 40 Tests), Agentensteuerung (`server/arbeiter.mjs`), KI-Verbindungen (`server/adapter/*`).
- **Abläufe:** `einzeln` (eine KI), `pruefen` (KI A schreibt, KI B prüft mit „URTEIL: OK/ÜBERARBEITEN“, A überarbeitet, bis OK, Rundengrenze, Schrittgrenze oder Stillstand), `parallel` (alle KIs antworten, eine führt zusammen). Ergebnisse werden Schritt für Schritt gespeichert und automatisch weitergereicht; Fabian muss nichts kopieren.
- **Fehler:** Wiederholung mit wachsender Wartezeit (30 s, 1, 2, 4 … höchstens 15 Minuten), je Auftrag höchstens `versuche` (Standard 3). Kontingent leer: 30 Minuten warten, zählt nicht als Versuch (höchstens 12 Mal). Anmeldung abgelaufen: eine Stunde warten und in der Konsole rot anzeigen. Arbeiter stürzt ab: Reservierung (10 Minuten, Herzschlag jede Minute) läuft ab, Schritt wird neu angeboten.
- **Doppelte:** Reservierung per `updateTime`-Vorbedingung (zwei Arbeiter nehmen nie denselben Schritt), späte oder doppelte Ergebnisse werden ignoriert, gleicher Auftrag in 10 Minuten wird abgewiesen, eigener `idem`-Schlüssel gilt dauerhaft.
- **Grenzen (einstellbar):** je Auftrag Prüfrunden (Standard 2, höchstens 5), Schritte (8, höchstens 12), Versuche (3), Minuten (60, höchstens 240); global Tagesgrenze je KI (30 Schritte in 24 Stunden), Pause für alles, höchstens ein Schritt je KI gleichzeitig.
- **Neustart:** Alles Wichtige steht in Firestore; der Arbeiter hält keinen Zustand außer den laufenden Programmen.
- **Sicherheit:** Der Server hat keine offenen Eingänge (Firewall: nur SSH, Arbeiter holt nur ab). Die KIs bekommen **keine Werkzeuge** (Claude: `--tools ""`, Codex: Sandbox read-only, nur Text). Texte anderer KIs stehen als Daten zwischen Markierungen. Das Verbund-Geheimnis gibt nur einen 1-Stunden-Ausweis; ohne gesetzte Variable antwortet die Funktion mit 503.

## 6. Offen / nicht umgesetzt
- Bridge „Aufträge der alten Konsole (`auftraege`) → Verbund“ und Werkzeuge `verbund_*` für Claude-Chat (würden `anschluss.mjs` ändern; wegen der laufenden Konsolenarbeit zurückgestellt).
- Tab „Verbund“ in der Konsole (Seite `/verbund` ist eigenständig, Link „← Konsole“ führt zurück).
- Firestore-Regeln: `nutzer/{uid}/daten/{dokument}` deckt `verbund` ab (laut UEBERGABE geprüft für protokoll und auftraege, gleiche Regel).
- Gemini ohne API: abhängig von `agy` (siehe oben).
