# Nachtschicht 21./22.12.2026

## Aufgaben (nach Nutzen sortiert)
- [x] Verlorene Funktionen (16.–18.12.) zurückholen und veröffentlichen
- [x] Projektdateien speichern unter „Infos bearbeiten“ reparieren (Adresse fehlte)
- [x] Sperre gegen dasselbe Versehen (werkzeug/vor_deploy.py)
- [x] „Infos bearbeiten“ und neues Firebase gründlich testen (PC und iPhone-Größe)
- [x] Rückgängig beim Bearbeiten
- [x] Countdown an Termin-Einträgen (nur im Bearbeiten-Bereich)
- [x] Vergleich mit ähnlichen Werkzeugen, 5 Ideen gebaut (doku/recherche-hubs.md)

## Protokoll (Runde 1 und 2: 21.12., 23:57 bis 22.12., 00:20 Uhr)
- Live fehlte alles vom Zweig te26o1 (nie auf main). te26o1, eks1n9 (Infos bearbeiten), avo51l (ablage_ordnen), 73rnza (Video-Ausweichmodell) zusammengeführt, alle Tests und Vorschau grün, Deploy 6b29af874c995bed46eed390 (vorher 6b293eaa278a2d845feef527). Knopf „Daten übernehmen“ entfernt: er hätte auf einem neuen Gerät die neuen Daten mit den alten überschrieben.
- „Infos bearbeiten“ mit Schein-Firestore an PC und iPhone-Größe getestet. Behoben: lange Infos wurden beim Speichern still auf 200 Zeichen gekürzt; geleertes Projekt/Ergebnis eines Auftrags blieb stehen; Speichern einer Projektdatei konnte neuere Änderungen überschreiben; Eingaben gingen beim Neuzeichnen verloren; am iPhone verdeckte der Bereich den Schließen-Knopf. Neu: Rückgängig (Knopf und Strg+Z), Countdown bei Fristen.
- Gedächtnis mit Verlauf (vorher fiel bei mehr als 12 Fakten der älteste still weg), Widerspruchs-Hinweis, repo_lesen gliederung, repo_suchen kontext, Rückfrage-Hinweis, Protokollsuche; angefangene Eingaben in der Konsole bleiben beim Neuzeichnen.
- Zugriff ohne Anmeldung geprüft (Firestore und /api/*: alles 401/403). tagesstart rechnet mit deutschem Datum. werkzeug/vorbereiten.sh als ein Befehl zum Veröffentlichen.
- Runde 3 (ab 01:00 Uhr): Gleichzeitiges Merken mehrerer Sitzungen konnte Einträge verlieren; jetzt prüft Firestore den Stand und es wird wiederholt.
- Runde 4 (ab 02:00 Uhr): Änderungen aus der Konsole überschreiben nicht mehr das ganze Gedächtnis, nur die eigene Änderung (Firestore-Transaktion).
- Ab 05:10 Uhr: Morgenbriefing um 5 Uhr geprüft (da, richtiges Datum). LIESMICH.md neu (war veraltet). Überholten Gedächtnis-Eintrag zum main-Stand abgelöst. Skill-Vorschlag ki-zentrale-nutzen (gliederung, kontext, ersetzt).
- Gedächtnis bearbeiten: neuer Filter „Neu (7 Tage)“, um zu sehen, was die KIs zuletzt gemerkt haben.
- Bearbeiten im Gedächtnisnetz (mittlere Spalte) im Browser getestet (PC und Handy), keine Fehler.
- `/konsole?auftrag=…` füllt das Auftragsfeld (für iPhone-Kurzbefehl und Teilen-Menü), sendet nie von selbst.
- `lagebericht` zeigt den Live-Stand der KI-Zentrale und warnt, wenn er nicht auf main ist (so ging am 21.12. Arbeit verloren). Lesefehler in „Infos bearbeiten“ werden angezeigt. Uni-Mail, Lernkarten, Video-Lernzettel zählen im Protokoll als Studium.
- iPhone: Hinweise ohne Maus und Tastatur (Suchfeld, Gedächtnisnetz).
- 07:50 Uhr: Abschlussprüfung. Live = Commit 6c57a3a, Endpunkte und tagesstart in Ordnung. Ende der Nachtschicht.
