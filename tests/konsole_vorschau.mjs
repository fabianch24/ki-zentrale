import { anschluss } from "../netlify/functions/mcp/instanz.mjs";
import fs from "fs"; import os from "os"; import path from "path"; import http from "http"; import { createRequire } from "module";
const T = fs.mkdtempSync(path.join(os.tmpdir(), "konsole-"));
const r = await anschluss.bearbeite(new Request("https://x.test/konsole"));
let h = await r.text();
const i = h.indexOf('<script type="module"'); const j = h.indexOf("</script>", i);
const mock = `<script type="module">
const now = Date.now();
const store = {
 protokoll: { e: Object.fromEntries(Array.from({length:40},(_,k)=>["p"+k,{t:now-k*600000,wer:["claude","codex","gemini"][k%3],w:["tagesstart","repo_lesen","ki_frage","gedaechtnis_suchen"][k%4],p:["klausurtrainer","kraftbuch","studium"][k%3],ms:300+k*20,ok:k!==5,n:500+k*400,q:"Beispiel "+k,...(k%4===2?{m:"gemini"}:{})}])) },
 auftraege: { eintraege: {
  a1: {x:"Fasse die Selbstwirksamkeit in drei Sätzen zusammen",an:"gemini",s:"erledigt",t:now-3e6,te:now-2e6,wer:"Gemini",e:"Selbstwirksamkeit ist die Überzeugung …",z:"Kurzfassung Selbstwirksamkeit.",b:"Antwort von Gemini"},
  a2: {x:"Im Kraftbuch die Pausen-Uhr größer machen",an:"claude",s:"offen",t:now-2e6,p:"kraftbuch",v:"Vorarbeit"},
  a3: {x:"Welche Quelle soll ich für die Abgabe nehmen?",an:"claude",s:"frage",t:now-1e6,e:"Soll ich Müller 2020 oder 2022 nehmen?",wer:"Claude"},
  a4: {x:"Wochenrückblick",an:"auto",s:"arbeit",t:now-5e5,rh:"woechentlich",wer:"Gemini"},
  mb1: {x:"Morgenbriefing (automatisch)",an:"gemini",s:"erledigt",t:now-9e6,te:now-9e6,wer:"Server",e:"- Frist Sb1 A4 morgen\\n- 3 neue Mails",b:"automatisch"} } },
 nutzung: { ki: { claude: {p:62,h:"Wochenlimit"}, codex:{p:20}, gemini:{} } },
 "ki-gedaechtnis": { knoten: { fabian:{n:"Fabian",typ:"person"}, kt:{n:"Klausurtrainer",typ:"projekt",p:"klausurtrainer"}, kb:{n:"Kraftbuch",typ:"projekt",p:"kraftbuch"}, st:{n:"Studium",typ:"projekt",p:"studium"}, f1:{n:"Abgabe Sb2",typ:"termin",p:"studium",f:["2026-12-20"]}, dup1:{n:"Test Eins",typ:"fakt",f:["a"]}, dup2:{n:"test-eins",typ:"fakt",f:["b"]}, lose1:{n:"Lose Notiz",typ:"fakt"} }, kanten: [{von:"fabian",zu:"kt",rel:"baut"},{von:"fabian",zu:"kb",rel:"baut"},{von:"fabian",zu:"st",rel:"studiert"},{von:"st",zu:"f1",rel:"hat"},{von:"dup1",zu:"kt",rel:"zu"},{von:"dup2",zu:"kb",rel:"zu"}] }
};
const subs = {};
const fsx = { doc: (db, a, b, c, d) => ({ n: d || c }), onSnapshot: (ref, cb) => { const v = store[ref.n]; setTimeout(() => cb({ exists: () => !!v, data: () => v }), 10); return () => {}; },
  updateDoc: async (...a) => { (window.__calls = window.__calls || []).push(a.length); }, setDoc: async () => {}, FieldPath: class { constructor(...a) { this.a = a; } }, deleteField: () => null, getDoc: async (r) => ({ exists: () => !!store[r.n], data: () => store[r.n] }), collection: () => ({}), query: (x) => x, getDocs: async () => ({ docs: [] }), serverTimestamp: () => 0 };
window.fetch = async (u) => ({ ok: true, json: async () => (String(u).includes("faehigkeiten") ? { summe: 3, gruppen: [{ name: "Aufträge & Überblick", werkzeuge: [{ name: "tagesstart", satz: "Fristen, Aufträge", bereit: true, aendert: false, info: "Nur lesen" }, { name: "auftrag_neu", satz: "Legt Auftrag an", bereit: true, aendert: true, info: "" }] }, { name: "Videos & Web", werkzeuge: [{ name: "web_lesen", satz: "Liest Seiten", bereit: false, aendert: false, info: "" }] }], wege: [] } : {}) });
const m = await import("/konsole-seite.js");
m.starte(document.getElementById("inhalt") || document.body, { fs: fsx, db: {}, uid: "u", email: "fabian@example.test", idToken: async () => "t" });
</script>`;
h = h.slice(0, i) + mock + h.slice(j + 9); h = h.replace(/<link rel="modulepreload" href="\/firebase[^>]*>/g, "");
fs.writeFileSync(T + "/index.html", h); for (const f of ["konsole-seite.js", "konsole-netz.js", "konsole-edit.js"]) fs.copyFileSync(new URL("../website/" + f, import.meta.url), T + "/" + f);

// Vorschau mit Scheindaten (ab 16.12.2026): zeichnet die Konsole ohne Anmeldung und macht Bilder (pc.png, handy.png in <Temp>/konsole-*), meldet JavaScript-Fehler.
// Voraussetzung: python3 bauen.py (erzeugt website/konsole-*.js) und Playwright (global). Aufruf: NODE_PATH=$(npm root -g) node tests/konsole_vorschau.mjs
const { chromium } = createRequire(import.meta.url)("playwright");
const srv = http.createServer((q, s) => { const f = q.url === "/" ? "index.html" : q.url.slice(1).split("?")[0]; try { const b = fs.readFileSync(T + "/" + f); s.writeHead(200, { "content-type": f.endsWith(".js") ? "text/javascript" : "text/html" }); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(0);
const port = srv.address().port, b = await chromium.launch(); let bad = 0;
for (const [n, w, h, sf] of [["pc", 1440, 900, 1], ["handy", 390, 844, 2]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: sf }), err = []; p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => m.type() === "error" && err.push(m.text()));
  await p.goto("http://localhost:" + port + "/"); await p.waitForTimeout(1500); await p.screenshot({ path: T + "/" + n + ".png", fullPage: n === "handy" });
  if (n === "pc") { const kz = await p.locator(".s-auf .kurz").count(); if (kz < 1) { bad++; console.log("FEHLER Kurzfassung (z) fehlt auf der Karte"); } else console.log("ok     Kurzfassung steht auf der erledigten Karte"); }
  if (n === "pc") { await p.keyboard.press("/"); await p.keyboard.type("pausen"); await p.waitForTimeout(200); const k = await p.locator(".s-auf .card").count(); if (k !== 1) { bad++; console.log("FEHLER Suche im Auftragsbrett: " + k + " Karten statt 1"); } else console.log("ok     Tastenkürzel / und Suche im Auftragsbrett"); }
  if (n === "pc") { await p.keyboard.press("Control+k"); await p.keyboard.type("pausen"); await p.waitForTimeout(200); const k = await p.locator(".schnell-liste li").count(), a = await p.locator(".schnell-liste li", { hasText: "Auftrag" }).count(); if (!k || !a) { bad++; console.log("FEHLER Schnellsuche: " + k + " Treffer, " + a + " Aufträge"); } else { await p.keyboard.press("Enter"); await p.waitForTimeout(200); const zu = await p.locator(".schnell").count(), q = await p.locator(".s-auf input[type=search]").inputValue(); if (zu || q !== "pausen") { bad++; console.log("FEHLER Schnellsuche übernimmt nicht (offen " + zu + ", Suchfeld '" + q + "')"); } else console.log("ok     Schnellsuche Strg+K: findet Auftrag, Enter filtert das Brett"); } await p.keyboard.press("Control+k"); await p.keyboard.press("Escape"); if (await p.locator(".schnell").count()) { bad++; console.log("FEHLER Schnellsuche schließt nicht mit Esc"); } await p.fill(".s-auf input[type=search]", ""); await p.dispatchEvent(".s-auf input[type=search]", "input"); }
  if (n === "pc") { await p.getByRole("button", { name: "Wochenplan" }).click(); const v = await p.locator(".s-auf textarea").inputValue(); if (!/Wochenplan/.test(v)) { bad++; console.log("FEHLER Vorlage füllt das Formular nicht"); } else console.log("ok     Vorlagenknopf füllt das Formular"); }
  if (n === "pc") { await p.locator("summary", { hasText: "Gedächtnis aufräumen" }).click(); const zb = p.getByRole("button", { name: "Zusammenführen" }); await zb.click(); await p.waitForTimeout(600); const c0 = await p.evaluate(() => (window.__calls || []).length); await p.getByRole("button", { name: "Wirklich?" }).click(); await p.waitForTimeout(300); const c1 = await p.evaluate(() => (window.__calls || []).length);
    if (c0 === 0 && c1 === 1) console.log("ok     Aufräumen: erst nach dem zweiten Klick wird geändert"); else { bad++; console.log("FEHLER Aufräumen: Aufrufe nach 1. Klick " + c0 + ", nach 2. Klick " + c1); } }
  if (n === "pc") { await p.locator(".bar-knopf", { hasText: "Statistik" }).click(); await p.waitForTimeout(200); const st = await p.locator(".statistik .st-spalte").count(); if (st === 7) console.log("ok     Statistik zeigt 7 Tage"); else { bad++; console.log("FEHLER Statistik: Spalten " + st); } await p.locator(".einbett-kopf button", { hasText: "Schließen" }).click(); }
  const nT = await p.locator(".s-auf, .sek").count(); if (err.length || nT < 4) bad++; console.log((err.length || nT < 4 ? "FEHLER " : "ok     ") + n + " · " + nT + " Bereiche " + err.slice(0, 3).join(" | "));
}
await b.close(); srv.close(); console.log("Bilder in " + T); process.exit(bad ? 1 : 0);
