# Recherche: öffentliche KI-Hubs, MCP-Gateways und Agenten-Leitstellen (16.12.2026)

Quellen: GitHub-Seiten und Übersichten (abgerufen am 16.12.2026, teils gespeicherte Kopien). Bewertet für Fabians Lage: kostenlos, Netlify Free, ein Nutzer, wenig Kontingent.

| Projekt | Was es tut | Für uns |
|---|---|---|
| MetaMCP (metatool-ai/metamcp) | Bündelt viele MCP-Server hinter einem Endpunkt, Namensräume, Werkzeuge einzeln an/aus, Filter „inaktive Werkzeuge ausblenden“ | Idee: kleinere Werkzeugliste je Einsatz (offen, siehe unten). Code zu schwer (Docker, Postgres). |
| MCPJungle (mcpjungle/MCPJungle) | Gateway mit Werkzeuggruppen, je Gruppe eigener Endpunkt, Zugriffstokens, Metriken | Werkzeuggruppen = beste Idee für weniger Tokens. Bei uns nur mit zweitem Connector sinnvoll. |
| Mission Control (builderz-labs) | Aufgabenbrett mit Prüfstufen, Kosten-/Tokenansicht, wiederkehrende Vorlagen, Wochenkalender, Webhooks | Umgesetzt: wiederkehrende Aufträge, Brett. Offen: Kalenderansicht der Fristen (Konsole soll Leitstelle bleiben, daher nein). |
| Okto Nexus | MCP-Hub, Agenten übergeben Aufgaben, „wer zuerst übernimmt, gewinnt“ | Umgesetzt: auftrag_melden lehnt doppelte Übernahme ab (3 Stunden). |
| workkit | Verwalter-Agent, Aufgabenliste als Warteschlange, Prüf-Agent vor „erledigt“ | Teilweise: „erledigt ohne Beleg“ wird gekennzeichnet; automatische Gegenprobe über ki_frage (pruefen) möglich. |
| AgenticOS | Zeitpläne, Budgets, Freigaben, Prüfprotokoll jedes Laufs | Umgesetzt: Protokoll gab es; neu Wächter mit Aus-Schaltern, Begrenzung je Lauf. |
| Agent Swarm / Scion / Crewly / OpenRig / Crewplane | Teams aus mehreren Agenten, gemeinsame Worktrees, YAML-Teams, wiederaufnehmbare Abläufe | Zu groß und braucht Server/Docker. Nur die Muster übernommen (Warteschlange, Übergabepaket, Beleg). |
| Hindsight / Mem0 / Supermemory / Graphiti / Basic Memory / Referenz-Graph-Server | Gedächtnis per Vektor, Graph oder Markdown; teils mit Token-Budget je Abruf | Unser Netz ist bereits ein Graph mit sanftem Vergessen. Übernommen: kleine Abrufmenge standardmäßig (anzahl 5 im Arbeiter). Vektoren brauchen Speicherplatz (1-MB-Grenze je Firestore-Dokument), darum nicht gebaut. |
| mcp-compressor (Atlassian) / Tool-Search | Werkzeugbeschreibungen komprimieren oder erst bei Bedarf laden (bis 90 % weniger) | Claude Code lädt Werkzeuge ohnehin verzögert. Unsere Liste ist ca. 8.000 Tokens; Kürzen der Parameterbeschreibungen brächte nur 4 %. Wirksamer: weniger Werkzeuge pro Sitzung (Gruppen). |
| OwnPilot, Open Brain, „Second Brain“-MCPs | Persönlicher Hub mit Gedächtnis und Aufgaben, selbst gehostet | Bestätigen unser Leitbild; nichts Fehlendes entdeckt außer Gruppen und Benachrichtigungen. |

## Aus der Recherche umgesetzt
Vorlagen (MCP prompts), Zwischenspeicher für gleiche Fragen, Handy-Meldung über ntfy (optional), wiederkehrende Aufträge, doppelte Übernahme verhindern, Selbsttest, Aufräumen alter Aufträge (Dokumentgrenze), Auswertung der Antwortlängen in der Konsole.

## Offen
- Werkzeuggruppen: umgesetzt als zweiter Connector `/mcp/klein` (15 Kernwerkzeuge, 60 % kleinere Liste). Von Tests abgedeckt (Liste, 401-Hinweis, Metadaten), aber noch nie mit echtem Claude verbunden: bei Problemen einfach den Connector entfernen, `/mcp` ist unberührt.
- Wiederaufnehmbare Abläufe (Crewplane): lange Aufträge in Schritte teilen, Stand im Auftrag (Feld u) speichern.

## Runde 22.12.2026 (Nachtschicht)
Gelesen (teils gespeicherte Kopien, Anbieterangaben, nicht nachgeprüft): [Vergleich Gedächtnis-Server (getunblocked)](https://getunblocked.com/blog/memory-mcp-servers-compared/), [13 Gedächtnis-Server (mnemoverse)](https://mnemoverse.com/docs/library/memory-mcp-servers-compared), [claude-command-center](https://github.com/amirfish1/claude-command-center), [Kontext sparen bei MCP (mcp.directory)](https://mcp.directory/blog/mcp-context-bloat-fix-2026-tool-search-code-mode-progressive-disclosure). Keine Texte, Bilder oder Designs übernommen.

| Was andere besser können | Nutzen | Aufwand | Entschieden |
|---|---|---|---|
| Fakten haben eine Gültigkeit, Überholtes bleibt nachlesbar (Zep/Graphiti) | hoch | klein | gebaut: „früher“, `ersetzt` |
| Widersprüche erkennen (Supermemory) | hoch | klein | gebaut: Hinweis bei gleichen Wörtern mit anderen Zahlen |
| Nur das Nötige an Ergebnis zurückgeben (Code Mode) | hoch | klein | gebaut: `gliederung`, `kontext` |
| Nur echte Entscheidungen erreichen den Menschen (Decision Inbox) | mittel | klein | gebaut: „Rückfrage wartet auf dich“ |
| Verlauf durchsuchen (claude-command-center) | mittel | klein | gebaut: Suche im Protokoll |
| Suche mit Vektoren plus Stichwort (agentmemory) | mittel | mittel | offen: braucht Speicher für Vektoren |
| Code-Ausführung statt vieler Werkzeuge | mittel | groß, Sicherheitsrisiko | nein |
