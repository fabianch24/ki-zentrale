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
// Schein-Firestore mit echtem Verhalten: Schreiben ändert den Speicher und meldet es den Zuhörern (setDoc merge/mergeFields, updateDoc mit Feldpfaden)
const subs = {}, klon = (x) => structuredClone(x), WEG = Symbol("weg"), schnapp = (n) => ({ exists: () => !!store[n], data: () => klon(store[n]) });
const melde = (n) => (subs[n] || []).forEach((cb) => cb(schnapp(n)));
const setze = (o, pfad, v) => { for (const k of pfad.slice(0, -1)) o = o[k] = o[k] || {}; if (v === WEG) delete o[pfad.at(-1)]; else o[pfad.at(-1)] = klon(v); };
const tief = (z, q) => { for (const [k, v] of Object.entries(q)) { if (v && typeof v === "object" && !Array.isArray(v)) tief(z[k] = z[k] || {}, v); else z[k] = v; } };
class FieldPath { constructor(...a) { this.a = a; } }
const fsx = { doc: (db, a, b, c, d) => ({ n: d || c }), onSnapshot: (ref, cb) => { (subs[ref.n] = subs[ref.n] || []).push(cb); setTimeout(() => cb(schnapp(ref.n)), 10); return () => {}; },
  updateDoc: async (ref, ...a) => { (window.__calls = window.__calls || []).push(a.length + 1); for (let i = 0; i < a.length; i += 2) setze(store[ref.n], a[i] instanceof FieldPath ? a[i].a : [a[i]], a[i + 1]); melde(ref.n); },
  setDoc: async (ref, o, opt) => { (window.__calls = window.__calls || []).push(1); store[ref.n] = store[ref.n] || {};
    if (opt && opt.mergeFields) for (const f of opt.mergeFields) { let v = o; for (const k of f.a) v = v[k]; setze(store[ref.n], f.a, v); } else if (opt && opt.merge) tief(store[ref.n], klon(o)); else store[ref.n] = klon(o); melde(ref.n); },
  runTransaction: async (db, f) => f({ get: async (r) => schnapp(r.n), set: (r, o) => { (window.__calls = window.__calls || []).push(1); store[r.n] = klon(o); setTimeout(() => melde(r.n), 0); } }),
  FieldPath, deleteField: () => WEG, getDoc: async (r) => schnapp(r.n), collection: () => ({}), query: (x) => x, getDocs: async () => ({ docs: [] }), serverTimestamp: () => 0 };
window.__store = store; window.__fsxMelde = (n) => melde(n); window.__fsxLog = () => (subs.protokoll || []).forEach((cb) => cb(schnapp("protokoll"))); window.confirm = () => true;
const dateien = { "klausurtrainer/UEBERGABE.md": "# Übergabe\\nStand: alles gut.\\n" };
window.__dateien = dateien;
const repodatei = async (u, o) => { const q = new URL(u, location.href).searchParams, d = o && o.body ? JSON.parse(o.body) : null, k = (d ? d.repo + "/" + d.pfad : q.get("repo") + "/" + q.get("pfad"));
  const antwort = (status, j) => ({ ok: status < 300, status, json: async () => j });
  if (!d && q.get("liste")) return antwort(200, { dateien: Object.keys(dateien).filter((x) => x.startsWith(q.get("repo") + "/")).map((x) => ({ pfad: x.slice(q.get("repo").length + 1) })) });
  if (!d) return k in dateien ? antwort(200, { text: dateien[k] }) : antwort(502, { meldung: "Datei nicht gefunden." });
  if (typeof d.alt === "string" && dateien[k] !== d.alt) return antwort(409, { meldung: "Die Datei wurde inzwischen geändert." });
  dateien[k] = d.text; return antwort(200, { ok: true }); };
const drive = async (u, o) => { const q = new URL(u, location.href).searchParams, d = o && o.body ? JSON.parse(o.body) : null, ok = (j) => ({ ok: true, status: 200, json: async () => j });
  if (d) { window.__drive = d; return ok({ stand: "s2" }); }
  if (q.get("datei")) return ok({ text: "# Leitfaden\\n- **Eins**\\n", stand: "s1" });
  return ok({ eintraege: q.get("pfad") ? [{ name: "Leitfaden.md", ordner: false }] : [{ name: "Koordinator", ordner: true }] }); };
