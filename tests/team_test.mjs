// KI-Team (ab 27.12.2026): Zuteilung, Spalten, Anweisung mit Gelerntem, Rückfrage mit Knöpfen, Nachsehen je Person, langes Video, Karteikarten. Ohne Netz und ohne echte Modelle.
Date.now = () => Date.UTC(2026, 11, 16, 1, 0, 0); // 2 Uhr nachts in Frankfurt: noch kein Morgenbriefing
import { erstelleAnschluss, vonFirestore, zuFirestore } from "../netlify/functions/mcp/anschluss.mjs";
import { TEAM, ABTEILUNGEN, zuteilen, zustaendig, spalte, regelDazu, anweisungFuer, rueckfrage, kollegen, weitergabe, letzteAufgabe, ohneVerlauf, mitZuarbeit } from "../kern/team.mjs";
let n = 0, fehler = 0; const ok = (b, t) => { n++; if (!b) { fehler++; console.log("FEHLER " + t); } };
const faelle = { klara: ["Wochenplan für die nächsten 7 Tage", "Morgenbriefing 2026-12-27 (automatisch)", "Frist in 2 Tagen (2027-01-13): Abgabe 5. Checkliste, welche Unterlagen helfen?", "Was ist heute am wichtigsten?", "irgendwas"], paul: ["Fasse meine neuen Uni-Mails zusammen", "Schreib eine Antwort auf diese Nachricht"], mila: ["Karteikarten zum Thema Morphem", "Erkläre mir einfach: Epik", "Fasse die Vorlesung 3 zusammen"], jonas: ["Lohnt sich das? https://vm.tiktok.com/abc", "Recherchiere Preise"], emil: ["Fünf Verbesserungen für das Kraftbuch", "Store-Text für Sideout"] };
for (const [id, l] of Object.entries(faelle)) for (const x of l) ok(zuteilen(x) === id, "Zuteilung: „" + x + "“ an " + id + ", war " + zuteilen(x));
ok(TEAM.every((m) => ABTEILUNGEN.some(([a]) => a === m.abt) && (m.wer !== "frei" || m.anweisung)) && new Set(TEAM.map((m) => m.id)).size === TEAM.length, "Team vollständig");
ok(zustaendig({ an: "codex", x: "Mail" }) === "codex" && zustaendig({ an: "gemini", ma: "emil", x: "Mail" }) === "emil" && zustaendig({ an: "gemini", ma: "constructor", x: "Mail" }) === "paul", "zuständig: Feld ma, dann KI, dann Text");
const J = Date.now(); ok(spalte({ s: "erledigt", pr: true, te: J - 1000 }, J) === "du" && spalte({ s: "erledigt", pr: true, te: J - 8 * 864e5 }, J) === "fertig" && spalte({ s: "erledigt" }, J) === "fertig" && spalte({ s: "frage" }, J) === "du" && spalte({}, J) === "offen", "Spalten, nach 7 Tagen gilt ein Ergebnis als angesehen");
let r = []; for (let i = 0; i < 15; i++) r = regelDazu(r, "Regel " + i, i); r = regelDazu(r, "Regel 14", 99); ok(r.length === 12 && r[0].x === "Regel 3" && regelDazu(r, "  ", 1) === r, "höchstens 12 Regeln, nichts doppelt oder leer");
ok(/^Du hilfst[\s\S]*- Kürzer$/.test(anweisungFuer("mila", { mila: { r: [{ x: "Kürzer" }] } })) && anweisungFuer("mila", { mila: { a: "Eigene" } }) === "Eigene" && anweisungFuer("claude", {}) === "", "Anweisung samt Gelerntem");
const f = rueckfrage("**FRAGE: Für welches Fach?**\n- Deutsch\n- **Mathe**\n- c\n- d"); ok(f.frage === "Für welches Fach?" && f.op.join() === "Deutsch,Mathe,c" && rueckfrage("Die FRAGE: ist offen") === null, "Rückfrage gelesen");

