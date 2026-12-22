# Skill „ki-zentrale-nutzen“: Änderungen für die Nachtsitzung 16.12.2026

Als Änderungen (old_string → new_string) am bestehenden SKILL.md, passend für `propose_skills` mit `edits`. Stand der Vorlage: Fassung vom 16.12.2026 (Abschnitte 0 bis 5).

## 1. Abschnitt 0, Zeile „Zu Beginn einer größeren Sitzung …“ ersetzen
old: `- Zu Beginn einer größeren Sitzung ein Aufruf `tagesstart` (optional `projekt`): Fristen mit Countdown, offene Punkte, offene Konsolen-Aufträge. Danach `gedaechtnis_suchen` zum Thema.`
new:
```
- Zu Beginn einer größeren Sitzung ein Aufruf `tagesstart` (optional `projekt`): Fristen mit Countdown, offene Punkte, offene Konsolen-Aufträge samt Vorarbeit, neue Uni-Mails. Danach `gedaechtnis_suchen` zum Thema. Der Server legt täglich einen erledigten Auftrag „Morgenbriefing“ an (auftraege_lesen mit alle: true): wenn er von heute ist, genügt er statt tagesstart.
```

## 2. Neuer Abschnitt nach „1b“ (vor „2. Massenarbeit abgeben“)
```
## 1c. Aufträge aus der Konsole
- Fabian schreibt Aufträge unter /konsole (Standard „automatisch“). Kostenlose Textaufträge beantwortet der Server selbst (Gemini); Code, Repo und Veröffentlichen bleiben offen für Claude oder Codex.
- `auftraege_lesen` (oder tagesstart) zeigt offene Aufträge mit „Vorarbeit“ (Treffer aus Gedächtnis und Doku, ungeprüft): zuerst die lesen, nicht neu suchen.
- Ablauf: `auftrag_melden` mit stand arbeit (lehnt ab, wenn eine andere KI den Auftrag in den letzten 3 Stunden übernommen hat), am Ende stand erledigt mit kurzem ergebnis UND beleg (Commit-Link, Testergebnis). Rückfrage an Fabian: stand frage, er antwortet auf der Karte.
- `auftrag_neu` legt Folgearbeit an (an: auto|claude|codex|gemini, optional projekt, rhythmus taeglich|woechentlich). Massenarbeit besser als Auftrag an gemini ablegen, als sie selbst zu lesen.
```

## 3. Abschnitt 2 ergänzen (nach „Für wichtige Urteile `ki_rat` …“)
```
- Gleiche Fragen an `ki_frage`, `web_lesen` und `doku_suchen` kommen 6 Stunden lang aus dem Zwischenspeicher (Hinweis steht in der Antwort); `frisch: true` holt neu.
```

## 4. Abschnitt 5 ergänzen
```
- Vorlagen: Der Connector bietet Schrägstrich-Befehle (MCP-Vorlagen): tagesstart, abgabe, code_aendern, lernzettel, massenarbeit.
- Zweiter Connector `/mcp/klein` zeigt nur 15 Kernwerkzeuge (ca. 60 % kleinere Werkzeugliste); sinnvoll, wenn die große Liste nicht verzögert geladen wird. Aufrufbar bleibt alles.
- Das Gedächtnis findet jetzt auch Synonyme (Klausur ↔ Prüfung), Wortstämme und Umlaute und gewichtet Neueres höher; lange Knoten verdichtet der Server montags automatisch (alte Fakten im Feld fv gesichert). Trotzdem kurze, eindeutige Fakten merken.
- Antworten über 15.000 Zeichen tragen einen Tipp: nächstes Mal mit `frage` lesen lassen.
- Bei Verdacht auf Fehler: Konsole › Selbsttest (prüft alle lesenden Werkzeuge) statt einzeln aufzurufen.
```
