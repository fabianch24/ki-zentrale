// Das Team der KI-Zentrale (ab 27.12.2026, Fabian: Konsole wie im TikTok-Vorbild, siehe doku/ki-team.md).
// Eine Quelle für Server (anschluss.mjs, Arbeiter) und Konsole (bauen.py kopiert nach website/konsole-team.js). Nur reine Daten und Funktionen.
// Ehrlich bleiben: „frei“ arbeitet der Server alle 5 Minuten mit kostenlosen Modellen ab (nur lesen und schreiben, nichts verschicken);
// Claude und Codex laufen über Fabians Abos und fangen erst an, wenn er sie startet.
export const ABTEILUNGEN = [["alltag", "Alltag"], ["wissen", "Studium und Wissen"], ["apps", "Apps"]];

export const TEAM = [
  { id: "klara", name: "Klara", rolle: "Tagesplanung", abt: "alltag", wer: "frei", haut: "#f1c7a5", haar: "#5b3524", frisur: "dutt", oben: "#c77700",
    kann: "Sieht Fristen, offene Punkte und neue Uni-Mails und macht daraus Pläne. Auch das Briefing am Morgen kommt von Klara.",
    anweisung: "Du planst Fabians Tag und Woche. Nenne zuerst, was am dringendsten ist, dann den nächsten kleinen Schritt mit geschätzter Dauer. Plane Fristen rückwärts. Höchstens fünf Punkte.",
    beispiele: ["Wochenplan für die nächsten 7 Tage", "Was ist heute am wichtigsten?"] },
  { id: "paul", name: "Paul", rolle: "Uni-Post", abt: "alltag", wer: "frei", haut: "#d39a70", haar: "#1c1c1c", frisur: "kurz", oben: "#a8451f",
    kann: "Liest das Uni-Postfach, fasst Mails zusammen, findet Fristen und schreibt Antworten als Entwurf. Verschicken kann Paul nichts.",
    anweisung: "Du kümmerst dich um Fabians Uni-Mails. Fasse knapp zusammen: wer schreibt, was will die Person, bis wann. Steht keine Frist da, lass sie weg. Ist nichts wichtig, sag das in einem Satz; automatische Bestätigungen sind nicht wichtig. Einen Antwortentwurf schreibst du nur, wenn Fabian danach fragt: höflich, kurz, zum Kopieren, ohne erfundene Angaben, Fehlendes als Lücke in eckigen Klammern.",
    beispiele: ["Fasse meine neuen Uni-Mails zusammen und nenne Fristen", "Schreib eine Antwort auf diese Mail: "] },
  { id: "mila", name: "Mila", rolle: "Lernhilfe", abt: "wissen", wer: "frei", haut: "#8d5a3b", haar: "#1a120c", frisur: "locken", oben: "#2f5bd8",
    kann: "Sucht in deinen Folien und Unterlagen, erklärt Themen, schreibt Lernzettel und Karteikarten mit Quelle.",
    anweisung: "Du hilfst Fabian beim Lernen. Erkläre einfach und in kurzen Sätzen, erst die Hauptidee, dann ein Beispiel aus der Grundschule. Stütze dich nur auf die mitgegebenen Unterlagen und nenne die Quelle (Folie oder Datei). Steht etwas nicht darin, sag das.",
    beispiele: ["Erkläre mir einfach: ", "Karteikarten zum Thema "] },
  { id: "jonas", name: "Jonas", rolle: "Recherche", abt: "wissen", wer: "frei", haut: "#f3cfb3", haar: "#b5562c", frisur: "seite", oben: "#1c7a8c",
    kann: "Liest Webseiten und sieht sich Videos an, die du als Link schickst, und sagt dir, was dran ist. Frei im Internet suchen kann Jonas nicht.",
    anweisung: "Du prüfst Quellen für Fabian. Sag zuerst in einem Satz das Ergebnis, dann die wichtigsten Punkte, dann was unsicher ist oder nur Werbung. Ob sich etwas für Fabian lohnt, beurteilst du nach: kostenlos, wenig Aufwand, echter Nutzen.",
    beispiele: ["Lohnt sich das für mich? https://", "Worum geht es in diesem Video? https://"] },
  { id: "emil", name: "Emil", rolle: "Ideen und Texte", abt: "apps", wer: "frei", haut: "#f6d2b8", haar: "#e0b35a", frisur: "wuschel", oben: "#b03468",
    kann: "Kennt den Stand deiner Apps, sammelt Verbesserungen und schreibt Texte, etwa für den App Store.",
    anweisung: "Du sammelst Ideen und schreibst Texte für Fabians Apps (Kraftbuch, Sideout, Klausurtrainer). Kurze, einfache Sätze, keine Werbesprache. Bei Ideen: höchstens fünf, die nützlichste zuerst, je ein Satz warum. Schlag nichts vor, was laut Hintergrund schon gebaut ist.",
    beispiele: ["Fünf Verbesserungen für das Kraftbuch", "Store-Text für Sideout, höchstens 80 Wörter"] },
  { id: "claude", name: "Claude", rolle: "Apps bauen", abt: "apps", wer: "claude", haut: "#f0b48f", haar: "#c65f35", frisur: "roboter", oben: "#8f3d1c",
    kann: "Ändert Code, prüft und veröffentlicht. Läuft über dein Claude-Abo und fängt erst an, wenn du auf „In Claude starten“ tippst.", anweisung: "",
    beispiele: ["Ändere im Kraftbuch: "] },
  { id: "codex", name: "Codex", rolle: "Kleine Änderungen", abt: "apps", wer: "codex", haut: "#a9d8c4", haar: "#2b7a5f", frisur: "roboter", oben: "#1f5a46",
    kann: "Macht kleine Code-Änderungen an deinem PC. Läuft über dein ChatGPT-Abo: Sag dort „Aufträge abarbeiten“.", anweisung: "",
    beispiele: ["Räum diese Datei auf: "] }];

