// Nur für den Web-Adapter: öffnet einen SICHTBAREN Browser mit dem Profilordner der KI, damit Fabian sich einmal von Hand anmeldet (Captcha, Zwei-Faktor).
// Aufruf: node server/web-anmelden.mjs gemini   (braucht eine Bildschirmumgebung, z. B. auf dem eigenen PC; Profilordner danach auf den Server kopieren —
// Anbieter binden Sitzungen oft an Gerät und Netz, dann ist dort eine neue Anmeldung nötig)
import { readFile } from "node:fs/promises"; import { fileURLToPath } from "node:url"; import { dirname, join } from "node:path";
const ki = process.argv[2], hier = dirname(fileURLToPath(import.meta.url)), k = JSON.parse(await readFile(process.env.VERBUND_KONFIG || join(hier, "konfig.json"), "utf8"));
const w = k.web && k.web[ki]; if (!w) { console.error("Keine web-Konfiguration für " + ki); process.exit(1); }
const { chromium } = await import("playwright"), ctx = await chromium.launchPersistentContext(w.profil, { headless: false }), s = ctx.pages()[0] || await ctx.newPage();
await s.goto(w.url); console.log("Bitte im Browser anmelden, dann das Fenster schließen."); await new Promise((r) => ctx.on("close", r));
