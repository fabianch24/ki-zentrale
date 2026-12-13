// Server-Arbeiter des KI-Verbunds: holt Schritte aus der Warteschlange, lässt die richtige KI (offizielles Programm, Fabians Abo) arbeiten,
// speichert das Ergebnis und gibt es per Ablaufsteuerung (kern/verbund.mjs) an die nächste KI weiter. Läuft dauerhaft (systemd), unabhängig vom PC.
// Start: node server/arbeiter.mjs   (Einstellungen: server/konfig.json und Umgebung VERBUND_GEHEIM, siehe server/README.md)
import * as V from "../kern/verbund.mjs";

export function erstelleArbeiter({ speicher, adapter, name = "server1", jetzt = () => Date.now(), log = (o) => console.log(JSON.stringify(o)), timeoutMs = 600000 }) {
  const laufend = new Map(); // ki -> Promise des laufenden Schritts
  const zustand = {}; // ki -> { z: "ok"|"login"|"limit"|"fehler", bis, t }
  let letzterBericht = 0, letztesAufraeumen = 0;

  async function berichte(erzwinge = false) {
    if (!erzwinge && jetzt() - letzterBericht < 45000) return; letzterBericht = jetzt();
    try { await speicher.setze({ ["arbeiter." + name]: { t: jetzt(), kis: Object.fromEntries(Object.keys(adapter).map((k) => [k, { z: (zustand[k] || { z: "ok" }).z, bis: (zustand[k] || {}).bis || 0, laeuft: laufend.has(k) }])) } }); } catch (e) { log({ warnung: "Lebenszeichen nicht gespeichert", f: String(e.message).slice(0, 120) }); }
  }

  async function pflegeUndAufraeumen(doc, zeit) {
    const pf = {}; // Reservierungen, Zeit- und Abbruchgrenzen
    for (const [id, j] of Object.entries(doc.eintraege)) { const n = V.pflege(j, jetzt()); if (n !== j) pf["eintraege." + id] = n; }
    if (jetzt() - letztesAufraeumen > 600000) {
      letztesAufraeumen = jetzt(); const v = V.verdichte(doc.eintraege, jetzt(), V.einstellungen(doc.einst).behalten);
      for (const id of v.weg) pf["eintraege." + id] = undefined; for (const id of v.kuerzen) pf["eintraege." + id] = V.gekuerzt(doc.eintraege[id]);
    }
    if (Object.keys(pf).length) await speicher.setze(pf, zeit);
  }

  async function fuehreAus(ki, id, n) {
    let hb = null;
    const ende = async (fn) => { const r = await speicher.aendere((doc) => { const j = doc.eintraege[id]; if (!j) return null; const c = fn(j); return c ? { ["eintraege." + id]: c } : null; }); if (r.konflikt) log({ warnung: "Konflikt beim Speichern", id }); };
    try {
      const { doc } = await speicher.lies(), j = doc.eintraege[id], prompt = V.eingabe(j, n);
      hb = setInterval(() => speicher.aendere((d) => { const c = d.eintraege[id] && V.verlaengere(d.eintraege[id], n, name, jetzt(), d.einst); return c ? { ["eintraege." + id]: c } : null; }).catch(() => {}), 60000);
      log({ schritt: "start", id, n, ki });
      const { text } = await adapter[ki](prompt, { timeoutMs });
      await ende((x) => V.fertig(x, n, name, text, jetzt())); zustand[ki] = { z: "ok" }; log({ schritt: "fertig", id, n, ki, zeichen: text.length });
    } catch (e) {
      const art = e.art || "normal"; zustand[ki] = art === "normal" ? { z: "fehler", t: jetzt() } : { z: art, bis: jetzt() + (art === "login" ? 3600000 : 1800000) };
      log({ schritt: "fehler", id, n, ki, art, f: String(e.message).slice(0, 200) });
      await ende((x) => V.fehler(x, n, name, String(e.message), jetzt(), art)).catch(() => {});
    } finally { if (hb) clearInterval(hb); laufend.delete(ki); }
  }

  // Ein Durchgang: pflegen, freie KIs mit passenden Schritten versorgen. Gibt zurück, ob etwas getan wurde (für die Taktung).
  async function runde() {
    const { doc, zeit } = await speicher.lies();
    await pflegeUndAufraeumen(doc, zeit).catch((e) => log({ warnung: "Pflege", f: String(e.message).slice(0, 120) }));
    let getan = false;
    const frei = Object.keys(adapter).filter((k) => !laufend.has(k) && !(zustand[k] && zustand[k].bis > jetzt()));
    for (let i = 0; i < frei.length; i++) {
      const { doc: d, zeit: z } = i ? await speicher.lies() : { doc, zeit };
      const wahl = V.naechster(d.eintraege, { kis: frei.filter((k) => !laufend.has(k)), jetzt: jetzt(), einst: d.einst });
      if (!wahl) break;
      const j = d.eintraege[wahl.id], c = V.beanspruche(j, wahl.n, name, jetzt(), d.einst), ki = j.sch[wahl.n].ki;
      if (!c || !(await speicher.setze({ ["eintraege." + wahl.id]: c }, z))) continue; // jemand war schneller
      laufend.set(ki, fuehreAus(ki, wahl.id, wahl.n)); getan = true;
    }
    await berichte(); return getan || laufend.size > 0;
  }
  async function warteAufAlle() { await Promise.all([...laufend.values()]); }
  return { runde, warteAufAlle, berichte, zustand, laufend };
}