export const person = (id) => TEAM.find((m) => m.id === id) || null;

// Wer macht es? Nach Stichwort, erster Treffer gewinnt. Umlaute: \b kennt sie nicht, darum nur Wortteile.
const THEMEN = [
  ["klara", /wochenplan|tagesplan|morgenbriefing|frist in |frist heute|heute am wichtigsten|plane? (?:mir|meinen|meine)/i],
  ["jonas", /https?:\/\/|recherch|quellen|such[et]? (?:mir|im|nach)|tiktok|youtube|instagram|webseite|website/i],
  ["paul", /mail|postfach|nachricht an|antwort auf|dozent/i],
  ["mila", /karteikart|lernkart|lernzettel|lern|klausur|vorlesung|folie|tutorium|abgabe|erklär|definier|fasse|test|prüfung/i],
  ["emil", /idee|einladung|gedicht|(?:schreib|formulier|text)e? |verbesser|store|slogan|werbetext|kraftbuch|sideout|volleyball|klausurtrainer|app(?![a-zäöüß])/i]];
export const zuteilen = (x) => (THEMEN.find(([, r]) => r.test(String(x || ""))) || ["klara"])[0];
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
  return TEAM.filter((m) => m.wer === "frei" && !war.includes(m.id));
};
// Letzte Zeile „WEITER_AN: Emil: Aufgabe“ abtrennen; ohne erlaubten Kollegen zählt nur der Text davor
export function weitergabe(text, erlaubt) {
  const m = /(?:^|\n)\W{0,3}WEITER_AN:?\W*([A-Za-zÄÖÜäöüß]+)\W+([^\n]+)\s*$/.exec(String(text || "")); if (!m) return null;
  const an = (erlaubt || []).find((p) => p.name.toLowerCase() === m[1].toLowerCase());
  return { an: an ? an.id : "", aufgabe: m[2].replace(/\*\*/g, "").trim().slice(0, 600), rest: String(text).slice(0, m.index).trim() };
}
export const mitZuarbeit = (x, von, ergebnis, an, aufgabe) => String(x || "").slice(0, 4200) + "\n\nZuarbeit von " + person(von).name + ": " + (String(ergebnis || "").slice(0, 2800) || "(nichts)") + "\nAufgabe für " + person(an).name + ": " + String(aufgabe).slice(0, 600);
export const letzteAufgabe = (t) => { const s = String(t || "").split(VERLAUF).filter((a) => a.startsWith("Zuarbeit von ")).pop() || "", m = /^Zuarbeit von [\s\S]*\nAufgabe für \S+: ([^\n]+)$/.exec(s); return m ? m[1] : ""; };
