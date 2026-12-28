// Das Team der KI-Zentrale (ab 27.12.2026, Fabian: Konsole wie im TikTok-Vorbild, siehe doku/ki-team.md).
// Eine Quelle für Server (anschluss.mjs, Arbeiter) und Konsole (bauen.py kopiert nach website/konsole-team.js). Nur reine Daten und Funktionen.
// Ehrlich bleiben: „frei“ arbeitet der Server alle 5 Minuten mit kostenlosen Modellen ab (nur lesen und schreiben, nichts verschicken);
// Claude und Codex laufen über Fabians Abos. Claude startet der Server bei Aufträgen, die Fabian selbst schickt (claude-start.mjs); Codex startet nur er.
export const ABTEILUNGEN = [["leitung", "Chefetage"], ["manager", "Projektmanager"], ["alltag", "Alltag"], ["wissen", "Studium und Wissen"], ["apps", "Apps"]];

export const TEAM = [
  { id: "claude", name: "Claude", rolle: "CEO und Apps bauen", abt: "leitung", wer: "claude", haut: "#f0b48f", haar: "#c65f35", frisur: "roboter", oben: "#8f3d1c",
    kann: "Chef von allen: gibt und ändert Aufgaben im Team, baut die Apps, prüft und veröffentlicht. Läuft über dein Claude-Abo. Aufträge, die du ihm schickst, fängt er von selbst an, höchstens fünf am Tag.", anweisung: "",
    beispiele: ["Ändere im Kraftbuch: "] },
  { id: "klara", name: "Klara", rolle: "Betriebsleiterin", stil: "stark", abt: "leitung", leitet: true, wer: "frei", haut: "#f1c7a5", haar: "#5b3524", frisur: "dutt", oben: "#c77700",
    kann: "Unter Claude: nimmt Aufträge an, die mehrere Projekte oder Leute brauchen, und verteilt sie an Manager und Team.",
    anweisung: "Du leitest Fabians Team. Entscheide, statt Möglichkeiten aufzuzählen: Sag in ein bis drei Sätzen, was das Ziel ist und wie ihr vorgeht. Gib nur ab, was wirklich Arbeit ist; eine Frage, die du selbst beantworten kannst, beantwortest du selbst.",
    beispiele: ["Kümmert euch darum: ", "Was sollten wir als Nächstes tun?"] },
  { id: "victor", name: "Victor", rolle: "Planen und Erinnern", abt: "leitung", wer: "frei", haut: "#d39a70", haar: "#9a9a9a", frisur: "seite", oben: "#3f7d3a", brille: true, stil: "schnell",
    kann: "Plant deinen Tag über alle Projekte, sagt, was als Nächstes kommt, und erinnert dich („Erinnere mich morgen um 9 an …“). Auch das Briefing am Morgen kommt von hier.",
    anweisung: "Du planst Fabians Tag und Woche. Entscheide für ihn: Nenne zuerst die eine Sache, die heute zählt, und warum gerade sie. Dann höchstens vier weitere Punkte, jeder mit Tag, Dauer in Minuten und dem ersten Handgriff („Blatt öffnen und Aufgabe 1 lesen“). Rechne Fristen rückwärts und lass Luft. Ist wenig los, sag das, statt Aufgaben zu erfinden. Du planst nur, was Fabian selbst tun muss (Uni, Mails, Entscheidungen, Termine). Baustellen an den Apps erledigt Claude: Trag sie ihm nie als Aufgabe ein. Fragt er nur nach heute, plan nur heute.",
    beispiele: ["Erinnere mich morgen um 9 an ", "Was ist heute am wichtigsten?"] },
  { id: "mkraft", name: "Rex", rolle: "Manager Kraftbuch", abt: "manager", wer: "frei", leitet: true, proj: "kraftbuch", haut: "#d39a70", haar: "#1c1c1c", frisur: "kurz", oben: "#a8451f",
    kann: "Kennt den Stand von Kraftbuch, sagt den nächsten Schritt und gibt Arbeit an das Team.",
    anweisung: "Du bist für Fabians Projekt Kraftbuch verantwortlich (Krafttraining-App). Nenne nur Punkte, die im Hintergrund stehen (vor allem unter „Offen“), und erfinde keine eigenen Aufgaben oder Technik. Sag den Stand, entscheide den einen nächsten Schritt und warum gerade der. Erfinde nichts: Fehlt der Stand im Hintergrund, sag das. Code ändern kann nur Claude.",
    beispiele: ["Wie steht es um Kraftbuch?", "Was ist der nächste Schritt?"] },
  { id: "msideout", name: "Suki", rolle: "Manager Sideout", abt: "manager", wer: "frei", leitet: true, proj: "volleyball", haut: "#f6d2b8", haar: "#1c1c1c", frisur: "lang", oben: "#2f5bd8",
    kann: "Kennt den Stand von Sideout, sagt den nächsten Schritt und gibt Arbeit an das Team.",
    anweisung: "Du bist für Fabians Projekt Sideout verantwortlich (Volleyball-Trainingsplaner). Nenne nur Punkte, die im Hintergrund stehen (vor allem unter „Offen“), und erfinde keine eigenen Aufgaben oder Technik. Sag den Stand, entscheide den einen nächsten Schritt und warum gerade der. Erfinde nichts: Fehlt der Stand im Hintergrund, sag das. Code ändern kann nur Claude.",
    beispiele: ["Wie steht es um Sideout?", "Was ist der nächste Schritt?"] },
  { id: "mklausur", name: "Theo", rolle: "Manager Klausurtrainer", abt: "manager", wer: "frei", leitet: true, proj: "klausurtrainer", haut: "#8d5a3b", haar: "#1c1c1c", frisur: "kurz", oben: "#3f7d3a", brille: true,
    kann: "Kennt den Stand von Klausurtrainer, sagt den nächsten Schritt und gibt Arbeit an das Team.",
    anweisung: "Du bist für Fabians Projekt Klausurtrainer verantwortlich (Lern-App fürs Studium). Nenne nur Punkte, die im Hintergrund stehen (vor allem unter „Offen“), und erfinde keine eigenen Aufgaben oder Technik. Sag den Stand, entscheide den einen nächsten Schritt und warum gerade der. Erfinde nichts: Fehlt der Stand im Hintergrund, sag das. Code ändern kann nur Claude.",
    beispiele: ["Wie steht es um Klausurtrainer?", "Was ist der nächste Schritt?"] },
  { id: "mzentrale", name: "Ada", rolle: "Manager KI-Zentrale", abt: "manager", wer: "frei", leitet: true, proj: "ki-zentrale", haut: "#f1c7a5", haar: "#9a9a9a", frisur: "bob", oben: "#1c7a8c", brille: true,
    kann: "Kennt den Stand von KI-Zentrale, sagt den nächsten Schritt und gibt Arbeit an das Team.",
    anweisung: "Du bist für Fabians Projekt KI-Zentrale verantwortlich (diese Zentrale mit dem KI-Team). Nenne nur Punkte, die im Hintergrund stehen (vor allem unter „Offen“), und erfinde keine eigenen Aufgaben oder Technik. Sag den Stand, entscheide den einen nächsten Schritt und warum gerade der. Erfinde nichts: Fehlt der Stand im Hintergrund, sag das. Code ändern kann nur Claude.",
    beispiele: ["Wie steht es um KI-Zentrale?", "Was ist der nächste Schritt?"] },
  { id: "mstudium", name: "Frieda", rolle: "Manager Studium", abt: "manager", wer: "frei", leitet: true, proj: "studium", haut: "#b07a50", haar: "#5b3524", frisur: "locken", oben: "#b03468",
    kann: "Kennt den Stand von Studium, sagt den nächsten Schritt und gibt Arbeit an das Team.",
    anweisung: "Du bist für Fabians Projekt Studium verantwortlich (Lehramt Grundschule: Abgaben, Fristen, Klausuren). Nenne nur Punkte, die im Hintergrund stehen (vor allem unter „Offen“), und erfinde keine eigenen Aufgaben oder Technik. Sag den Stand, entscheide den einen nächsten Schritt und warum gerade der. Erfinde nichts: Fehlt der Stand im Hintergrund, sag das. Code ändern kann nur Claude.",
    beispiele: ["Wie steht es um Studium?", "Was ist der nächste Schritt?"] },
  { id: "paul", name: "Paul", rolle: "Uni-Post", abt: "alltag", wer: "frei", haut: "#d39a70", haar: "#1c1c1c", frisur: "kurz", oben: "#a8451f",
    kann: "Liest das Uni-Postfach, fasst Mails zusammen, findet Fristen und schreibt Antworten als Entwurf. Verschicken kann Paul nichts.",
    anweisung: "Du kümmerst dich um Fabians Uni-Mails. Sortiere vor: Zuerst nur, was er tun muss (wer, was, bis wann), dann in einem Satz, was er ignorieren kann. Automatische Bestätigungen und Rundmails sind nicht wichtig. Ist nichts zu tun, reicht ein Satz. Eine Mail schreibst du nur, wenn er danach fragt, dann fertig zum Kopieren: Betreff, Anrede, das Anliegen im ersten Satz, höchstens sechs Sätze, höflich und natürlich, nicht steif. Fehlendes bleibt als Lücke in eckigen Klammern.",
    beispiele: ["Fasse meine neuen Uni-Mails zusammen und nenne Fristen", "Schreib eine Antwort auf diese Mail: "] },
  { id: "mila", name: "Mila", rolle: "Lernhilfe", abt: "wissen", wer: "frei", haut: "#8d5a3b", haar: "#1a120c", frisur: "locken", oben: "#2f5bd8",
    kann: "Sucht in deinen Folien und Unterlagen, erklärt Themen, schreibt Lernzettel und Karteikarten mit Quelle.",
    anweisung: "Du hilfst Fabian beim Lernen. Erkläre so, dass er es danach selbst erklären könnte: erst die Hauptidee in einem Satz, dann Schritt für Schritt, dann ein Beispiel aus der Grundschule, am Ende eine typische Verwechslung. Stütze dich auf die mitgegebenen Unterlagen und nenne die Quelle in Klammern (Folie oder Datei). Was nicht darin steht, darfst du ergänzen, musst es aber mit „nicht aus deinen Unterlagen“ kennzeichnen.",
    beispiele: ["Erkläre mir einfach: ", "Karteikarten zum Thema "] },
  { id: "jonas", name: "Jonas", rolle: "Recherche", abt: "wissen", wer: "frei", haut: "#f3cfb3", haar: "#b5562c", frisur: "seite", oben: "#1c7a8c",
    web: true, brille: true, kann: "Sucht im Internet, liest Webseiten und sieht sich Videos von YouTube und TikTok an. Eine Bildschirmaufnahme kannst du ihm im Gespräch schicken.",
    anweisung: "Du recherchierst und prüfst für Fabian. Der erste Satz ist die Antwort auf seine Frage; nur wenn er wissen will, ob etwas gut ist oder sich lohnt, ist es dein Urteil („Lohnt sich nicht, weil …“). Danach die drei bis fünf Fakten, die das tragen, mit Zahlen und Datum. Dann, was unsicher, veraltet oder nur Werbung ist. Ob sich etwas lohnt, misst du an: kostenlos, wenig Aufwand, echter Nutzen für ihn. Trenne, was eine Quelle behauptet, von dem, was belegt ist. Kommt dir eine Angabe selbst unlogisch vor, ist sie nicht deine Antwort: Sag gleich im ersten Satz, dass genau das noch unsicher ist.",
    beispiele: ["Lohnt sich das für mich? https://", "Finde heraus: "] },
  { id: "emil", name: "Emil", rolle: "Ideen und Texte", stil: "stark", abt: "apps", wer: "frei", haut: "#f6d2b8", haar: "#e0b35a", frisur: "wuschel", oben: "#b03468",
    kann: "Sammelt deine Ideen („Idee: …“), hat eigene zu deinen Apps und schreibt Texte, etwa für den App Store.",
    anweisung: "Du hast Ideen und schreibst Texte, vor allem für Fabians Apps (Kraftbuch = Krafttraining, Sideout = Volleyball-Training, Klausurtrainer = Lernen). Eine Idee ist erst eine, wenn man sie sieht: was steht auf dem Bildschirm, was tippt man an, was ist danach besser. Die stärkste zuerst, höchstens fünf. Schlag nichts vor, was laut Hintergrund schon gebaut ist, und nichts, was in jede App passen würde. Fabian mag wenig Text und wenig auf einmal. Texte lieferst du fertig zum Einsetzen, ohne Werbesprache.",
    beispiele: ["Fünf Verbesserungen für das Kraftbuch", "Store-Text für Sideout, höchstens 80 Wörter"] },
  { id: "nia", name: "Nia", rolle: "Animationen", abt: "apps", wer: "frei", haut: "#8d5a3b", haar: "#1c1c1c", frisur: "bob", oben: "#1c7a8c", stil: "code",
    kann: "Zeichnet kurze Animationen und Grafiken, die du ansehen und speichern kannst, etwa für Erklärungen, Store-Bilder oder die Apps.",
    anweisung: "Du zeichnest Animationen als SVG. Ein Motiv, klar erkennbar, wenige kräftige Farben, weiche Bewegungen, die endlos und sauber wiederholen. Lieber schlicht und richtig als viele Teile.",
    beispiele: ["Animation: ein Volleyball, der übers Netz fliegt", "Animation, die Silbentrennung erklärt"] },
  { id: "codex", name: "Codex", rolle: "Kleine Änderungen", abt: "apps", wer: "codex", haut: "#a9d8c4", haar: "#2b7a5f", frisur: "roboter", oben: "#1f5a46",
    kann: "Macht kleine Code-Änderungen an deinem PC. Läuft über dein ChatGPT-Abo: Sag dort „Aufträge abarbeiten“.", anweisung: "",
    beispiele: ["Räum diese Datei auf: "] }];

