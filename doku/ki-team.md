# KI-Team in der Konsole (27.12.2026)

Ziel: Fabian sieht auf einen Blick, wer woran arbeitet, entscheidet mit einem Klick und bringt den Mitarbeitern etwas bei. Vorbild: TikTok ZGdVk7AmV. Fabian hat die Entscheidungen Claude überlassen („entscheide du wie man es am optimalsten macht“).

## Entscheidungen
1. **Wer arbeitet:** Klara (Tagesplanung), Paul (Uni-Post), Mila (Lernhilfe), Jonas (Recherche), Emil (Ideen und Texte) sind Rollen für die kostenlosen Modelle im Arbeiter (alle 5 Minuten, auch bei ausgeschaltetem PC). Claude und Codex sind als Roboter gezeichnet, laufen über Fabians Abos. Claude startet seit 28.12.2026 von selbst, wenn Fabian einen Auftrag schickt (Punkt 18), Codex nur durch ihn.
2. **Wenige statt viele:** nur Rollen mit Arbeit, die wirklich anfällt.
3. **Nichts geht nach außen:** nur Entwürfe zum Kopieren.
4. **Lernen:** „Nachbessern“, dann „Nur diesmal“ oder „Ab jetzt immer so“. Regeln stehen wörtlich auf der Seite der Person, höchstens 12, jederzeit entfernbar. Claude und Codex bekommen ihre Regeln mit auftraege_lesen.
5. **Ansehen statt abnicken:** Nur selbst gegebene Aufträge kommen zum Ansehen, Automatik und Wiederholtes nicht. Nach 7 Tagen gilt ein Ergebnis als angesehen.
6. **Ehrlich:** Stand und Sprechblasen kommen nur aus den Aufträgen, keine erfundene Beschäftigung.

7. **Übergaben:** Ein Auftrag mit zwei Schritten („Schau dir … an und mach daraus …“) wandert weiter, etwa von Jonas zu Emil. Es bleibt ein Auftrag, `st` merkt sich, wer dran war. Von selbst nur zwischen den fünf kostenlosen, höchstens zweimal, nie zurück. Fabian kann jedes Ergebnis selbst „Weitergeben“, auch an Claude.

