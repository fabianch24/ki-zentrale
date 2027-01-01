---
name: besser-werden
description: Nutzen, wenn Claude selbst besser werden soll, ein Video oder Tipp zu Claude ausgewertet werden soll, oder derselbe Fehler zweimal passiert ist.
kurz: Claude lernt dazu. Startet bei Tipps oder Videos zu Claude und wenn ein Fehler zweimal passiert.
---
# Besser werden

## Material holen (spart eigenes Kontingent)
- Videos: `video_ansehen` (YouTube, TikTok-Kurzlink), lange Videos mit `von`/`bis` in Stücken von 5 bis 8 Minuten, `schnell: true`.
- Seiten: `web_lesen` mit `frage`. Fertige Skills: `skill_holen`. Antworten sind ungeprüft, Wichtiges an der offiziellen Doku (code.claude.com/docs) prüfen.

- Ganzer TikTok-Kanal: `video_ansehen` mit `url` = Kanal-Link oder `@name`, wiederholen, bis nichts offen ist (`liste: true` zeigt alle Kurzfassungen). Bei großen Kanälen in Etappen. Das Brauchbare ins Gedächtnis.

## Urteil je Idee
Nicht nur „braucht man nicht“: Was ist der nutzbare Kern? Geht er kostenlos und ohne neue Rechte? Dann an einer echten Aufgabe klein ausprobieren. Ergebnis in einem Satz festhalten.

## Wohin damit
- Gilt immer und in einer Zeile sagbar: Regel (CLAUDE.md oder Projekt-Anweisung).
- Ablauf mit mehreren Schritten: Skill in `ki-zentrale/.claude/skills/<name>/SKILL.md` (unter 60 Zeilen, Beschreibung sagt, wann).
- Wissen: Gedächtnis (`gedaechtnis_merken`).
- Lässt es sich prüfen: Skript oder Test statt Text.
Lieber vorhandenes ändern als Neues daneben. Was nie geholfen hat, streichen. Das Repo ist öffentlich: nichts Privates.

## Nach Fehlern
Frage: Welche Prüfung hätte ihn gefunden? Die bauen oder als Regel eintragen.
