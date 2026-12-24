# Bessere Ergebnisse mit Claude (Recherche 24.12.2026)

## Was am meisten bringt
1. **Eine Prüfung mitgeben, die Ja oder Nein sagt** (Test, Skript, Bildschirmfoto). Sonst hört Claude auf, sobald es fertig *aussieht*.
2. **Beleg verlangen:** Ausgabe oder Bild statt „geht jetzt“.
3. **Sagen, was Claude nicht wissen kann:** Ziel, „fertig ist, wenn …“, Vorlieben, Beispiel oder Screenshot. „Sei ehrgeizig“ hilft, wenn mehr als das Kleinste gewünscht ist.
4. **CLAUDE.md kurz:** nur Prüfbefehl, Fallen, Entscheidungen. Kein GROSSSCHREIBEN, keine Architektur-Beschreibung.
5. **Nachdenktiefe** über die Aufwand-Stufe regeln, nicht über „denk gründlich“.
6. **Zweiter Blick ohne Vorwissen** (`/code-review`) bei großen Änderungen.
7. **Großes erst klären** (Claude stellt Fragen, schreibt Plan), dann in neuem Thread bauen.

Quellen: https://code.claude.com/docs/en/best-practices ·
https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices ·
https://claude.com/resources/articles/building-verification-loops-in-claude-code-with-skills

## Ablauf für App-Aufträge (Fabians Weg)
Recherchieren → auswählen → umsetzen → prüfen → merken (nur, was die nächste Sitzung sonst neu herausfinden müsste).

## Prüfen mit werkzeug/app_pruefen.mjs
`node werkzeug/app_pruefen.mjs <Adresse oder Ordner> --klick "text=Fortschritt"` prüft 360, 390 (hell und dunkel), 820 und 1280 px:
Skriptfehler, fehlende Dateien, seitliches Schieben, Tippflächen unter 24 px (WCAG 2.2), Eingabefelder unter 16 px,
schwere Barrierefreiheits-Fehler (axe-core) und baut ein Übersichtsbild. Aus anderen Repos:
`curl -sO https://raw.githubusercontent.com/fabianch24/ki-zentrale/main/werkzeug/app_pruefen.mjs`, dazu `npm i axe-core`.

Grenzen: Chromium, kein echtes iPhone (Safari-Eigenheiten, Tastatur, Home-Bildschirm bleiben Handtest);
angemeldete Bereiche werden ohne Anmeldung nicht gesehen.
