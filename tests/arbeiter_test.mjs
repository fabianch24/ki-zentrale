Date.now = () => Date.UTC(2026, 11, 16, 10, 0, 0); // feste Zeit (Mittwoch 10 Uhr UTC), damit Morgenbriefing und Wächter nicht von der Tageszeit abhängen
// Gemini-Arbeiter und Router (ab 11.12.2026): geplante Funktion beantwortet Aufträge „für Gemini“, „automatisch“ geht bei Code-Arbeit an Claude.
import { erstelleAnschluss, protokollBericht, vonFirestore, zuFirestore } from "../netlify/functions/mcp/anschluss.mjs";
let n = 0, fehler = 0;
const ok = (b, t) => { n++; if (!b) { fehler++; console.log("FEHLER " + t); } };
const FIREBASE = { apiKey: "k", projectId: "p" };
let doc = { eintraege: {
  a1abc: { x: "Fasse die Selbstwirksamkeit in drei Sätzen zusammen", an: "gemini", s: "offen", t: 1 },
  a2abc: { x: "Ändere im Repo kraftbuch die Pausenuhr und pushe es", an: "auto", s: "offen", t: 2 },
  a3abc: { x: "Übersetze: guten Tag", an: "auto", s: "offen", t: 3 },
  a4abc: { x: "für Claude", an: "claude", s: "offen", t: 4 },
  a6abc: { x: "uralt", an: "gemini", s: "erledigt", t: 1, te: 1 },
  a7abc: { x: "Doppelt?", an: "egal", s: "arbeit", wer: "Codex", t: 1, te: Date.now() - 600000 },
  a8abc: { x: "Wochenplan für 5 Tage", an: "gemini", s: "offen", t: 5 },
  a5abc: { x: "Wochenrückblick", an: "gemini", s: "erledigt", t: 1, te: Date.now() - 2 * 864e5, rh: "taeglich" } } };
