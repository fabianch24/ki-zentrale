# KI-Zentrale

Fabians Connector für Claude (MCP-Server mit OAuth): Unterlagen und Drive-Wissen durchsuchen, Gedächtnis, kostenlose Modelle
für Massenarbeit (`ki_frage`, `ki_rat`), Dokumente\Claude lesen und ändern, und die drei Repos lesen und ändern
(`repo_*`, `github_*`, `lagebericht`; Feld `repo`: `klausurtrainer` (Standard), `kraftbuch`, `ki-zentrale`).
Ziel: Claude arbeitet mit weniger Aufrufen und Tokens.

Eigenes Repo seit 11.12.2026. Vorher Funktion `mcp` im Repo `klausurtrainer` (Verlauf übernommen).

## Aufbau

- `netlify/functions/mcp/mcp.mjs` – Netlify-Funktion, Pfade `/mcp`, `/oauth/*`, `/.well-known/*`
- `netlify/functions/mcp/anschluss.mjs` – Werkzeuge, OAuth, Anmeldeseite (Google-Anmeldung über Firebase `prufungstrainer`)
- `kern/kern.mjs`, `kern/plugins/` – Modelle, Suche (BM25), Regeln. Kopie des Kerns aus `klausurtrainer/netlify/functions/ki/`
  (dort nutzt ihn weiter der KI-Chat in der App). Änderungen am Kern gehen nicht automatisch in die andere Kopie.
- `kern/material.mjs`, `kern/projekt.mjs` – entstehen beim Bauen aus dem Repo `klausurtrainer`, nicht im Git
- `konsole/seite.js`, `konsole/netz.js` – Konsole (Überblick, Gedächtnisnetz, Aufträge, Hintergrund), bauen.py kopiert sie nach `website/`
- `kern/verbund.mjs`, `konsole/verbund.js`, `netlify/functions/verbund/`, `server/` – KI-Verbund (Warteschlange, Seite /verbund, Server-Arbeiter), siehe `doku/verbund.md`
- `firebase/` – Firebase-SDK für die Anmeldeseite, `cloud.json` – öffentliche Firebase-Kennung

## Bauen, prüfen, veröffentlichen

```
git clone https://github.com/fabianch24/klausurtrainer ../klausurtrainer   # für das Wissen
python3 bauen.py                    # oder KLAUSURTRAINER=/pfad python3 bauen.py
node tests/anschluss_test.mjs
node tests/verbund_test.mjs && node tests/server_test.mjs   # KI-Verbund
```

Veröffentlichen: Netlify-Seite `fabians-ki-zentrale`, Ordner `website/` mit `netlify/functions` (kein Build bei Netlify).
Neue Vorlesungen oder Drive-Wissen im Klausurtrainer kommen erst mit dem nächsten Veröffentlichen der KI-Zentrale an.

Umgebungsvariablen der Seite (wie früher auf prufungstrainer): `GITHUB_TOKEN` (braucht Zugriff auf alle drei Repos:
Contents, Actions, Workflows), `KI_ANSCHLUSS_GEHEIM`, Modellschlüssel (`GEMINI_API_KEY`, `GROQ_API_KEY`, …), `KI_*`.
