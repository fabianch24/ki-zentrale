// Recherche der Mitarbeiter (28.12.2026): Das Gefundene muss mit klarem Rahmen beim Modell ankommen, eine gescheiterte Suche darf nie zu ausgedachten Fakten führen.
import { erstelleAnschluss, vonFirestore, zuFirestore } from "../netlify/functions/mcp/anschluss.mjs";
let n = 0, fehler = 0; const ok = (b, t) => { n++; if (!b) { fehler++; console.log("FEHLER " + t); } };
const START = Date.UTC(2026, 11, 16, 10, 0, 0); let uhr = START; Date.now = () => uhr;
async function lauf(eintrag, suche, laeufe = 1, websuche = ["w"]) {
  const doc = { eintraege: { j1abc: { an: "gemini", ma: "jonas", s: "offen", t: 1, ...eintrag }, mb20261216: { x: "da", s: "erledigt", t: uhr, te: uhr } } }, gesehen = [], blobs = { zugang: JSON.stringify({ rt: "rt", uid: "u1" }) };
  const holen = async (url, opt = {}) => { url = String(url);
    if (url.includes("securetoken")) return new Response(JSON.stringify({ id_token: "idt" }), { status: 200 });
    if (opt.method === "PATCH") { const f = vonFirestore({ mapValue: { fields: JSON.parse(opt.body).fields } }).eintraege || {}; for (const [id, w] of Object.entries(f)) doc.eintraege[id] = { ...doc.eintraege[id], ...w }; return new Response("{}", { status: 200 }); }
    return new Response(JSON.stringify({ fields: zuFirestore(url.includes("daten/auftraege") ? doc : {}).mapValue.fields || {} }), { status: 200 }); };
  let suchen = 0; const fragen = [];
  const rolle = async (r, an) => { if (an.websuche) { suchen++; fragen.push({ r, x: an.nachrichten[0].text }); return suche(suchen); } if (/englische Suchanfrage/.test(an.system)) return { text: "google play testers requirement", id: "z" }; if (/Jonas/.test(an.system)) gesehen.push(an); return { text: "Fertige Antwort", id: "x" }; };
  const A = erstelleAnschluss({ env: (k) => (k === "WAECHTER" ? "aus" : "x"), holen, zentrale: { intern: { pruefeToken: () => null, ROLLEN: { allgemein: ["a"], team: ["t"], chat: ["c"], websuche, zentrale: ["z"] }, MODELLE: {}, rolle } }, material: {}, projekt: {}, firebase: { apiKey: "k", projectId: "p" }, speicher: { lies: async (k) => blobs[k] ?? null, schreib: async (k, v) => { blobs[k] = v; } } });
  for (let i = 0; i < laeufe; i++) { await A.arbeiter(); uhr += 300000; }
  return { e: doc.eintraege.j1abc, gesehen, suchen, fragen };
}
const treffer = { text: "Node 26 ist LTS bis April 2029.", quellen: [{ titel: "Node", url: "https://nodejs.org" }], id: "w" }, x = "Finde heraus, welche Node-Version LTS ist";
{ const { e, gesehen } = await lauf({ x }, () => treffer), t = gesehen[0].nachrichten[0].text;
  ok(e.s === "erledigt" && /nodejs\.org/.test(e.e) && /NUR von hier/.test(t) && /April 2029/.test(t) && !/nur nutzen wenn passend/.test(t), "Gefundenes kommt mit klarem Rahmen an, Quelle steht unter der Antwort"); }
{ const { e, gesehen, suchen } = await lauf({ x }, () => { uhr += 16000; return treffer; }, 2);
  ok(e.s === "erledigt" && suchen === 1 && e.nd === "" && /April 2029/.test(gesehen[0].nachrichten[0].text), "Langsame Suche: das Gefundene bleibt liegen, der nächste Lauf schreibt ohne neue Suche"); }
{ const { e, gesehen, suchen } = await lauf({ x }, () => { throw new Error("aus"); }, 2);
  ok(e.s === "erledigt" && suchen === 2 && /nicht geklappt/.test(gesehen[0].nachrichten[0].text), "Suche fällt aus: ein zweiter Versuch, dann ehrlich ohne Fakten aus dem Kopf"); }
{ const { suchen, e } = await lauf({ x: "Test" }, () => treffer); ok(suchen === 0 && e.s === "erledigt", "Ein Gruß löst keine Suche aus"); }
{ const { fragen } = await lauf({ x }, () => treffer, 1, ["gemini-x", "groq-x"]), g = fragen.find((f) => f.r[0] === "gemini-x"), q = fragen.find((f) => f.r[0] === "groq-x");
  ok(fragen.length === 2 && g.x === x && /auf Englisch nach: google play testers requirement/.test(q.x) && q.x.includes(x), "Zwei Suchen: eine deutsch, eine mit englischer Suchanfrage"); }
console.log(fehler ? fehler + " von " + n + " Prüfungen fehlgeschlagen" : "Recherche: alle " + n + " Prüfungen bestanden."); process.exit(fehler ? 1 : 0);
