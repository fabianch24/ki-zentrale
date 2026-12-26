// Google-Skripte ohne PC (netlify/functions/mcp/google-skripte.mjs): Einrichtung und Veröffentlichen gegen ein nachgestelltes Google. Kein Netz.
import { readFileSync } from "node:fs";
import material from "../kern/material.mjs";
import projekt from "../kern/projekt.mjs";
import { erstelle } from "../kern/kern.mjs";
import { erstelleAnschluss } from "../netlify/functions/mcp/anschluss.mjs";
import { SKRIPTE, RECHTE, zeilenVergleich, manifestSperre, alsGoogle, standVon } from "../netlify/functions/mcp/google-skripte.mjs";
import { FIREBASE } from "../netlify/functions/mcp/instanz.mjs";
let n = 0, f = 0; const ok = (b, t) => { n++; if (!b) { f++; console.log("FEHLER " + t); } };
const O = "https://zentrale.test", ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789abcdefghijklmnopqrstu", BER = SKRIPTE["studium-abruf"].bereitstellung;
const CID = "123456789012-abcdefghij0123456789.apps.googleusercontent.com", GEHEIM = "GOCSPX-streng-geheimer-wert1";
const env = (k) => ({ KI_NUTZER: "fabian@test.de", GEMINI_API_KEY: "g", GITHUB_TOKEN: "gh" })[k];
const manifest = { timeZone: "Europe/Berlin", oauthScopes: ["https://www.googleapis.com/auth/drive"], webapp: { executeAs: "USER_DEPLOYING", access: "ANYONE_ANONYMOUS" } };
const altCode = "function doPost() {\n  return 1;\n}\n", neuCode = "function doPost() {\n  return 2;\n}\nfunction stabilKey_() {}\n";
let REPO, G, speicherDaten, aufrufe;
const satz = (code, m = manifest) => [alsGoogle("Code.gs", code), alsGoogle("Ordnen.gs", "function o() {}\n"), alsGoogle("appsscript.json", JSON.stringify(m))];
const neuStart = () => {
  REPO = { "Code.gs": neuCode, "Ordnen.gs": "function o() {}\n", "appsscript.json": JSON.stringify(manifest, null, 2) };
  G = { kopf: satz(altCode), versionen: { 19: satz(altCode) }, live: 19, naechste: 20, api: true, schalter: true, webapp: true, scope: RECHTE.join(" "), widerrufen: 0, kaputt: "" };
  aufrufe = [];
};
const J = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { "content-type": "application/json" } });
const holen = async (url, o = {}) => {
  url = String(url); const m = o.method || "GET"; aufrufe.push(m + " " + url);
  if (url === "https://oauth2.googleapis.com/token") {
    const p = new URLSearchParams(o.body);
    if (p.get("client_secret") !== GEHEIM) return J({ error: "invalid_client" }, 401);
    if (p.get("grant_type") === "refresh_token") return p.get("refresh_token") === "rt-google" && !G.widerrufen ? J({ access_token: "at" }) : J({ error: "invalid_grant" }, 400);
    return p.get("code") === "c0de" && p.get("code_verifier").length >= 43 && p.get("redirect_uri") === O + "/google-skripte/zurueck" ? J({ access_token: "at", refresh_token: "rt-google", scope: G.scope }) : J({ error: "invalid_grant" }, 400);
  }
  if (url === "https://oauth2.googleapis.com/revoke") { G.widerrufen++; return J({}); }
  if (url.startsWith("https://script.google.com/macros/s/" + BER)) return G.webapp ? J({ ok: false, fehler: "anmeldung", grund: "form" }) : new Response("<html>SyntaxError</html>");
  if (url.startsWith("https://api.github.com/repos/fabianch24/klausurtrainer/contents/")) { const d = decodeURIComponent(/contents\/werkzeug\/abruf\/([^?]+)\?ref=main$/.exec(url)[1]); return REPO[d] != null ? new Response(REPO[d]) : J({}, 404); }
  if (url.startsWith("https://script.googleapis.com/v1/projects/")) {
    if (o.headers.authorization !== "Bearer at") return J({}, 401);
    if (!G.api) return J({ error: { code: 403, message: "Apps Script API has not been used in project 123 before or it is disabled.", details: [{ reason: "SERVICE_DISABLED" }] } }, 403);
    if (!G.schalter && m !== "GET") return J({ error: { code: 403, message: "User has not enabled the Apps Script API. Enable it by visiting https://script.google.com/home/usersettings" } }, 403);
    const u = new URL(url), [, id, rest] = /projects\/([^/]+)\/(.+)$/.exec(u.pathname); if (id !== ID && id !== "2" + ID.slice(1)) return J({ error: { code: 404, message: "Requested entity was not found." } }, 404);
    if (G.wackelt && G.wackelt-- > 0) return new Response("", { status: 503 });
    if (G.kaputt && G.kaputt === m + " " + rest.split("/")[0] && !(rest.startsWith("deployments/") && JSON.parse(o.body).deploymentConfig.versionNumber === G.live)) { /* Schreibprobe mit unveränderter Version klappt */ G.kaputt = ""; return J({ error: { code: 500, message: "Internal error" } }, 500); }
    if (rest === "deployments") return J({ deployments: [{ deploymentId: "kopf" }, ...(id === ID ? [{ deploymentId: BER }] : [])] });
    if (rest === "content" && m === "GET") { const v = u.searchParams.get("versionNumber"); return J({ files: v ? G.versionen[v] : G.kopf }); }
    if (rest === "content" && m === "PUT") { G.kopf = JSON.parse(o.body).files; return J({ files: G.kopf }); }
    if (rest === "versions") { const v = G.naechste++; G.versionen[v] = G.kopf; return J({ versionNumber: v }); }
    if (rest === "deployments/" + BER) { if (m === "PUT") G.live = JSON.parse(o.body).deploymentConfig.versionNumber; const zeigt = m === "GET" && G.live !== 19 && G.traege-- > 0 ? 19 : G.live; return J({ deploymentId: BER, deploymentConfig: { versionNumber: zeigt }, entryPoints: [{ entryPointType: "WEB_APP", webApp: { url: "https://script.google.com/macros/s/" + BER + "/exec" } }] }); }
  }
  throw new Error("Unerwartet: " + url);
};
speicherDaten = new Map();
const speicher = { lies: async (k) => speicherDaten.get(k) || null, schreib: async (k, v) => { speicherDaten.set(k, v); } };
const pruefeToken = async (t) => { if (t === "id-fabian") return { uid: "u1", email: "fabian@test.de" }; if (t === "id-fremd") return { uid: "u2", email: "fremd@test.de" }; throw new Error("x"); };
const A = erstelleAnschluss({ env, holen, speicher, pruefeToken, material, projekt, firebase: FIREBASE, zentrale: erstelle({ env, fetch: holen, material, projekt }) });
const api = async (d, tok = "id-fabian") => { const r = await A.bearbeite(new Request(O + "/api/google-skripte", { method: "POST", headers: tok ? { authorization: "Bearer " + tok } : {}, body: JSON.stringify(d) })); return { status: r.status, keks: r.headers.get("set-cookie") || "", j: await r.json() }; };
const werk = async (arg) => { try { return await A.intern.werkzeug("skript_aktualisieren", arg, {}); } catch (e) { return "FEHLER: " + e.message; } };
const zurueck = async (qs, keks) => { const r = await A.bearbeite(new Request(O + "/google-skripte/zurueck?" + qs, { headers: keks ? { cookie: keks.split(";")[0] } : {} })); return { status: r.status, ziel: r.headers.get("location"), keks: r.headers.get("set-cookie") || "" }; };

