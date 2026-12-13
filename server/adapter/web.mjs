// Adapter „Webseite“ (Versuch, standardmäßig AUS): bedient die Chat-Seite eines Anbieters mit einem Browser (Playwright) und einem gespeicherten
// Anmeldeprofil. Achtung: Die Nutzungsbedingungen von Anthropic (Abschnitt 3: „automated or non-human means“) und OpenAI („automatically or
// programmatically extract data or Output“) verbieten das für die normalen Chat-Seiten; Konten können gesperrt werden. Außerdem brechen Seitenumbauten,
// Bot-Erkennung, Captchas, Zwei-Faktor-Abfragen und ablaufende Sitzungen das regelmäßig. Nur mit "web_erlaubt": true in konfig.json, auf eigenes Risiko.
// Die Auswahlregeln (Selektoren) je Seite stehen in konfig.json unter web.<ki>; sie sind nicht gegen die echten Seiten geprüft, nur gegen die Testseite.
export async function laufeWeb(konf, prompt, { timeoutMs = 300000, playwright = null } = {}) {
  if (!konf || !konf.url || !konf.profil) throw Object.assign(new Error("web-Konfiguration unvollständig (url, profil, eingabe, senden, antwort)"), { art: "normal" });
  const pw = playwright || (await ladePlaywright()).chromium;
  const ctx = await pw.launchPersistentContext(konf.profil, { headless: konf.sichtbar ? false : true, args: ["--no-sandbox"], viewport: { width: 1200, height: 900 } });
  try {
    const seite = ctx.pages()[0] || await ctx.newPage();
    await seite.goto(konf.url, { waitUntil: "domcontentloaded", timeout: 60000 });
    if (konf.angemeldet && !(await seite.locator(konf.angemeldet).first().isVisible({ timeout: 15000 }).catch(() => false)))
      throw Object.assign(new Error("Nicht angemeldet (Profil abgelaufen, Captcha oder Zwei-Faktor): bitte mit web-anmelden.mjs neu anmelden"), { art: "login" });
    const feld = seite.locator(konf.eingabe).first(); await feld.waitFor({ state: "visible", timeout: 30000 });
    const vorher = await seite.locator(konf.antwort).count();
    await feld.fill(prompt);
    await (konf.senden === "Enter" ? feld.press("Enter") : seite.locator(konf.senden).first().click());
    const ende = Date.now() + timeoutMs; let letzter = "", still = 0;
    while (Date.now() < ende) { // fertig, wenn mindestens eine neue Antwort da ist und der Text zwei Prüfungen lang gleich bleibt
      await seite.waitForTimeout(konf.takt || 1500);
      const n = await seite.locator(konf.antwort).count(); if (n <= vorher) continue;
      const t = (await seite.locator(konf.antwort).nth(n - 1).innerText()).trim(), beschaeftigt = konf.laeuft ? await seite.locator(konf.laeuft).first().isVisible().catch(() => false) : false;
      still = t && t === letzter && !beschaeftigt ? still + 1 : 0; letzter = t; if (still >= 2) return { text: t };
    }
    throw Object.assign(new Error("Keine fertige Antwort innerhalb der Zeit"), { art: "normal" });
  } finally { await ctx.close().catch(() => {}); }
}

export async function ladePlaywright() { try { return await import("playwright"); } catch (e) { const { createRequire } = await import("node:module"); return createRequire(import.meta.url)("playwright"); } }
