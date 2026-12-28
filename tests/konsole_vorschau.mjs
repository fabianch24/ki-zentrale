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
  a5: {x:"Karteikarten zum Thema Morphem",an:"gemini",ma:"mila",s:"erledigt",pr:true,t:now-2e6,te:now-6e5,wer:"Gemini",e:"1. **Was ist ein Morphem?**\\n→ Die kleinste bedeutungstragende Einheit (Folie 26)\\n\\n2. Was ist ein freies Morphem?\\n→ Es kann allein stehen, zum Beispiel Haus.",b:"Karteikarten aus deinen Unterlagen"},
  a2: {x:"Im Kraftbuch die Pausen-Uhr größer machen",an:"claude",s:"offen",t:now-2e6,p:"kraftbuch",v:"Vorarbeit"},
  a3: {x:"Welche Quelle soll ich für die Abgabe nehmen?",an:"claude",s:"frage",t:now-1e6,e:"Soll ich Müller 2020 oder 2022 nehmen?",wer:"Claude",ma:"jonas",op:["Müller 2020","Müller 2022"]},
  a4: {x:"Wochenrückblick",an:"auto",s:"arbeit",t:now-5e5,rh:"woechentlich",wer:"Gemini"},
  ["mb"+new Date(now).getFullYear()+String(new Date(now).getMonth()+1).padStart(2,"0")+String(new Date(now).getDate()).padStart(2,"0")]: {x:"Morgenbriefing (automatisch)",an:"gemini",s:"erledigt",t:now-9e6,te:now-9e6,wer:"Server",e:"Guten Morgen!\\n* **Frist:** Abgabe 5 am 13.01.\\n* Prüfungsanmeldung ab 11.01.\\n* 3 neue Mails\\n— Rohdaten —\\nx",b:"automatisch"} } },
 team: { m: { mila: { r: [{ x: "Immer mit einem Beispiel aus der Grundschule", t: now }] } } },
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
const kursDaten = { kerzen: Array.from({ length: 36 }, (_, i) => { const a = 170 + Math.sin(i / 5), z = a + Math.cos(i) * 0.3; return [now - (36 - i) * 9e5, a, Math.max(a, z) + .2, Math.min(a, z) - .2, z]; }) };
const gespraech = (o) => { const d = JSON.parse(o.body), n = d.verlauf.at(-1).x; (window.__reden = window.__reden || []).push(d);
  const j = d.art === "stelle" ? { stelle: { name: d.name, rolle: "Kochhilfe", kann: "Findet schnelle Rezepte mit viel Protein.", anweisung: "Du schlägst Rezepte vor, die in 20 Minuten fertig sind.", beispiele: ["Drei Rezepte für heute", "Einkaufsliste für die Woche"], worte: ["rezept", "kochen"], abt: "alltag", web: false, haut: "#f1c7a5", haar: "#5b3524", oben: "#c77700", frisur: "kurz", brille: false } }
    : d.art === "bewerbung" ? { text: "Hi Fabian, ich bin " + d.name + ". Ich suche dir Rezepte raus, die in 20 Minuten fertig sind. Gibt es etwas, das du nicht isst?" } : /Auftrag/.test(n) ? { text: "Mach ich.", auftrag: "Schreib einen Lernzettel zu Morphemen" } : { text: "Ein Morphem ist die kleinste Einheit mit Bedeutung.\\n- Haus\\n- un-" };
  return new Promise((ok) => setTimeout(() => ok({ ok: true, json: async () => j }), 150)); };