let netzPatch = null;
// Protokoll mit 500 Zeilen (je eine pro Minute, jede zehnte ein Fehler): der Arbeiter kürzt auf 300 und zählt den Rest in Tagessummen
const prot = { e: Object.fromEntries(Array.from({ length: 500 }, (_, i) => ["z" + i, { t: Date.now() - i * 60000, wer: "claude", w: "repo_lesen", p: "kraftbuch", ms: 100, ok: i % 10 !== 0, n: 5 }])), t: { d20261001: { n: 7 } } };
const holen = async (url, opt = {}) => {
  url = String(url);
  if (url.includes("daten/protokoll")) {
    if (opt.method !== "PATCH") return new Response(JSON.stringify({ fields: zuFirestore(prot).mapValue.fields }), { status: 200 });
    const neu = vonFirestore({ mapValue: { fields: JSON.parse(opt.body).fields } });
    for (const [, feld, id] of url.matchAll(/updateMask\.fieldPaths=(e|t)\.(\w+)/g)) { if (neu[feld] && neu[feld][id]) prot[feld][id] = neu[feld][id]; else delete prot[feld][id]; }
    return new Response("{}", { status: 200 });
  }
  if (url.includes("securetoken")) return new Response(JSON.stringify({ id_token: "idt" }), { status: 200 });
  if (url.includes("ki-gedaechtnis") && !opt.method) { const morgen = new Date(Date.now() + 864e5).toISOString().slice(0, 10); return new Response(JSON.stringify({ fields: zuFirestore({ knoten: { k1: { n: "Abgabe Sb2 A5 " + morgen, typ: "termin", p: "studium" }, k2: { n: "Test Eins", typ: "fakt" }, k3: { n: "test-eins", typ: "fakt" }, lang: { n: "Langer Knoten", typ: "fakt", f: Array.from({ length: 11 }, (_, i) => "Fakt " + i + " " + "x".repeat(140)).concat(["Achtung: wichtig"]) } }, kanten: [] }).mapValue.fields }), { status: 200 }); }
  if (opt.method === "PATCH" && JSON.parse(opt.body).fields.knoten) { netzPatch = { url, f: vonFirestore({ mapValue: { fields: JSON.parse(opt.body).fields } }).knoten }; return new Response("{}", { status: 200 }); }
  if (opt.method === "PATCH" && Object.keys(JSON.parse(opt.body).fields).length === 0) { delete doc.eintraege[/eintraege\.(\w+)/.exec(url)[1]]; return new Response("{}", { status: 200 }); }
  if (opt.method === "PATCH") { const f = vonFirestore({ mapValue: { fields: JSON.parse(opt.body).fields } }).eintraege; for (const [id, w] of Object.entries(f)) doc.eintraege[id] = { ...doc.eintraege[id], ...w }; return new Response("{}", { status: 200 }); }
  return new Response(JSON.stringify({ fields: zuFirestore(doc).mapValue.fields }), { status: 200 });
};
const blobs = {};
const speicher = { lies: async (k) => blobs[k] ?? null, schreib: async (k, v) => { blobs[k] = v; } };
const zentrale = { intern: { pruefeToken: () => null, ROLLEN: { allgemein: 1 }, MODELLE: {}, rolle: async (r, an) => /in Fabians KI-Team/.test(an.system) && /Mach das Fenster auf/.test(an.nachrichten[0].text) ? { text: "AN_CLAUDE: Fenster am PC öffnen", id: "x" } : ({ text: /Karteikarten/.test(an.system) ? 'Hier: [{"f":"Was ist ein Morphem?","a":"Kleinste bedeutungstragende Einheit.","q":"Folie 26"},{"f":"","a":"leer"}]' : "Kurze Antwort", id: "gem" }) } };
const A = erstelleAnschluss({ env: () => "x", holen, zentrale, material: {}, projekt: {}, firebase: FIREBASE, speicher });
ok(A.intern.route("Ändere im Repo die Datei") === "claude" && A.intern.route("Übersetze guten Tag") === "gemini" && A.intern.route("Fasse die Vorlesung zusammen") === "gemini", "Router: Code und Repos an Claude, Texte an Gemini");
ok(["kannst du claude öffnen", "bitte ändere die Überschrift", "Öffne am PC den Ordner", "behebe das"].every((x) => A.intern.route(x) === "claude") && ["was wären die nächsten sinnvollen Schritte", "Erkläre Epik und Dramatik", "Schreibe eine Testnachricht"].every((x) => A.intern.route(x) === "gemini"), "Router: Handlungen an Claude, auch mit Umlaut am Wortanfang");
ok((await A.arbeiter()).includes("kein Zugang"), "Ohne gemerkten Zugang passiert nichts");
blobs.zugang = JSON.stringify({ rt: "rt", uid: "u1" });
const r = await A.arbeiter();
const e = doc.eintraege;
ok(e.a1abc.s === "erledigt" && e.a1abc.e === "Kurze Antwort" && e.a1abc.wer === "Gemini" && /Antwort von/.test(e.a1abc.b), "Gemini beantwortet den Auftrag mit Beleg: " + r);
ok(e.a2abc.an === "claude" && e.a2abc.s === "offen", "automatisch + Code: wird an Claude geroutet");
ok(e.a3abc.an === "gemini" && e.a3abc.s === "erledigt", "automatisch + Text: Gemini erledigt (zweiter Auftrag im selben Lauf)");
ok(e.a4abc.s === "offen" && e.a4abc.an === "claude", "Aufträge für Claude bleiben unberührt");
ok(typeof e.a4abc.v === "string" && e.a4abc.v.length > 0, "Auftrag für Claude bekommt Vorarbeit (Treffer aus Gedächtnis/Doku)");
ok(Object.keys(e).some((k) => /^mb\d{8}$/.test(k) && e[k].s === "erledigt"), "Morgenbriefing wird einmal am Tag angelegt");
ok(e.a5abc.rh === "" && Object.entries(e).some(([k, y]) => k !== "a5abc" && y.x === "Wochenrückblick" && y.rh === "taeglich"), "Wiederkehrender Auftrag: nach Erledigung entsteht eine frische Kopie");
ok(Object.keys(e).some((k) => /^fw\d{8}/.test(k) && e[k].an === "gemini"), "Fristen-Wächter: Frist morgen wird zum Auftrag");
ok(!e.a6abc, "Aufräumen: erledigter Auftrag über 30 Tage wird entfernt");
const zg = { rt: "rt", uid: "u1" };
ok(/schon Codex/.test(await A.intern.werkzeug("auftrag_melden", { kennung: "a7abc", stand: "arbeit", wer: "Claude" }, zg)) && e.a7abc.wer === "Codex", "Einzelner Gewinner: übernommener Auftrag wird nicht doppelt genommen");
ok(/angelegt/.test(await A.intern.werkzeug("auftrag_neu", { text: "Neu per Werkzeug", an: "auto", rhythmus: "woechentlich" }, zg)) && Object.values(e).some((y) => y.x === "Neu per Werkzeug" && y.rh === "woechentlich" && y.s === "offen"), "auftrag_neu legt einen Auftrag mit Rhythmus an");
const NZ = { knoten: { a: { n: "Prüfungsanmeldung", typ: "termin", f: ["bis 31.01.2027 im Campusmanagement"], a: [], t: 1 }, b: { n: "Kraftbuch", typ: "projekt", f: ["Gym-App fürs iPhone"], a: [], t: Date.now() }, c: { n: "Netlify", typ: "ding", f: ["Veröffentlichen über deploy-site"], a: [], t: Date.now() } }, kanten: [] };
ok(/Prüfungsanmeldung/.test(A.intern.netzText(NZ, "Wann ist die Klausur-Anmeldung?", 3, false)), "Suche: Synonym Klausur findet Prüfungsanmeldung");
ok(/Kraftbuch/.test(A.intern.netzText(NZ, "Trainingsplänen", 3, false)) && /Netlify/.test(A.intern.netzText(NZ, "veröffentlichen", 3, false)), "Suche: Wortstamm und Umlaut (Trainingspläne, veröffentlichen)");
ok(/Keine passenden/.test(A.intern.netzText(NZ, "Kaffeemaschine", 3, false)), "Suche: kein Treffer bleibt kein Treffer");
{ // Sparsam: viele Nachbarn verdrängen keinen Treffer, Kanten nur an Treffern und höchstens 20
  const G = { knoten: { h: { n: "Zielknoten", typ: "ding", f: ["x"] } }, kanten: [] };
  for (let i = 0; i < 40; i++) { G.knoten["n" + i] = { n: "Nachbar" + i, typ: "ding", f: ["Achtung: y"] }; G.kanten.push({ von: "h", zu: "n" + i, rel: "hat", z: 1 }); if (i) G.kanten.push({ von: "n" + (i - 1), zu: "n" + i, rel: "neben", z: 9 }); }
  const t = A.intern.netzText(G, "Zielknoten", 6, false), v = A.intern.netzText(G, "Zielknoten", 6, true);
  ok(/- Zielknoten/.test(t) && !/→ neben →/.test(t) && (t.match(/→ hat →/g) || []).length === 11 && /→ neben →/.test(v), "Suche: Treffer bleibt, Kanten nur an Treffern, voll zeigt mehr");
}
blobs.arbeiterlauf = String(Date.now()); ok((await A.arbeiter()).includes("läuft schon"), "Sperre: zweiter Lauf direkt danach wird übersprungen");
doc.eintraege.zfen = { x: "Mach das Fenster auf", an: "auto", s: "offen", t: 2 };
blobs.arbeiterlauf = "0"; await A.arbeiter();
ok(e.zfen.s === "offen" && e.zfen.an === "claude" && /Fenster am PC öffnen/.test(e.zfen.r), "Gemini kann es nicht: Auftrag geht an Claude statt als erledigt zu gelten");
{ // Claude-Start im ganzen Lauf: „automatisch“ geht an Claude und startet im selben Durchgang, von einer KI Angelegtes nicht
  const rufe = [], v = { CLAUDE_START_URL: "https://api.anthropic.com/v1/claude_code/routines/trig_01Abc/fire", CLAUDE_START_TOKEN: "nur-fuer-den-test-1234567890" };
  const B = erstelleAnschluss({ env: (k) => v[k] || "x", holen: async (u, o) => String(u).startsWith("https://api.anthropic.com/") ? (rufe.push(JSON.parse(o.body).text), new Response(JSON.stringify({ claude_code_session_url: "https://claude.ai/code/session_01Xyz" }), { status: 200 })) : holen(u, o), zentrale, material: {}, projekt: {}, firebase: FIREBASE, speicher });
  const merk = doc.eintraege; doc.eintraege = { b1abc: { x: "Ändere im Repo kraftbuch die Pausenuhr", an: "auto", s: "offen", t: Date.now() }, b2abc: { x: "für Claude", an: "claude", s: "offen", t: Date.now(), wer0: "claude" } };
  blobs.arbeiterlauf = "0"; const info = {}; await B.arbeiter(50000, info); const d = doc.eintraege;
  ok(rufe.join() === "Auftrag b1abc" && d.b1abc.an === "claude" && d.b1abc.cs && d.b1abc.cl && !d.b2abc.cs && info.claude === "Claude fängt an.", "Claude-Start: automatisch zugeteilt und gleich gestartet, KI-Auftrag wartet auf Fabian: " + rufe.join());
  const t = await B.intern.werkzeug("auftraege_lesen", { kennung: "b1abc" }, zg), t2 = await B.intern.werkzeug("auftraege_lesen", { kennung: "b2abc" }, zg);
  ok(/^1 Aufträge/.test(t) && /von Fabian/.test(t) && /angelegt von einer KI/.test(t2), "auftraege_lesen: ein einzelner Auftrag mit Herkunft");
  doc.eintraege = merk; }
