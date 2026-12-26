// Google-Skripte ohne PC veröffentlichen (ab 25.12.2026, Fabian: „dass du auch die Google Scripts alleine ohne PC veröffentlichen kannst“).
// Weg: Apps Script API mit Fabians Freigabe (OAuth-Client im „persönlichen Modus“: nur sein Konto, kein Ablauf nach 7 Tagen, kostenlos).
// Schutz:
// - Der Quelltext kommt immer von main im Repo (SKRIPTE), nie aus dem Aufruf. Fremder Text kann so keinen Code einschleusen.
// - Nur die Skripte aus SKRIPTE; beim Einrichten wird geprüft, dass die Skript-Kennung wirklich zur bekannten Web-App gehört.
// - Neue Rechte oder geänderte Web-App-Einstellungen im Manifest werden abgelehnt, die gehören in Fabians Hand.
// - Vor dem Überschreiben wird der Live-Stand als Google-Version gesichert; antwortet die Web-App danach nicht, geht alles zurück.
// - Client-Schlüssel und Refresh-Token liegen nur verschlüsselt im privaten Netlify-Speicher („google-skripte“), nie im Repo, Protokoll oder in Antworten.
import { createHash, randomBytes } from "node:crypto";

export const SKRIPTE = {
  "studium-abruf": { titel: "Studium-Abruf", repo: "klausurtrainer", ordner: "werkzeug/abruf", dateien: ["Code.gs", "Ordnen.gs", "appsscript.json"],
    bereitstellung: "AKfycbw8qGL_2ooRcPt2hhEBnpM047w_ORZHtj9-3R-qmagGQlj9CbOYD6IGIU1biz3Vfeib" },
};
export const RECHTE = ["https://www.googleapis.com/auth/script.projects", "https://www.googleapis.com/auth/script.deployments"];
const API = "https://script.googleapis.com/v1/projects/", PLATZ = "google-skripte", KEKS = "__Host-gskript";
export const RUECKWEG = "/google-skripte/zurueck";

const glatt = (s) => String(s ?? "").replace(/\r\n?/g, "\n").replace(/\s+$/, "") + "\n";
const TYP = { gs: "SERVER_JS", html: "HTML", json: "JSON" };
// Datei im Repo („Code.gs“) → Datei der Schnittstelle ({ name: "Code", type: "SERVER_JS", source })
export const alsGoogle = (datei, source) => { const m = /^(.+)\.(gs|html|json)$/.exec(datei); if (!m) throw new Error("Unbekannte Dateiart: " + datei); return { name: m[1], type: TYP[m[2]], source: glatt(source) }; };
const dateiname = (f) => f.name + (f.type === "HTML" ? ".html" : f.type === "JSON" ? ".json" : ".gs");
export const standVon = (dateien) => createHash("sha256").update(JSON.stringify(dateien.map((f) => [f.name, f.type, f.type === "JSON" ? manifestText(f.source) : glatt(f.source)]).sort((a, b) => (a[0] < b[0] ? -1 : 1)))).digest("hex").slice(0, 12);
const sortiert = (x) => Array.isArray(x) ? x.map(sortiert) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sortiert(x[k])])) : x;
const manifestText = (s) => { try { return JSON.stringify(sortiert(JSON.parse(s)), null, 2) + "\n"; } catch (e) { return glatt(s); } };