window.fetch = async (u, o) => String(u).includes("stand.json") ? { ok: true, json: async () => ({ commit: window.__stand || "alt" }) } : String(u).includes("api/gespraech") ? gespraech(o) : String(u).includes("api/kurs") ? { ok: true, json: async () => kursDaten } : String(u).includes("api/drive") ? drive(u, o) : String(u).includes("repodatei") ? repodatei(u, o) : ({ ok: true, json: async () => (String(u).includes("faehigkeiten") ? { summe: 3, skills: [{ name: "grill-me", satz: "Fragt dich aus, bis der Plan steht." }, { name: "3d-im-web", satz: "Baut 3D-Szenen." }], gruppen: [{ name: "Aufträge & Überblick", werkzeuge: [{ name: "tagesstart", satz: "Fristen, Aufträge", bereit: true, aendert: false, info: "Nur lesen" }, { name: "auftrag_neu", satz: "Legt Auftrag an", bereit: true, aendert: true, info: "" }] }, { name: "Videos & Web", werkzeuge: [{ name: "web_lesen", satz: "Liest Seiten", bereit: false, aendert: false, info: "" }] }], wege: [] } : {}) });
const m = await import("/konsole-seite.js");
m.starte(document.getElementById("inhalt") || document.body, { fs: fsx, db: {}, uid: "u", email: "fabian@example.test", idToken: async () => "t" });
</script>`;
h = h.slice(0, i) + mock + h.slice(j + 9); h = h.replace(/<link rel="modulepreload" href="\/firebase[^>]*>/g, "");
fs.writeFileSync(T + "/index.html", h); for (const f of ["konsole-seite.js", "konsole-netz.js", "konsole-edit.js", "konsole-doku.js", "konsole-kurs.js", "konsole-ui.js", "konsole-team.js", "konsole-gesicht.js", "konsole.css"]) fs.copyFileSync(new URL("../website/" + f, import.meta.url), T + "/" + f);
fs.cpSync(new URL("../website/schrift", import.meta.url), T + "/schrift", { recursive: true });

// Vorschau mit Scheindaten (ab 16.12.2026): zeichnet die Konsole ohne Anmeldung und macht Bilder (pc.png, handy.png in <Temp>/konsole-*), meldet JavaScript-Fehler.
// Voraussetzung: python3 bauen.py (erzeugt website/konsole-*.js) und Playwright (global). Aufruf: NODE_PATH=$(npm root -g) node tests/konsole_vorschau.mjs
const { chromium } = createRequire(import.meta.url)("playwright");
const srv = http.createServer((q, s) => { const f = q.url === "/" || q.url.startsWith("/?") ? "index.html" : q.url.slice(1).split("?")[0]; try { const b = fs.readFileSync(T + "/" + f); s.writeHead(200, { "content-type": f.endsWith(".js") ? "text/javascript" : f.endsWith(".css") ? "text/css" : f.endsWith(".woff2") ? "font/woff2" : "text/html" }); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(0);
// Bedienung wie in einer App (ab 22.12.2026): Ansichten, Drei Punkte, langes Drücken, Rechtsklick, Blätter
const port = () => srv.address().port;
const b = await chromium.launch(); let bad = 0;
const pruefe = (n, ok, t) => { if (!ok) bad++; console.log((ok ? "ok     " : "FEHLER ") + n + " · " + t); };
await Promise.all([["pc", 1440, 900, false], ["handy", 390, 844, true], ["tablet", 820, 1180, true]].map(async ([n, w, h, handy]) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: handy ? 2 : 1, hasTouch: handy, isMobile: handy });
  const p = await ctx.newPage(), err = []; p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => m.type() === "error" && err.push(m.text()));
  await p.goto("http://localhost:" + port() + "/"); await p.waitForTimeout(1500);
  const st = () => p.evaluate(() => structuredClone(window.__store)), warte = (ms = 200) => p.waitForTimeout(ms);
  const bild = (name) => p.screenshot({ path: T + "/" + name + "-" + n + ".png" });
  const schmal = w < 900; // Leiste unten; darüber steht sie links und zeigt auch „Aktivität“
  const sicht = async (name) => { await p.evaluate(() => document.activeElement && document.activeElement.blur()); await warte();
    if (schmal && /Aktivität/.test(name)) { await p.getByRole("button", { name: "Mehr: Menü" }).click(); await p.locator(".ui-menue .ui-punkt", { hasText: name }).click(); await warte(400); return; }
    await p.locator(".tab", { hasText: name.split(" ")[0] }).click(); await warte(400); if (/Gedächtnis/.test(name)) { await p.locator(".ged-wahl button", { hasText: "Liste" }).click(); await warte(); } };
  const sicht2 = async (t) => { if (t === "Dokumente") { await p.getByRole("button", { name: "Mehr: Menü" }).click(); await p.locator(".ui-menue .ui-punkt", { hasText: t }).click(); await warte(400); } else await sicht(t); };
  const punkt = (t) => p.locator(".ui-menue .ui-punkt", { hasText: t }), leiste = p.locator(".ed-undo");
  const quer = async (wo) => pruefe(n, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), wo + ": nichts ragt seitlich heraus");
  const lang = async (ziel) => { // langes Drücken mit dem Finger
    await ziel.scrollIntoViewIfNeeded(); const r = await ziel.boundingBox(), x = r.x + 30, y = r.y + r.height / 2, c = await ctx.newCDPSession(p);
    await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await warte(700); await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await warte(); await c.detach(); };

  // Start
  await bild("start"); await p.screenshot({ path: T + "/ganz-" + n + ".png", fullPage: true }); await quer("Start");
  pruefe(n, await p.locator(".s-start").isVisible() && await p.locator(".s-auf").isHidden(), "nur eine Ansicht auf einmal");
  pruefe(n, await p.locator(".s-start .du-karte").count() === 3 && await p.locator(".s-start .koepfe .kopf").count() === 14 && /^Gute.*, Fabian$/.test(await p.locator(".marke h1").innerText()) && /^2 Sachen/.test(await p.locator(".lage").innerText()), "Start: Frage, Ergebnis und Claude warten, Team mit neun Köpfen");
  pruefe(n, await p.locator(".b-tag li").count() === 3 && !/\*|Rohdaten/.test(await p.locator(".b-tag").innerText()), "Start: Briefing in drei Punkten ohne Sternchen");
  pruefe(n, /new\?q=.*a2/.test(await p.locator(".wartet-karte a.claude-start").getAttribute("href")) && !/Pausen/.test(decodeURIComponent(await p.locator(".wartet-karte a").getAttribute("href"))), "Start: wartender Claude-Auftrag mit Start-Link ohne Auftragstext");
  { // Claude startet von selbst (28.12.2026): solange er läuft kein Startknopf, dafür der Link zur Sitzung; meldet er sich nicht, kommt der Knopf wieder
    const setze = (o) => p.evaluate((o) => { Object.assign(window.__store.auftraege.eintraege.a2, o); window.__fsxMelde("auftraege"); }, o);
    await setze({ cs: Date.now(), cl: "https://claude.ai/code/session_01Xyz" }); await warte(700); pruefe(n, await p.locator(".wartet-karte").count() === 0, "Claude läuft: keine Startkarte");
    await sicht("Aufträge"); await p.locator(".s-auf .eintrag-text", { hasText: "Pausen-Uhr" }).click(); await warte(300); await bild("claude-laeuft"); await quer("Claude läuft");
    pruefe(n, await p.locator(".ui-blatt a.claude-sitzung").getAttribute("href") === "https://claude.ai/code/session_01Xyz" && await p.locator(".ui-blatt a.claude-start").count() === 0, "Auftrag zeigt den Link zur Sitzung"); await p.locator(".ui-zu").click(); await sicht("Start");
    await setze({ cs: 0, cl: "", ch: "Heute waren es schon 5 Starts. Claude fängt morgen von selbst an." }); await warte(700); await bild("claude-grenze"); pruefe(n, /schon 5 Starts/.test(await p.locator(".wartet-karte").innerText()), "Tagesgrenze steht auf der Startkarte"); await setze({ ch: "" }); await warte(700); }
  const ant = p.locator(".s-start .antwort input"); await ant.fill("halb getippt"); await p.evaluate(() => window.__fsxLog()); await warte(700);
  pruefe(n, await ant.inputValue() === "halb getippt" && await ant.evaluate((e) => document.activeElement === e), "neue Daten löschen die angefangene Antwort nicht");
  await ant.blur(); await p.evaluate(() => window.__fsxLog()); await warte(2200); pruefe(n, await ant.inputValue() === "halb getippt", "Entwurf bleibt nach Neuzeichnen");
  await p.getByRole("button", { name: "Vorlagen" }).click(); await punkt("Wochenplan").click();
  const ein = p.getByRole("textbox", { name: "Neuer Auftrag" });
  pruefe(n, /Wochenplan/.test(await ein.inputValue()), "Vorlage füllt das Feld");
  await p.getByRole("button", { name: /^Optionen/ }).click(); await p.locator(".ui-blatt").getByLabel("Projekt").selectOption("kraftbuch"); await bild("optionen"); await p.locator(".ui-zu").click();
  await p.getByRole("button", { name: "Senden", exact: true }).click(); await warte();
  pruefe(n, Object.values((await st()).auftraege.eintraege).some((a) => /Wochenplan für/.test(a.x) && a.an === "gemini" && a.ma === "victor" && a.p === "kraftbuch"), "Auftrag mit Optionen an Klara gesendet");

  // Team: Frage per Knopf beantworten, Ergebnis nachbessern (mit Lernen), annehmen, Seite je Person
  await p.locator(".du-karte", { hasText: "Jonas fragt" }).getByRole("button", { name: "Müller 2022" }).click(); await warte(600);
  { const a = (await st()).auftraege.eintraege.a3; pruefe(n, a.s === "offen" && !("op" in a) && /Antwort von Fabian: Müller 2022$/.test(a.x), "Frage mit einem Klick beantwortet, der Auftrag läuft weiter"); }
  await p.locator(".du-karte", { hasText: "Mila ist fertig" }).getByRole("button", { name: "Nachbessern" }).click(); await p.locator(".ui-blatt textarea").fill("Mehr Beispiele"); await bild("nachbessern"); await p.getByRole("button", { name: "Ab jetzt immer so" }).click(); await warte(600);
  { const z = await st(), a = z.auftraege.eintraege.a5; pruefe(n, a.s === "offen" && !("pr" in a) && a.ma === "mila" && /Bisheriges Ergebnis: [\s\S]*Rückmeldung von Fabian: Mehr Beispiele$/.test(a.x) && z.team.m.mila.r.length === 2 && z.team.m.mila.r[1].x === "Mehr Beispiele", "Rückmeldung geht zurück und steht in der Anweisung"); }
  await p.evaluate(() => { Object.assign(window.__store.auftraege.eintraege.a5, { s: "erledigt", pr: true, e: "Neu" }); window.__fsxMelde("auftraege"); }); await warte(700);
  await sicht("Büro"); await bild("team"); await p.screenshot({ path: T + "/team-ganz-" + n + ".png", fullPage: true }); await quer("Team"); pruefe(n, await p.locator(".abt:not(.besprechung)").count() === 5 && await p.locator(".abt .kopf").count() === 14 && await p.locator(".abt .kopf", { hasText: "Mila" }).locator(".blase").count() === 1, "Team: fünf Abteilungen, Blase bei Mila");
  { // Büro (28.12.2026): Bildschirme zeigen echte Aufträge; Besprechung ansetzen, Protokoll lesen, Beschluss losschicken
    pruefe(n, /Morphem/.test(await p.locator(".abt .kopf", { hasText: "Mila" }).locator(".schirm").innerText()) && await p.locator(".tafel-feld").count() === 3, "Büro: Bildschirm zeigt Milas Auftrag, Tafel mit drei Zahlen");
    await p.evaluate(() => { window.__store.auftraege.eintraege.bs1 = { x: "Teambesprechung", an: "gemini", ma: "klara", s: "erledigt", t: Date.now() - 4000, te: Date.now() - 3000, wer: "Gemini", gp: "", e: "Protokoll", bs: { f: "Zuerst die Abgabe am 13.01.", b: [{ ma: "mkraft", x: "Offen ist die Store-Vorbereitung. Nächster Schritt: die Texte." }, { ma: "mstudium", x: "Abgabe am 13.01. rückt näher, Lernzettel fehlt." }], k: [{ ma: "mila", x: "Schreib einen Lernzettel zur Abgabe am 13.01." }] } }; window.__fsxMelde("auftraege"); }); await warte(700);
    await p.locator(".besprechung summary").click(); await warte(300); await bild("besprechung"); await quer("Besprechung"); await p.locator(".besprechung").screenshot({ path: T + "/besprechung-" + n + ".png" });
    pruefe(n, await p.locator(".besprechung .wort").count() === 3, "Besprechung: zwei Berichte und das Fazit");
    await p.locator(".besprechung").getByRole("button", { name: "Als Auftrag geben" }).click(); await warte(700);
    pruefe(n, Object.values((await st()).auftraege.eintraege).some((a) => a.ma === "mila" && a.an === "gemini" && /Lernzettel zur Abgabe/.test(a.x)) && await p.locator(".besprechung .beschluss button").isDisabled(), "Beschluss wird zum Auftrag, nur einmal");
    await p.locator(".besprechung").getByRole("button", { name: "Besprechung ansetzen" }).click(); await warte(700);
    pruefe(n, Object.values((await st()).auftraege.eintraege).some((a) => a.x === "Teambesprechung" && a.ma === "klara" && a.s === "offen") && await p.locator(".besprechung .runde .gesicht").count() === 6, "Besprechung läuft: die Runde sitzt zusammen");
    await p.evaluate(() => { const e = window.__store.auftraege.eintraege; for (const id of Object.keys(e)) if (e[id].x === "Teambesprechung" || /Lernzettel zur Abgabe/.test(e[id].x)) delete e[id]; window.__fsxMelde("auftraege"); }); await warte(700); }
  await p.locator(".abt .kopf", { hasText: "Mila" }).click(); await warte(400); await bild("person"); await quer("Mila"); pruefe(n, await p.locator(".s-person").evaluate((e) => e.scrollWidth <= e.clientWidth), "Mila: Seite passt in die Breite");
  pruefe(n, await p.locator(".sp-du .zettel").count() === 1 && await p.locator(".p-regeln li").count() === 2, "Mila: Brett und Gelerntes");
  await p.locator(".s-person .antwort input").fill("Kurz bleiben"); await p.getByRole("button", { name: "Beibringen" }).click(); await warte(600); pruefe(n, await p.locator(".p-regeln li").count() === 3, "Regel beigebracht"); await p.locator(".s-person").evaluate((e) => (e.scrollTop = 9999)); await bild("person-unten");
  await p.locator(".p-regeln li").last().getByRole("button").click(); await warte(600); pruefe(n, (await st()).team.m.mila.r.length === 2, "Regel entfernt");
  // Weitergeben an Emil, danach zurücksetzen
  await p.locator(".sp-du .zettel").click(); await p.locator(".ui-blatt").getByRole("button", { name: "Weitergeben" }).click(); await warte(300); await p.locator(".ui-blatt .wer-knopf", { hasText: "Emil" }).click(); await p.locator(".ui-blatt textarea").fill("Mach daraus einen Post"); await bild("weitergeben"); await quer("Weitergeben"); const a5alt = (await st()).auftraege.eintraege.a5;
  await p.locator(".ui-blatt").getByRole("button", { name: "Weitergeben", exact: true }).click(); await warte(600);
  { const a = (await st()).auftraege.eintraege.a5; pruefe(n, a.s === "offen" && a.ma === "emil" && a.an === "gemini" && a.st.join() === "mila" && !("pr" in a) && /Zuarbeit von Mila: Neu\nAufgabe für Emil: Mach daraus einen Post$/.test(a.x), "Ergebnis an Emil weitergegeben"); }
  await p.evaluate((a) => { window.__store.auftraege.eintraege.a5 = { ...a, st: ["jonas"] }; window.__fsxMelde("auftraege"); }, a5alt); await warte(700);
  await p.locator(".sp-du .zettel").click(); await warte(300); pruefe(n, /Mila mit Jonas/.test(await p.locator(".ui-blatt").innerText()), "Auftrag zeigt, wer mitgearbeitet hat"); await bild("mitarbeit"); await p.getByRole("button", { name: "Passt so" }).click(); await warte(600); pruefe(n, !("pr" in (await st()).auftraege.eintraege.a5) && await p.locator(".sp-fertig .zettel").count() === 2, "Ergebnis angenommen, liegt unter Fertig");
  await p.getByRole("button", { name: "Auftrag geben" }).click(); await warte(400); pruefe(n, await p.locator(".s-start").isVisible() && /An Mila/.test(await p.getByRole("button", { name: /^Optionen/ }).innerText()), "Auftrag geben: Feld ist an Mila gerichtet"); await sicht("Start");
  // Reden, Bewerbungsgespräch, Aussehen, „erledigt von“ (28.12.2026)
  { if (await p.locator(".seite:visible").count()) await p.keyboard.press("Escape"); await warte(300); await sicht("Büro"); await p.locator(".abt .kopf", { hasText: "Mila" }).click(); await warte(300); await p.getByRole("button", { name: "Reden" }).click(); await warte(300);
    const schreib = async (t) => { await p.locator(".chat textarea").fill(t); await p.getByRole("button", { name: "Senden", exact: true }).last().click(); await warte(700); };
    await schreib("Was ist ein Morphem?"); await schreib("Mach daraus einen Auftrag"); await bild("chat"); await quer("Chat");
    pruefe(n, await p.locator(".chat-z").count() === 4 && (await p.evaluate(() => window.__store.gespraeche.m.mila.length)) === 4, "Reden: vier Nachrichten, Verlauf gespeichert");
    const vorher = await p.evaluate(() => Object.keys(window.__store.auftraege.eintraege).length); await p.getByRole("button", { name: "Als Auftrag geben" }).click(); await warte(500);
    pruefe(n, (await p.evaluate(() => Object.keys(window.__store.auftraege.eintraege).length)) === vorher + 1 && await p.locator(".chat-tat").count() === 0, "aus dem Gespräch wird ein Auftrag");
    await p.getByRole("button", { name: "‹ Zurück" }).click(); await warte(300); pruefe(n, await p.locator(".s-person").count() === 1, "Zurück führt zur Person");
    await p.getByRole("button", { name: "Mehr: Mila" }).click(); await p.getByRole("menuitem", { name: "Name und Aussehen" }).click(); await warte(200); await p.locator(".ui-blatt input").first().fill("Paul"); await p.getByRole("button", { name: "Speichern" }).click(); await warte(200);
    pruefe(n, /gibt es schon/.test(await p.locator(".ui-blatt [role=status]").innerText()), "doppelter Name abgelehnt"); await p.locator(".ui-blatt input").first().fill("Mia"); await p.getByRole("button", { name: "Bob" }).click(); await bild("aussehen"); await quer("Aussehen"); await p.getByRole("button", { name: "Speichern" }).click(); await warte(700);
    pruefe(n, await p.locator(".p-kopf h2").innerText() === "Mia" && (await p.evaluate(() => window.__store.team.m.mila.g.frisur)) === "bob", "neuer Name und neue Frisur"); await p.evaluate(() => { window.__store.team.m.mila.n = ""; window.__fsxMelde("team"); }); await warte(500);
    await p.keyboard.press("Escape"); await warte(300); await sicht("Büro"); await p.getByRole("button", { name: "+ Jemanden einstellen" }).click(); await warte(200); await schreib("Jemand für schnelle Rezepte"); await bild("bewerbung"); await quer("Bewerbung");
    await p.getByRole("button", { name: "Einstellen", exact: true }).click(); await warte(500); await bild("einstellen"); await quer("Einstellen"); await p.locator(".ui-blatt input").first().fill("Lotte"); await p.getByRole("button", { name: "Willkommen im Team" }).click(); await warte(700);
    pruefe(n, await p.locator(".p-kopf h2").innerText() === "Lotte" && await p.getByRole("button", { name: "Reden" }).count() === 1, "eingestellt: eigene Seite"); await bild("neue-person");
    await p.getByRole("button", { name: "Mehr: Lotte" }).click(); await p.getByRole("menuitem", { name: "Entlassen" }).click(); await p.getByRole("menuitem", { name: "Wirklich entlassen?" }).click(); await warte(700); await sicht("Büro"); pruefe(n, await p.locator(".abt .kopf").count() === 14, "entlassen: wieder vierzehn");
    await p.evaluate(() => { window.__store.auftraege.eintraege.zcodex = { x: "Test", an: "codex", ma: "codex", s: "erledigt", wer: "Claude (Koordinator)", t: Date.now(), te: Date.now(), e: "geschlossen" }; window.__fsxMelde("auftraege"); }); await warte(600); await sicht("Aufträge"); await p.getByRole("button", { name: "Erledigt", exact: true }).click(); await warte(200);
    pruefe(n, /erledigt von Claude/.test(await p.locator(".s-auf .eintrag", { hasText: "Test" }).first().innerText()), "erledigt von jemand anderem steht dabei"); await p.locator(".s-auf .eintrag", { hasText: "erledigt von Claude" }).first().locator(".eintrag-text").click(); await warte(200); await bild("erledigt-von"); pruefe(n, /Erledigt von Claude \(Koordinator\), nicht von Codex/.test(await p.locator(".ui-blatt").innerText()), "auch im Auftrag"); await p.keyboard.press("Escape");
    await p.evaluate(() => { delete window.__store.auftraege.eintraege.zcodex; for (const [k, x] of Object.entries(window.__store.auftraege.eintraege)) if (/Lernzettel zu Morphemen/.test(x.x)) delete window.__store.auftraege.eintraege[k]; window.__fsxMelde("auftraege"); }); await p.getByRole("button", { name: "Offen", exact: true }).click(); await warte(500); await sicht("Start"); }


  // Aufträge: ⋯, langes Drücken bzw. Rechtsklick, Bearbeiten, Löschen mit Rückgängig
  await sicht("Aufträge"); await p.locator(".s-auf .segment button", { hasText: "Offen" }).click(); await warte(); await bild("auftraege"); await quer("Aufträge");
  const zeile = p.locator(".s-auf .liste li", { hasText: "Pausen-Uhr" });
  await zeile.getByRole("button", { name: /^Mehr/ }).click(); pruefe(n, await p.locator(".ui-menue .ui-punkt").count() >= 5, "Drei Punkte öffnen das Menü"); await bild("menue");
  await p.keyboard.press("Escape"); pruefe(n, await p.locator(".ui-menue").count() === 0, "Esc schließt das Menü");
  if (handy) await lang(zeile.locator(".eintrag-text")); else await zeile.click({ button: "right" });
  pruefe(n, await p.locator(".ui-menue").count() === 1 && await p.locator(".ui-blatt").count() === 0, handy ? "langes Drücken öffnet das Menü (ohne den Eintrag zu öffnen)" : "Rechtsklick öffnet das Menü");
  await punkt("Bearbeiten").click(); const form = p.locator(".ui-blatt form"); await form.locator("select").nth(0).selectOption("codex"); await form.locator("select").nth(1).selectOption(""); await form.getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe(n, !("p" in (await st()).auftraege.eintraege.a2) && (await st()).auftraege.eintraege.a2.an === "codex" && await p.locator(".ui-blatt").count() === 0, "Auftrag bearbeitet: Projekt entfernt, Blatt zu");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte();
  pruefe(n, (await st()).auftraege.eintraege.a2.p === "kraftbuch", "Änderung zurückgenommen");
  await zeile.getByRole("button", { name: /^Mehr/ }).click(); await punkt("Löschen").click(); await warte(700);
  pruefe(n, (await st()).auftraege.eintraege.a2.weg === true && await zeile.count() === 0, "Löschen nimmt den Auftrag weg");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte(700); pruefe(n, await zeile.count() === 1, "Löschen zurückgenommen");
  await zeile.locator(".eintrag-text").click(); pruefe(n, await p.locator(".ui-blatt .voll").count() >= 1, "Antippen öffnet den Auftrag"); await bild("auftrag"); await p.locator(".ui-zu").click();
  await p.locator(".s-auf input[type=search]").fill("pausen"); await warte(); pruefe(n, await p.locator(".s-auf .liste li").count() === 1, "Suche in Aufträgen"); await p.locator(".s-auf input[type=search]").fill("");
  await p.locator(".s-auf .segment button", { hasText: "Erledigt" }).click(); await warte(); pruefe(n, await p.locator(".s-auf .liste li").count() === 3, "Erledigte getrennt");
  await p.locator(".s-auf .segment button", { hasText: "Offen" }).click();

  // Gedächtnis: Liste
  await sicht("Gedächtnis");
  const ged = p.locator(".ged-box");
  await ged.getByRole("button", { name: "Fristen & Termine" }).click(); await warte();
  pruefe(n, await ged.locator(".ed-frist").count() >= 1, "Frist mit Countdown");
  await ged.getByRole("button", { name: "+ Neu" }).click(); const f = ged.locator("form");
  await f.locator("input[type=text]").first().fill("Testfrist Vorschau"); await f.locator("textarea").fill("Abgabe 2099-01-02");
  await f.getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe(n, !!(await st())["ki-gedaechtnis"].knoten["testfrist-vorschau"] && await ged.locator("form").count() === 0, "neue Frist gespeichert");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte(); pruefe(n, !(await st())["ki-gedaechtnis"].knoten["testfrist-vorschau"], "Anlegen zurückgenommen");
  const li = ged.locator(".ed-liste > li", { hasText: "Abgabe Sb2" });
  await li.getByRole("button", { name: /^Mehr/ }).click(); await punkt("Vergessen").click(); pruefe(n, !!(await st())["ki-gedaechtnis"].knoten.f1, "Vergessen fragt erst nach");
  await punkt("Wirklich").click(); await warte(); pruefe(n, !(await st())["ki-gedaechtnis"].knoten.f1, "Frist vergessen");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte(); pruefe(n, !!(await st())["ki-gedaechtnis"].knoten.f1, "Vergessen zurückgenommen");
  if (handy) await lang(li.locator(".ed-meta")); else await li.click({ button: "right" });
  await punkt("Erledigt").click(); await warte(); pruefe(n, !(await st())["ki-gedaechtnis"].knoten.f1, "Erledigt ✓ über " + (handy ? "langes Drücken" : "Rechtsklick"));
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte(); await bild("liste"); await quer("Liste");

  // Gedächtnisnetz: Knoten wählen, bearbeiten, Verbindung anlegen und entfernen
  await p.locator(".ged-wahl button", { hasText: "Netz" }).click(); await warte(500); await bild("netz"); await quer("Netz"); pruefe(n, await p.locator(".s-netz .b-netz canvas").isVisible() && await ged.isHidden(), "Netz ohne Liste darunter");
  const netz = p.locator(".netz-buehne"); await netz.locator("input[type=search]").fill("Lose Notiz"); await warte(); await netz.getByRole("button", { name: "Lose Notiz" }).first().click(); await warte(); await bild("netzpunkt");
  await netz.getByRole("button", { name: "Bearbeiten", exact: true }).click(); await warte();
  const nf = netz.locator("form").first(); await nf.locator("textarea").fill("halb getippt");
  await p.evaluate(() => window.__fsxMelde("ki-gedaechtnis")); await warte(); pruefe(n, await netz.locator("form textarea").first().inputValue() === "halb getippt", "Netz: neue Daten löschen die Eingabe nicht");
  await netz.locator("form").first().getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe(n, (await st())["ki-gedaechtnis"].knoten["lose1"]?.f?.[0] === "halb getippt", "Netz: Knoten gespeichert");
  await netz.getByRole("button", { name: "Bearbeiten", exact: true }).click(); await warte();
  const kf = netz.locator("form").nth(1); await kf.locator("input").first().fill("Fabian"); await kf.getByRole("button", { name: "Verbindung anlegen" }).click(); await warte();
  const zahl = async () => (await st())["ki-gedaechtnis"].kanten.filter((e) => e.von === "lose1" && e.zu === "fabian").length;
  pruefe(n, await zahl() === 2, "Netz: Verbindung angelegt");
  await netz.getByTitle("Verbindung entfernen").first().click(); await warte(); pruefe(n, await zahl() === 1, "Netz: Verbindung entfernt");
  p.once("dialog", (d) => d.accept()); await netz.getByRole("button", { name: "Vergessen" }).last().click(); await warte(); pruefe(n, !(await st())["ki-gedaechtnis"].knoten.lose1, "Netz: Knoten vergessen");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte();
  await sicht("Gedächtnis"); await p.locator("summary", { hasText: "Gedächtnis aufräumen" }).click(); await p.getByRole("button", { name: "Zusammenführen" }).click(); await warte(600);
  const c0 = await p.evaluate(() => (window.__calls || []).length); await p.getByRole("button", { name: "Wirklich?" }).click(); await warte(300);
  pruefe(n, await p.evaluate(() => (window.__calls || []).length) === c0 + 1, "Aufräumen: erst nach dem zweiten Klick wird geändert");

  // Aktivität
  await sicht("Aktivität"); await bild("aktivitaet"); await quer("Aktivität");
  const su = p.locator(".s-hintergrund input[type=search]"); await su.fill("fehler"); await p.evaluate(() => window.__fsxLog()); await warte(700);
  pruefe(n, await p.locator(".s-hintergrund .feed li").count() === 1 && await su.inputValue() === "fehler", "Protokollsuche filtert und bleibt stehen"); await su.fill("");

  // Wie eine App: Stelle bleibt, Zurück schließt das Oberste zuerst
  await sicht("Aktivität"); await p.goBack(); await warte(500);
  await p.evaluate(() => { document.body.style.minHeight = "3000px"; window.scrollTo(0, 400); });
  const y = () => p.evaluate(() => Math.round(window.scrollY)), vorher = await y();
  await sicht2("Aktivität"); await p.goBack(); await warte(500);
  pruefe(n, !handy || vorher > 0 && Math.abs(await y() - vorher) <= 2 && await p.locator(".s-start").isVisible(), "Zurück: gleiche Stelle am Start (" + vorher + " → " + await y() + ")");
  await sicht2("Aufträge"); await p.locator(".s-auf .liste li .eintrag-text").first().click(); await warte();
  await p.goBack(); await warte(500); pruefe(n, await p.locator(".ui-blatt").count() === 0 && await p.locator(".s-auf").isVisible(), "Zurück schließt zuerst das Blatt");
  await sicht2("Dokumente"); await warte(); await p.goBack(); await warte(500); pruefe(n, await p.locator(".seite:not([hidden])").count() === 0 && await p.locator(".s-auf").isVisible(), "Zurück schließt zuerst die Seite");
  await p.getByRole("button", { name: "Mehr: Menü" }).click(); await warte(); await p.goBack(); await warte(500); pruefe(n, await p.locator(".ui-menue").count() === 0 && await p.locator(".s-auf").isVisible(), "Zurück schließt zuerst das Menü");
  await p.goBack(); await warte(500); pruefe(n, await p.locator(".s-start").isVisible() && await p.evaluate(() => (history.state || {}).t || 0) === 0, "dann zum Start");
  await p.evaluate(() => { document.body.style.minHeight = ""; }); await sicht("Gedächtnis"); await p.locator(".ged-wahl button", { hasText: "Netz" }).click(); await warte(500);
  const gleich = await p.evaluate(() => { window.__c = document.querySelector(".b-netz canvas"); window.dispatchEvent(new Event("resize")); return true; }); await warte(500);
  pruefe(n, gleich && await p.evaluate(() => window.__c === document.querySelector(".b-netz canvas")), "Netz wird ohne Größenänderung nicht neu aufgebaut");
  await sicht2("Aufträge"); await p.reload(); await warte(1500); pruefe(n, await p.locator(".s-auf").isVisible(), "nach Neuladen dieselbe Ansicht");
  await sicht("Start"); pruefe(n, await p.locator(".s-start").isVisible(), "danach zurück zum Start");

  // Menü oben: Werkzeuge, Statistik, Dokumente
  const haupt = async (t) => { await p.getByRole("button", { name: "Mehr: Menü" }).click(); await punkt(t).click(); await warte(); };
  await haupt("Werkzeuge"); await warte(300); pruefe(n, await p.locator(".seite .fa-gr").count() === 2, "Werkzeuge im Menü"); await bild("werkzeuge"); await p.locator(".seite-zurueck").click();
  await haupt("Skills"); await warte(300); pruefe(n, await p.locator(".skill-liste li").count() === 2, "Skills im Menü"); await bild("skills"); await quer("Skills"); await p.locator(".seite-zurueck").click();
  await haupt("Statistik"); pruefe(n, await p.locator(".statistik .st-spalte").count() === 7, "Statistik zeigt 7 Tage"); await p.locator(".seite-zurueck").click();
  await haupt("Dokumente"); const dk = p.locator(".s-doku"), dat = dk.locator(".dk-inhalt").first();
  pruefe(n, await dk.locator(".dk-datei").count() === 1, "Dokumentliste zeigt nur vorhandene Dateien");
  await dk.locator(".dk-datei").first().click(); await warte(); pruefe(n, await dat.locator(".dk-text h1").innerText() === "Übergabe", "Markdown wird lesbar angezeigt");
  await dat.getByRole("button", { name: "Bearbeiten" }).click(); const ta = dat.locator("textarea"); await ta.fill("# Übergabe\nNeu.\n"); await dat.getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe(n, (await p.evaluate(() => window.__dateien["klausurtrainer/UEBERGABE.md"])) === "# Übergabe\nNeu.\n", "Datei gespeichert");
  await leiste.getByRole("button", { name: "Rückgängig" }).click(); await warte();
  pruefe(n, (await ta.inputValue()).includes("alles gut"), "Datei zurückgenommen");
  await p.evaluate(() => { window.__dateien["klausurtrainer/UEBERGABE.md"] = "von Claude geändert"; }); await ta.fill("meine Änderung"); await dat.getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe(n, /inzwischen geändert/.test(await dat.innerText()) && await ta.inputValue() === "meine Änderung", "fremde Änderung wird nicht überschrieben");
  await ta.fill("von Claude geändert"); await dat.getByRole("button", { name: "Neu laden" }).click(); await warte();
  await dk.locator("summary", { hasText: "Drive" }).click(); await warte(); await dk.locator("summary", { hasText: "Koordinator" }).click(); await warte();
  await dk.locator(".dk-datei", { hasText: "Leitfaden.md" }).click(); await warte(); await dat.getByRole("button", { name: "Bearbeiten" }).click(); await dat.locator("textarea").fill("neu"); await dat.getByRole("button", { name: "Speichern" }).click(); await warte();
  pruefe(n, (await p.evaluate(() => window.__drive)).stand === "s1", "Drive-Datei gespeichert mit Stand");
  await bild("doku"); await quer("Dokumente"); await p.locator(".seite-zurueck").click();

  await haupt("ETF-Kurs"); await warte(600); const handFeld = await p.locator(".etf-hand input").count() === 1;
  for (const [i, v] of ["1000", "100", "50", "0,4", "3,5"].entries()) await p.locator(".etf-form input").nth(i).fill(v);
  pruefe(n, (await p.locator(".etf-erg").textContent()).includes("Trag oben den Verkaufskurs"), "ETF-Kurs: ohne eigenen Kurs keine Stückzahl"); await p.locator(".etf-hand input").fill("171,34");
  await p.locator(".etf-form input").nth(4).fill(""); pruefe(n, (await p.locator(".etf-erg .warn").textContent()).includes("Sicherheitsabstand ist leer") && await p.locator(".etf-form input.fehlt").count() === 1 && handFeld, "ETF-Kurs: leerer Sicherheitsabstand wird gemeldet"); await p.locator(".etf-form input").nth(4).fill("3,5"); pruefe(n, await p.locator(".etf-erg .warn").isHidden() && (await p.locator(".etf-schritte b").nth(3).textContent()) === "19 Stück verkaufen", "ETF-Kurs: Ablauf mit Stückzahl");
  pruefe(n, (await p.locator(".etf-erg").textContent()).includes("171,34 € (dein Kurs, eingetragen") && !(await p.locator(".s-kurs").textContent()).includes("Tradegate"), "ETF-Kurs: gerechnet wird nur mit dem eigenen Kurs");
  await warte(1200); await bild("kurs"); await p.locator(".s-kurs").evaluate((e) => (e.scrollTop = 9999)); await bild("kurs-unten"); await quer("ETF-Kurs");
  pruefe(n, await p.locator(".etf-bild rect").count() === 36 && await p.locator(".etf-erg .etf-preis").textContent() === "20 Stück" && (await p.evaluate(() => localStorage.getItem("konsole-etf"))).includes("1000"), "ETF-Kurs: Kerzen, Stückzahl, Eingaben bleiben auf dem Gerät"); await p.locator(".seite-zurueck:visible").click();
  // Suche
  await sicht("Aktivität"); await p.goBack(); await warte(400); pruefe(n, await p.locator(".s-start").isVisible(), "Zurück-Taste führt zum Start"); await bild("ende");
  await p.getByRole("button", { name: "Suchen (Strg+K)" }).click(); await p.keyboard.type("pausen"); await warte();
  pruefe(n, await p.locator(".schnell-liste li", { hasText: "Auftrag" }).count() >= 1, "Schnellsuche findet den Auftrag");
  await p.keyboard.press("Enter"); await warte(); pruefe(n, await p.locator(".ui-blatt").count() === 1, "… und öffnet ihn"); await p.keyboard.press("Escape");
  // Nach unten ziehen: Daten neu, neue Fassung lädt neu und behält Text und Seite
  if (n !== "pc") { await sicht("Start"); await p.evaluate(() => window.scrollTo(0, 0));
    const zieh = (weit) => p.evaluate(async (weit) => { const z = document.querySelector(".seite:not([hidden]) .seite-inhalt, .seite:not([hidden]) .chat-liste") || document.querySelector(".app-kopf"), f = (art, y) => { const t = new Touch({ identifier: 1, target: z, clientX: 150, clientY: y }); z.dispatchEvent(new TouchEvent(art, { bubbles: true, cancelable: true, touches: art === "touchend" ? [] : [t], changedTouches: [t] })); };
      f("touchstart", 80); for (let y = 90; y <= 80 + weit; y += 20) { f("touchmove", y); await new Promise((ok) => setTimeout(ok, 5)); } window.__mitte = document.querySelector(".ui-ziehen").className; f("touchend", 80 + weit); }, weit);
    await zieh(60); await warte(200); pruefe(n, !await p.locator(".ed-undo", { hasText: "Aktuell" }).isVisible().catch(() => false), "kurz ziehen macht nichts"); await zieh(220); await warte(500);
    pruefe(n, /bereit/.test(await p.evaluate(() => window.__mitte)) && await p.locator(".ed-undo", { hasText: "Aktuell, Stand" }).isVisible() && await p.locator(".ui-ziehen.dreht").count() === 0, "weit ziehen holt den neuesten Stand"); await bild("aktualisiert");
    await p.getByRole("textbox", { name: "Neuer Auftrag" }).fill("Angefangener Text"); await sicht("Büro"); await p.locator(".abt .kopf", { hasText: "Emil" }).click(); await warte(300); await p.getByRole("button", { name: "Reden" }).click(); await warte(200); await p.locator(".chat textarea").fill("Halber Satz");
    await p.evaluate(() => { window.__alt = 1; window.__stand = "neu"; }); await zieh(220); await p.waitForFunction(() => !window.__alt, null, { timeout: 8000 }); await warte(2200);
    pruefe(n, await p.locator(".chat textarea").inputValue().catch(() => "") === "Halber Satz" && await p.locator("textarea[aria-label='Neuer Auftrag']").inputValue() === "Angefangener Text", "neue Fassung geladen, Gespräch offen, beide Texte noch da"); await p.locator("textarea[aria-label='Neuer Auftrag']").evaluate((e) => { e.value = ""; }); await p.getByRole("button", { name: "‹ Zurück" }).click(); await warte(300); await p.keyboard.press("Escape"); }
  pruefe(n, !err.length, "keine JavaScript-Fehler " + err.slice(0, 3).join(" | "));
  await ctx.close();
}));
{ const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto("http://localhost:" + port() + "/?auftrag=Aus%20dem%20Teilen-Men%C3%BC&link=https%3A%2F%2Fbeispiel.test"); await p.waitForTimeout(1500);
  const v = await p.getByRole("textbox", { name: "Neuer Auftrag" }).inputValue(), c = await p.evaluate(() => (window.__calls || []).length), ok = v === "Aus dem Teilen-Menü\nhttps://beispiel.test" && c === 0 && !p.url().includes("auftrag=");
  pruefe("teilen", ok, "geteilter Text füllt das Auftragsfeld, ohne zu senden " + (ok ? "" : JSON.stringify([v, c, p.url()]))); await p.close(); }
{ const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto("http://localhost:" + port() + "/#etf&frei=1000&kauf=100&stueck=50&vp=0,4&abstand=3,5"); await p.waitForTimeout(1500);
  const vorher = await p.evaluate(() => localStorage.getItem("konsole-etf")); await p.screenshot({ path: T + "/link.png" });
  await p.getByRole("button", { name: "Übernehmen" }).click(); await p.waitForTimeout(300);
  await p.locator(".etf-hand input").fill("171,34"); pruefe("link", !vorher && !p.url().includes("#") && await p.locator(".etf-erg .etf-preis").textContent() === "20 Stück" && await p.locator(".etf-angebot").isHidden(), "Werte aus dem Link erst nach „Übernehmen“ gespeichert, Adresse ohne #"); await p.close(); }
await b.close(); srv.close(); console.log("Bilder in " + T); process.exit(bad ? 1 : 0);
