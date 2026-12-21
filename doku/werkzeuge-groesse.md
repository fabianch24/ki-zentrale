# Größe der Werkzeugliste (tools/list), 16.12.2026

| Stand | Werkzeuge | Größe JSON | ca. Tokens |
|---|---|---|---|
| Vorher (Commit 761f2f9) | 37 | 31.625 Byte | ca. 9.000 |
| Nachher (alles) | 38 | 28.166 Byte | ca. 8.000 |
| Connector /mcp/klein | 15 | ca. 12.900 Byte | ca. 3.700 |

Gekürzt: Beschreibungen von video_ansehen, repo_aendern, ablage_aendern, ki_frage, skill_holen, bild_ansehen, video_lernzettel, unterlagen_suchen/_lesen, ablage_lesen, auftraege_lesen, meldungen_lesen, unimail_suchen/_fristen, datei_lesen; gemeinsame Felder repo, zweig, fach und die Videoparameter. Neu dazugekommen: auftrag_neu (+0,8 KB). Tokens grob als Byte / 3,5 geschätzt.
Antworten: repo_lesen kürzt ab 30.000 statt 60.000 Zeichen, lange Antworten tragen einen Tipp zu `frage`, Aufträge und Tagesstart zeigen Vorarbeit statt Suchen, Zwischenspeicher für ki_frage/web_lesen/doku_suchen.
