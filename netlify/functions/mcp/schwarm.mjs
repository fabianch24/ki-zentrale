// KI-Schwarm (02.01.2027, Fabians TikTok zu „Ruflo“): Ein Aufruf teilt eine Aufgabe auf, gibt jeden Teil an ein
// passendes kostenloses Modell, lässt alles gegenprüfen und zusammenführen. Ruflo selbst wird nicht eingebaut
// (270 MB fremder Code, läuft nur am eigenen Gerät, viele Claude-Agenten kosten mehr statt weniger).
// Alles muss in einen Funktionsaufruf passen (rund 24 s), darum höchstens 4 Teile in höchstens 2 Wellen.
import { Fehler } from "../../../kern/kern.mjs";

const ARTEN = ["code", "text", "analyse", "pruefung"];
const PLANER = `Du verteilst eine Aufgabe an ein Team. Antworte NUR mit JSON:
{"teile":[{"titel":"…","art":"code|text|analyse|pruefung","schwer":true|false,"nach":[Nummern früherer Teile, deren Ergebnis gebraucht wird],"auftrag":"genaue Anweisung, für sich verständlich"}],"rest":[{"was":"…","claude":"haiku|sonnet|opus"}]}
Regeln: 1 bis 4 Teile, so wenige wie sinnvoll. Unabhängige Teile haben "nach": []. Das Team kann nur denken und schreiben: Es kann nichts ausführen, testen, suchen oder Dateien ändern. Solche Schritte gehören nicht in "teile", sondern in "rest" mit dem kleinsten Claude-Modell, das reicht (haiku mechanisch, sonnet normal, opus schwierig). "rest" darf leer sein.`;
const ARBEITER = { code: "Du bist Programmierer.", text: "Du schreibst klares, richtiges Deutsch.", analyse: "Du analysierst genau und belegst jede Aussage am Material.", pruefung: "Du bist Prüfer und suchst Fehler, Lücken und Randfälle." };
const REGEL = " Erledige nur deinen Teil, knapp und auf Deutsch. Stütze dich auf das Material. Erfinde nichts; was fehlt, sagst du.";
const PRUEFEN = `Du bist Prüfer und führst die Teilergebnisse eines Teams zu EINER Antwort zusammen. Prüfe jedes Ergebnis gegen Aufgabe und Material, berichtige Fehler und Widersprüche selbst und streiche Unbelegtes. Antworte auf Deutsch in zwei Abschnitten:
## Ergebnis
(die fertige Antwort, ohne Wiederholungen)
## Geprüft
(höchstens 6 Zeilen: was du berichtigt oder gestrichen hast und was unsicher bleibt; nur Belegbares)`;

export function planLesen(text) {
  let j = null;
  const m = /\{[\s\S]*\}/.exec(String(text || ""));
  try { j = m && JSON.parse(m[0]); } catch (e) { return null; }
  if (!j || !Array.isArray(j.teile)) return null;
  const teile = j.teile.filter((t) => t && String(t.auftrag || "").trim()).slice(0, 4).map((t, i) => ({
    nr: i + 1, titel: String(t.titel || "Teil " + (i + 1)).slice(0, 80), art: ARTEN.includes(t.art) ? t.art : "analyse",
    schwer: t.schwer === true, auftrag: String(t.auftrag).slice(0, 2000),
    nach: (Array.isArray(t.nach) ? t.nach : []).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= i) }));
  const rest = (Array.isArray(j.rest) ? j.rest : []).filter((r) => r && r.was).slice(0, 6).map((r) => ({ was: String(r.was).slice(0, 200), claude: ["haiku", "sonnet", "opus"].includes(r.claude) ? r.claude : "sonnet" }));
  return teile.length || rest.length ? { teile, rest } : null;
}

const listeFuer = (I, t) => (t.art === "code" ? I.ROLLEN.code : t.schwer ? I.ROLLEN.stark : t.art === "text" ? I.ROLLEN.deutsch : t.art === "pruefung" ? I.ROLLEN.pruefer : I.ROLLEN.allgemein);
// Gleichzeitige Teile beginnen bei verschiedenen Modellen, damit nicht alle dasselbe Gratis-Kontingent treffen.
const versetzt = (liste, n) => { const k = n % Math.min(3, liste.length); return [...liste.slice(k), ...liste.slice(0, k)]; };
const tokens = (s) => Math.round(String(s || "").length / 4);
const name = (I, id) => (I.MODELLE[id] ? I.MODELLE[id].name : id);

