# Bewertung: KIs verbinden und Claude-Nutzung sparen (13.12.2026, Nachtsitzung)

**Überholt seit 28.12.2026:** Einen Server braucht es nicht, Claude startet über eine offizielle Startadresse (doku/ki-team.md, Punkt 18).

## 1. Lohnt sich ein Verbund aus Claude, Codex und Gemini?
Ehrlich: eher nicht als Dauerbetrieb. Gründe:
- Der größte Nutzen ist schon da: gemeinsames Gedächtnis, Repo-Zugriff, Unterlagen und kostenlose Modelle über einen Connector. Das braucht keine Warteschlange.
- Ein Server-Arbeiter mit angemeldetem Claude oder Codex (Abo) liegt in einer Grauzone: Anthropic hat Abo-Anmeldungen in Fremdwerkzeugen verboten (Februar 2026) und wollte Agent-Nutzung (Agent SDK) ab 15.6.2026 auf ein getrenntes, gedeckeltes Guthaben zu API-Preisen legen; das ist ausgesetzt („nichts geändert“), aber nicht vom Tisch. Ein Dauerbetrieb könnte also plötzlich Geld kosten oder gesperrt werden.
- Mehr Fremdteilnehmer heißt mehr Abstimmung (Übergaben, Doppelarbeit), die wieder Tokens kostet. Studien und Erfahrungsberichte zeigen: mehrere Agenten verbrauchen schnell ein Vielfaches an Tokens.
- Kosten: gemieteter Server 5,50–8,50 EUR im Monat für etwas, das Fabian kaum braucht.
Empfehlung: Verbund (server/, Seite /verbund) nicht weiterbauen und nichts mieten. Codex nur bei Bedarf per `codex mcp add` anschließen, dann nutzt es dasselbe Gedächtnis. Gemini-Arbeiter auf Netlify bleibt (kostenlos, harmlos).

## 2. Was Claude-Nutzung wirklich frisst (Quellen: Claude-Code-Doku „Manage costs“, Anthropic „Writing tools for agents“)
- Lange Gespräche (jede Anfrage sendet den ganzen Verlauf), Cache-Fehlgriffe nach Pausen, große Dateien, Unteragenten, hoher Denkaufwand (/effort), Opus statt Sonnet.
- MCP-Werkzeugbeschreibungen sind in Claude Code seit Werkzeugsuche standardmäßig aufgeschoben; nur Namen und die `instructions` des Servers stehen im Kontext. Deshalb: `instructions` kurz halten (jetzt etwa halbiert), Beschreibungen sind weniger kritisch.
- Wirksamster Hebel am Server: Claude muss lange Texte gar nicht lesen. Neu: `frage` bei `repo_lesen` und `unterlagen_lesen` (kostenloses Modell liest, Claude bekommt nur die Antwort mit Zeilennummern), `pruefen: true` bei `ki_frage` (zweites Modell aus anderer Familie macht Gegenprobe).

## 3. Fremde Plugins und Server (Web-Recherche)
- Gedächtnis-Plugins wie claude-mem: funktionieren, kosten aber laut Test etwa 5.200 Tokens zusätzlich je Anfrage; Aufnahme durch zweites Modell ist unsicher; Datenschutz-Voreinstellungen (Telemetrie) prüfen. Die eigene Lösung (Wissensnetz mit Suche, Doppelprüfung, Projekt-Bindung, nur bei Bedarf abgerufen) ist ebenbürtig und verursacht keine Dauerkosten im Kontext. Nicht installieren.
- Allgemein empfohlen und sparsam: Git/GitHub per `gh` statt MCP, Fetch/Web, Code-Index-Suche (z. B. Semble: nur Treffer statt ganzer Dateien; unser `repo_suchen` + `frage` deckt das ab). Viele „Optimierer“-Sammlungen: Warnung der Tests, wenige Server dauerhaft, ungenutzte ausschalten.
- Übernommene Ideen: Antwortgröße steuerbar (Anthropic: concise/detailed; hier `frage`, `voll`), Hinweise bei Kürzung, ein Aufruf statt vieler (`kontext`, `lagebericht`).

## 4. Offen / Ideen
- Sparhebel auf Fabians Seite: /clear zwischen Aufgaben, Sonnet statt Opus für Routine, /effort niedriger, CLAUDE.md unter 200 Zeilen, Details in Skills.
- Spätere Idee: `frage` auch für `ablage_lesen`, Zusammenfassung langer Gedächtnisknoten, sanftes Vergessen.