/* ---------- Dauerbetrieb ---------- */
async function main() {
  const { readFile } = await import("node:fs/promises"), { fileURLToPath } = await import("node:url"), { dirname, join } = await import("node:path");
  const { erstelleSpeicher } = await import("./speicher.mjs"), { laufe, STANDARD } = await import("./adapter/cli.mjs");
  const hier = dirname(fileURLToPath(import.meta.url));
  const k = JSON.parse(await readFile(process.env.VERBUND_KONFIG || join(hier, "konfig.json"), "utf8").catch(() => "{}"));
  const geheim = process.env.VERBUND_GEHEIM || k.geheim, seite = process.env.KI_SEITE || k.seite || "https://fabians-ki-zentrale.netlify.app";
  if (!geheim) { console.error("VERBUND_GEHEIM fehlt (siehe server/README.md)"); process.exit(2); }
  const speicher = erstelleSpeicher({ seite, geheim }), adapter = {}, aktiv = k.kis || ["claude", "codex"];
  for (const ki of aktiv) {
    const web = k.web_erlaubt && k.web && k.web[ki];
    if (web) { const { laufeWeb } = await import("./adapter/web.mjs"); adapter[ki] = (p, o) => laufeWeb(web, p, o); }
    else { const konf = { ...STANDARD[ki], ...((k.cli || {})[ki] || {}) }; adapter[ki] = (p, o) => laufe(konf, p, { ...o, cwd: null }); }
  }
  const a = erstelleArbeiter({ speicher, adapter, name: k.name || "server1", timeoutMs: (k.minuten_pro_schritt || 10) * 60000 });
  console.log(JSON.stringify({ start: new Date().toISOString(), kis: Object.keys(adapter), seite }));
  let ruhe = 0;
  for (;;) {
    let aktivGewesen = false;
    try { aktivGewesen = await a.runde(); } catch (e) { console.log(JSON.stringify({ fehler: String(e.message).slice(0, 200) })); await new Promise((r) => setTimeout(r, 30000)); }
    ruhe = aktivGewesen ? 0 : Math.min(ruhe + 1, 6);
    await new Promise((r) => setTimeout(r, ruhe < 3 ? 5000 : 20000)); // 5 s solange etwas los ist, danach 20 s (Firestore Spark: 50 000 Lesevorgänge am Tag reichen)
  }
}
if (import.meta.url === "file://" + process.argv[1]) main();
