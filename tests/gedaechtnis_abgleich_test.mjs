// Projektstand-Abgleich (ab 24.12.2026): Repo-Stand landet ohne Zutun im Gedächtnisnetz, Handeinträge bleiben, höchstens stündlich.
import { erstelleAnschluss, vonFirestore, zuFirestore } from "../netlify/functions/mcp/anschluss.mjs";
let n = 0, fehler = 0, uhr = Date.UTC(2026, 11, 24, 10), schreiben = 0, titel = "Sideout: Meldungen oben";
const ok = (b, t) => { n++; if (!b) { fehler++; console.log("FEHLER " + t); } };
let netz = { v: 1, knoten: { fabian: { n: "Fabian", typ: "person", f: [] }, kraftbuch: { n: "Kraftbuch", typ: "projekt", p: "kraftbuch", f: ["Gym-App fürs iPhone", "Stand (auto) 2026-12-01: alt"] } }, kanten: [] };
const holen = async (url, opt = {}) => {
  url = String(url);
  if (url.includes("securetoken")) return new Response(JSON.stringify({ id_token: "idt" }), { status: 200 });
  if (url.includes("ki-gedaechtnis")) { if (opt.method === "PATCH") { schreiben++; netz = vonFirestore({ mapValue: { fields: JSON.parse(opt.body).fields } }); return new Response("{}", { status: 200 }); } return new Response(JSON.stringify({ fields: zuFirestore(netz).mapValue.fields, updateTime: "u" }), { status: 200 }); }
  if (url.includes("/commits")) return new Response(JSON.stringify([{ commit: { message: "Merge pull request #1", committer: { date: "2026-12-24T09:00:00Z" } } }, { commit: { message: titel + "\n\nmehr", committer: { date: "2026-12-24T08:00:00Z" } } }]), { status: 200 });
  if (url.includes("/volleyball/contents")) return new Response("# Ü\n## Offen\n1. Fabian testet am iPhone: Aussehen. Mehr Text.\n2. KI einschalten.\n## Tests\n- nicht offen\n", { status: 200 });
  if (url.includes("/contents")) return new Response("# Ü\n## Stand\n- Offen: Format der Klausur unbekannt.\n", { status: 200 });
  return new Response("{}", { status: 404 });
};
const blobs = {}, speicher = { lies: async (k) => blobs[k] ?? null, schreib: async (k, v) => { blobs[k] = v; } };
const A = erstelleAnschluss({ env: (k) => (k === "GITHUB_TOKEN" ? "x" : ""), holen, zentrale: { intern: { pruefeToken: () => null, ROLLEN: {}, MODELLE: {} } }, material: {}, projekt: {}, firebase: { apiKey: "k", projectId: "p" }, speicher, jetzt: () => uhr });
const such = () => A.intern.werkzeug("gedaechtnis_suchen", { suche: "Volleyball" }, { rt: "rt", uid: "u1" });
const r = await such();
ok(/Sideout/.test(r) && /Meldungen oben/.test(r) && /Fabian testet am iPhone: Aussehen\. ·? ?/.test(r), "Volleyball ist ohne Zutun im Netz: " + r.slice(0, 300));
ok(netz.knoten.sideout && netz.kanten.some((e) => e.zu === "sideout" && e.von === "fabian"), "neuer Projektknoten ist angebunden");
ok(!/nicht offen|Mehr Text/.test(netz.knoten.sideout.f.join()), "nur der Abschnitt Offen, je Punkt der erste Satz");
ok(netz.knoten.kraftbuch.f[0] === "Gym-App fürs iPhone" && !netz.knoten.kraftbuch.f.some((f) => /alt$/.test(f)) && netz.knoten.kraftbuch.f.some((f) => /Format der Klausur/.test(f)), "Handeintrag bleibt, alter Auto-Fakt ersetzt");
const vorher = schreiben; titel = "Neu"; await such();
ok(schreiben === vorher, "innerhalb einer Stunde kein zweiter Abgleich");
uhr += 3700000; await such();
ok(netz.knoten.sideout.f.filter((f) => /^Stand \(auto/.test(f)).length === 1 && /„Neu“/.test(netz.knoten.sideout.f.join()), "nach einer Stunde ersetzt, nicht angehängt");
const v2 = schreiben; uhr += 3700000; await such();
ok(schreiben === v2, "ohne Änderung wird nichts geschrieben");
console.log(n + " Prüfungen, " + fehler + " Fehler"); process.exit(fehler ? 1 : 0);