8. **Modelle (28.12.2026, an echten Aufträgen verglichen):** Bis dahin antwortete immer das schwächste Modell (Flash-Lite) zuerst. Für Aufträge jetzt Gemini Flash (rund 11 s, klar bessere Ideen und Texte), dann GPT-OSS 120B. Im Gespräch zählt Tempo: Flash-Lite, etwa 1 s. Listen `team` und `chat` in kern/kern.mjs.
9. **Anweisungen:** alle Texte an die Modelle in kern/gespraech.mjs, die Rolle je Person in kern/team.mjs. Muster: Zweck vor Form, konkretes Beispiel statt Verbot, ein klares Bild vom guten Ergebnis.
10. **Tempo:** Nach dem Senden arbeitet der Server bis zu 50 s am Stück (Netlify erlaubt 60), im Takt 25 s (erlaubt 30), bis zu vier Schritte. Übergaben laufen im selben Durchgang, eigene Aufträge kommen vor der Automatik.
11. **Reden:** Gespräch auf der Seite der Person (`/api/gespraech`, Verlauf in daten/gespraeche, höchstens 40 Nachrichten). Endet eine Antwort mit `AUFTRAG:` oder `MERKEN:`, wird daraus ein Knopf. Von selbst wird nichts angelegt.
12. **Einstellen:** Bewerbungsgespräch im Team, danach schreibt ein Modell die Stelle (Rolle, Anweisung, Stichworte), Fabian kann sie vor dem Einstellen ändern. Höchstens zehn Eigene. In daten/team je Kennung: `s` Stelle, `n` Name, `g` Aussehen, `weg` entlassen. `uebernehme()` baut TEAM daraus auf Server und in der Konsole gleich auf.
13. **Wer war es wirklich:** `erledigtVon(x)` zeigt „erledigt von …“, wenn nicht der Empfänger fertig gemeldet hat.
14. **Claude als kostenloser Mitarbeiter geht nicht:** Das Abo ist für Claude Code und eigene Anthropic-Apps gedacht, für eigene Dienste verlangt Anthropic einen API-Schlüssel, der kostet (code.claude.com/docs/en/legal-and-compliance, gelesen 27.12.2026).
15. **Nach unten ziehen aktualisiert** (Fabian, 27.12.2026): Daten vom Server, im ETF-Kurs der Kurs (über das Ereignis `visibilitychange` in kurs.js). Weicht `/stand.json` vom gemerkten Commit ab, lädt die Seite neu; Auftragsfeld, Chat-Text und offene Seite kommen aus sessionStorage „konsole-weiter“ zurück. Steht anderswo ungespeicherter Text (Bewerbungsgespräch, Bearbeiten), lädt sie nicht neu, sondern sagt Bescheid. Am PC im Menü ⋯.
16. **Lücken statt Erfundenem**: Die Gratis-Modelle dachten sich in Einladungen und Absagen Uhrzeit, Ort und Grund aus. Beide Anweisungen verbieten das; im Gespräch antwortet das stärkere Modell, sobald nachgesehen wurde.
17. **Recherche nur aus dem Gefundenen**: Ein Gratis-Modell ersetzte bei der Probe „Node-LTS“ das Suchergebnis durch altes Wissen und erfand Quellen. `netzWissen` gibt den Rahmen vor (Fakten nur von hier); fällt die Suche aus, wird sie einmal wiederholt und danach offen gesagt, dass sie nicht geklappt hat. Reicht die Zeit im Lauf nicht, liegt das Gefundene im Feld `nd`. Test: tests/recherche_test.mjs.
18. **Claude startet von selbst (28.12.2026, Fabian: „Ja, kostenlos einbauen“):** ohne Server und ohne API-Guthaben. Eine geplante Claude-Aufgabe mit Auslöser „API“ hat eine Startadresse ([Doku](https://platform.claude.com/docs/en/api/claude-code/routines-fire), Vorschau, kann sich ändern). Code: netlify/functions/mcp/claude-start.mjs, gerufen im Arbeiter. Regeln: nur Aufträge, die Fabian selbst geschickt hat (kein `wer0`, keine Automatik, höchstens drei Tage alt), höchstens fünf am Tag, hinaus geht nur die Kennung. Vor dem Aufruf wird `cs` gesetzt, weil jeder Aufruf eine neue Sitzung anlegt; bei Zeitüberschreitung deshalb nie wiederholen. Netlify-Variablen: CLAUDE_START_URL, CLAUDE_START_TOKEN (trägt nur Fabian ein, danach neu veröffentlichen), CLAUDE_STARTS_TAG, CLAUDE_START=aus. Codex geht so nicht: keine Startadresse, Abo-Anmeldung auf Servern laut OpenAI nicht für öffentliche Repos. Test: tests/claude_start_test.mjs. Erster echter Lauf am 28.12.2026, 10:01 Uhr: nach 35 Sekunden erledigt (Sonnet, mittlerer Aufwand), rund 520.000 Tokens, davon 456.000 aus dem Zwischenspeicher. Schon eine kleine Frage kostet also den ganzen Start; kleine Fragen besser an die kostenlosen Mitarbeiter.

18. **Seit 28.12.2026 (Fabian):** Neu Victor (Leitung: verteilt höchstens drei Teilaufgaben als `AUFGABE: Name: …`, Teilaufträge haben `vm`, verteilen nicht weiter) und Nia (Animationen als SVG im Feld `svg`, gezeigt nur als Bild, darin läuft kein Skript; kein Video, das gäbe es kostenlos nicht). Klara heißt „Planen und Erinnern“: „Erinnere mich …“ rechnet der Server ohne Modell aus (Felder `ab`, `was`; kommt zur Zeit auf den Start, keine Handy-Meldung). „Idee: …“ landet ohne Modell im Gedächtnis (Typ idee). Modelle je Person über `stil` (stark, schnell, code, team; Listen in kern.mjs ROLLEN). Claude nutzt das Team mit dem Werkzeug `mitarbeiter` (liste, fragen, regel, aendern).
19. **Kostenlose Modelle (geprüft 28.12.2026):** dazugenommen über Cloudflare: Nemotron 3, GLM 4.7 Flash, Gemma 4 (10.000 Neuronen am Tag gemeinsam, Gratis-Tarif kann nichts kosten). OpenRouter ist vorbereitet (nur `:free`, 50 Anfragen am Tag ohne Guthaben) und braucht `OPENROUTER_API_KEY` in Netlify. Nicht genommen: NVIDIA (Testbedingungen, lernt aus Eingaben), Cohere (1.000 im Monat), Cerebras/Mistral/Together/DeepSeek (kein echtes Gratis mehr), GitHub Models (eingestellt).

## Was jede Person vor dem Schreiben nachsieht
Klara: tagesstart. Paul: unimail (nur lesen). Mila: unterlagen_suchen, bei „Karteikarten“ das Werkzeug lernkarten. Jonas (und Eingestellte mit `web`): ohne Link die eingebaute Internetsuche der Modelle, hinaus geht nur die Frage; Links mit web_lesen, TikTok und YouTube mit video_ansehen (dauert ein Video zu lange, holt der nächste Lauf die Antwort). Emil: Gedächtnis und Projekt-Doku.

## Recherche
| Quelle | Übernommen |
|---|---|
| [mannarch/ki-zentrale](https://github.com/mannarch/ki-zentrale) (MIT, fast gleiches Vorhaben mit Claude Code auf eigenem Rechner) | Aufbau Heute, Teams, Brett, Rückfragen. Kein Code übernommen: Jeder Auftrag kostet dort Claude-Nutzung. |
| [Paperclip](https://github.com/paperclipai/paperclip) | Anweisung und Gelerntes je Mitarbeiter sichtbar |
| [Agentbox](https://github.com/savannahfeder/agentbox), [Agent Inbox](https://github.com/langchain-ai/agent-inbox) | Entscheidungen als kurze Karten, Antwort als Knopf, höchstens drei auf dem Start |
| [YouTube: Team of AI Agents](https://www.youtube.com/watch?v=cu2WxUNfbmE) | Klein anfangen, kleine Aufgaben, nicht ständig laufen lassen |
| [TikTok: Pixel Agents](https://www.tiktok.com/@pauberenguer.ai/video/7613433827939192086) | Sprechblase, wenn jemand auf dich wartet |
| [Every](https://every.to/source-code/how-we-run-a-25-person-company-on-four-ai-agents.md), [SaaStr](https://www.saastr.com/what-we-actually-learned-deploying-20-ai-agents-across-our-entire-go-to-market-8-months-in) | Vier gute Agenten reichen, viele kosten täglich Pflege |
| [Studie SAP](https://arxiv.org/html/2606.18716) | Der Mensch behält die Entscheidung, Stand und Quelle sichtbar |

Instagram: nur Profilseiten gefunden, keine Reels auswertbar.

## Fallen
- Recherche prüfen (28.12.): ki_frage mit aufgabe `werkzeug mitarbeiter_fragen {"art":"netz","verlauf":[{"r":"f","x":"…"}]}` zeigt, was die Suche wirklich liefert. Die Gratis-Suchen fallen nach wenigen Aufrufen kurz aus oder es klappt nur eine, dann können falsche „gibt es nicht“ durchkommen. Die zweite Suche läuft mit englischer Anfrage.
- Anweisungen zuerst mit ki_frage (system + aufgabe) am kostenlosen Modell probieren, nicht über echte Aufträge: spart Wartezeit. Kleine Modelle fragen gern unnötig nach Format und Ton, darum bei Links und Übergaben „Stell keine Rückfragen“.
- Zuteilung: „Test“ allein ist eine Prüfung im Studium, nur „teste die …“ geht an Claude; Webadressen vor der Prüfung entfernen. Neue Fälle in tests/team_test.mjs ergänzen.
- `an` steuert, welche KI arbeitet, `ma` nur die Rolle. Beide zusammen ändern (frei = gemini).
- Der Auftragstext wächst mit Rückfragen; vorn anzeigen nur `ohneVerlauf(x.x)`.
- Tests: tests/team_test.mjs, tests/konsole_vorschau.mjs (Bilder in drei Größen).

- YouTube: HTTP 403 von Gemini heißt, Google lässt dieses eine Video nicht öffnen, auch wenn es öffentlich ist. Dann gibt es Titel, Beschreibung und Titelbild. HTTP 404 bei youtube.com/oembed: Das Video gibt es nicht.
- Gespräch live prüfen: ki_frage mit aufgabe `werkzeug mitarbeiter_fragen {"art":"chat","ma":"mila","verlauf":[{"r":"f","x":"…"}]}`; auch art bewerbung und stelle (mit name). Speichert nichts.

## Ideen
Mila legt Karteikarten direkt in Drive ab, dunkle Fassung für abends.

## Charaktere (28.12.2026)
Jede Person ist eine erfundene, erwachsene Figur (`CHARAKTERE` in kern/team.mjs: alter, charakter, spruch, frage), gern überzeichnet wie in einer Satire. Gilt nur im Chat (`chatSystem`), Aufträge bleiben sachlich. Anzüglicher Witz ja, Explizites nie; ernst gefragt sagt die Figur, dass sie eine KI ist; geht es Fabian schlecht, lässt sie die Show. Gesprächsmodelle: GPT-OSS steht hinten, weil es freche Fragen steif ablehnt. Nachgesehen wird nur noch bei Fragen zu Fabians Sachen.

## Chefetage (28.12.2026, Fabian: „für jedes Projekt einen Manager und du sollst der CEO sein“)
Oben Claude (CEO), Klara (bei Fabian „Toni“, Betriebsleiterin, verteilt), Victor (Planen und Erinnern). Je Projekt ein Manager (`proj`, `leitet` in kern/team.mjs): bekommt den Projektstand aus Gedächtnis und Aufträgen und verteilt wie Victor; Teilaufgaben verteilen nicht weiter, Manager starten Claude nie.

Claude als Chef (MCP-Werkzeug `mitarbeiter`): einstellen, gehalt, feuern, zurueck, immer mit Grund; Fabian sieht „Vom Chef“ und „Archiv“ auf der Team-Seite. Gehalt ist Spielgeld: ab 3000 Vorrang. Gefeuert heißt `weg`, nie gelöscht. Claude, Codex, Toni und Victor sind nicht kündbar; von Fabian Eingestellte nur auf seinen Wunsch.

## OpenRouter und Modellwahl (28.12.2026)
- Aufträge nehmen immer die Liste `stark` (Zeichnen: `code`), egal welcher `stil`; Chat bleibt bei den schnellen.
- OpenRouter (`or-…`) bekommt nur Anbieter ohne Training (`provider.data_collection: deny`). Nur `ki_frage` mit `oeffentlich: true` erlaubt Training; dann gehen auch Nemotron und Intellect.
- `ki_frage art`: code, lang, deutsch (Listen in kern.mjs ROLLEN). 50 OpenRouter-Anfragen am Tag, 20 je Minute.
- Probe 28.12.: GLM 5.3 meist gedrosselt, Gemma 4 gutes, knappes Deutsch (auch mal `limit`), Nemotron und Intellect mit Sperre nicht erreichbar.

## Büro wie im Unternehmen (28.12.2026, Fabian: „wie in einem echten Unternehmen, mit allem Drum und Dran“)
- Reiter „Büro“ (vorher Team): Tafel mit echten Zahlen, Räume je Abteilung, je Person ein Schreibtisch, dessen Bildschirm nur Text aus echten Aufträgen zeigt. Besprechungsraum, „Heute erledigt“, „Mitarbeiter der Woche“ (ab drei Aufträgen in sieben Tagen, ohne Gleichstand).
- **Teambesprechung** (`BESPRECHUNG` in team.mjs, `besprechung` in anschluss.mjs): Die Projektmanager berichten gleichzeitig aus Übergabe und Gedächtnis, Toni zieht das Fazit und schlägt höchstens drei Beschlüsse vor. Angelegt wird erst mit „Als Auftrag geben“. Montags von selbst.
- **Gegenprüfung** (`gegenpruefen`): Längere Ergebnisse auf Fabians Aufträge liest eine zweite Person (Toni, bei Toni Victor). Bei „MANGEL:“ wird einmal nachgebessert. Feld `gp`/`gb`/`gm`; ohne Zeit oder klares Urteil bleibt es ohne Vermerk. Nicht bei Mails, Zeichnungen, Verteiltem.
- Recherche 28.12.2026: [hermes-virtual-office](https://github.com/JuniorXcoder/hermes-virtual-office) (Räume, Besprechungen mit Protokoll, Prüfer), [my-virtual-office](https://github.com/eliautobot/my-virtual-office) (Bildschirme zeigen die Arbeit, Tageszeitung, am Handy), [pixel-agents](https://github.com/pablodelucca/pixel-agents) (Sprechblase, wenn jemand wartet). Übernommen: Bildschirm, Besprechung mit Protokoll, Prüfung von außen. Nicht: 3D, herumlaufende Figuren, erfundene Pausen.