window.fetch = async (u, o) => String(u).includes("api/drive") ? drive(u, o) : String(u).includes("repodatei") ? repodatei(u, o) : ({ ok: true, json: async () => (String(u).includes("faehigkeiten") ? { summe: 3, gruppen: [{ name: "Aufträge & Überblick", werkzeuge: [{ name: "tagesstart", satz: "Fristen, Aufträge", bereit: true, aendert: false, info: "Nur lesen" }, { name: "auftrag_neu", satz: "Legt Auftrag an", bereit: true, aendert: true, info: "" }] }, { name: "Videos & Web", werkzeuge: [{ name: "web_lesen", satz: "Liest Seiten", bereit: false, aendert: false, info: "" }] }], wege: [] } : {}) });
const m = await import("/konsole-seite.js");
m.starte(document.getElementById("inhalt") || document.body, { fs: fsx, db: {}, uid: "u", email: "fabian@example.test", idToken: async () => "t" });
</script>`;
h = h.slice(0, i) + mock + h.slice(j + 9); h = h.replace(/<link rel="modulepreload" href="\/firebase[^>]*>/g, "");
fs.writeFileSync(T + "/index.html", h); for (const f of ["konsole-seite.js", "konsole-netz.js", "konsole-edit.js", "konsole-doku.js"]) fs.copyFileSync(new URL("../website/" + f, import.meta.url), T + "/" + f);

// Vorschau mit Scheindaten (ab 16.12.2026): zeichnet die Konsole ohne Anmeldung und macht Bilder (pc.png, handy.png in <Temp>/konsole-*), meldet JavaScript-Fehler.
// Voraussetzung: python3 bauen.py (erzeugt website/konsole-*.js) und Playwright (global). Aufruf: NODE_PATH=$(npm root -g) node tests/konsole_vorschau.mjs
const { chromium } = createRequire(import.meta.url)("playwright");
const srv = http.createServer((q, s) => { const f = q.url === "/" || q.url.startsWith("/?") ? "index.html" : q.url.slice(1).split("?")[0]; try { const b = fs.readFileSync(T + "/" + f); s.writeHead(200, { "content-type": f.endsWith(".js") ? "text/javascript" : "text/html" }); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(0);
// „Infos bearbeiten“ (ab 22.12.2026): anlegen, ändern, löschen, zurücknehmen, Fristen, Aufträge, Dateien
async function infos(p, n) {
  const pruefe = (b, t) => { if (!b) bad++; console.log((b ? "ok     " : "FEHLER ") + n + " · " + t); };
  const st = () => p.evaluate(() => structuredClone(window.__store)), warte = () => p.waitForTimeout(150);
  await p.locator(".ged-reiter button", { hasText: "Einträge bearbeiten" }).click(); await warte();
  const ged = p.locator(".ged-box"), auf = p.locator(".s-infos .ed-wurzel > section"), leiste = p.locator(".ed-undo"), knopf = (t) => p.locator(".bar-knopf", { hasText: t });
  await ged.getByRole("button", { name: "Neu (7 Tage)" }).click(); await warte(); pruefe(/Eintr(ag|äge)/.test(await ged.innerText()), "Neu (7 Tage) zeigt zuletzt Gemerktes");
  await ged.getByRole("button", { name: "Fristen & Termine" }).click(); await warte();
  pruefe(await ged.locator(".ed-frist").count() >= 1 && /^(heute|morgen|gestern|in \d+ Tagen|vor \d+ Tagen)$/.test(await ged.locator(".ed-frist").first().innerText()), "Frist mit Countdown");
  await ged.getByRole("button", { name: "+ Neu" }).click(); const f = ged.locator("form");
  await f.locator("input[type=text]").first().fill("Testfrist Vorschau"); await f.locator("textarea").fill("Abgabe 2099-01-02"); 

  await f.getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe(!!(await st())["ki-gedaechtnis"].knoten["testfrist-vorschau"] && await ged.locator("form").count() === 0 && await ged.getByText("Testfrist Vorschau").count() === 1, "neue Frist gespeichert, Formular zu, Liste aktuell");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte();
  pruefe(!(await st())["ki-gedaechtnis"].knoten["testfrist-vorschau"] && await ged.getByText("Testfrist Vorschau").count() === 0, "Anlegen zurückgenommen");
  const li = ged.locator(".ed-liste > li", { hasText: "Abgabe Sb2" }); await li.getByRole("button", { name: "Bearbeiten" }).click();
  await ged.locator("form").getByRole("button", { name: "Vergessen" }).click(); await warte();
  pruefe(!(await st())["ki-gedaechtnis"].knoten.f1, "Frist vergessen");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte();
  const nach = (await st())["ki-gedaechtnis"]; pruefe(!!nach.knoten.f1 && nach.kanten.some((e) => e.zu === "f1"), "Vergessen zurückgenommen, Verbindung wieder da");
  await ged.locator(".ed-liste > li", { hasText: "Abgabe Sb2" }).getByRole("button", { name: "Erledigt ✓" }).click(); await warte(); pruefe(!(await st())["ki-gedaechtnis"].knoten.f1, "Erledigt ✓ nimmt den Eintrag weg");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte(); pruefe(!!(await st())["ki-gedaechtnis"].knoten.f1, "Erledigt zurückgenommen");
  // Gedächtnisnetz (mittlere Spalte): Knoten wählen, bearbeiten, Verbindung anlegen und entfernen, zurücknehmen
  await p.locator(".ged-reiter button", { hasText: "Netz" }).click(); await warte();
  const netz = p.locator(".netz-box"); await netz.locator("input[type=search]").fill("Lose Notiz"); await warte(); await netz.getByRole("button", { name: "Lose Notiz" }).first().click(); await warte();
  await netz.getByRole("button", { name: "Bearbeiten", exact: true }).click(); await warte();
  const nf = netz.locator("form").first(); await nf.locator("textarea").fill("halb getippt");
  await p.evaluate(() => window.__fsxMelde("ki-gedaechtnis")); await warte(); pruefe(await netz.locator("form textarea").first().inputValue() === "halb getippt", "Netz: neue Daten löschen die Eingabe nicht");
  await netz.locator("form").first().getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe((await st())["ki-gedaechtnis"].knoten["lose1"]?.f?.[0] === "halb getippt", "Netz: Knoten gespeichert, Kennung bleibt");
  await netz.getByRole("button", { name: "Bearbeiten", exact: true }).click(); await warte();
  const kf = netz.locator("form").nth(1); await kf.locator("input").first().fill("Fabian"); await kf.getByRole("button", { name: "Verbindung anlegen" }).click(); await warte();
  const zahl = async () => (await st())["ki-gedaechtnis"].kanten.filter((e) => e.von === "lose1" && e.zu === "fabian").length, vorher = await zahl(), hat = async () => (await zahl()) === vorher;
  pruefe(vorher === 2, "Netz: Verbindung angelegt (zur automatischen dazu)");
  await netz.getByTitle("Verbindung entfernen").first().click(); await warte(); pruefe(await zahl() === 1, "Netz: Verbindung entfernt");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte(); pruefe(await hat(), "Netz: Entfernen zurückgenommen");
  await netz.getByRole("button", { name: "Vergessen" }).last().click(); await warte(); pruefe(!(await st())["ki-gedaechtnis"].knoten.lose1, "Netz: Knoten vergessen");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte(); pruefe(!!(await st())["ki-gedaechtnis"].knoten.lose1 && await hat(), "Netz: Vergessen zurückgenommen");
  await knopf("Aufträge bearbeiten").click(); await warte();
  // Aufträge: Projekt leeren muss wirklich leeren
  const karte = auf.locator(".ed-liste > li", { hasText: "Pausen-Uhr" }); await karte.getByRole("button", { name: "Bearbeiten" }).click();
  await auf.locator("form select").nth(1).selectOption(""); await auf.locator("form").getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe(!("p" in (await st()).auftraege.eintraege.a2), "Auftrag: Projekt entfernt bleibt entfernt");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte();
  pruefe((await st()).auftraege.eintraege.a2.p === "kraftbuch", "Auftrag: Änderung zurückgenommen");
  // Dokumente: nur vorhandene Dateien, ansehen, bearbeiten, speichern, zurücknehmen, fremde Änderung, Drive
  await knopf("Dokumente").click(); await warte();
  const dk = p.locator(".s-doku"), dat = dk.locator(".dk-inhalt").first();
  pruefe(await dk.locator(".dk-datei").count() === 1, "Dokumentliste zeigt nur vorhandene Dateien");
  await dk.locator(".dk-datei").first().click(); await warte(); pruefe(await dat.locator(".dk-text h1").innerText() === "Übergabe", "Markdown wird lesbar angezeigt");
  await dat.getByRole("button", { name: "Bearbeiten" }).click(); const ta = dat.locator("textarea"); await ta.fill("# Übergabe\nNeu.\n"); await dat.getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe((await p.evaluate(() => window.__dateien["klausurtrainer/UEBERGABE.md"])) === "# Übergabe\nNeu.\n", "Datei gespeichert");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte();
  pruefe((await ta.inputValue()).includes("alles gut") && (await p.evaluate(() => window.__dateien["klausurtrainer/UEBERGABE.md"])).includes("alles gut"), "Datei zurückgenommen");
  await p.evaluate(() => { window.__dateien["klausurtrainer/UEBERGABE.md"] = "von Claude geändert"; }); await ta.fill("meine Änderung"); await dat.getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe((await p.evaluate(() => window.__dateien["klausurtrainer/UEBERGABE.md"])) === "von Claude geändert" && /inzwischen geändert/.test(await dat.innerText()) && await ta.inputValue() === "meine Änderung", "fremde Änderung wird nicht überschrieben, Eingabe bleibt");
  await ta.fill("von Claude geändert");
  await dat.getByRole("button", { name: "Neu laden" }).click(); await warte();
  await dk.locator("summary", { hasText: "Drive" }).click(); await warte(); await dk.locator("summary", { hasText: "Koordinator" }).click(); await warte();
  await dk.locator(".dk-datei", { hasText: "Leitfaden.md" }).click(); await warte(); await dat.getByRole("button", { name: "Bearbeiten" }).click(); await dat.locator("textarea").fill("neu"); await dat.getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe((await p.evaluate(() => window.__drive)).stand === "s1" && (await p.evaluate(() => window.__drive)).pfad === "Koordinator/Leitfaden.md", "Drive-Datei gespeichert mit Stand");
  await p.screenshot({ path: T + "/doku-" + n + ".png" });
  const breit = await p.evaluate(() => { const e = document.querySelector(".s-doku"), r = []; for (const x of e.querySelectorAll("input,select,textarea,button")) { const b = x.getBoundingClientRect(); if (b.width && (b.right > innerWidth + 1 || b.left < -1)) r.push(x.tagName + " " + Math.round(b.left) + "-" + Math.round(b.right)); } return { quer: document.documentElement.scrollWidth - innerWidth, r }; });
  pruefe(breit.quer <= 0 && !breit.r.length, "nichts ragt seitlich heraus " + JSON.stringify(breit));
  const frei = await p.evaluate(() => { const b = [...document.querySelectorAll(".bar-knopf")].find((x) => x.textContent === "Dokumente"); b.scrollIntoView(); const r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b; });
  pruefe(frei, "Knopf „Dokumente“ bleibt zum Schließen erreichbar");
  await knopf("Dokumente").click(); await p.locator(".ged-reiter button", { hasText: "Einträge bearbeiten" }).click(); await warte(); await p.screenshot({ path: T + "/liste-" + n + ".png" }); await p.locator(".ged-reiter button", { hasText: "Netz" }).click(); await warte(); await p.screenshot({ path: T + "/netz-" + n + ".png" });
}
const port = srv.address().port, b = await chromium.launch(); let bad = 0;
for (const [n, w, h, sf] of [["pc", 1440, 900, 1], ["breit", 1920, 1080, 1], ["handy", 390, 844, 2]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: sf }), err = []; p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => m.type() === "error" && err.push(m.text()));
  await p.goto("http://localhost:" + port + "/"); await p.waitForTimeout(1500); await p.screenshot({ path: T + "/" + n + ".png", fullPage: n === "handy" });
  if (n === "pc") { const kz = await p.locator(".s-auf .kurz").count(); if (kz < 1) { bad++; console.log("FEHLER Kurzfassung (z) fehlt auf der Karte"); } else console.log("ok     Kurzfassung steht auf der erledigten Karte"); }
  if (n === "pc") { await p.keyboard.press("/"); await p.keyboard.type("pausen"); await p.waitForTimeout(200); const k = await p.locator(".s-auf .card").count(); if (k !== 1) { bad++; console.log("FEHLER Suche im Auftragsbrett: " + k + " Karten statt 1"); } else console.log("ok     Tastenkürzel / und Suche im Auftragsbrett"); }
  if (n === "pc") { await p.keyboard.press("Control+k"); await p.keyboard.type("pausen"); await p.waitForTimeout(200); const k = await p.locator(".schnell-liste li").count(), a = await p.locator(".schnell-liste li", { hasText: "Auftrag" }).count(); if (!k || !a) { bad++; console.log("FEHLER Schnellsuche: " + k + " Treffer, " + a + " Aufträge"); } else { await p.keyboard.press("Enter"); await p.waitForTimeout(200); const zu = await p.locator(".schnell").count(), q = await p.locator(".s-auf input[type=search]").inputValue(); if (zu || q !== "pausen") { bad++; console.log("FEHLER Schnellsuche übernimmt nicht (offen " + zu + ", Suchfeld '" + q + "')"); } else console.log("ok     Schnellsuche Strg+K: findet Auftrag, Enter filtert das Brett"); } await p.keyboard.press("Control+k"); await p.keyboard.press("Escape"); if (await p.locator(".schnell").count()) { bad++; console.log("FEHLER Schnellsuche schließt nicht mit Esc"); } await p.fill(".s-auf input[type=search]", ""); await p.dispatchEvent(".s-auf input[type=search]", "input"); }
  if (n === "pc") { await p.getByRole("button", { name: "Wochenplan" }).click(); const v = await p.locator(".s-auf textarea").inputValue(); if (!/Wochenplan/.test(v)) { bad++; console.log("FEHLER Vorlage füllt das Formular nicht"); } else console.log("ok     Vorlagenknopf füllt das Formular"); }
  if (n === "pc") { await p.locator("summary", { hasText: "Gedächtnis aufräumen" }).click(); const zb = p.getByRole("button", { name: "Zusammenführen" }); await zb.click(); await p.waitForTimeout(600); const c0 = await p.evaluate(() => (window.__calls || []).length); await p.getByRole("button", { name: "Wirklich?" }).click(); await p.waitForTimeout(300); const c1 = await p.evaluate(() => (window.__calls || []).length);
    if (c0 === 0 && c1 === 1) console.log("ok     Aufräumen: erst nach dem zweiten Klick wird geändert"); else { bad++; console.log("FEHLER Aufräumen: Aufrufe nach 1. Klick " + c0 + ", nach 2. Klick " + c1); } }
  if (n === "pc") { await p.locator(".bar-knopf", { hasText: "Statistik" }).click(); await p.waitForTimeout(200); const st = await p.locator(".statistik .st-spalte").count(); if (st === 7) console.log("ok     Statistik zeigt 7 Tage"); else { bad++; console.log("FEHLER Statistik: Spalten " + st); } await p.locator(".einbett-kopf button", { hasText: "Schließen" }).click(); }
  { const pr = (b, t) => { if (!b) bad++; console.log((b ? "ok     " : "FEHLER ") + n + " · " + t); };
    const ant = p.locator(".s-auf .card input"); await p.locator(".wartet").click(); pr(await ant.evaluate((e) => document.activeElement === e), "Hinweis „Rückfrage wartet“ springt zum Antwortfeld");
    const neues = () => p.evaluate(() => window.__fsxLog()); await ant.fill("halb getippt"); await neues(); await p.waitForTimeout(700); pr(await ant.inputValue() === "halb getippt" && await ant.evaluate((e) => document.activeElement === e), "neue Daten löschen die angefangene Antwort nicht");
    await ant.blur(); await neues(); await p.waitForTimeout(2200); pr(await ant.inputValue() === "halb getippt", "Entwurf bleibt nach Neuzeichnen");
    const su = p.locator(".s-hintergrund input[type=search]"); await su.fill("fehler"); await neues(); await p.waitForTimeout(700); pr(await p.locator(".s-hintergrund .feed li").count() === 1 && await su.inputValue() === "fehler", "Protokollsuche filtert und bleibt stehen"); await su.fill(""); await su.blur(); }
  await infos(p, n); const nT = await p.locator(".s-auf, .sek").count(); if (err.length || nT < 4) bad++; console.log((err.length || nT < 4 ? "FEHLER " : "ok     ") + n + " · " + nT + " Bereiche " + err.slice(0, 3).join(" | "));
}
{ const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto("http://localhost:" + port + "/?auftrag=Aus%20dem%20Teilen-Men%C3%BC&link=https%3A%2F%2Fbeispiel.test"); await p.waitForTimeout(1500);
  const v = await p.locator(".s-auf textarea").inputValue(), c = await p.evaluate(() => (window.__calls || []).length), ok = v === "Aus dem Teilen-Menü\nhttps://beispiel.test" && c === 0 && !p.url().includes("auftrag=");
  if (!ok) bad++; console.log((ok ? "ok     " : "FEHLER ") + "geteilter Text füllt das Auftragsfeld, ohne zu senden " + (ok ? "" : JSON.stringify([v, c, p.url()]))); await p.close(); }
await b.close(); srv.close(); console.log("Bilder in " + T); process.exit(bad ? 1 : 0);