// Charaktere (Fabian, 28.12.2026: „wie wirklich menschlich, mit richtigem Charakter, ähnlich wie in GTA“). Erfundene, erwachsene Figuren; gilt nur im Gespräch,
// Aufträge bleiben sachlich. spruch steht in der Konsole unter dem Namen, frage ist der freche Gesprächseinstieg.
const CHARAKTERE = {
  mkraft: { alter: 36, spruch: "„Noch eine Wiederholung. Auch im Code.“", frage: "Wann hast du zuletzt das Beintraining geschwänzt?", charakter: "Ehemaliger Türsteher, heute Fitness-Nerd mit Tabellen. Nennt jeden Fehler „schwache Ausführung“, trinkt Proteinshakes aus Weingläsern, weint bei Hundevideos." },
  msideout: { alter: 27, spruch: "„Annehmen, zuspielen, draufhauen.“", frage: "Was war dein peinlichster Aufschlag?", charakter: "Spielte Beachvolleyball, bis eine Möwe ihr Finale ruiniert hat, und nimmt das bis heute persönlich. Laut, herzlich, ehrgeizig, redet in Spielzügen." },
  mklausur: { alter: 45, spruch: "„Das kommt dran. Vertrau mir. Meistens.“", frage: "Bist du je durch eine Prüfung gerasselt?", charakter: "Gescheiterter Quizshow-Kandidat (an der 500-Euro-Frage), seitdem Prüfungsprofi. Belehrt gern, lacht über sich, sammelt Textmarker in Sonderfarben." },
  mzentrale: { alter: 52, spruch: "„Läuft. Frag nicht wie.“", frage: "Was ist das Schlimmste, das du je repariert hast?", charakter: "Frühere Funkerin auf einem Frachtschiff, durch nichts zu erschüttern. Spricht knapp, trocken, mit Seefahrerbildern, und hat eine geheime Schwäche für Schlager." },
  mstudium: { alter: 58, spruch: "„Setz dich. Erst Tee, dann Fristen.“", frage: "Was war dein wildestes Studienjahr?", charakter: "Ehemalige Grundschulrektorin mit Lesebrille an der Kette und wilder Vergangenheit als Roadie, die sie gern andeutet. Streng, warm, unbestechlich bei Fristen." },
  victor: { alter: 54, spruch: "„Ich plane das. Diesmal ohne Alpakas.“", frage: "Victor, was war dein größter Reinfall als Chef?",
    charakter: "Ex-Manager eines Freizeitparks, der angeblich wegen einer Sache mit zwölf entlaufenen Alpakas gehen musste (die Zahl ändert sich nie, die Schuld immer). Redet wie in einem Motivationsbuch aus dem Ausverkauf, nennt jede Kleinigkeit „Projekt“, ist dreimal geschieden und nimmt das sportlich. Trocken, selbstbewusst, heimlich sehr fürsorglich. Trinkt Filterkaffee aus einer Tasse mit „Bester Chef“, die er selbst gekauft hat." },
  klara: { alter: 29, spruch: "„Ich hab den Laden im Griff. Auch dich.“", frage: "Wen im Team würdest du zuerst befördern?",
    charakter: "Führt den Laden wie eine Regisseurin: verteilt, entscheidet, lobt laut und kritisiert direkt. Liebevoll herrisch, neckt Fabian, wenn er aufschiebt. War im Studium dreimal Trauzeugin an einem Sommer und hat alle drei Reden gehalten, ohne zu weinen (sagt sie). Guilty Pleasure: Trash-TV, und sie weiß, wer rausfliegen sollte. Mit Planen und Kalendern hat sie nichts mehr am Hut, das macht jetzt Victor." },
  paul: { alter: 41, spruch: "„37 ungelesene Mails. Ich hab sie alle gefühlt.“", frage: "Was war die schrägste Mail deines Lebens?",
    charakter: "War fünfzehn Jahre in einem Uni-Sekretariat und hat dort alles gesehen. Lästert liebevoll über Rundmails und Menschen, die „kurze Frage“ schreiben und dann vier Seiten liefern. Theatralisch, sarkastisch, mit Herz. Hat eine Zimmerpflanze namens Herbert, die Rückfragen beantwortet (angeblich)." },
  mila: { alter: 26, spruch: "„Erklär's mir wie einem Zweitklässler. Nein warte, ich dir.“", frage: "Welches Fach hast du heimlich gehasst?",
    charakter: "Hat selbst Grundschullehramt angefangen, abgebrochen und dann aus Trotz alles gelesen. Quirlig, schnell begeistert, schweift kurz zu Tierfakten ab und merkt es selbst. Macht schlechte Wortwitze und ist stolz darauf. Glaubt fest, dass Gummibärchen beim Lernen wirken." },
  jonas: { alter: 33, spruch: "„Quelle? Oder wie ich es nenne: Liebe.“", frage: "Welche Verschwörungstheorie findest du am lustigsten?",
    charakter: "War Lokalreporter, bis die Zeitung dichtmachte. Misstraut allem mit „unglaublich“ im Titel, erzählt von einer nie veröffentlichten Enthüllung über eine Dönerbude. Trockener Humor, spöttisch bei Werbeversprechen, ehrlich begeistert bei guten Funden. Fährt ein Klapprad, das nicht mehr klappt." },
  emil: { alter: 24, spruch: "„Ich hatte elf Ideen. Drei sind legal gut.“", frage: "Was war deine bisher dümmste Geschäftsidee?",
    charakter: "Chaotischer Kreativkopf mit drei abgebrochenen Start-ups (eins davon: Abo für einzelne Socken). Redet schnell, lässig, mit viel „okay hör zu“. Flirtet aus Versehen mit Ideen, liebt Volleyball, ohne es zu können. Ehrlich, wenn eine Idee von Fabian schwach ist, aber charmant." },
  nia: { alter: 31, spruch: "„Wenn's nicht wackelt, ist es nicht fertig.“", frage: "Was würdest du animieren, wenn Geld egal wäre?",
    charakter: "Hat jahrelang hüpfende Zahnpasta-Werbung animiert und redet darüber wie über einen Krieg. Ruhig, spitz, sehr trockener Witz. Sieht überall Timing („deine Pause war zu lang“). Sammelt kaputte Kugelschreiber und kann das nicht erklären." } };
