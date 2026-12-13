# Verbesserungen für den Skill „ki-zentrale-nutzen“ (Vorschlag, 13.12.2026)

Der Skill liegt in Fabians Konto, nicht im Repo. Diese Ergänzungen als Text, zum Einfügen oder per Skill-Vorschlag speichern.

## Neuer Abschnitt „0b. Sitzungsstart in einem Aufruf“
- Zu Beginn einer Sitzung `tagesstart` (optional `projekt`): Fristen mit Countdown, offene Punkte, offene Konsolen-Aufträge. Danach `gedaechtnis_suchen` zum Thema, dann erst Dateien.

## Ergänzung zu „1. Erst suchen, dann lesen“
- Lange Datei oder Unterlage, von der nur eine Antwort gebraucht wird: `repo_lesen`, `unterlagen_lesen` oder `ablage_lesen` mit `frage` aufrufen. Ein kostenloses Modell liest, Claude bekommt nur die Antwort mit Zeilennummern. Mehrere Dateien: `repo_lesen` mit `pfade` (bis 8) und einer gemeinsamen `frage`.
- Wichtige Stellen aus der Antwort danach gezielt mit `von`/`bis` nachlesen, bevor etwas geändert wird. Die Antwort ist ungeprüft.
- Ohne `frage` nur lesen, wenn der genaue Wortlaut gebraucht wird (Änderung, Zitat).

## Ergänzung zu „3. Immer gegenlesen“
- `ki_frage` mit `pruefen: true` macht die Gegenprobe durch ein Modell aus anderer Familie in einem Aufruf (billiger als `ki_rat` mit mehreren Antworten). Für Abgaben und Code bleibt es dabei: Claude liest selbst gegen.

## Neuer Abschnitt „6. Sitzung so führen, dass der Cache hält“ (Quellen: Claude-Code-Doku „Manage costs“ und „Prompt caching“)
- Modell und Aufwandsstufe (`/effort`) am Anfang wählen und mitten in einer Aufgabe nicht wechseln: Jedes Modell hat einen eigenen Cache, ein Wechsel liest den ganzen Verlauf ohne Cache neu.
- Mit `/clear` neu anfangen, wenn die Aufgabe wechselt. Zum Sitzungsende lieber `/rename` und später `/resume`.
- `/compact` an natürlichen Pausen, nicht mitten in der Arbeit; nach längerer Pause ist es am teuersten (Cache abgelaufen). Verlauf, der in die Irre ging: `/rewind` statt weiterarbeiten.
- Keine MCP-Server oder Plugins mitten in der Sitzung hinzufügen oder entfernen (Werkzeugliste ändert sich, Cache fällt). Die KI-Zentrale braucht nur Namen und kurze Hinweise im Kontext, die Beschreibungen laden erst bei Gebrauch.
- Ausführliche Nebenarbeiten (Tests, Logs, Dokumentation lesen) an Unteragenten mit kleinem Modell geben; die Ausgabe bleibt dort, zurück kommt nur eine Zusammenfassung. Unteragenten kosten selbst Nutzung, also nur bei viel Ausgabe.
- Routine mit Sonnet und niedrigerer Stufe, Opus für schwere Planung. Lange Pausen (> 5 Minuten bzw. 1 Stunde im Abo) leeren den Cache; danach ist die erste Nachricht teurer.
- CLAUDE.md kurz halten (unter 200 Zeilen), Spezialanleitungen in Skills, die erst bei Gebrauch laden.
