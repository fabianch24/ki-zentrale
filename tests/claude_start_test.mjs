// Claude von selbst starten (ab 28.12.2026): wer startet, Tagesgrenze, Fehler, nie doppelt, Schlüssel bleibt geheim.
import { starteClaude, darfStarten, startBereit } from "../netlify/functions/mcp/claude-start.mjs";
let n = 0, fehler = 0; const ok = (b, t) => { n++; if (!b) { fehler++; console.log("FEHLER " + t); } };
const JETZT = Date.UTC(2026, 11, 28, 10), URL0 = "https://api.anthropic.com/v1/claude_code/routines/trig_01Abc/fire", GEHEIM = "geheim-nur-fuer-den-test-1234567890";
const VAR = { CLAUDE_START_URL: URL0, CLAUDE_START_TOKEN: GEHEIM };
const lauf = async (auftraege, { env = VAR, antwort, blobs = {}, zeit = JETZT, speichern = true } = {}) => {
  const rufe = [], folge = [];
  const t = await starteClaude({ auftraege, env: (k) => env[k], tag: new Date(zeit).toISOString().slice(0, 10), jetzt: () => zeit, ende: zeit + 50000,
    schreibe: async (id, f) => { folge.push("s:" + id + ":" + JSON.stringify(f)); return speichern; }, speicher: { lies: async (k) => blobs[k] ?? null, schreib: async (k, v) => { blobs[k] = v; } },
    holen: async (u, o) => { folge.push("ruf"); rufe.push({ u, o }); if (antwort) return antwort(); return new Response(JSON.stringify({ type: "routine_fire", claude_code_session_url: "https://claude.ai/code/session_01Xyz" }), { status: 200 }); } });
  return { t, rufe, folge, blobs, auftraege };
};
const neu = (o = {}) => ({ x: "Ändere etwas Geheimes", an: "claude", s: "offen", t: JETZT - 1000, ...o });

{ const r = await lauf({ a1abc: neu() });
  ok(r.rufe.length === 1 && r.rufe[0].u === URL0 && r.rufe[0].o.headers.authorization === "Bearer " + GEHEIM && r.t === "Claude fängt an.", "startet einen Auftrag");
  ok(JSON.parse(r.rufe[0].o.body).text === "Auftrag a1abc", "schickt nur die Kennung, nie den Auftragstext");
  ok(r.auftraege.a1abc.cs === JETZT && r.auftraege.a1abc.cl === "https://claude.ai/code/session_01Xyz", "merkt Startzeit und Sitzung");
  ok(/"cs"/.test(r.folge[0]) && r.folge[1] === "ruf", "vermerkt den Start, bevor die Adresse gerufen wird");
  ok(!r.folge.join().includes(GEHEIM) && !JSON.stringify(r.blobs).includes(GEHEIM), "Schlüssel wird nirgends gespeichert");
  ok((await lauf(r.auftraege, { blobs: r.blobs })).rufe.length === 0, "zweiter Lauf startet nicht noch einmal"); }
ok((await lauf({ a1abc: neu() }, { speichern: false })).rufe.length === 0, "lässt sich der Start nicht vermerken, wird nicht gestartet");
for (const [id, x, t] of [["a1abc", { wer0: "claude" }, "von einer KI angelegt"], ["fw20261229x", {}, "Automatik"], ["a1abc", { weg: true }, "gelöscht"], ["a1abc", { s: "arbeit" }, "schon in Arbeit"], ["a1abc", { s: "frage" }, "Rückfrage offen"], ["a1abc", { an: "codex" }, "für Codex"], ["a1abc", { t: JETZT - 5 * 864e5 }, "älter als drei Tage"]])
  ok(!darfStarten(id, neu(x), JETZT), "startet nicht: " + t);
ok(darfStarten("a1abc", neu({ cs: JETZT - 9000, te: JETZT - 100 }), JETZT), "nach einer Antwort von Fabian darf neu gestartet werden");
for (const [e, t] of [[{}, "ohne Schlüssel"], [{ ...VAR, CLAUDE_START: "aus" }, "ausgeschaltet"], [{ ...VAR, CLAUDE_START_URL: "https://boese.example/fire" }, "fremde Adresse"], [{ ...VAR, CLAUDE_START_URL: URL0 + "?x=1" }, "Adresse mit Anhang"]])
  { const r = await lauf({ a1abc: neu() }, { env: e }); ok(!startBereit((k) => e[k]) && !r.rufe.length && /selbst starten/.test(r.t) && !r.auftraege.a1abc.cs, t + ": kein Start, Knopf bleibt"); }
{ const viele = Object.fromEntries(Array.from({ length: 7 }, (_, i) => ["a" + i + "abc", neu({ t: JETZT - 1000 + i })])), r = await lauf(viele);
  ok(r.rufe.length === 5 && JSON.parse(r.rufe[0].o.body).text === "Auftrag a0abc" && /morgen/.test(viele.a6abc.ch) && !viele.a6abc.cs, "Tagesgrenze fünf, ältester zuerst, der Rest wartet mit Hinweis");
  ok((await lauf(viele, { blobs: r.blobs })).rufe.length === 0, "Tagesgrenze gilt über mehrere Läufe");
  ok((await lauf(viele, { blobs: r.blobs, zeit: JETZT + 864e5 })).rufe.length === 2, "am nächsten Tag geht es von selbst weiter");
  ok((await lauf(Object.fromEntries(Array.from({ length: 4 }, (_, i) => ["b" + i + "abc", neu()])), { env: { ...VAR, CLAUDE_STARTS_TAG: "2" } })).rufe.length === 2, "Tagesgrenze einstellbar"); }
{ const a = { a1abc: neu(), a2abc: neu() }, r = await lauf(a, { antwort: () => new Response("{}", { status: 429, headers: { "retry-after": "1200" } }) });
  ok(r.rufe.length === 1 && a.a1abc.cs === 0 && /später/.test(r.t) && JSON.parse(r.blobs.claudestarts).n === 0 && Number(r.blobs.claudepause) === JETZT + 12e5, "ausgelastet: Pause nach Vorgabe, zählt nicht mit");
  ok((await lauf(a, { blobs: r.blobs })).rufe.length === 0 && (await lauf(a, { blobs: r.blobs, zeit: JETZT + 13e5 })).rufe.length === 2, "nach der Pause wird nachgeholt"); }
{ const a = { a1abc: neu() }, r = await lauf(a, { antwort: () => new Response("{}", { status: 401 }) }); ok(/Fehler 401/.test(a.a1abc.ch) && a.a1abc.cs === 0 && Number(r.blobs.claudepause) > JETZT, "falscher Schlüssel: Hinweis und Pause"); }
{ const a = { a1abc: neu() }, r = await lauf(a, { antwort: () => { throw new Error("timeout " + GEHEIM); } }); ok(a.a1abc.cs === JETZT && /Unklar/.test(a.a1abc.ch) && !a.a1abc.ch.includes(GEHEIM) && (await lauf(a, { blobs: r.blobs })).rufe.length === 0, "Zeitüberschreitung: nicht wiederholen, weil die Sitzung laufen kann"); }
{ const a = { a1abc: neu() }; await lauf(a, { antwort: () => new Response(JSON.stringify({ claude_code_session_url: "javascript:alert(1)" }), { status: 200 }) }); ok(a.a1abc.cl === "", "fremde Sitzungsadresse wird nicht übernommen"); }
console.log(fehler ? `Claude-Start: ${fehler} von ${n} fehlgeschlagen.` : `Claude-Start: alle ${n} Prüfungen bestanden.`); process.exit(fehler ? 1 : 0);