// Hilfen
ok(JSON.stringify(zeilenVergleich("a\nb\nc", "a\r\nx\r\nc")) === JSON.stringify([["-", "b", 2], ["+", "x", 2]]) && !zeilenVergleich("a\nb", "a\r\nb\n\n").length, "Zeilenvergleich, Zeilenenden egal");
ok(!manifestSperre(satz(""), satz("", { webapp: { access: "ANYONE_ANONYMOUS", executeAs: "USER_DEPLOYING" }, oauthScopes: manifest.oauthScopes })) && /neue Rechte \(gmail/.test(manifestSperre(satz(""), satz("", { ...manifest, oauthScopes: [...manifest.oauthScopes, "https://www.googleapis.com/auth/gmail.modify"] }))) &&
  /Web-App-Einstellungen/.test(manifestSperre(satz(""), satz("", { ...manifest, webapp: { ...manifest.webapp, access: "ANYONE" } }))) && /neue Rechte/.test(manifestSperre(satz(""), satz("", { webapp: manifest.webapp }))), "Manifest: Reihenfolge egal, neue Rechte und andere Web-App gesperrt");
{ const echt = (d) => readFileSync(new URL("../../klausurtrainer/werkzeug/abruf/" + d, import.meta.url), "utf8"); let syntax = true;
  for (const d of ["Code.gs", "Ordnen.gs"]) try { new Function(echt(d)); } catch (e) { syntax = false; }
  ok(syntax && standVon([alsGoogle("Code.gs", echt("Code.gs"))]).length === 12, "Die echten Dateien aus dem Klausurtrainer bestehen die Schreibprüfung"); }

// Einrichtung
neuStart();
ok((await api({}, "")).status === 401 && (await api({}, "id-fremd")).status === 403 && (await api({ aktion: "start", id: CID, schluessel: GEHEIM }, "id-fremd")).status === 403, "Einrichtung nur für Fabian");
ok(/noch nicht eingerichtet/.test(await werk({})), "Ohne Zugang: klare Meldung");
ok((await api({ aktion: "start", id: "quatsch", schluessel: GEHEIM })).status === 400 && (await api({ aktion: "start", id: CID, schluessel: "kurz" })).status === 400, "Falsche Eingaben abgelehnt");
const st = await api({ aktion: "start", id: CID, schluessel: GEHEIM }), ziel = new URL(st.j.weiter), state = ziel.searchParams.get("state");
ok(ziel.origin === "https://accounts.google.com" && ziel.searchParams.get("scope") === RECHTE.join(" ") && ziel.searchParams.get("access_type") === "offline" && ziel.searchParams.get("code_challenge_method") === "S256" && !st.j.weiter.includes(GEHEIM), "Weiterleitung zu Google: nur zwei Rechte, kein Schlüssel in der Adresse");
ok(/^__Host-gskript=kt1\./.test(st.keks) && /HttpOnly; Secure; SameSite=Lax/.test(st.keks) && !st.keks.includes(GEHEIM), "Keks verschlüsselt und geschützt");
ok(/f=neu/.test((await zurueck("code=c0de&state=" + state)).ziel) && /f=neu/.test((await zurueck("code=c0de&state=falsch", st.keks)).ziel) && !speicherDaten.has("google-skripte"), "Rückkehr ohne Keks oder mit falschem state abgelehnt");
ok(/f=abbruch/.test((await zurueck("error=access_denied&state=" + state, st.keks)).ziel), "Abbruch bei Google");
G.scope = RECHTE[0]; ok(/f=haken/.test((await zurueck("code=c0de&state=" + state, st.keks)).ziel) && !speicherDaten.has("google-skripte"), "Fehlender Haken bei Google erkannt"); G.scope = RECHTE.join(" ");
G.api = false;
const gut = await zurueck("code=c0de&state=" + state, st.keks);
ok(gut.status === 303 && gut.ziel === "/google-skripte?ok=1" && /Max-Age=0/.test(gut.keks), "Verbunden, Keks gelöscht");
ok(!/rt-google|GOCSPX|apps\.googleusercontent/.test(speicherDaten.get("google-skripte")), "Zugang liegt nur verschlüsselt im Speicher");
let s = (await api({ aktion: "stand" })).j; ok(s.verbunden && s.api === false && s.projekt === "123456789012", "Schnittstelle aus erkannt");
G.api = true; G.schalter = false; s = (await api({ aktion: "stand" })).j; ok(s.api === true && s.schalter === null && s.skripte["studium-abruf"] === false && !JSON.stringify(s).includes(GEHEIM), "Skript-Link fehlt noch, nichts Geheimes in der Antwort");
ok(/fehlt noch der Link/.test(await werk({})), "Werkzeug nennt den fehlenden Link");
ok((await api({ aktion: "skript", skript: "studium-abruf", link: "https://script.google.com/macros/s/" + BER + "/exec" })).status === 400 && /anderes Skript/.test((await api({ aktion: "skript", skript: "studium-abruf", link: "https://script.google.com/home/projects/2" + ID.slice(1) })).j.meldung), "Falscher Link und fremdes Skript abgelehnt");
s = (await api({ aktion: "skript", skript: "studium-abruf", link: "https://script.google.com/home/projects/" + ID })).j; ok(s.skripte["studium-abruf"] === true && s.schalter === false, "Schalter aus: Lesen klappt trotzdem, darum zählt erst die Schreibprobe");
{ const t = await werk({}), st0 = /stand ([0-9a-f.]{25})/.exec(t)[1], e = await werk({ aktion: "veroeffentlichen", stand: st0 }); ok(/^FEHLER: In den Skript-Einstellungen/.test(e) && !/ACHTUNG/.test(e) && G.naechste === 20 && G.live === 19 && /return 1/.test(G.kopf[0].source), "Schalter aus: Abbruch, bevor etwas geändert ist"); }
G.schalter = true;
s = (await api({ aktion: "skript", skript: "studium-abruf", link: "https://script.google.com/u/0/home/projects/" + ID + "/edit?hl=de" })).j; ok(s.skripte["studium-abruf"] === true && s.api && s.schalter, "Skript gemerkt, alles eingerichtet");

// Vergleichen und veröffentlichen
const standAus = (t) => (/stand ([0-9a-f]{12}\.[0-9a-f]{12})/.exec(t) || [])[1];
aufrufe = []; let v = await werk({}); ok(/Version 19/.test(v) && /Code\.gs: 3 neue|Code\.gs: 2 neue/.test(v) && /-\s+2│  return 1;/.test(v) && /\+\s+2│  return 2;/.test(v) && G.live === 19 && !aufrufe.some((x) => /^(PUT|POST) https:\/\/script\.googleapis/.test(x)), "Vergleich zeigt Unterschiede und ändert nichts");
ok(/veraltet/.test(await werk({ aktion: "veroeffentlichen" })) && /veraltet/.test(await werk({ aktion: "veroeffentlichen", stand: "000000000000.000000000000" })) && G.live === 19, "Ohne aktuellen stand kein Veröffentlichen");
const alt = standAus(v); REPO["Code.gs"] += "// neu\n"; ok(/veraltet/.test(await werk({ aktion: "veroeffentlichen", stand: alt })), "Repo seit dem Vergleich geändert: erst neu ansehen"); REPO["Code.gs"] = neuCode;
v = await werk({ aktion: "veroeffentlichen", stand: alt }); ok(/Version 20 ist live/.test(v) && G.live === 20 && /stabilKey_/.test(G.versionen[20][0].source) && /Sicherung des Entwurfs: Version 19/.test(v) && /zurueck, version 19/.test(v), "Veröffentlicht als neue Version unter derselben Bereitstellung");
ok(!aufrufe.some((x) => /^POST .*\/deployments/.test(x)), "Nie eine neue Bereitstellung (Adresse bleibt)");
v = await werk({}); ok(/Web-App gegen Repo: aktuell/.test(v) && /schon aktuell/.test(await werk({ aktion: "veroeffentlichen", stand: standAus(v) })), "Danach aktuell, zweites Veröffentlichen ändert nichts");
v = await werk({ aktion: "zurueck", version: 19, stand: standAus(v) }); ok(/Version 19 ist live/.test(v) && G.live === 19 && /return 1/.test(G.kopf[0].source), "Zurück auf eine frühere Version, auch der Entwurf");
// Entwurf weicht von der laufenden Version ab: wird vorher als Version gesichert
neuStart(); G.kopf = satz("function doPost() { return 'nur im Editor'; }\n"); v = await werk({}); v = await werk({ aktion: "veroeffentlichen", stand: standAus(v) });
ok(/Version 21 ist live/.test(v) && /nur im Editor/.test(G.versionen[20][0].source) && /Sicherung des Entwurfs: Version 20/.test(v), "Ungespeicherter Entwurf wird vorher als Version gesichert");
// Scheitern: alles zurück
for (const [was, stelle] of [["Web-App startet nicht", () => { G.webapp = false; }], ["Version scheitert", () => { G.kaputt = "POST versions"; }], ["Umstellen scheitert", () => { G.kaputt = "PUT deployments"; }]]) {
  neuStart(); v = await werk({}); if (was !== "Umstellen scheitert") stelle(); else { const st2 = standAus(v); stelle(); v = "stand " + st2; }
  const e = await werk({ aktion: "veroeffentlichen", stand: standAus(v) }); ok(/^FEHLER/.test(e) && /wieder auf dem alten Stand \(Version 19\)/.test(e) && G.live === 19 && G.kopf[0].source === satz(altCode)[0].source, was + ": alles zurückgestellt (" + e.slice(0, 90) + ")");
}
neuStart(); v = await werk({}); G.wackelt = 2; ok(/Version 20 ist live/.test(await werk({ aktion: "veroeffentlichen", stand: standAus(v) })), "Kurzer Ausfall bei Google (503) wird wiederholt");
neuStart(); G.wackelt = 99; ok(/HTTP 503/.test(await werk({})), "Längerer Ausfall wird gemeldet");
neuStart(); G.traege = 2; v = await werk({}); ok(/Version 20 ist live/.test(await werk({ aktion: "veroeffentlichen", stand: standAus(v) })) && G.live === 20, "Google zeigt kurz noch die alte Version: nachfragen statt zurückstellen");
// Sperren
neuStart(); G.kopf.push(alsGoogle("Extra.gs", "var x;\n")); v = await werk({}); ok(/Extra\.gs: NUR bei Google/.test(v) && /Extra\.gs/.test(await werk({ aktion: "veroeffentlichen", stand: standAus(v) })) && G.live === 19, "Datei nur bei Google: nichts überschreiben");
neuStart(); REPO["Code.gs"] = "function doPost( {"; v = await werk({}); ok(/Schreibfehler/.test(await werk({ aktion: "veroeffentlichen", stand: standAus(v) })) && G.live === 19, "Schreibfehler im Repo wird vorher erkannt");
neuStart(); REPO["appsscript.json"] = JSON.stringify({ ...manifest, oauthScopes: [...manifest.oauthScopes, "https://mail.google.com/"] }); v = await werk({}); ok(/Sperre: Das Skript bekäme neue Rechte/.test(v) && /neue Rechte/.test(await werk({ aktion: "veroeffentlichen", stand: standAus(v) })) && G.live === 19, "Neue Rechte werden nie automatisch veröffentlicht");
ok(/skript muss/.test(await werk({ skript: "constructor" })) && /aktion muss/.test(await werk({ aktion: "loeschen" })), "Unbekanntes Skript und unbekannte Aktion abgelehnt");
// Seite und Trennen
const seite = await A.bearbeite(new Request(O + "/google-skripte")), html = await seite.text(); ok(seite.status === 200 && seite.headers.get("x-frame-options") === "DENY" && html.includes(O + "/google-skripte/zurueck") && !/GOCSPX-s|123456789012/.test(html), "Einrichtungsseite ohne Geheimes");
s = (await api({ aktion: "trennen" })).j; ok(!s.verbunden && G.widerrufen === 1 && !(await api({ aktion: "stand" })).j.verbunden && /noch nicht eingerichtet/.test(await werk({})), "Trennen widerruft bei Google und löscht den Zugang");
console.log(f ? `Google-Skripte: ${f} von ${n} fehlgeschlagen.` : `Google-Skripte: alle ${n} Prüfungen bestanden.`); process.exit(f ? 1 : 0);
