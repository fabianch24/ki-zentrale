# Server für den KI-Verbund (Schritt für Schritt für Fabian)

Was das ist: Ein kleiner, immer laufender Server, auf dem Claude Code und Codex mit **deinen Abos** angemeldet sind (kein API-Schlüssel) und Aufträge aus der Warteschlange abarbeiten. Konsole und Daten bleiben auf Netlify/Firebase. Hintergrund und Entscheidung: [doku/verbund.md](../doku/verbund.md).

## Einmalig (etwa 30 Minuten, kostet etwa 5,50 bis 8,50 € im Monat plus Mehrwertsteuer)
1. **Server mieten** (kostet Geld, darum machst du es): z. B. Hetzner Cloud, Typ CX23 (2 vCPU, 4 GB), Ubuntu 24.04, Standort EU, deinen SSH-Schlüssel hinterlegen. Ist der Typ nicht bestellbar, nimm einen ähnlichen (2 vCPU, 4 GB RAM reichen).
2. **Netlify**: Die Variable `VERBUND_GEHEIM` ist schon eingetragen (Netlify › fabians-ki-zentrale › Site configuration › Environment variables). Wert kopieren (du brauchst ihn in Schritt 4). Stand: siehe Bericht; fehlt sie, selbst anlegen: beliebige 48 Zeichen (`openssl rand -hex 24`).
3. **Auf dem Server als root** (Hetzner-Konsole oder `ssh root@<IP>`):
   `curl -fsSL https://fabians-ki-zentrale.netlify.app/einrichten.sh -o einrichten.sh && bash einrichten.sh`
4. Das Skript fragt nach dem Geheimnis (Schritt 2) und zeigt einen **öffentlichen Schlüssel**: auf GitHub im Repo ki-zentrale unter Settings › Deploy keys › Add deploy key eintragen (Write nicht ankreuzen), dann Enter.
5. **Anmelden** (ein Mal; als Benutzer `verbund`):
   ```
   su - verbund
   claude auth login          # Link am PC/Handy öffnen, Code zurück ins Terminal
   codex login --device-auth  # Link und Code am PC/Handy eingeben
   node /opt/ki-zentrale/server/pruefen.mjs   # zeigt je KI: FUNKTIONIERT oder FEHLER
   ```
6. `exit`, dann als root: `systemctl start ki-verbund`. In der Konsole **/verbund** erscheint der Arbeiter mit grünem Punkt. Test: Auftrag „Antworte nur mit OK“ mit Ablauf „eine KI“.

## Laufender Betrieb
- Sicht: `https://fabians-ki-zentrale.netlify.app/verbund` (Aufträge, Schritte, Antworten, Fehler, Pause, Tagesgrenzen).
- Anmeldung abgelaufen? Die Konsole zeigt „Anmeldung abgelaufen“; dann Schritt 5 für diese KI wiederholen. Ablaufdatum von Claude: `claude auth status --text`.
- Aktualisieren: `sudo -u verbund git -C /opt/ki-zentrale pull && systemctl restart ki-verbund`. Protokoll: `journalctl -u ki-verbund -f`.
- Kosten stoppen: Server in der Hetzner-Konsole löschen (Abrechnung nach Stunden).

## Gemini
Gemini CLI bedient Abos seit 18.6.2026 nicht mehr; Nachfolger Antigravity (`agy`). Ob es ohne Bildschirm mit Abo läuft, ist **ungeprüft**. Versuch: Programm installieren und anmelden laut Google-Anleitung, dann in `server/konfig.json` `"kis": ["claude","codex","gemini"]` setzen und `pruefen.mjs` laufen lassen. Passen Aufruf-Optionen nicht, unter `cli.gemini` `befehl`/`args` anpassen (Auftragstext kommt über die Standardeingabe, Antwort aus der Standardausgabe). Bis dahin: Gemini-Aufträge in der alten Konsole (nutzt noch den API-Schlüssel, siehe doku).

## Web-Adapter (nicht empfohlen)
Browser-Bedienung der Chat-Seiten verstößt laut Bedingungen von Anthropic und OpenAI gegen die Nutzungsbedingungen und kann das Konto kosten; siehe doku/verbund.md, Abschnitt 3. Aus; nur mit `"web_erlaubt": true`.

## Dateien
`arbeiter.mjs` (Schleife) · `speicher.mjs` (Firestore) · `adapter/cli.mjs` (Claude, Codex, Gemini) · `adapter/web.mjs` · `pruefen.mjs` (Selbsttest) · `einrichten.sh` · `verbund.service` · `konfig.beispiel.json`