// Zeilenvergleich (längste gemeinsame Folge nach Abschneiden von gleichem Anfang und Ende): [["-", zeile, nr], ["+", zeile, nr]]
export function zeilenVergleich(alt, neu) {
  const a = glatt(alt).split("\n"), b = glatt(neu).split("\n");
  let v = 0, ea = a.length, eb = b.length;
  while (v < ea && v < eb && a[v] === b[v]) v++;
  while (ea > v && eb > v && a[ea - 1] === b[eb - 1]) { ea--; eb--; }
  const n = ea - v, m = eb - v, aus = [];
  if (n * m > 6e6) { for (let i = v; i < ea; i++) aus.push(["-", a[i], i + 1]); for (let j = v; j < eb; j++) aus.push(["+", b[j], j + 1]); return aus; }
  const t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[v + i] === b[v + j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[v + i] === b[v + j]) { i++; j++; }
    else if (i < n && (j >= m || t[i + 1][j] >= t[i][j + 1])) { aus.push(["-", a[v + i], v + i + 1]); i++; }
    else { aus.push(["+", b[v + j], v + j + 1]); j++; }
  }
  return aus;
}
// Unterschiede zweier Dateisätze. alt = bei Google, neu = im Repo
export function vergleiche(alt, neu) {
  const A = new Map(alt.map((f) => [dateiname(f), f])), B = new Map(neu.map((f) => [dateiname(f), f])), text = (f) => (f.type === "JSON" ? manifestText(f.source) : f.source);
  return [...new Set([...A.keys(), ...B.keys()])].sort().map((d) => {
    const x = A.get(d), y = B.get(d);
    if (!y) return { datei: d, art: "nur-google", z: [] };
    if (!x) return { datei: d, art: "nur-repo", z: [] };
    const z = zeilenVergleich(text(x), text(y));
    return { datei: d, art: z.length ? "anders" : "gleich", z };
  });
}
// Gründe, warum ein Manifest nicht automatisch veröffentlicht werden darf (mehr Rechte, andere Web-App)
export function manifestSperre(alt, neu) {
  const lies = (l) => { const f = l.find((x) => x.type === "JSON" && x.name === "appsscript"); try { return f ? JSON.parse(f.source) : null; } catch (e) { return null; } };
  const a = lies(alt), n = lies(neu);
  if (!n) return "appsscript.json im Repo fehlt oder ist kein gültiges JSON.";
  if (!a) return "Das Manifest bei Google ist nicht lesbar.";
  const vorher = new Set(a.oauthScopes || []), mehr = (n.oauthScopes || []).filter((s) => !vorher.has(s));
  if (mehr.length || (!n.oauthScopes && a.oauthScopes)) return "Das Skript bekäme neue Rechte (" + (mehr.map((s) => s.split("/").pop()).join(", ") || "automatisch ermittelt") + "). Die muss Fabian selbst im Skript-Editor bestätigen.";
  if (JSON.stringify(sortiert(a.webapp || null)) !== JSON.stringify(sortiert(n.webapp || null))) return "Die Web-App-Einstellungen (wer darf zugreifen, unter wem sie läuft) würden sich ändern.";
  return "";
}