ok(e.a8abc.s === "erledigt" && /Wochenplan/.test(e.a8abc.b), "Vorlage Wochenplan: Auftrag wird mit dem Werkzeug wochenplan beantwortet");
const lk = await A.intern.werkzeug("lernkarten", { thema: "Morpheme", text: "Ein Morphem ist die kleinste bedeutungstragende Einheit (Folie 26).", anzahl: 5 }, zg);
ok(/^1 Karten/.test(lk) && /Was ist ein Morphem/.test(lk) && /"ungeprueft":true/.test(lk), "lernkarten: JSON aus der Modellantwort, leere Karten verworfen");
// Abschluss-Zusammenfassung (Feld z): nur bei langen Ergebnissen, Modell oder Rückfall auf die ersten Sätze
doc.eintraege.zlang = { x: "Langer Auftrag", an: "claude", s: "arbeit", wer: "Claude", t: 1, te: 1 }; doc.eintraege.zkurz = { x: "Kurzer Auftrag", an: "claude", s: "arbeit", wer: "Claude", t: 1, te: 1 }; doc.eintraege.zfall = { x: "Rückfall", an: "claude", s: "arbeit", wer: "Claude", t: 1, te: 1 };
const lang = "Ich habe die Pausenuhr im Kraftbuch vergrößert und getestet. " + "Weitere Einzelheiten zur Umsetzung stehen im Commit. ".repeat(10);
await A.intern.werkzeug("auftrag_melden", { kennung: "zlang", stand: "erledigt", ergebnis: lang, beleg: "x" }, zg);
await A.intern.werkzeug("auftrag_melden", { kennung: "zkurz", stand: "erledigt", ergebnis: "Fertig.", beleg: "x" }, zg);
ok(doc.eintraege.zlang.z === "Kurze Antwort" && doc.eintraege.zlang.e.length > 300, "Abschluss: langes Ergebnis bekommt Kurzfassung (z) vom Modell");
ok(doc.eintraege.zkurz.z === undefined, "Abschluss: kurzes Ergebnis braucht keine Kurzfassung");
const rolleAlt = zentrale.intern.rolle; zentrale.intern.rolle = async () => { throw new Error("aus"); };
await A.intern.werkzeug("auftrag_melden", { kennung: "zfall", stand: "erledigt", ergebnis: lang, beleg: "x" }, zg); zentrale.intern.rolle = rolleAlt;
ok(/^Ich habe die Pausenuhr im Kraftbuch vergrößert und getestet\.$/.test(doc.eintraege.zfall.z || ""), "Abschluss: ohne Modell zählen die ersten Sätze: " + doc.eintraege.zfall.z);
{ const summe = Object.values(prot.t).reduce((a, d) => a + d.n, 0), rest = Object.keys(prot.e).length;
  ok(rest === 300 && summe === 200 && !prot.t.d20261001, "Protokoll: auf 300 Zeilen gekürzt, 200 in Tagessummen gezählt, alte Tage entfernt (" + rest + "/" + summe + ")");
  const b = protokollBericht(prot.e, 7, Date.now(), prot.t);
  ok(/: 500 Aufrufe, 50 Fehler/.test(b) && /Je Projekt: kraftbuch 500/.test(b), "Rückblick zählt gekürzte Zeilen mit: " + b.split("\n")[0]); }
{ // Teambesprechung und Gegenprüfung (28.12.2026)
  doc = { eintraege: { b1abc: { x: "Teambesprechung", an: "gemini", ma: "klara", s: "offen", t: 1 }, g1abc: { x: "Schreib eine lange Erklärung zur Silbe", an: "gemini", ma: "emil", s: "offen", t: 2 } } };
  let urteile = 0;
  const z2 = { intern: { ...zentrale.intern, ROLLEN: { allgemein: 1, team: 2, stark: 3, chat: 4, code: 5 }, rolle: async (r, an) => /berichtest in der Teambesprechung/.test(an.system) ? { text: "Offen ist X. Nächster Schritt: Y." } : /leitest die Teambesprechung/.test(an.system) ? { text: "FAZIT: X zuerst.\nBESCHLUSS: Mila: Erkläre X." } : /Du prüfst das Ergebnis/.test(an.system) ? (urteile++, { text: "MANGEL: Das Beispiel fehlt." }) : /Die Gegenprüfung fand/.test(an.nachrichten[0].text) ? { text: "Verbessert, mit Beispiel. " + "a".repeat(220) } : /Fasse das Ergebnis/.test(an.system) ? { text: "Kurz." } : { text: "Erster Entwurf. " + "b".repeat(220) } } };
  const B = erstelleAnschluss({ env: (k) => (k === "MORGENBRIEFING" || k === "WAECHTER" ? "aus" : "x"), holen, zentrale: z2, material: {}, projekt: {}, firebase: FIREBASE, speicher });
  blobs.arbeiterlauf = "0"; await B.arbeiter(50000);
  const b = doc.eintraege.b1abc, g = doc.eintraege.g1abc;
  ok(b.s === "erledigt" && b.bs.b.length >= 1 && b.bs.f === "X zuerst." && b.bs.k[0].ma === "mila" && /Beschlüsse/.test(b.e) && b.pr === true, "Teambesprechung: Berichte, Fazit und Beschlüsse gespeichert " + JSON.stringify(b).slice(0, 200));
  ok(g.s === "erledigt" && /^Verbessert/.test(g.e) && g.gp === "klara" && g.gb === true && urteile === 1, "Gegenprüfung: Mangel führt zu einer Nachbesserung " + JSON.stringify(g).slice(0, 200)); }
console.log(fehler ? `Arbeiter: ${fehler} von ${n} fehlgeschlagen.` : `Arbeiter: alle ${n} Prüfungen bestanden.`); process.exit(fehler ? 1 : 0);
