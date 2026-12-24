#!/usr/bin/env node
// Prüft eine beliebige Web-App auf Handy, Tablet und PC (hell und dunkel) und macht EIN Übersichtsbild.
//   node app_pruefen.mjs <Adresse oder Ordner> [--klick "Selektor"]... [--aus ordner] [--nur handy,pc]
// --klick öffnet nacheinander weitere Ansichten (Playwright-Selektor, z. B. "text=Einstellungen"); jede wird mitgeprüft.
// Gefunden werden: JavaScript- und Konsolenfehler, fehlende Dateien, seitliches Scrollen, zu kleine Tippflächen,
// Eingabefelder unter 16 px (iPhone zoomt), fehlende Handy-Angaben und (wenn axe-core da ist) Barrierefreiheit.
// Bedienungshilfen-Prüfung: einmalig `npm i axe-core` (im Arbeitsordner oder global), sonst wird sie übersprungen.
// Ende mit Code 1, wenn es Fehler gibt (nicht bei bloßen Hinweisen).
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { createServer } from "node:http";
import { readFile, mkdir, mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const argumente = process.argv.slice(2);
const klicks = [];
let ziel = null, aus = null, nur = null;
for (let i = 0; i < argumente.length; i++) {
  if (argumente[i] === "--klick") klicks.push(argumente[++i]);
  else if (argumente[i] === "--aus") aus = argumente[++i];
  else if (argumente[i] === "--nur") nur = argumente[++i].split(",");
  else ziel = argumente[i];
}
if (!ziel) { console.error('Aufruf: node app_pruefen.mjs <Adresse oder Ordner> [--klick "Selektor"]... [--aus ordner] [--nur handy,pc]'); process.exit(2); }

// Pakete aus dem Arbeitsordner oder global laden
function laden(name) {
  const orte = [process.cwd() + "/", import.meta.url];
  try { orte.push(execSync("npm root -g", { encoding: "utf8" }).trim() + "/"); } catch {}
  for (const ort of orte) { try { const r = createRequire(ort); return { modul: r(name), pfad: r.resolve(name) }; } catch {} }
  return null;
}
const pw = laden("playwright");
if (!pw) { console.error("Playwright fehlt: npm i playwright && npx playwright install chromium"); process.exit(2); }
const axe = laden("axe-core");

const GERAETE = [
  { name: "klein", breite: 360, hoehe: 740, finger: true, schema: "light" },
  { name: "handy", breite: 390, hoehe: 844, finger: true, schema: "light" },
  { name: "handy-dunkel", breite: 390, hoehe: 844, finger: true, schema: "dark" },
  { name: "tablet", breite: 820, hoehe: 1180, finger: true, schema: "light" },
  { name: "pc", breite: 1280, hoehe: 800, finger: false, schema: "light" },
].filter((g) => !nur || nur.includes(g.name));
if (!GERAETE.length) { console.error("Unbekanntes Gerät. Möglich: klein, handy, handy-dunkel, tablet, pc"); process.exit(2); }

// Ordner: kleiner eigener Server
let server = null, adresse = ziel;
if (!/^https?:\/\//.test(ziel)) {
  const wurzel = path.resolve(ziel);
  await stat(wurzel);
  const typen = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
  server = createServer(async (req, res) => {
    try {
      let datei = path.resolve(wurzel, "." + decodeURIComponent(new URL(req.url, "http://x").pathname));
      if (datei !== wurzel && !datei.startsWith(wurzel + path.sep)) throw new Error("außerhalb");
      if ((await stat(datei)).isDirectory()) datei = path.join(datei, "index.html");
      const inhalt = await readFile(datei);
      res.writeHead(200, { "content-type": typen[path.extname(datei)] || "application/octet-stream" }); res.end(inhalt);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  adresse = "http://127.0.0.1:" + server.address().port + "/";
}

const ordner = aus || (await mkdtemp(path.join(tmpdir(), "app-pruefen-")));
await mkdir(ordner, { recursive: true });
const proxy = process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: "127.0.0.1,localhost" } } : {};
const browser = await pw.modul.chromium.launch(proxy);
const funde = new Map(); // Meldung -> Set(wo)
const hinweise = new Map();
const merke = (liste, text, wo) => (liste.get(text) || liste.set(text, new Set()).get(text)).add(wo);
const bilder = [];
const eigen = new URL(adresse).origin;

for (const g of GERAETE) {
  const kontext = await browser.newContext({ viewport: { width: g.breite, height: g.hoehe }, colorScheme: g.schema, isMobile: g.finger, hasTouch: g.finger, serviceWorkers: "block", locale: "de-DE" });
  const seite = await kontext.newPage();
  let wo = g.name;
  seite.on("pageerror", (e) => merke(funde, "JavaScript-Fehler: " + e.message.slice(0, 160), wo));
  seite.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) merke(funde, "Konsole: " + m.text().slice(0, 160), wo); });
  seite.on("response", (r) => { if (r.status() >= 400) merke(r.url().startsWith(eigen) ? funde : hinweise, "Antwort " + r.status() + ": " + r.url().slice(0, 120), wo); });
  seite.on("requestfailed", (r) => { if (r.failure()?.errorText !== "net::ERR_ABORTED") merke(r.url().startsWith(eigen) ? funde : hinweise, "Nicht geladen: " + r.url().slice(0, 120), wo); });

  try { await seite.goto(adresse, { waitUntil: "load", timeout: 30000 }); }
  catch (e) { merke(funde, "Seite lädt nicht: " + e.message.split("\n")[0], wo); await kontext.close(); continue; }

  for (let a = 0; a <= klicks.length; a++) {
    wo = g.name + (a ? " nach Klick " + a : "");
    if (a) {
      try { await seite.locator(klicks[a - 1]).locator("visible=true").first().click({ timeout: 4000 }); }
      catch { merke(funde, "Klick nicht möglich: " + klicks[a - 1], wo); continue; }
    }
    await seite.waitForTimeout(900); // Übergänge auslaufen lassen

    const r = await seite.evaluate((finger) => {
      const name = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/)[0] : "") + (e.textContent.trim() ? " „" + e.textContent.trim().replace(/\s+/g, " ").slice(0, 25) + "“" : "");
      const sichtbar = (e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== "hidden" && s.opacity !== "0"; };
      const f = [], h = [];
      if (!document.querySelector('meta[name="viewport"]')) f.push("Angabe „viewport“ fehlt (Handy zeigt die PC-Ansicht)");
      const breite = document.documentElement.clientWidth, voll = document.scrollingElement.scrollWidth;
      if (voll > breite + 1) {
        const schuld = [...document.body.querySelectorAll("*")].filter((e) => sichtbar(e) && e.getBoundingClientRect().right > breite + 1).slice(0, 3).map(name);
        f.push("Seite lässt sich seitlich schieben (" + (voll - breite) + " px): " + schuld.join(", "));
      }
      if (finger) {
        for (const e of document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, [role=button], summary")) {
          if (!sichtbar(e)) continue;
          const b = e.getBoundingClientRect(), inZeile = e.tagName === "A" && getComputedStyle(e).display === "inline";
          if (!inZeile && !["checkbox", "radio"].includes(e.type) && (b.width < 24 || b.height < 24)) h.push("Tippfläche zu klein (" + Math.round(b.width) + "×" + Math.round(b.height) + " px, mindestens 24, gut 44): " + name(e));
          if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !["checkbox", "radio", "range", "button", "submit", "file", "color"].includes(e.type) && parseFloat(getComputedStyle(e).fontSize) < 16) h.push("Eingabefeld unter 16 px, iPhone zoomt beim Antippen: " + name(e));
        }
        if (!document.querySelector('link[rel="manifest"]')) h.push("Kein Web-App-Manifest (lässt sich schlecht wie eine App installieren)");
      }
      return { f, h };
    }, g.finger);
    r.f.forEach((t) => merke(funde, t, wo));
    r.h.slice(0, 8).forEach((t) => merke(hinweise, t, wo));

    if (axe && (g.name === "handy" || g.name === "handy-dunkel" || g.name === "pc")) {
      await seite.addScriptTag({ path: path.join(path.dirname(axe.pfad), "axe.min.js") }).catch(() => merke(hinweise, "Barrierefreiheit nicht prüfbar (Seite verbietet fremde Skripte)", wo));
      const v = await seite.evaluate(async () => window.axe ? (await window.axe.run(document, { resultTypes: ["violations"] })).violations.filter((x) => x.impact === "serious" || x.impact === "critical").map((x) => x.id + " (" + x.nodes.length + "×, z. B. " + x.nodes[0].target.join(" ").slice(0, 60) + "): " + x.help) : []);
      v.forEach((t) => merke(hinweise, "Barrierefreiheit: " + t, wo));
    }

    const bild = await seite.screenshot({ type: "jpeg", quality: 70 });
    bilder.push({ wo, breite: g.breite, hoehe: g.hoehe, daten: bild.toString("base64") });
  }
  await kontext.close();
}