export function erstelleGoogleSkripte({ holen, speicher, verpacke, entpacke, repoDatei, webappProbe, siehtGeheimAus, jetzt = () => Date.now() }) {
  const fehler = (m, mehr = {}) => Object.assign(new Error(m), mehr);
  async function zugang() {
    const roh = speicher ? await speicher.lies(PLATZ, true) : null;
    return roh ? await entpacke(roh, "gskript") : null;
  }
  const sichern = async (z) => speicher.schreib(PLATZ, await verpacke({ ...z, t: "gskript" }));
  const token = async (daten, ende) => {
    const r = await holen("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(daten).toString(), signal: AbortSignal.timeout(Math.max(1500, Math.min(8000, ende - jetzt()))) });
    const j = await r.json().catch(() => null) || {};
    if (!r.ok) throw fehler(j.error === "invalid_grant" ? "Der Google-Zugang für Skripte ist abgelaufen oder wurde entzogen. Fabian muss ihn auf /google-skripte neu verbinden." : "Google lehnt die Anmeldung ab (" + String(j.error || r.status).slice(0, 60) + ").", { google: j.error });
    return j;
  };
  // Aufrufer für eine Folge von Anfragen mit einem frischen Zugriffsschlüssel
  async function google(z, ende) {
    if (!z) throw fehler("Der Google-Zugang für Skripte ist noch nicht eingerichtet: Fabian öffnet einmal fabians-ki-zentrale.netlify.app/google-skripte (geht am iPhone).");
    const { access_token } = await token({ grant_type: "refresh_token", client_id: z.cid, client_secret: z.cs, refresh_token: z.rt }, ende);
    // Google meldet zwischendurch kurz „503“ (gesehen am 26.12.2026): bis zu zweimal wiederholen, sonst würde das Veröffentlichen unnötig zurückgestellt
    const einmal = async (pfad, opt) => {
      const r = await holen(API + pfad, { method: opt.method || "GET", headers: { authorization: "Bearer " + access_token, ...(opt.body ? { "content-type": "application/json" } : {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined, signal: AbortSignal.timeout(Math.max(1500, (opt.ende || ende) - jetzt())) });
      const j = await r.json().catch(() => null) || {};
      if (r.ok) return j;
      const e = j.error || {}, m = String(e.message || "");
      if (/has not enabled the Apps Script API/i.test(m)) throw fehler("In den Skript-Einstellungen ist die Google Apps Script API noch aus (script.google.com/home/usersettings).", { grund: "schalter" });
      if (/SERVICE_DISABLED/.test(JSON.stringify(e.details || "")) || /has not been used in project|is disabled/i.test(m)) throw fehler("Im Google-Projekt ist die Apps Script API noch nicht eingeschaltet.", { grund: "api" });
      throw fehler("Google Apps Script antwortet mit HTTP " + r.status + (m ? ": " + m.slice(0, 160) : "") + ".", { status: r.status });
    };
    return async (pfad, opt = {}) => {
      for (let i = 0; ; i++) {
        try { return await einmal(pfad, opt); }
        catch (e) { if (i >= 2 || ![502, 503].includes(e.status) || (opt.ende || ende) - jetzt() < 3000) throw e; await new Promise((ok) => setTimeout(ok, 500 * (i + 1))); }
      }
    };
  }
  const kennungAus = (s) => { const m = /(?:\/projects\/|\/d\/|^)([A-Za-z0-9_-]{40,80})(?:[/?#]|$)/.exec(String(s || "").trim()); return m && !m[1].startsWith("AKfy") ? m[1] : ""; };
  async function gehoert(g, name, id) {
    let seite = "";
    for (let i = 0; i < 5; i++) {
      const j = await g(id + "/deployments?pageSize=50" + (seite ? "&pageToken=" + encodeURIComponent(seite) : ""));
      if ((j.deployments || []).some((d) => d.deploymentId === SKRIPTE[name].bereitstellung)) return true;
      if (!(seite = j.nextPageToken)) return false;
    }
    return false;
  }

  /* --- Werkzeug skript_aktualisieren --- */
  const ausRepo = async (s, ende) => Promise.all(s.dateien.map(async (d) => alsGoogle(d, await repoDatei(s.repo, s.ordner + "/" + d, ende))));
  const inhalt = async (g, id, version) => ((await g(id + "/content" + (version ? "?versionNumber=" + version : ""))).files || []).map((f) => ({ name: f.name, type: f.type, source: f.source || "" }));
  const live = async (g, id, s) => { const d = await g(id + "/deployments/" + s.bereitstellung); return { version: (d.deploymentConfig || {}).versionNumber || 0, text: (d.deploymentConfig || {}).description || "", adresse: ((d.entryPoints || []).find((e) => e.webApp) || { webApp: {} }).webApp.url || "" }; };
  const umstellen = (g, id, s, version, text) => g(id + "/deployments/" + s.bereitstellung, { method: "PUT", body: { deploymentConfig: { scriptId: id, versionNumber: version, manifestFileName: "appsscript", description: text } } });
  // Lesen erlaubt Google auch bei ausgeschalteter Apps Script API (Skript-Einstellungen), erst Schreiben nicht (gesehen am 26.12.2026).
  // Darum probeweise schreiben, was schon da ist: dieselbe Version mit demselben Text. Das ändert nichts, zeigt aber, ob der Schalter an ist.
  const schreibprobe = async (g, id, s, l) => { if (l.version) await umstellen(g, id, s, l.version, l.text); };
  const neueVersion = async (g, id, text) => (await g(id + "/versions", { method: "POST", body: { description: text } })).versionNumber;
  const kurz = (liste) => liste.map((x) => x.datei + ": " + ({ gleich: "gleich", "nur-google": "NUR bei Google", "nur-repo": "nur im Repo (neu)" }[x.art] || x.z.filter((y) => y[0] === "+").length + " neue, " + x.z.filter((y) => y[0] === "-").length + " wegfallende Zeilen")).join("\n");
  const zeilen = (liste) => { const aus = []; for (const x of liste) if (x.z.length) { aus.push("", x.datei + " (- bei Google, + im Repo)"); for (const [v, t, nr] of x.z) aus.push(v + String(nr).padStart(5) + "│" + (siehtGeheimAus(t) ? "[Zeile mit möglichem Schlüssel ausgeblendet]" : t.slice(0, 220))); } return aus.length > 90 ? aus.slice(0, 90).join("\n") + "\n[… " + (aus.length - 90) + " weitere Zeilen]" : aus.join("\n"); };

  async function werkzeug(arg, ende) {
    const name = arg.skript || "studium-abruf", s = Object.hasOwn(SKRIPTE, name) ? SKRIPTE[name] : null, aktion = arg.aktion || "vergleich";
    if (!s) throw fehler("skript muss " + Object.keys(SKRIPTE).join(", ") + " sein.");
    if (!["vergleich", "veroeffentlichen", "zurueck"].includes(aktion)) throw fehler("aktion muss vergleich, veroeffentlichen oder zurueck sein.");
    const z = await zugang(), id = z && z.sids && z.sids[name];
    if (z && !id) throw fehler("Für „" + s.titel + "“ fehlt noch der Link zum Skript: Fabian trägt ihn auf /google-skripte ein.");
    const g = await google(z, ende - 6000), notfall = (pfad, opt) => g(pfad, { ...opt, ende: ende + 3000 }); // 6 s Reserve, damit das Zurückstellen immer noch passt
    const [kopf, l] = await Promise.all([inhalt(g, id), live(g, id, s)]), stand = standVon(kopf);
    if (!l.version) throw fehler("Die Web-App von „" + s.titel + "“ hat keine feste Version. Bitte im Skript-Editor ansehen.");

    if (aktion === "vergleich") {
      const [repo, aktiv] = await Promise.all([ausRepo(s, ende), inhalt(g, id, l.version)]);
      const v = vergleiche(kopf, repo), w = vergleiche(aktiv, repo), offen = w.some((x) => x.art !== "gleich"), sperre = manifestSperre(kopf, repo);
      return s.titel + " · Web-App läuft mit Version " + l.version + " · stand " + stand + "." + standVon(repo) + "\nEntwurf im Editor gegen Repo main (" + s.repo + "/" + s.ordner + "):\n" + kurz(v) +
        "\nWeb-App gegen Repo: " + (offen ? "NICHT aktuell\n" + kurz(w) : "aktuell") + (sperre ? "\nSperre: " + sperre : "") + zeilen(v) +
        (offen ? "\n\nWegfallende Zeilen (-) prüfen: Gibt es sie nur bei Google, zuerst ins Repo übernehmen. Dann aktion veroeffentlichen mit stand " + stand + "." + standVon(repo) + " (genau so)." : "");
    }
    // stand = Stand bei Google „.“ Stand im Repo: Beides muss noch so sein, wie es beim Vergleich angesehen wurde
    const veraltet = () => fehler("stand fehlt oder ist veraltet (bei Google oder im Repo hat sich etwas geändert). Erst aktion vergleich ansehen."), [standGoogle, standRepo] = String(arg.stand || "").split(".");
    if (standGoogle !== stand) throw veraltet();

    const aktiv = await inhalt(g, id, l.version);
    let ziel, version, quelle;
    if (aktion === "veroeffentlichen") {
      ziel = await ausRepo(s, ende); quelle = "Repo main";
      if (standRepo !== standVon(ziel)) throw veraltet();
      const fremd = vergleiche(kopf, ziel).filter((x) => x.art === "nur-google");
      if (fremd.length) throw fehler("Bei Google gibt es Dateien, die im Repo fehlen (" + fremd.map((x) => x.datei).join(", ") + "). Erst ins Repo übernehmen, sonst gingen sie verloren.");
      const sperre = manifestSperre(kopf, ziel); if (sperre) throw fehler(sperre);
      for (const f of ziel) if (f.type === "SERVER_JS") { try { new Function(f.source); } catch (e) { if (e instanceof SyntaxError) throw fehler(dateiname(f) + " hat einen Schreibfehler im Code: " + e.message); } }
      if (vergleiche(aktiv, ziel).every((x) => x.art === "gleich") && vergleiche(kopf, ziel).every((x) => x.art === "gleich")) return s.titel + " ist schon aktuell (Version " + l.version + "), nichts geändert.";
    } else {
      version = Number(arg.version); if (!Number.isInteger(version) || version < 1) throw fehler("version fehlt (Nummer der früheren Version).");
      ziel = await inhalt(g, id, version); quelle = "Version " + version;
      const sperre = manifestSperre(kopf, ziel); if (sperre) throw fehler(sperre);
    }
    await schreibprobe(g, id, s, l); // scheitert hier, bevor irgendetwas geändert ist
    // Sicherung: Der Entwurf wird nur dann als eigene Version festgehalten, wenn er von der laufenden Version abweicht (die bleibt bei Google ohnehin erhalten)
    const sicher = standVon(aktiv) === stand ? l.version : await neueVersion(g, id, "Sicherung vor Claude-Veröffentlichung " + new Date(jetzt()).toISOString().slice(0, 16));
    const zurueck = async (grund) => {
      const f = [];
      try { await notfall(id + "/content", { method: "PUT", body: { files: kopf } }); } catch (e) { f.push("Entwurf: " + e.message); }
      try { await umstellen(notfall, id, s, l.version, "Zurück auf Version " + l.version); } catch (e) { f.push("Web-App: " + e.message); }
      return fehler(grund + (f.length ? " ACHTUNG, Zurückstellen unvollständig (" + f.join("; ") + "). Sicherung: Version " + sicher + ", Web-App vorher Version " + l.version + "." : " Alles ist wieder auf dem alten Stand (Version " + l.version + ")."));
    };
    try {
      await g(id + "/content", { method: "PUT", body: { files: ziel } });
      if (aktion === "veroeffentlichen") version = await neueVersion(g, id, "Claude, " + quelle + ", " + new Date(jetzt()).toISOString().slice(0, 16));
      await umstellen(g, id, s, version, "Claude: " + quelle);
    } catch (e) { throw await zurueck("Veröffentlichen gescheitert: " + e.message); }
    // Nachweis: Die Bereitstellung zeigt auf die neue Version, deren Inhalt stimmt, und die Web-App antwortet unter derselben Adresse
    // Google liefert kurz nach dem Umstellen manchmal noch den alten Stand (gesehen am 26.12.2026): bei Abweichung bis zu dreimal nachfragen.
    let n, da;
    try { for (let i = 0; i < 4; i++) { if (i) await new Promise((ok) => setTimeout(ok, 700)); [n, da] = await Promise.all([live(g, id, s), inhalt(g, id, version)]); if (n.version === version && standVon(da) === standVon(ziel)) break; } } catch (e) { throw await zurueck("Der Nachweis nach dem Veröffentlichen ist gescheitert: " + e.message); }
    if (n.version !== version || standVon(da) !== standVon(ziel) || (l.adresse && n.adresse !== l.adresse)) throw await zurueck("Nach dem Veröffentlichen stimmt der Stand nicht.");
    // Die Web-App muss auf eine Anfrage ohne Ausweis mit ihrer eigenen Ablehnung antworten: Dann ist der Code geladen und läuft.
    let probe;
    try { if (!(await webappProbe(s))) throw fehler("keine gültige Antwort"); probe = "Web-App antwortet."; }
    catch (e) {
      if (e && (e.name === "TimeoutError" || e.name === "AbortError")) probe = "Web-App hat nicht rechtzeitig geantwortet: bitte gleich mit ablage_liste nachprüfen.";
      else throw await zurueck("Die Web-App läuft mit der neuen Fassung nicht (" + String(e && e.message).slice(0, 120) + ").");
    }
    return s.titel + ": Version " + version + " ist live (" + quelle + "), gleiche Adresse, Inhalt geprüft. " + probe + "\nVorher: Web-App Version " + l.version + ", Sicherung des Entwurfs: Version " + sicher + ". Zurück mit aktion zurueck, version " + l.version + ", stand " + standVon(ziel) + ".";
  }

  /* --- Einrichtung (nur Fabian, Seite /google-skripte) --- */
  async function pruefen(z, ende) {
    const aus = { verbunden: !!(z && z.rt), schalter: null, api: null, skripte: {} };
    if (z && z.cid) aus.projekt = z.cid.split("-")[0];
    if (!aus.verbunden) return aus;
    try {
      const g = await google(z, ende);
      for (const name of Object.keys(SKRIPTE)) {
        const id = z.sids && z.sids[name]; aus.skripte[name] = false;
        // Ohne Link mit einer erfundenen Kennung fragen: Die Antwort verrät trotzdem, ob Schnittstelle und Schalter an sind.
        // Der Schalter gilt erst als an, wenn Schreiben klappt (geht nur mit dem echten Skript); vorher bleibt er offen (null).
        try { aus.skripte[name] = await gehoert(g, name, id || "1" + "x".repeat(56)); aus.api = true; if (aus.skripte[name]) { await schreibprobe(g, id, SKRIPTE[name], await live(g, id, SKRIPTE[name])); aus.schalter = true; } }
        catch (e) { if (e.grund) { aus[e.grund] = false; if (e.grund === "schalter") aus.api = true; } else { aus.api = true; if (id) aus.meldung = e.message; } }
      }
    } catch (e) { if (e.google === "invalid_grant") aus.verbunden = false; aus.meldung = e.message; }
    return aus;
  }
  // d = { aktion: "stand" | "start" | "skript" | "trennen" }
  async function einrichten(d, origin, nutzer) {
    const ende = jetzt() + 20000;
    if (d.aktion === "start") {
      const cid = String(d.id || "").trim(), cs = String(d.schluessel || "").trim();
      if (!/^\d{6,20}-[a-z0-9]{10,60}\.apps\.googleusercontent\.com$/.test(cid)) return { status: 400, body: { meldung: "Die Client-ID stimmt nicht. Sie endet auf .apps.googleusercontent.com." } };
      if (!/^[A-Za-z0-9_-]{16,100}$/.test(cs)) return { status: 400, body: { meldung: "Der Clientschlüssel stimmt nicht. Er beginnt meist mit GOCSPX-." } };
      const nonce = randomBytes(24).toString("base64url"), cv = randomBytes(48).toString("base64url");
      const keks = await verpacke({ t: "gskript-start", n: nonce, cv, cid, cs, nutzer, exp: Math.floor(jetzt() / 1000) + 900 });
      const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      for (const [k, v] of Object.entries({ client_id: cid, redirect_uri: origin + RUECKWEG, response_type: "code", scope: RECHTE.join(" "), access_type: "offline", prompt: "consent", state: nonce, code_challenge: createHash("sha256").update(cv).digest("base64url"), code_challenge_method: "S256" })) u.searchParams.set(k, v);
      return { status: 200, body: { weiter: u.toString() }, keks: KEKS + "=" + keks + "; Path=/; Max-Age=900; HttpOnly; Secure; SameSite=Lax" };
    }
    const z = await zugang();
    if (d.aktion === "trennen") {
      if (z && z.rt) { try { await holen("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: z.rt }).toString(), signal: AbortSignal.timeout(6000) }); } catch (e) { /* Schlüssel ist gleich trotzdem weg */ } }
      await speicher.schreib(PLATZ, "-");
      return { status: 200, body: { verbunden: false, skripte: {} } };
    }
    if (d.aktion === "skript") {
      if (!z) return { status: 400, body: { meldung: "Erst mit Google verbinden." } };
      const name = Object.hasOwn(SKRIPTE, String(d.skript)) ? d.skript : "", id = kennungAus(d.link);
      if (!name || !id) return { status: 400, body: { meldung: "Das ist kein Link zu einem Skript. Er sieht so aus: script.google.com/home/projects/…" } };
      const g = await google(z, ende);
      try { if (!(await gehoert(g, name, id))) return { status: 400, body: { meldung: "Das ist ein anderes Skript, nicht „" + SKRIPTE[name].titel + "“." } }; }
      catch (e) { return { status: 400, body: { meldung: e.status === 404 || e.status === 403 ? "Google findet dieses Skript nicht. Link noch einmal kopieren." : e.message, grund: e.grund || "" } }; }
      const neu = { ...z, sids: { ...(z.sids || {}), [name]: id } }; await sichern(neu);
      return { status: 200, body: await pruefen(neu, ende) };
    }
    return { status: 200, body: await pruefen(z, ende) };
  }
  // Google schickt Fabian hierher zurück. Der Keks bindet die Antwort an genau diesen Browser und diese Anfrage.
  async function zurueckVonGoogle(req, url, darf) {
    const weiter = (wort) => new Response(null, { status: 303, headers: { location: "/google-skripte?" + wort, "set-cookie": KEKS + "=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax", "cache-control": "no-store", "referrer-policy": "no-referrer" } });
    const roh = (req.headers.get("cookie") || "").split(/;\s*/).find((x) => x.startsWith(KEKS + "="));
    const k = roh ? await entpacke(roh.slice(KEKS.length + 1), "gskript-start") : null;
    if (!k || !k.n || url.searchParams.get("state") !== k.n || !darf(k.nutzer)) return weiter("f=neu");
    if (!url.searchParams.get("code")) return weiter("f=abbruch");
    let j;
    try { j = await token({ grant_type: "authorization_code", code: url.searchParams.get("code"), client_id: k.cid, client_secret: k.cs, redirect_uri: url.origin + RUECKWEG, code_verifier: k.cv }, jetzt() + 9000); }
    catch (e) { return weiter(e.google === "invalid_client" ? "f=schluessel" : "f=google"); }
    const da = String(j.scope || "").split(" ");
    if (!RECHTE.every((r) => da.includes(r))) return weiter("f=haken");
    if (!j.refresh_token) return weiter("f=google");
    const alt = await zugang();
    await sichern({ cid: k.cid, cs: k.cs, rt: j.refresh_token, sids: (alt && alt.sids) || {} });
    return weiter("ok=1");
  }
  return { werkzeug, einrichten, zurueckVonGoogle };
}
