---
name: produkt-chef
description: Nutzen, wenn eine App ohne genauen Auftrag besser werden soll, „alles erledigt“ ist, oder vor einer Store-Veröffentlichung. Die App wie ein neuer Nutzer prüfen, Wichtigstes selbst bauen.
kurz: Prüft eine App wie ein neuer Nutzer und verbessert sie. Startet ohne genauen Auftrag oder vor dem Store.
---
# Produkt-Chef: die nächste Verbesserung selbst finden

Ziel ist eine App, die Fremde nutzen und behalten. „Funktioniert“ reicht nicht.

## 1. Als neuer Nutzer durchspielen (Handybreite, leerer Speicher)
Mit Playwright die 3 wichtigsten Wege wirklich klicken und je Schritt ein Bild ansehen. Notiere:
- Erster Start: Ist in 10 Sekunden klar, wozu die App da ist und was man zuerst tippt?
- Zählen: Wie viele Tipps bis zum Ziel? Was kann weg?
- Verwirrend: Fachwörter, zwei Wege zum selben, Knöpfe ohne sichtbare Wirkung.
- Zu viel: mehr als eine Hauptsache pro Bildschirm, lange Listen, Erklärtexte.
- Fehlt: leere Zustände, Rückgängig, Rückmeldung, Daten sichern und wiederfinden, offline.
- Kaputt: falsche Eingaben, Neuladen mittendrin, Zurück-Taste, dunkel, 360 px, lange Namen.

## 2. Vergleichen
2 bis 3 erfolgreiche Apps derselben Art suchen (Store-Seite, Bewertungen mit 1 bis 3 Sternen). Was loben Nutzer, was fehlt ihnen?

## 3. Wählen
Liste nach Nutzen durch Aufwand. Erst Kaputtes, dann Verwirrendes, dann Weglassen, zuletzt Neues. Eine Sache ganz fertig machen, dann die nächste.

## 4. Bauen und belegen
Vorher-Bild und Nachher-Bild. Tests und `werkzeug/app_pruefen.mjs` aus fabianch24/ki-zentrale. Neue Fehler, die gefunden wurden, als Test festhalten.

## 5. Zweiter Blick
Bei großen Änderungen `/code-review`. Offene Ideen in UEBERGABE.md unter „Offen“, damit die nächste Sitzung nicht neu suchen muss.

Grenzen: Kosten, Daten löschen, Anmeldung und Sicherheit bleiben Fabians Entscheidung.