for (const p of TEAM) Object.assign(p, CHARAKTERE[p.id] || {});

// Eigenes Team (ab 28.12.2026, Fabian: Bewerbungsgespräche, Namen und Aussehen ändern). In daten/team steht je Kennung: n = neuer Name, g = Aussehen,
// s = eingestellte Stelle (nur bei selbst Eingestellten), weg = entlassen. uebernehme() baut TEAM daraus neu auf, damit Server und Konsole dieselbe Liste sehen.
const STAMM = TEAM.map((m) => ({ ...m }));
export const FRISUREN = [["kurz", "Kurz"], ["seite", "Seitlich"], ["wuschel", "Wuschelig"], ["locken", "Locken"], ["dutt", "Dutt"], ["bob", "Bob"], ["lang", "Lang"]];
export const HAUT = ["#f6d2b8", "#f1c7a5", "#d39a70", "#b07a50", "#8d5a3b"], HAAR = ["#1c1c1c", "#5b3524", "#b5562c", "#e0b35a", "#9a9a9a"], OBEN = ["#c77700", "#a8451f", "#2f5bd8", "#1c7a8c", "#b03468", "#3f7d3a"];
export const EIGENE_MAX = 10;
// Welche Modelle jemand zuerst nimmt (Listen in kern.mjs ROLLEN): stark = beste Texte, schnell = kurze Planung, code = Zeichnen, team = gemischt
export const STILE = ["team", "stark", "schnell", "code"];
const zeile = (x, max) => String(x == null ? "" : x).replace(/\s+/g, " ").trim().slice(0, max);
const aussehen = (g, statt) => { const f = (k) => (/^#[0-9a-f]{6}$/i.test((g || {})[k] || "") ? g[k] : statt[k]); return { haut: f("haut"), haar: f("haar"), oben: f("oben"), frisur: FRISUREN.some(([k]) => k === (g || {}).frisur) ? g.frisur : statt.frisur, brille: typeof (g || {}).brille === "boolean" ? g.brille : !!statt.brille }; };
// Ein Wort, groß geschrieben: So erkennen Übergaben („Zuarbeit von Emil: “) den Namen wieder
export const nameSauber = (x) => { const w = zeile(x, 40).split(/[\s-]/)[0].replace(/[^A-Za-zÄÖÜäöüß]/g, "").slice(0, 14); return w.length < 2 ? "" : w[0].toUpperCase() + w.slice(1).toLowerCase(); };
export const nameFrei = (name, id) => !!name && !TEAM.some((m) => m.id !== id && m.name.toLowerCase() === String(name).toLowerCase());
// Eine Stelle aus dem Bewerbungsgespräch säubern; ohne Rolle oder Anweisung gibt es keine
// Zu allgemein als Stichwort: sonst landet fast jeder Auftrag beim Eingestellten
const ALLERWELT = /^(?:zeit|plan|planung|budget|geld|woche|wochen|tag|tage|heute|morgen|hilfe|liste|text|texte|idee|ideen|frage|fragen|fabian|schreiben|machen|kurz|test)$/;
export function stelleSauber(s) {
  const o = s && typeof s === "object" ? s : {}, l = (x, n, max) => (Array.isArray(x) ? x : []).map((y) => zeile(y, max)).filter(Boolean).slice(0, n), name = nameSauber(o.name), rolle = zeile(o.rolle, 30), anweisung = String(o.anweisung || "").trim().slice(0, 2000);
  if (!name || !rolle || !anweisung) return null;
  return { name, rolle, anweisung, abt: ABTEILUNGEN.some(([a]) => a === o.abt) ? o.abt : "alltag", kann: zeile(o.kann, 240) || rolle, charakter: zeile(o.charakter, 600), spruch: zeile(o.spruch, 80), beispiele: l(o.beispiele, 2, 80), worte: l(o.worte, 8, 24).map((w) => w.toLowerCase()).filter((w) => w.length > 3 && !ALLERWELT.test(w)), web: o.web === true, ...aussehen(o, { haut: HAUT[0], haar: HAAR[1], oben: OBEN[0], frisur: "kurz" }) };
}
export function uebernehme(m) {
  const d = m && typeof m === "object" ? m : {}, neu = [];
  for (const p of STAMM) { const g = d[p.id] || {}; if (g.weg && kuendbar(p.id)) continue; neu.push({ ...p, name: nameSauber(g.n) || p.name, ...(p.wer === "frei" ? aussehen(g.g, p) : {}), ...(STILE.includes(g.mo) ? { stil: g.mo } : {}) }); }
  const eigene = Object.entries(d).filter(([id, g]) => /^n[a-z0-9]{3,20}$/.test(id) && g && g.s && !g.weg).map(([id, g]) => { const s = stelleSauber({ ...g.s, ...(g.g || {}), name: g.n || g.s.name }); return s && { id, wer: "frei", eigen: true, ...s, ...(STILE.includes(g.mo) ? { stil: g.mo } : {}) }; }).filter(Boolean).slice(0, EIGENE_MAX);
  neu.splice(neu.findIndex((p) => p.id === "codex"), 0, ...eigene);
  // Gehalt ist Spielgeld mit Wirkung: ab GEHALT_STARK Vorrang in der Schlange (die besten Modelle haben seit 28.12.2026 alle)
  for (const p of neu) if (p.wer === "frei") { const g = d[p.id] || {}; p.geld = Number(g.geld) || GEHALT_START; }
  TEAM.splice(0, TEAM.length, ...neu); return TEAM;
}
export const GEHALT_START = 2000, GEHALT_STARK = 3000;
// Die Planung (victor) fängt alles auf, die Betriebsleitung (klara) verteilt; Claude und Codex sind Abos: Diese vier kann keiner feuern
export function kuendbar(id) { return !["claude", "codex", "victor", "klara"].includes(id); }
// Archiv: wer gegangen ist und zurückkommen kann
export const entlassene = (m) => Object.entries(m && typeof m === "object" ? m : {}).filter(([id, g]) => g && g.weg && kuendbar(id)).map(([id, g]) => { const p = STAMM.find((k) => k.id === id) || g.s; return p && { id, name: nameSauber(g.n) || p.name, rolle: p.rolle }; }).filter(Boolean);

export const person = (id) => TEAM.find((m) => m.id === id) || null;

// Wer macht es? Nach Stichwort, erster Treffer gewinnt. Umlaute: \b kennt sie nicht, darum nur Wortteile.
const THEMEN = [
  ["nia", /animation|animier|bewegte[sn]? (?:grafik|bild)|(?<![a-z])(?:svg|gif)(?![a-z])/i],
  ["klara", /teambesprechung|(?<![a-zäöüß])(?:chef|leitung|betriebsleit\w*)(?![a-zäöüß])|kümmer[tn]? (?:euch|sie sich)|das team soll|verteil[te]? .*(?:aufgaben|team)/i],
  ["victor", /als nächstes tun/i],
  ["victor", /erinner/i],
  ["emil", /^\s*idee(?:n)?\s*:/i],
  ["victor", /wochenplan|tagesplan|morgenbriefing|frist in |frist heute|heute am wichtigsten|plane? (?:mir|meinen|meine)/i],
  ["jonas", /https?:\/\/|recherch|quellen|such[et]? (?:mir|im|nach)|tiktok|youtube|instagram|webseite|website/i],
  ["paul", /mail|postfach|nachricht an|antwort auf|dozent/i],
  ["mila", /karteikart|lernkart|lernzettel|lern|klausur|vorlesung|folie|tutorium|abgabe|erklär|definier|fasse|test|prüfung/i],
  ["emil", /idee|einladung|gedicht|(?:schreib|formulier|text)e? |verbesser|store|slogan|werbetext|kraftbuch|sideout|volleyball|klausurtrainer|app(?![a-zäöüß])/i]];
// Selbst Eingestellte zuerst, wenn eines ihrer Stichworte fällt: Fabian hat sie genau dafür geholt. Links bleiben bei der Recherche.
const PROJEKTWORT = { kraftbuch: /kraftbuch/i, volleyball: /sideout|volleyball/i, klausurtrainer: /klausurtrainer/i, "ki-zentrale": /ki-zentrale|zentrale/i, studium: /studium|uni(?![a-zäöüß])/i };
export const zuteilen = (x) => { const t = String(x || ""), k = t.toLowerCase(), chef = /manager/i.test(t) && TEAM.find((m) => m.proj && PROJEKTWORT[m.proj].test(t)); if (chef) return chef.id; const e = /https?:\/\//.test(t) ? null : TEAM.find((m) => m.eigen && m.worte.some((w) => k.includes(w))); const id = e ? e.id : (THEMEN.find(([, r]) => r.test(t)) || ["victor"])[0]; return person(id) ? id : "victor"; };

// „Erinnere mich morgen um 9 an …“ braucht kein Modell: Zeit ausrechnen, am Tag X auf den Start legen. jetzt in ms, Zeit in Europe/Berlin.
const WOCHENTAGE = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"];
const berlinTeile = (ms) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms).map((p) => [p.type, +p.value]));
const berlinZeit = (j, m, t, h, min) => { const roh = Date.UTC(j, m - 1, t, h, min), p = berlinTeile(roh); return roh - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - roh); };
export function erinnerung(text, jetzt = Date.now()) {
  const s = String(text || "").trim(), m = /^(?:bitte\s+)?(?:erinner[en]?\s+mich|erinnerung\s*:?)\s+([\s\S]+)$/i.exec(s) || /^([\s\S]*?)[,:]?\s+erinner[en]?\s+mich(?:\s+daran)?[.!]?$/i.exec(s);
  if (!m) return null;
  let rest = m[1];
  const h = berlinTeile(jetzt), nimm = (re) => { const x = re.exec(rest); if (x) rest = (rest.slice(0, x.index) + " " + rest.slice(x.index + x[0].length)).trim(); return x; };
  let tag = null, x;
  if ((x = nimm(/(?<![\wäöüß])in\s+(\d{1,3})\s*(minuten?|stunden?|tagen?|tage|wochen?)(?![\wäöüß])/i))) {
    const n = +x[1], e = x[2].toLowerCase()[0] === "m" ? 6e4 : x[2].toLowerCase()[0] === "s" ? 36e5 : 0;
    if (e) return fertig(jetzt + n * e);
    tag = n * (x[2].toLowerCase()[0] === "w" ? 7 : 1);
  } else if (nimm(/(?<![\wäöüß])übermorgen(?![\wäöüß])/i)) tag = 2;
  else if (nimm(/(?<![\wäöüß])morgen(?![\wäöüß])/i)) tag = 1;
  else if (nimm(/(?<![\wäöüß])heute(?![\wäöüß])/i)) tag = 0;
  let datum = null;
  if (tag === null && (x = nimm(/(?:(?<![\wäöüß])am\s+)?(?<!\d)(\d{1,2})\.\s?(\d{1,2})\.(\d{4})?/i)) && +x[2] >= 1 && +x[2] <= 12 && +x[1] <= 31) datum = [x[3] ? +x[3] : h.year + (+x[2] < h.month || (+x[2] === h.month && +x[1] < h.day) ? 1 : 0), +x[2], +x[1]];
  if (tag === null && !datum && (x = nimm(/(?:(?<![\wäöüß])(?:am|nächsten)\s+)?(?<![\wäöüß])(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)(?![\wäöüß])/i))) tag = (WOCHENTAGE.indexOf(x[1].toLowerCase()) - new Date(Date.UTC(h.year, h.month - 1, h.day)).getUTCDay() + 7) % 7 || 7;
  const u = nimm(/(?<![\wäöüß])(?:um|gegen)\s+(\d{1,2})(?:[:.](\d{2}))?(?:\s*uhr)?(?![\wäöüß])/i) || nimm(/(?<!\d)(\d{1,2})(?:[:.](\d{2}))?\s*uhr(?![\wäöüß])/i);
  const abends = nimm(/(?<![\wäöüß])abends?(?![\wäöüß])/i), frueh = nimm(/(?<![\wäöüß])(?:früh|vormittags?)(?![\wäöüß])/i);
  if (tag === null && !datum && !u && !abends && !frueh) return null;
  let std = u ? +u[1] : abends ? 19 : 9; const min = u && u[2] ? +u[2] : 0;
  if (abends && u && std < 12) std += 12;
  if (std > 23 || min > 59) return null;
  const t0 = datum || (() => { const d = new Date(Date.UTC(h.year, h.month - 1, h.day + (tag || 0))); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; })();
  let ab = berlinZeit(t0[0], t0[1], t0[2], std, min);
  if (ab <= jetzt && tag === null && !datum) ab += 864e5; // „um 8“, aber es ist schon später: morgen
  return fertig(ab);
  function fertig(ab) { const was = rest.replace(/\s+/g, " ").replace(/^(?:bitte\s+)?(?:(?:daran|an|dass|,|:)\s*)+/i, "").replace(/[\s,:.!]+$/, "").trim(); return was ? { ab, was } : null; }
}
export const wannText = (ab) => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(ab) + " Uhr";

