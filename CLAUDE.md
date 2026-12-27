# Hinweise für Claude (KI-Zentrale)

Immer auf Deutsch antworten, kurz und einfach. Zuerst [UEBERGABE.md](UEBERGABE.md) lesen (Stand, Leitbild, Veröffentlichen, Regeln, Tokens sparen), Aufbau in [LIESMICH.md](LIESMICH.md). Danach nur, was die Aufgabe braucht:
- kern/kern.mjs (110 KB) und netlify/functions/mcp/anschluss.mjs (95 KB) nie ganz lesen: `grep -n`, dann Ausschnitte mit `sed -n`.
- Nie lesen: kern/material.mjs, kern/projekt.mjs (gebaut, mehrere MB), website/, firebase/ (SDK).
- Gedächtnisnetz (Connector KI-Zentrale): vor größeren Aufgaben `gedaechtnis_suchen`, am Ende Entscheidungen, Regeln, Fallen und Offenes mit `gedaechtnis_merken` (p = Projekt), ohne dass Fabian es sagt. Erledigtes entfernen.
- Tests: `node tests/anschluss_test.mjs 2>&1 | tail -20`.
- Diese Zentrale ist das Sparwerkzeug für alle Projekte: Was Claude-Sitzungen wiederholt viele Tokens kostet, gehört als Werkzeug hierher.
- Aussehen der Konsole: nur die festen Werte oben in konsole/stil.css benutzen (hell; Farbe nur für die drei Abteilungen und „Du bist dran“; Rundung, Schrift 13/15/17/28). Pro Ansicht wenig zeigen, Seltenes ins ⋯-Menü (konsole-ui.js).
- KI-Team (Mitarbeiter, Anweisungen, Zuteilung): eine Quelle kern/team.mjs für Server und Konsole, Gesichter in konsole/gesicht.js. Nur zeigen, was wirklich passiert. Plan und Regeln: [doku/ki-team.md](doku/ki-team.md).
- Oberfläche geändert? Vor „fertig“ prüfen: `node werkzeug/app_pruefen.mjs <Adresse oder Ordner> [--klick "text=…"]`, das Übersichtsbild ansehen, Fehler beheben und im Bericht sagen, was geprüft wurde. Arbeitsweise dazu: [doku/bessere-ergebnisse.md](doku/bessere-ergebnisse.md).
