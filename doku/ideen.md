# Ideen für die KI-Zentrale (Nacht 16.12.2026)

Umgesetzt: Fristen-Wächter, wiederkehrende Aufträge, Gedächtnis-Wartung (Meldung), Rückfrage-Antwort auf der Karte, lange Antworten mit Tipp, Auftragsformular + Brett, sofortiges Abholen, Vorarbeit für Claude/Codex, Morgenbriefing, Webseiten im Auftrag lesen, auftrag_neu, kürzere MCP-Anweisung.

Offen, nach Nutzen sortiert:
1. Claude-Abholer als geplante Sitzung (Claude-Code-Routine, z. B. morgens): liest nur auftraege_lesen, arbeitet offene Claude-Aufträge ab. Kostet bei jedem Lauf Kontingent, darum nur 1-2 mal täglich.
2. Fristen-Wächter: Arbeiter legt 3 Tage vor einem termin-Knoten einen Auftrag „Frist vorbereiten“ an (Vorarbeit liefert Unterlagen-Treffer).
3. Gedächtnis-Wartung: wöchentlich Doppelte und lose Knoten melden (nur melden, nie selbst löschen).
4. Dauerauftrag (wiederkehrend, z. B. „jeden Montag Mails zusammenfassen“) als Feld rhythmus am Auftrag.
5. Antwortstil je Modell merken: welches kostenlose Modell bei welcher Aufgabe die besten Gegenproben bestand (Protokoll auswerten).
6. Sprachbefehl/Kurzbefehl am iPhone: Auftrag per Teilen-Menü an /konsole senden (PWA-Share-Target).
7. Embeddings-Suche im Gedächtnis (kostenlos über Gemini-Embeddings), statt reiner Stichwortsuche.
8. Codex am PC anbinden: `codex mcp add ki-zentrale --url https://fabians-ki-zentrale.netlify.app/mcp`, dann `codex mcp login ki-zentrale`.
9. MCP-Antworten messen: Länge je Werkzeug im Protokoll (Feld n) auswerten und die längsten kürzen.

## Nachtrag 17.12.2026 (live gesehen)
- Der Arbeiter lief nach dem ersten Deploy wirklich: Morgenbriefing und Frist-Auftrag „Sb1 Abgabe 4“ wurden angelegt und von Gemini mit Gedächtnis-Kontext beantwortet (über auftraege_lesen aus der Cloud-Sitzung gesehen).
- Offen: Wochenplan als Vorlage und montags automatisch (umgesetzt), Konsolen-Block dafür bewusst nicht (Leitlinie: keine Studieninhalte in der Konsole).
- Ideen: Rückfrage-Knopf „Vorschlag übernehmen“ bei Gemini-Antworten; Auftrag „Mails zusammenfassen“ täglich per Rhythmus; Hilfe-Seite mit Beispielaufträgen.

- 17.12.: Embedding-Suche (semantisch) statt Wortstamm; Claude-Abholer erst, wenn Kontingent es erlaubt; Statistik je Woche speichern statt nur 300 Protokolleinträge.
