# KI-Zentrale

Fabians Connector für Claude, Codex und Gemini (MCP-Server mit OAuth): Unterlagen und Drive-Wissen durchsuchen, gemeinsames
Gedächtnis, kostenlose Modelle für Massenarbeit, Aufträge, Uni-Mail (nur lesen), Dokumente\Claude lesen und ordnen, Repos
lesen und ändern (`repo`: klausurtrainer, kraftbuch, ki-zentrale, volleyball). Ziel: weniger Aufrufe und Tokens.

Adressen: `/mcp` (alle Werkzeuge), `/mcp/klein` (Kernwerkzeuge), `/konsole` (Leitstelle im Browser), `/konsole/hilfe`.

## Aufbau

- `netlify/functions/mcp/anschluss.mjs`: Werkzeuge, OAuth, Konsolenseite, Server-Arbeiter. Nie ganz lesen (`grep -n`, Ausschnitte).
- `netlify/functions/mcp/mcp.mjs`: welche Adressen an der Funktion hängen (neue Adresse hier eintragen, `tests/routen_test.mjs` prüft das).
- `netlify/functions/mcp/instanz.mjs`, `anleitungen.mjs`, `unimail.mjs`: Instanz, Skills/Dateien/Doku, Uni-Mail.
- `netlify/functions/mcp/skills-mcp.mjs`: eigene Skills (`.claude/skills/`, beim Bauen nach `kern/skills.mjs`) direkt über den Connector (MCP-Revision 2026-07-28); Claude lädt den passenden selbst.
- `netlify/functions/gemini-arbeiter/` (alle 5 Min.: kostenlose Aufträge, Morgenbriefing um 5 Uhr, Montags-Wartung), `abholen-wache/`.
- `kern/`: Modelle, Suche, Regeln (Kopie aus `klausurtrainer/netlify/functions/ki`, Änderungen gehen nicht automatisch hinüber).
  `kern/material.mjs` und `projekt.mjs` entstehen beim Bauen, nicht im Git.
- `konsole/seite.js` (Konsole: Start als „Kommandobrücke“, Unterseiten Aufträge, Gedächtnis, Aktivität), `konsole-ui.js` (Drei-Punkte-Menü, langes Drücken/Rechtsklick, Blätter), `edit.js` (Gedächtnis- und Aufträge bearbeiten, Rückgängig, Fristen), `doku.js` (Dokumente: Repo-.md und Drive-Claude-Ordner), `netz.js` (Gedächtnisnetz), `stil.css` + `schrift/` (Aussehen).
- Anmeldung und Daten: eigenes Firebase-Projekt `ki-zentrale-e6dc0`, Daten unter `nutzer/<uid>/daten/`.

## Bauen, prüfen, veröffentlichen

```
git clone https://github.com/fabianch24/klausurtrainer ../klausurtrainer   # Wissen; kraftbuch daneben für die Doku-Suche
npm ci
bash werkzeug/vorbereiten.sh          # bauen, alle Tests, Live-Stand prüfen, Ordner /tmp/deploy füllen
NODE_PATH=$(npm root -g) node tests/konsole_vorschau.mjs   # Konsole im Browser mit Scheindaten (PC und Handy)
```

Danach Netlify deploy-site (Seite `fabians-ki-zentrale`, Site-ID in UEBERGABE.md). Neue Vorlesungen und Drive-Wissen aus dem
Klausurtrainer kommen erst mit dem nächsten Veröffentlichen an.

Umgebungsvariablen der Seite: `GITHUB_TOKEN`, `KI_ANSCHLUSS_GEHEIM`, `KI_NUTZER` (E-Mail), Modellschlüssel (`GEMINI_API_KEY`,
`GROQ_API_KEY`, …), `UNI_MAIL_*`, `KI_*`. Schalter: `GEMINI_ARBEITER=aus`, `MORGENBRIEFING=aus`, `WAECHTER=aus`, `ABHOLEN_WACHE=aus`.