let doc = { eintraege: {
  t1abc: { x: "Erkläre mir einfach: Morphem", an: "auto", s: "offen", t: 1 }, t2abc: { x: "Schreib eine Absage an Dozent Meier", an: "gemini", ma: "paul", s: "offen", t: 2 } } }, team = { m: { mila: { r: [{ x: "Immer mit Reim", t: 1 }] }, claude: { r: [{ x: "Nie ohne Test", t: 1 }] } } };
const holen = async (url, opt = {}) => { url = String(url);
  if (url.includes("securetoken")) return new Response(JSON.stringify({ id_token: "idt" }), { status: 200 });
  if (url.includes("tiktok")) return new Response("weg", { status: 404 });
  if (url.includes("daten/team")) return new Response(JSON.stringify({ fields: zuFirestore(team).mapValue.fields }), { status: 200 });
  if (!url.includes("daten/auftraege")) return new Response(JSON.stringify({ fields: {} }), { status: 200 });
  if (opt.method === "PATCH") { /* Maske eintraege.<id> ersetzt den ganzen Eintrag, wie in Firestore */ const g = vonFirestore({ mapValue: { fields: JSON.parse(opt.body).fields } }).eintraege || {}; for (const [id, w] of Object.entries(g)) doc.eintraege[id] = { ...(url.endsWith("=eintraege." + id) ? {} : doc.eintraege[id]), ...w }; return new Response("{}", { status: 200 }); }
  return new Response(JSON.stringify({ fields: zuFirestore(doc).mapValue.fields }), { status: 200 }); };