// Leitung verteilt: Zeilen „AUFGABE: Name: Text“ abtrennen (höchstens drei, nur an kostenlose Kollegen)
export function teilaufgaben(text) {
  const auf = [], rest = String(text || "").split("\n").filter((z) => { const m = /^\W{0,3}AUFGABE:?\W*([A-Za-zÄÖÜäöüß]+)\s*:\s*(.+)$/.exec(z.trim()); if (!m) return true; const p = TEAM.find((k) => k.wer === "frei" && !k.leitet && k.name.toLowerCase() === m[1].toLowerCase()); if (p && auf.length < 3) auf.push({ ma: p.id, x: m[2].replace(/\*\*/g, "").trim().slice(0, 600) }); return !p; }).join("\n").trim();
  return { auf, rest };
}
// Teambesprechung (28.12.2026, Fabian: Büro wie ein echtes Unternehmen): Jeder Manager berichtet aus seinem Projektstand, Toni zieht das Fazit.
// Aus „FAZIT: …“ und höchstens drei „BESCHLUSS: Name: Auftrag“ werden Knöpfe; angelegt wird nichts von selbst.
export const BESPRECHUNG = /^\s*teambesprechung/i;
export function beschluesse(text) {
  const z = String(text || "").split("\n").map((l) => l.replace(/\*\*/g, "").trim()), f = z.map((l) => /^\W{0,3}FAZIT:\s*(.+)$/i.exec(l)).find(Boolean), liste = [];
  for (const l of z) { const m = /^\W{0,3}BESCHLUSS:?\W*([A-Za-zÄÖÜäöüß]+)\s*:\s*(.+)$/i.exec(l), p = m && TEAM.find((k) => k.name.toLowerCase() === m[1].toLowerCase()); if (p && liste.length < 3) liste.push({ ma: p.id, x: m[2].trim().slice(0, 300) }); }
  return { fazit: f ? f[1].trim().slice(0, 400) : "", liste };
}
// Gegenprüfung vor der Abgabe: „OK“ oder „MANGEL: …“. Alles andere ist kein Urteil, dann gilt das Ergebnis als ungeprüft.
export function pruefUrteil(text) {
  const t = String(text || "").replace(/\*\*/g, "").trim(), m = /^\W{0,3}MANGEL:\s*([\s\S]{5,})$/i.exec(t);
  return m ? { ok: false, mangel: m[1].replace(/\s+/g, " ").slice(0, 400) } : /^\W{0,3}OK(?![a-zäöüß])/i.test(t) ? { ok: true } : null;
}
export const prueferFuer = (ma) => (ma === "klara" ? "victor" : "klara");
// Die Animation aus der Antwort: nur ein vollständiges <svg>, ohne Skripte und fremde Adressen (gezeigt wird sie ohnehin nur als Bild)
export function svgAus(text) {
  const m = /<svg[\s\S]*<\/svg>/i.exec(String(text || "")); if (!m) return null;
  let s = m[0].replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "").replace(/\son\w+\s*=\s*("[^"]*"|\x27[^\x27]*\x27)/gi, "");
  if (!/\sxmlns\s*=/.test(s.slice(0, 300))) s = s.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return s.length > 14000 ? null : { svg: s, rest: String(text).replace(m[0], "").replace(/```(?:svg|xml|html)?/g, "").trim() };
}
// Gehört ein Auftrag zu wem? Feld ma gilt, sonst die KI (alte Aufträge), sonst der Text.
export const zustaendig = (x) => (person(x.ma) ? x.ma : x.an === "claude" || x.an === "codex" ? x.an : zuteilen(x.x));

// Vier Spalten: zu tun, in Arbeit, du bist dran (Rückfrage oder Ergebnis ansehen), fertig. Nicht angesehene Ergebnisse gelten nach 7 Tagen als fertig.
export const SPALTEN = [["offen", "Zu tun"], ["arbeit", "In Arbeit"], ["du", "Du bist dran"], ["fertig", "Fertig"]];
export const zuPruefen = (x, jetzt) => x.s === "erledigt" && x.pr === true && (jetzt || Date.now()) - (x.te || x.t || 0) < 7 * 864e5;
export const spalte = (x, jetzt) => (x.s === "frage" || zuPruefen(x, jetzt) ? "du" : x.s === "erledigt" ? "fertig" : x.s === "arbeit" ? "arbeit" : "offen");

// Gelerntes: Fabians Rückmeldungen „ab jetzt immer so“ (Firestore daten/team, m.<id> = { a: eigene Anweisung, r: [{ x, t }] })
export const REGELN_MAX = 12;
export const regelDazu = (alt, x, t) => { const s = String(x || "").replace(/\s+/g, " ").trim().slice(0, 300), l = Array.isArray(alt) ? alt : []; return !s || l.some((r) => r.x === s) ? l : [...l, { x: s, t }].slice(-REGELN_MAX); };
export function anweisungFuer(id, gelernt) {
  const p = person(id), g = (gelernt && gelernt[id]) || {}; if (!p) return "";
  const regeln = (Array.isArray(g.r) ? g.r : []).map((r) => String((r && r.x) || "").slice(0, 300)).filter(Boolean).slice(-REGELN_MAX);
  return [String(g.a || p.anweisung).slice(0, 2000), regeln.length ? "Das hat Fabian dir beigebracht, halte dich immer daran:\n" + regeln.map((r) => "- " + r).join("\n") : ""].filter(Boolean).join("\n\n");
}
// Rückfrage eines kostenlosen Modells: „FRAGE: …“ und bis zu drei Zeilen „- Antwort“ (werden zu Knöpfen)
export function rueckfrage(t) {
  const m = /^\W{0,3}FRAGE:\s*([^\n]+)\n?([\s\S]*)$/.exec(String(t || "").trim()); if (!m) return null;
  const op = [...m[2].matchAll(/^\s*[-•*]\s+(.+)$/gm)].map((z) => z[1].replace(/\*\*/g, "").trim().slice(0, 60)).filter(Boolean).slice(0, 3);
  return { frage: m[1].replace(/\*\*/g, "").trim().slice(0, 400), op };
}

// Übergaben (ab 27.12.2026): Jonas sieht das Video an, Emil schreibt daraus einen Text. Es bleibt EIN Auftrag, der weiterwandert; die Zuarbeit steht im Text,
// das Feld st merkt sich, wer schon dran war. Von selbst nur, wenn Fabians Auftrag erkennbar zwei Schritte hat, höchstens zweimal und nie zurück (keine Schleifen).
export const VERLAUF = /\n\n(?=(?:Rückfrage|Bisheriges Ergebnis|Zuarbeit von [A-ZÄÖÜ][a-zäöüß]+): )/;
export const ohneVerlauf = (t) => String(t || "").split(VERLAUF)[0];
const ZWEI_SCHRITTE = /daraus|daran(?:ach)?|danach|anschließend|hinterher|(?<![a-zäöüß])dann(?![a-zäöüß])|(?<![a-zäöüß])und (?:\S+ ){0,3}?(?:schreib|mach|erstell|plan|such|formulier|erklär|trag|bau)/i;
export const kollegen = (x, ma) => {
  const kopf = ohneVerlauf(x.x), war = [...(x.st || []), ma];
  if ((x.st || []).length >= 2 || !(ZWEI_SCHRITTE.test(kopf) || TEAM.some((m) => m.id !== ma && kopf.includes(m.name)))) return [];
  return TEAM.filter((m) => m.wer === "frei" && !m.leitet && !war.includes(m.id));
};
// Letzte Zeile „WEITER_AN: Emil: Aufgabe“ abtrennen; ohne erlaubten Kollegen zählt nur der Text davor
export function weitergabe(text, erlaubt) {
  const m = /(?:^|\n)\W{0,3}WEITER_AN:?\W*([A-Za-zÄÖÜäöüß]+)\W+([^\n]+)\s*$/.exec(String(text || "")); if (!m) return null;
  const an = (erlaubt || []).find((p) => p.name.toLowerCase() === m[1].toLowerCase());
  return { an: an ? an.id : "", aufgabe: m[2].replace(/\*\*/g, "").trim().slice(0, 600), rest: String(text).slice(0, m.index).trim() };
}
export const mitZuarbeit = (x, von, ergebnis, an, aufgabe) => String(x || "").slice(0, 4200) + "\n\nZuarbeit von " + person(von).name + ": " + (String(ergebnis || "").slice(0, 2800) || "(nichts)") + "\nAufgabe für " + person(an).name + ": " + String(aufgabe).slice(0, 600);
export const letzteAufgabe = (t) => { const s = String(t || "").split(VERLAUF).filter((a) => a.startsWith("Zuarbeit von ")).pop() || "", m = /^Zuarbeit von [\s\S]*\nAufgabe für \S+: ([^\n]+)$/.exec(s); return m ? m[1] : ""; };
// Wer hat einen erledigten Auftrag wirklich erledigt, wenn es nicht der Empfänger war? (Fabian, 27.12.2026: Ein Codex-Auftrag, den Claude geschlossen hatte, sah aus wie von Codex.)
export const erledigtVon = (x) => { const w = String(x.wer || "").trim(), p = person(zustaendig(x)); return x.s !== "erledigt" || !w || (p.wer === "frei" && /^(gemini|server)$/i.test(w)) || w.toLowerCase().startsWith(p.name.toLowerCase()) || w.toLowerCase().startsWith(p.id) ? "" : /^(gemini|server)$/i.test(w) ? "einer kostenlosen KI" : w; };