export async function schwarm({ I, aufgabe, material = "", ende, jetzt }) {
  // Das erste Modell bekommt nur gut die Hälfte der Zeit: ist es zu langsam, antwortet noch ein schnelles, statt dass der Teil ausfällt.
  const frag = async (liste, system, user, bis, max = 1500, nichtFamilie = null) => {
    const anfrage = { system, nachrichten: [{ rolle: "user", text: user }], max, temperatur: 0.2 };
    try { return await I.rolle(liste, anfrage, { ende: Math.min(bis, jetzt() + Math.max(3500, (bis - jetzt()) * 0.55)), wer: "besitzer", nichtFamilie }); }
    catch (e) {
      if ((e instanceof Fehler && e.code === "keinmodell") || bis - jetzt() < 2000) throw e;
      return I.rolle(I.ROLLEN.schnell, anfrage, { ende: bis, wer: "besitzer", ohne: liste.slice(0, 1) });
    }
  };
  const stoff = material ? "\n\nMaterial:\n" + material : "";
  // 1. Aufteilen
  let plan = null;
  try { plan = planLesen((await frag(I.ROLLEN.schnell, PLANER, "Aufgabe:\n" + aufgabe + (material ? "\n\nMaterial liegt dem Team vor (Anfang):\n" + material.slice(0, 3000) : ""), Math.min(ende, jetzt() + 6000), 900)).text); }
  catch (e) { if (e instanceof Fehler && e.code === "keinmodell") throw e; }
  if (!plan) plan = { teile: [{ nr: 1, titel: "Ganze Aufgabe", art: "analyse", schwer: true, auftrag: aufgabe, nach: [] }], rest: [] };
  // 2. Verteilen: erst alles Unabhängige gleichzeitig, dann was darauf aufbaut
  const fertig = new Map(), bisTeile = ende - 9000;
  let offen = plan.teile, welle = 0;
  while (offen.length && jetzt() < bisTeile - 2000) {
    const bereit = offen.filter((t) => t.nach.every((n) => fertig.has(n)));
    if (!bereit.length) break;
    offen = offen.filter((t) => !bereit.includes(t));
    const bis = welle === 0 && offen.length ? jetzt() + Math.max(5000, (bisTeile - jetzt()) * 0.6) : bisTeile;
    await Promise.all(bereit.map(async (t) => {
      const davor = t.nach.map((n) => "Ergebnis von Teil " + n + ":\n" + String(fertig.get(n).text || "(fehlt)").slice(0, 6000)).join("\n\n");
      try {
        const r = await frag(versetzt(listeFuer(I, t), t.nr - 1), ARBEITER[t.art] + REGEL, "Gesamtaufgabe (zur Einordnung):\n" + aufgabe.slice(0, 1500) + "\n\nDein Teil:\n" + t.auftrag + (davor ? "\n\n" + davor : "") + stoff, Math.min(bis, ende - 8000));
        fertig.set(t.nr, { text: r.text.trim(), id: r.id });
      } catch (e) { fertig.set(t.nr, { text: "", fehler: e instanceof Fehler ? e.code : "ausfall" }); }
    }));
    welle++;
  }
  const da = plan.teile.filter((t) => fertig.get(t.nr) && fertig.get(t.nr).text);
  if (plan.teile.length && !da.length) throw new Error("Kein Teil wurde fertig (" + [...new Set([...fertig.values()].map((f) => f.fehler))].join(", ") + "). Aufgabe kleiner stellen oder weniger Material mitgeben.");
  // 3. Prüfen und zusammenführen, möglichst durch eine andere Modellfamilie
  let antwort = "", pruefer = "", roh = da.map((t) => "### Teil " + t.nr + ": " + t.titel + "\n" + fertig.get(t.nr).text).join("\n\n");
  if (da.length) {
    const familie = I.MODELLE[fertig.get(da[0].nr).id] ? I.MODELLE[fertig.get(da[0].nr).id].familie : null;
    try {
      const r = await frag(I.ROLLEN.stark, PRUEFEN, "Aufgabe:\n" + aufgabe + "\n\nTeilergebnisse:\n" + roh.slice(0, 20000) + stoff.slice(0, 20000), ende, 2500, familie);
      antwort = r.text.trim().replace(/^(## Ergebnis\s*)+/, "## Ergebnis\n"); pruefer = name(I, r.id);
    } catch (e) { antwort = "(Nicht geprüft und nicht zusammengeführt: Das Prüfmodell hat nicht rechtzeitig geantwortet. Teilergebnisse:)\n\n" + roh; }
  }
  const zeilen = plan.teile.map((t) => { const f = fertig.get(t.nr); return t.nr + ". " + t.titel + " (" + t.art + ") → " + (f && f.text ? name(I, f.id) : "nicht erledigt" + (f ? ": " + f.fehler : ", keine Zeit mehr")) + (t.nach.length ? ", nach " + t.nach.join("+") : ""); });
  const rest = plan.rest.length ? "\n\nFür Claude übrig (kann das Team nicht):\n" + plan.rest.map((r) => "- " + r.was + " (" + r.claude + ")").join("\n") : "";
  const aus = (antwort || "Nichts für das Team, alles braucht Claude.") + rest + (zeilen.length ? "\n\nTeam:\n" + zeilen.join("\n") + (pruefer ? "\nGeprüft und zusammengeführt: " + pruefer : "") : "");
  return aus + "\nKostenlose Modelle, ungeprüft von Claude." + (material ? " Material rund " + tokens(material) + " Tokens blieb außerhalb von Claude, diese Antwort sind rund " + tokens(aus) + "." : "");
}