const gesehen = []; let antwort = () => "Kurze Antwort";
const zentrale = { intern: { pruefeToken: () => null, ROLLEN: { allgemein: 1 }, MODELLE: {}, index: null, rolle: async (x, an) => { gesehen.push(an); return { text: antwort(an), id: "gem" }; } } };
const blobs = {}; const speicher = { lies: async (k) => blobs[k] ?? null, schreib: async (k, v) => { blobs[k] = v; } };
const A = erstelleAnschluss({ env: (k) => (k === "WAECHTER" ? "aus" : ""), holen, zentrale, material: {}, projekt: {}, firebase: { apiKey: "k", projectId: "p" }, speicher });
blobs.zugang = JSON.stringify({ rt: "rt", uid: "u1" }); const lauf = async () => { blobs.arbeiterlauf = "0"; gesehen.length = 0; return A.arbeiter(); }, e = doc.eintraege;
antwort = (an) => (/Du bist Paul/.test(an.system) ? "FRAGE: Welcher Termin?\n- Dienstag\n- Mittwoch" : "Ein Morphem ist die kleinste Einheit.");
await lauf();
ok(e.t1abc.ma === "mila" && e.t1abc.s === "erledigt" && e.t1abc.pr === true && gesehen.some((g) => /Du bist Mila \(Lernhilfe\)/.test(g.system) && /- Immer mit Reim/.test(g.system)), "Auto geht an Mila, mit gelernter Regel, Ergebnis zum Ansehen");
ok(e.t2abc.s === "frage" && e.t2abc.e === "Welcher Termin?" && e.t2abc.op.join() === "Dienstag,Mittwoch" && e.t2abc.wer === "Paul", "Paul fragt mit zwei Antworten");
Object.assign(e.t2abc, { s: "offen", op: [], x: e.t2abc.x + "\n\nRückfrage: Welcher Termin?\nAntwort von Fabian: Dienstag" }); antwort = () => "Entwurf"; await lauf();
ok(e.t2abc.s === "erledigt" && e.t2abc.e === "Entwurf" && gesehen.some((g) => /schon geantwortet/.test(g.system) && !/mit „FRAGE:“/.test(g.system)), "nach der Antwort wird geliefert, nicht noch einmal gefragt");
e.t3abc = { x: "Ideen zum Kraftbuch\n\nBisheriges Ergebnis: alt\nRückmeldung von Fabian: kürzer", an: "gemini", ma: "emil", s: "offen", t: 3 }; await lauf(); ok(e.t3abc.s === "erledigt" && gesehen.some((g) => /Du bist Emil/.test(g.system) && /letzte Rückmeldung ein/.test(g.system)), "Rückmeldung wird eingearbeitet");
e.t4abc = { x: "Täglicher Blick", an: "gemini", s: "offen", t: 4, rh: "taeglich" }; await lauf(); ok(e.t4abc.s === "erledigt" && e.t4abc.pr === false, "Wiederholtes muss Fabian nicht jedes Mal abnicken");
const zg = { rt: "rt", uid: "u1" }, w = A.intern.werkzeug;
await w("auftrag_neu", { text: "Test an Emil", mitarbeiter: "emil" }, zg); ok(Object.values(e).some((x) => x.x === "Test an Emil" && x.ma === "emil" && x.an === "gemini"), "auftrag_neu mit Mitarbeiter");
e.t5abc = { x: "Baue etwas", an: "claude", s: "offen", t: 5 }; ok(/- Nie ohne Test/.test(await w("auftraege_lesen", { fuer: "claude" }, zg)), "Claude bekommt Gelerntes mit den Aufträgen");
await w("auftrag_melden", { kennung: "t5abc", stand: "frage", ergebnis: "Rot oder blau?", optionen: ["Rot", "Blau", "", 5] }, zg); ok(e.t5abc.op.join() === "Rot,Blau", "auftrag_melden: Frage mit Antwortknöpfen");
await w("auftrag_melden", { kennung: "t5abc", stand: "erledigt", ergebnis: "fertig", beleg: "Test" }, zg); ok(e.t5abc.pr === true, "auftrag_melden: erledigt heißt zum Ansehen");
await w("auftrag_melden", { kennung: "t5abc", stand: "erledigt", ansehen: false }, zg); ok(!e.t5abc.pr && e.t5abc.s === "erledigt", "auftrag_melden: Proben kommen nicht auf den Start");
ok(A.intern.route("Fünf Ideen für die App") === "gemini" && A.intern.route("Setze die Ideen in der App um, ändere den Code") === "claude" && A.intern.route("Teste die App") === "claude", "Ideen gehen an Emil, Bauen an Claude");
// Gefunden mit echten Aufträgen am 27.12.2026: „Test: …“ und Adressen mit „app“ landeten bei Claude
const wohin = (x) => (A.intern.route(x) === "claude" ? "claude" : zuteilen(x));
for (const [x, soll] of [["Hilf mir für den Test in Arithmetik", "mila"], ["Teste mich zu Phonemen", "mila"], ["Test: Erstelle 5 Karteikarten zum Thema Phonem", "mila"], ["Was steht auf https://example.com/app/update", "jonas"], ["Such mir drei Quellen zu Literaturdidaktik", "jonas"],
  ["Schreib eine Einladung", "emil"], ["Schreib eine Mail an meinen Tutor", "paul"], ["Schreib mir einen Lernzettel zu Epik", "mila"], ["Ändere im Kraftbuch die Farbe", "claude"], ["Bau eine neue Seite in Sideout", "claude"], ["Teste die Volleyball-App", "claude"], ["Plane meine Woche", "klara"]]) ok(wohin(x) === soll, "Zuteilung: " + x + " → " + wohin(x));
// Video gerade nicht lesbar: weiter versuchen statt Fabian zu fragen, nach vier Versuchen ehrlich aufgeben
{ const B = erstelleAnschluss({ env: (k) => (k === "WAECHTER" ? "aus" : k === "GEMINI_API_KEY" ? "g" : ""), holen, zentrale, material: {}, projekt: {}, firebase: { apiKey: "k", projectId: "p" }, speicher });
  e.v1abc = { x: "Worum geht es? https://vm.tiktok.com/abc/", an: "auto", s: "offen", t: 9 }; antwort = () => "FRAGE: Was ist drin?";
  blobs.arbeiterlauf = "0"; await B.arbeiter(); ok(e.v1abc.ma === "jonas" && e.v1abc.s === "offen" && e.v1abc.vf === 1, "Video gestört: bleibt offen, Versuch 1");
  for (let i = 0; i < 3; i++) { blobs.arbeiterlauf = "0"; await B.arbeiter(); } ok(e.v1abc.s === "erledigt" && /vier Versuchen/.test(e.v1abc.e), "Video gestört: nach vier Versuchen Schluss"); }
