# Nachtschicht 21./22.12.2026

## Aufgaben (nach Nutzen sortiert)
- [x] Verlorene Funktionen (16.–18.12.) zurückholen und veröffentlichen
- [x] Projektdateien speichern unter „Infos bearbeiten“ reparieren (Adresse fehlte)
- [x] Sperre gegen dasselbe Versehen (werkzeug/vor_deploy.py)
- [x] „Infos bearbeiten“ und neues Firebase gründlich testen (PC und iPhone-Größe)
- [x] Rückgängig beim Bearbeiten
- [x] Countdown an Termin-Einträgen (nur im Bearbeiten-Bereich)
- [x] Vergleich mit ähnlichen Werkzeugen, 5 Ideen gebaut (doku/recherche-hubs.md)

## Protokoll
- 00:00–01:15: Live fehlte alles vom Zweig te26o1 (nie auf main). te26o1, eks1n9 (Infos bearbeiten), avo51l (ablage_ordnen), 73rnza (Video-Ausweichmodell) zusammengeführt, alle Tests und Vorschau grün, Deploy 6b29af874c995bed46eed390 (vorher 6b293eaa278a2d845feef527). Knopf „Daten übernehmen“ entfernt: er hätte auf einem neuen Gerät die neuen Daten mit den alten überschrieben.
- 01:15–01:45: „Infos bearbeiten“ mit Schein-Firestore an PC und iPhone-Größe getestet. Behoben: lange Infos wurden beim Speichern still auf 200 Zeichen gekürzt; geleertes Projekt/Ergebnis eines Auftrags blieb stehen; Speichern einer Projektdatei konnte neuere Änderungen überschreiben; Eingaben gingen beim Neuzeichnen verloren; am iPhone verdeckte der Bereich den Schließen-Knopf. Neu: Rückgängig (Knopf und Strg+Z), Countdown bei Fristen.
- 01:45–02:30: Gedächtnis mit Verlauf (vorher fiel bei mehr als 12 Fakten der älteste still weg), Widerspruchs-Hinweis, repo_lesen gliederung, repo_suchen kontext, Rückfrage-Hinweis, Protokollsuche; angefangene Eingaben in der Konsole bleiben beim Neuzeichnen.
- 02:30–03:00: Zugriff ohne Anmeldung geprüft (Firestore und /api/*: alles 401/403). tagesstart rechnet mit deutschem Datum. werkzeug/vorbereiten.sh als ein Befehl zum Veröffentlichen.
