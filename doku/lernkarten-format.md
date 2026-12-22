# Lernkarten-Format (Werkzeug `lernkarten`, 17.12.2026)
Ausgabe als JSON: `{titel, fach, erstellt, quelle, ungeprueft: true, karten: [{f, a, q}]}`.
- `f` Frage, `a` Antwort, `q` Quelle (Datei, Folie), alles Text.
- Gespeichert unter `Studium/Claude/Lernkarten (inoffiziell)/<thema>.json` (nur mit `speichern: true`).
- Immer als ungeprüft markiert: Claude prüft gegen die Folien, bevor Fabian lernt.
- Der Klausurtrainer hat ein eigenes Mehrfachwahl-Format (src/inhalt/<modul>/vNN.py); dort wird nichts geändert. Eine spätere Umwandlung wäre ein eigener Auftrag.