// Alle Bilder auf ein Blatt: einmal ansehen statt viele Male
let blatt = null;
if (bilder.length) {
  const seite = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const escape = (s) => s.replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
  await seite.setContent('<body style="margin:0;padding:12px;background:#777;font:15px sans-serif;display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start">' + bilder.map((b) => '<figure style="margin:0;background:#fff;padding:4px"><figcaption>' + escape(b.wo) + " · " + b.breite + " px</figcaption><img style=\"display:block;width:" + Math.round(b.breite * Math.min(1, 560 / b.hoehe, 700 / b.breite)) + 'px" src="data:image/jpeg;base64,' + b.daten + '"></figure>').join("") + "</body>");
  blatt = path.join(ordner, "uebersicht.jpg");
  await seite.screenshot({ path: blatt, type: "jpeg", quality: 75, fullPage: true });
}
await browser.close();
server?.close();

const zeigen = (titel, liste) => {
  console.log(titel + ": " + liste.size);
  [...liste].slice(0, 25).forEach(([text, orte]) => console.log("  - " + text + "  [" + [...orte].slice(0, 4).join(", ") + (orte.size > 4 ? ", …" : "") + "]"));
  if (liste.size > 25) console.log("  … und " + (liste.size - 25) + " weitere");
};
zeigen("Fehler", funde);
zeigen("Hinweise", hinweise);
if (!axe) console.log("Barrierefreiheit übersprungen (npm i axe-core).");
if (blatt) console.log("Übersichtsbild (ansehen!): " + blatt);
process.exit(funde.size ? 1 : 0);
