// KI-Schwarm: Plan lesen, Wellen, Ausfälle, Zusammenführen (ohne echte Modelle).
import { schwarm, planLesen } from "../netlify/functions/mcp/schwarm.mjs";
let n = 0; const ok = (b, t) => { if (!b) { console.error("FEHLER: " + t); process.exit(1); } n++; };
const plan = JSON.stringify({ teile: [
  { titel: "Liste", art: "analyse", nach: [], auftrag: "A" }, { titel: "Tests", art: "code", nach: [], auftrag: "B" },
  { titel: "Bericht", art: "text", nach: [1, 2], auftrag: "C" }], rest: [{ was: "Tests ausführen", claude: "haiku" }] });
const lauf = async (opt = {}) => {
  const rufe = [];
  const I = { MODELLE: { a: { name: "Modell A", familie: "a" }, b: { name: "Modell B", familie: "b" } },
    ROLLEN: Object.fromEntries(["schnell", "code", "stark", "deutsch", "pruefer", "allgemein"].map((k) => [k, ["a", "b"]])),
    rolle: async (liste, anfrage, o) => { const s = anfrage.system, u = anfrage.nachrichten[0].text; rufe.push({ s, u, o, liste });
      if (/Du verteilst/.test(s)) return { text: opt.plan ?? "Hier: " + plan, id: "a" };
      if (/führst die Teilergebnisse/.test(s)) { if (opt.pruefAus) throw new Error("aus"); return { text: "## Ergebnis\nfertig", id: "b" }; }
      if (opt.teilAus && u.includes("Dein Teil:\nB")) throw new Error("aus");
      return { text: "E-" + u.split("Dein Teil:\n")[1][0], id: liste[0] }; } };
  const text = await schwarm({ I, aufgabe: "Große Aufgabe", material: "MATERIAL".repeat(100), ende: Date.now() + 24000, jetzt: () => Date.now() });
  return { text, rufe };
};
const p = planLesen(plan); ok(p.teile.length === 3 && p.teile[2].nach.join() === "1,2" && p.rest[0].claude === "haiku", "Plan gelesen");
ok(planLesen("kein JSON") === null && planLesen('{"teile":[{"auftrag":"x","art":"quatsch","nach":[5,1]}]}').teile[0].art === "analyse", "Plan: Unsinn abgefangen");
let r = await lauf();
const dritter = r.rufe.find((x) => x.u.includes("Dein Teil:\nC"));
ok(dritter && /Ergebnis von Teil 1:\nE-A/.test(dritter.u) && /Ergebnis von Teil 2:\nE-B/.test(dritter.u), "abhängiger Teil bekommt die Ergebnisse");
ok(r.rufe.find((x) => x.u.includes("Dein Teil:\nB")).liste[0] === "b", "gleichzeitige Teile auf verschiedene Modelle verteilt");
ok(r.rufe.at(-1).o.nichtFamilie === "a" && /## Ergebnis/.test(r.text) && /Tests ausführen \(haiku\)/.test(r.text) && /3\. Bericht \(text\) → Modell A, nach 1\+2/.test(r.text) && /Material rund 200 Tokens/.test(r.text), "Prüfer, Rest für Claude, Team, Verbrauch");
r = await lauf({ teilAus: true }); ok(/2\. Tests \(code\) → nicht erledigt: ausfall/.test(r.text) && /## Ergebnis/.test(r.text), "ein Teil fällt aus, Rest läuft");
r = await lauf({ pruefAus: true }); ok(/Nicht geprüft/.test(r.text) && /E-C/.test(r.text), "Prüfer fällt aus: Teilergebnisse kommen trotzdem");
r = await lauf({ plan: "kaputt" }); ok(/Ganze Aufgabe/.test(r.text), "ohne Plan: ein Teil");
{ let versuch = 0; const I = { MODELLE: { a: { name: "A", familie: "a" } }, ROLLEN: Object.fromEntries(["schnell", "code", "stark", "deutsch", "pruefer", "allgemein"].map((k) => [k, ["a"]])),
  rolle: async (l, q) => { if (/Du verteilst/.test(q.system)) return { text: '{"teile":[{"auftrag":"x"}]}', id: "a" }; if (/Erledige nur/.test(q.system) && versuch++ === 0) throw new Error("zu langsam"); return { text: "gut", id: "a" }; } };
  ok(/1\. Teil 1 \(analyse\) → A/.test(await schwarm({ I, aufgabe: "x", ende: Date.now() + 24000, jetzt: () => Date.now() })), "langsames erstes Modell: Ersatz übernimmt"); }
console.log("schwarm: " + n + " Prüfungen ok");