e.k1abc = { x: "Schreib eine Einladung", an: "auto", s: "offen", t: 10 }; antwort = () => "FRAGE: Wozu?\n- Geburtstag\n- Training"; await lauf(); ok(e.k1abc.s === "frage" && e.k1abc.op.length === 2 && !gesehen.some((g) => /Hintergrund aus Fabians/.test(g.nachrichten[0].text)), "Einladung: Rückfrage, ohne Projekt-Doku");
// Übergaben: nur bei erkennbar zwei Schritten, nie zurück, höchstens zweimal
const namen = (x, ma, st) => kollegen({ x, st }, ma).map((p) => p.id).join();
ok(namen("Schau dir https://x.de an und mach daraus Karteikarten", "jonas") === "klara,paul,mila,emil" && namen("Fasse meine Mails zusammen", "paul") === "" && namen("Erst schauen, dann schreiben", "emil", ["jonas"]) === "klara,paul,mila" && namen("Erst A, dann B", "emil", ["jonas", "mila"]) === "" && namen("Frag auch Emil", "jonas").includes("emil"), "Kollegen nur bei zwei Schritten, ohne Schleife");
{ const er = kollegen({ x: "a, dann b" }, "jonas"), g = weitergabe("Das Video zeigt X.\n\n**WEITER_AN: Emil: Schreib daraus einen Post.**", er);
  ok(g.an === "emil" && g.aufgabe === "Schreib daraus einen Post." && g.rest === "Das Video zeigt X." && weitergabe("Text\nWEITER_AN: Claude: Bau das", er).an === "" && weitergabe("Text ohne", er) === null, "Weitergabe gelesen, nur an erlaubte Kollegen");
  const t = mitZuarbeit("Kopf", "jonas", "Teil 1\n\nTeil 2", "emil", "Mach Y"); ok(letzteAufgabe(t) === "Mach Y" && ohneVerlauf(t) === "Kopf" && letzteAufgabe(t + "\n\nRückfrage: Wie lang?\nAntwort von Fabian: kurz") === "Mach Y" && letzteAufgabe("Kopf") === "", "Zuarbeit im Text wiederfinden"); }
e.u1abc = { x: "Recherchiere zu Epik und schreib daraus einen Post", an: "gemini", ma: "jonas", s: "offen", t: 11 }; antwort = (a) => (/Du bist Jonas/.test(a.system) ? "Epik erzählt.\nWEITER_AN: Emil: Schreib einen Post." : "Fertiger Post"); await lauf();
ok(e.u1abc.s === "offen" && e.u1abc.ma === "emil" && e.u1abc.st.join() === "jonas" && /Zuarbeit von Jonas: Epik erzählt\.\nAufgabe für Emil: Schreib einen Post\.$/.test(e.u1abc.x) && gesehen.some((g) => /WEITER_AN/.test(g.system) && /Emil \(Ideen und Texte\)/.test(g.system)), "Jonas übergibt an Emil");
await lauf(); ok(e.u1abc.s === "erledigt" && e.u1abc.e === "Fertiger Post" && e.u1abc.pr === true && gesehen.some((g) => /Du bist Emil/.test(g.system) && /nur die „Aufgabe für Emil“/.test(g.system) && /Stell keine Rückfragen/.test(g.system) && !/FRAGE:/.test(g.system)), "Emil liefert das Ergebnis");
e.u2abc = { x: "Erklär mir Epik", an: "gemini", ma: "mila", s: "offen", t: 12 }; antwort = () => "Epik.\nWEITER_AN: Emil: Schreib."; await lauf(); ok(e.u2abc.s === "erledigt" && e.u2abc.e === "Epik." && !gesehen.some((g) => /Kollegen:/.test(g.system)), "ein Schritt: keine Übergabe, Zeile entfernt");
console.log(fehler ? fehler + " von " + n + " Prüfungen fehlgeschlagen" : "Team: alle " + n + " Prüfungen bestanden."); process.exit(fehler ? 1 : 0);
