// Prüft den Server-Arbeiter (mit Attrappen statt Firestore und echten KIs), den Speicher (Firestore-REST mit Vorbedingung), das Kommandozeilen-Adapter
// (mit Attrappen-Programmen) und den Web-Adapter (gegen eine lokale Testseite).
import * as V from "../kern/verbund.mjs";
import { erstelleArbeiter } from "../server/arbeiter.mjs";
import { erstelleSpeicher } from "../server/speicher.mjs";
import { laufe, klassifiziere } from "../server/adapter/cli.mjs";
import { laufeWeb, ladePlaywright } from "../server/adapter/web.mjs";
import { writeFileSync, chmodSync, mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
let n = 0, f = 0; const ok = (b, t) => { n++; if (!b) { f++; console.log("FEHLER " + t); } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/* --- Speicher mit Firestore-Attrappe: prüft Pfade, Maske und Vorbedingung --- */
let fsDoc = null, fsZeit = 0, anrufe = [];
const holenFs = async (url, o = {}) => {
  url = String(url); anrufe.push(url);
  if (url.endsWith("/api/verbund/token")) return o.headers.authorization === "Bearer geheim" ? new Response(JSON.stringify({ idToken: "t", uid: "u1", projekt: "p", sekunden: 3600 }), { status: 200 }) : new Response(JSON.stringify({ fehler: "nein" }), { status: 401 });
  const u = new URL(url);
  if ((o.method || "GET") === "GET") return fsDoc ? new Response(JSON.stringify({ fields: V.zuFs(fsDoc).mapValue.fields, updateTime: "T" + fsZeit }), { status: 200 }) : new Response("{}", { status: 404 });
  const pre = u.searchParams.get("currentDocument.updateTime"); if (pre && (!fsDoc || pre !== "T" + fsZeit)) return new Response("{}", { status: 412 });
  const felder = JSON.parse(o.body).fields; fsDoc = fsDoc || {};
  for (const p of u.searchParams.getAll("updateMask.fieldPaths")) { const [a, b] = p.split("."); const w = felder[a] && felder[a].mapValue && felder[a].mapValue.fields[b]; fsDoc[a] = fsDoc[a] || {}; if (w) fsDoc[a][b] = V.vonFs(w); else delete fsDoc[a][b]; }
  fsZeit++; return new Response("{}", { status: 200 });
};
const sp = erstelleSpeicher({ seite: "https://x.test", geheim: "geheim", holen: holenFs });
ok((await sp.lies()).zeit === null, "Speicher: fehlendes Dokument ist leer");
ok(await sp.setze({ "eintraege.va": { id: "va", s: "offen" } }), "Speicher: Schreiben ohne Vorbedingung");
const { zeit } = await sp.lies(); ok(await sp.setze({ "eintraege.va": { id: "va", s: "laeuft" } }, zeit) === true && await sp.setze({ "eintraege.va": { id: "va", s: "x" } }, zeit) === false, "Speicher: Vorbedingung verhindert zweites Schreiben");
await sp.setze({ "eintraege.va": undefined }); ok(!("va" in fsDoc.eintraege), "Speicher: Löschen eines Eintrags");
ok(anrufe.filter((u) => u.endsWith("/token")).length === 1, "Ausweis wird zwischengespeichert");
const falsch = erstelleSpeicher({ seite: "https://x.test", geheim: "falsch", holen: holenFs }); let abgelehnt = false; try { await falsch.lies(); } catch (e) { abgelehnt = e.art === "ausweis"; } ok(abgelehnt, "Falsches Geheimnis wird abgelehnt");

/* --- Arbeiter: gesamter Ablauf Claude schreibt, Codex prüft, mit Fehler und Wiederholung --- */
let zt = 1_000_000_000_000; const jetzt = () => zt;
const speicher = (() => { let d = { eintraege: {}, einst: {}, arbeiter: {} }, zeit = 0; const s = {
  lies: async () => ({ doc: JSON.parse(JSON.stringify(d)), zeit: "T" + zeit }),
  setze: async (p, z) => { if (z && z !== "T" + zeit) return false; for (const [k, w] of Object.entries(p)) { const [a, b] = k.split("."); if (w === undefined) delete d[a][b]; else d[a][b] = JSON.parse(JSON.stringify(w)); } zeit++; return true; },
  aendere: async (fn) => { for (let i = 0; i < 5; i++) { const { doc, zeit: z } = await s.lies(), p = fn(doc); if (!p) return { doc, getan: false }; if (await s.setze(p, z)) return { doc, getan: true }; } return { konflikt: true }; } };
  s.roh = () => d; return s; })();
const aufrufe = []; let codexFehler = 1;
const adapter = {
  claude: async (p) => { aufrufe.push("claude"); return { text: /Überarbeite/.test(p) ? "Fassung 2" : "Fassung 1" }; },
  codex: async (p) => { aufrufe.push("codex"); if (codexFehler-- > 0) throw Object.assign(new Error("Verbindung weg"), { art: "normal" }); return { text: /Fassung 2/.test(p) ? "URTEIL: OK" : "URTEIL: ÜBERARBEITEN\n- Beleg fehlt" }; } };
const A = erstelleArbeiter({ speicher, adapter, jetzt, log: () => {} });
const job = V.neuerAuftrag({ x: "Erkläre Selbstwirksamkeit", modus: "pruefen", ki: "claude", pruefer: "codex" }, jetzt(), () => 0.5);
await speicher.setze({ ["eintraege." + job.id]: job });
for (let i = 0; i < 30 && !V.istEnde(speicher.roh().eintraege[job.id]); i++) { await A.runde(); await A.warteAufAlle(); zt += 40000; }
const e = speicher.roh().eintraege[job.id];
ok(e.s === "erledigt" && e.e === "Fassung 2", "Arbeiter: Ablauf bis erledigt (" + e.s + " " + e.grund + ")");
ok(aufrufe.join(",") === "claude,codex,codex,claude,codex", "Arbeiter: Reihenfolge mit einer Wiederholung nach Fehler: " + aufrufe.join(","));
ok(e.sch[1].v === 1 || e.sch.some((s) => s.v === 1), "Wiederholung gezählt");
ok(speicher.roh().arbeiter.server1 && speicher.roh().arbeiter.server1.kis.claude, "Arbeiter meldet Lebenszeichen");

/* Paralleler Lauf: beide KIs gleichzeitig; Anmeldung abgelaufen sperrt nur diese KI */
{ const sp2 = (() => { const x = { ...speicher }; return x; })(); void sp2;
  let lauf2 = 0, max = 0; const ad = { claude: async () => { lauf2++; max = Math.max(max, lauf2); await pause(30); lauf2--; return { text: "C" }; }, codex: async () => { lauf2++; max = Math.max(max, lauf2); await pause(30); lauf2--; return { text: "X" }; }, gemini: async () => { throw Object.assign(new Error("Please log in"), { art: "login" }); } };
  const B = erstelleArbeiter({ speicher, adapter: ad, jetzt, log: () => {}, name: "server2" });
  const j = V.neuerAuftrag({ x: "Frage an alle drei", modus: "parallel", kis: ["claude", "codex", "gemini"], zusammen: "claude" }, jetzt(), () => 0.9); await speicher.setze({ ["eintraege." + j.id]: j });
  await B.runde(); await B.warteAufAlle(); await B.runde(); await B.warteAufAlle();
  ok(max === 2, "Parallel: Claude und Codex gleichzeitig (" + max + ")"); const g = speicher.roh().eintraege[j.id].sch[2];
  ok(g.s === "wartet" && g.nach >= jetzt() + 3600000, "Anmeldung abgelaufen: Gemini-Schritt wartet, Auftrag bleibt offen"); ok(B.zustand.gemini.z === "login", "Zustand login gemerkt"); }

/* --- Kommandozeilen-Adapter mit Attrappen --- */
const dir = mkdtempSync(join(tmpdir(), "att-")), prog = (name, code) => { const p = join(dir, name); writeFileSync(p, "#!/bin/sh\n" + code + "\n"); chmodSync(p, 0o755); return p; };
const echo = prog("echo-ki", 'cat >/dev/null; printf \'{"result":"Hallo OK","is_error":false,"env":"%s"}\' "${ANTHROPIC_API_KEY:-leer}"');
process.env.ANTHROPIC_API_KEY = "geheim-nicht-weitergeben";
let r = await laufe({ befehl: echo, args: [], antwort: "json:result", entferne_env: ["ANTHROPIC_API_KEY"] }, "Hi", { timeoutMs: 5000 }); ok(r.text === "Hallo OK", "CLI: JSON-Antwort gelesen");
const envProg = prog("env-ki", 'cat >/dev/null; echo "${ANTHROPIC_API_KEY:-kein-schluessel}"');
r = await laufe({ befehl: envProg, args: [], antwort: "stdout", entferne_env: ["ANTHROPIC_API_KEY"] }, "Hi", { timeoutMs: 5000 }); ok(r.text === "kein-schluessel", "CLI: API-Schlüssel wird nie an die KI-Programme weitergereicht");
const dat = prog("datei-ki", 'cat >/dev/null; while [ $# -gt 0 ]; do [ "$1" = "-o" ] && echo "Antwort in Datei" > "$2"; shift; done');
r = await laufe({ befehl: dat, args: ["-o", "{datei}", "-"], antwort: "datei" }, "Hi", { timeoutMs: 5000 }); ok(r.text === "Antwort in Datei", "CLI: Antwort aus Datei (Codex-Art)");
const lim = prog("limit-ki", 'cat >/dev/null; echo "You have hit your usage limit. Try again at 18:00" >&2; exit 1');
try { await laufe({ befehl: lim, args: [], antwort: "stdout" }, "Hi", { timeoutMs: 5000 }); ok(false, "Limit müsste Fehler sein"); } catch (x) { ok(x.art === "limit", "CLI: Limit erkannt"); }
const log = prog("login-ki", 'cat >/dev/null; echo "Not logged in. Please run /login" >&2; exit 1');
try { await laufe({ befehl: log, args: [], antwort: "stdout" }, "Hi", { timeoutMs: 5000 }); } catch (x) { ok(x.art === "login", "CLI: abgelaufene Anmeldung erkannt"); }
const lang = prog("lang-ki", "cat >/dev/null; sleep 5; echo spaet");
try { await laufe({ befehl: lang, args: [], antwort: "stdout" }, "Hi", { timeoutMs: 400 }); } catch (x) { ok(/Zeitüberschreitung/.test(x.message), "CLI: Zeitgrenze beendet das Programm"); }
try { await laufe({ befehl: join(dir, "gibt-es-nicht"), args: [], antwort: "stdout" }, "Hi", { timeoutMs: 2000 }); } catch (x) { ok(/nicht startbar/.test(x.message), "CLI: fehlendes Programm gemeldet"); }
ok(klassifiziere("HTTP 429 too many requests") === "limit" && klassifiziere("boom") === "normal", "Fehlerarten");

/* --- Web-Adapter gegen lokale Testseite (keine echte Anbieterseite) --- */
let pw = null; try { pw = (await ladePlaywright()).chromium; } catch (x) { /* nicht installiert */ }
if (pw) {
  const html = `<!doctype html><body><textarea id="e"></textarea><button id="s" onclick="go()">Senden</button><div id="a"></div><script>
  function go(){ const q=document.getElementById('e').value; const d=document.createElement('div'); d.className='antwort'; document.getElementById('a').append(d); let i=0; const t='Testantwort auf: '+q; const iv=setInterval(()=>{ d.textContent=t.slice(0,++i*6); if(i*6>=t.length) clearInterval(iv); },200); }</script>`;
  const seite = "data:text/html," + encodeURIComponent(html), prof = mkdtempSync(join(tmpdir(), "prof-"));
  r = await laufeWeb({ url: seite, profil: prof, eingabe: "#e", senden: "#s", antwort: ".antwort", takt: 400 }, "Hallo Welt", { timeoutMs: 30000 }); ok(r.text === "Testantwort auf: Hallo Welt", "Web: Antwort der Testseite vollständig gelesen (nicht mittendrin): " + r.text);
  try { await laufeWeb({ url: seite, profil: prof, eingabe: "#e", senden: "#s", antwort: ".antwort", angemeldet: "#gibtsnicht" }, "x", { timeoutMs: 20000 }); ok(false, "Abmeldung müsste Fehler sein"); } catch (x) { ok(x.art === "login", "Web: fehlende Anmeldung wird als login gemeldet"); }
} else console.log("(Playwright nicht installiert: Web-Adapter-Test übersprungen)");
/* --- Netlify-Funktion: Token nur mit Geheimnis --- */
{ const { erstelleVerbund } = await import("../netlify/functions/verbund/verbund.mjs"); let env = { VERBUND_GEHEIM: "g".repeat(32) }, blob = JSON.stringify({ rt: "RT", uid: "u1" });
  const holenT = async (url, o) => /securetoken/.test(String(url)) && /RT/.test(String(o.body)) ? new Response(JSON.stringify({ id_token: "ID", expires_in: "3600" }), { status: 200 }) : new Response("{}", { status: 400 });
  const F = erstelleVerbund({ env: (k) => env[k], holen: holenT, speicher: { lies: async () => blob }, firebase: { apiKey: "k", projectId: "p" } });
  const q = (h) => new Request("https://x.test/api/verbund/token", { method: "POST", headers: h });
  let a = await F.bearbeite(q({ authorization: "Bearer " + "g".repeat(32) })); let j = await a.json(); ok(a.status === 200 && j.idToken === "ID" && j.uid === "u1" && j.projekt === "p", "Token mit richtigem Geheimnis");
  ok((await F.bearbeite(q({ authorization: "Bearer falsch" }))).status === 401 && (await F.bearbeite(q({}))).status === 401, "Token ohne/mit falschem Geheimnis: 401");
  env = {}; ok((await F.bearbeite(q({ authorization: "Bearer x" }))).status === 503, "Ohne eingetragenes Geheimnis: 503 (nie offen)");
  env = { VERBUND_GEHEIM: "kurz" }; ok((await F.bearbeite(q({ authorization: "Bearer kurz" }))).status === 503, "Zu kurzes Geheimnis wird nicht akzeptiert");
  const p = await F.bearbeite(new Request("https://x.test/verbund")); const t = await p.text(); ok(p.status === 200 && /konsole-verbund\.js/.test(t) && !/AIza.*secret/.test(t), "Seite /verbund liefert die Hülle"); }
console.log(f ? `Server: ${f} von ${n} fehlgeschlagen.` : `Server: alle ${n} Prüfungen bestanden.`); process.exit(f ? 1 : 0);
