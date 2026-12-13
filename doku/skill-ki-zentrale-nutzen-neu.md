# Fertige Ergänzungen für den Skill „ki-zentrale-nutzen“ (13.12.2026)

An den genannten Stellen in den Skill einfügen. (Als Skill-Vorschlag liegt dieselbe Fassung zur Übernahme auf der Karte im Projekt.)

## Nach dem letzten Punkt von „0. Aufwand passend zur Anfrage“
- Zu Beginn einer größeren Sitzung ein Aufruf `tagesstart` (optional `projekt`): Fristen mit Countdown, offene Punkte, offene Konsolen-Aufträge. Danach `gedaechtnis_suchen` zum Thema.

## Nach dem letzten Punkt von „1. Erst suchen, dann lesen“
- Lange Datei oder Unterlage, von der nur eine Antwort gebraucht wird: `repo_lesen`, `unterlagen_lesen` oder `ablage_lesen` mit `frage`. Ein kostenloses Modell liest, du bekommst nur die kurze Antwort mit Zeilennummern. Mehrere Dateien: `repo_lesen` mit `pfade` (bis 8) und einer gemeinsamen `frage`.
- Stellen, die du ändern oder zitieren willst, danach gezielt mit `von`/`bis` (ohne `frage`) selbst nachlesen. Die Antwort ist ungeprüft.

## Ans Ende von „3. Immer gegenlesen“
- `ki_frage` mit `pruefen: true` hängt eine Gegenprobe eines Modells aus anderer Familie an (ein Aufruf, günstiger als `ki_rat`). Abgaben und Code liest trotzdem Claude selbst gegen.

## Ans Ende von „5. Weitere Spartipps“
- Cache beachten: Modell und Aufwandsstufe zu Beginn wählen und mitten in einer Aufgabe nicht wechseln (jedes Modell hat einen eigenen Cache, ein Wechsel liest den ganzen Verlauf neu). `/clear` bei Themenwechsel, `/compact` an natürlichen Pausen, `/rewind` statt in die Irre weiterzuarbeiten. Keine Server oder Plugins mitten in der Sitzung hinzufügen oder entfernen.
- Ausführliche Nebenarbeiten (Tests, Logs, Doku lesen) an einen Unteragenten mit kleinem Modell geben, nur wenn viel Ausgabe entsteht (Unteragenten kosten selbst Nutzung).
- Routine mit Sonnet und niedrigerer Aufwandsstufe, Opus für schwere Planung. Pausen über 5 Minuten (im Abo 1 Stunde) leeren den Cache; die erste Nachricht danach ist teurer.
