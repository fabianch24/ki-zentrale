// Firestore-Regeln und Suchindizes ohne PC (netlify/functions/mcp/firebase-verwaltung.mjs) gegen ein nachgestelltes Google. Kein Netz.
import { readFileSync, mkdtempSync, writeFileSync, chmodSync } from "node:fs";
import { X509Certificate, createPrivateKey, createVerify } from "node:crypto";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import material from "../kern/material.mjs";
import projekt from "../kern/projekt.mjs";
import { erstelle } from "../kern/kern.mjs";
import { erstelleAnschluss } from "../netlify/functions/mcp/anschluss.mjs";
import { APPS, BOTE, ROLLE, neuesPaar, pfadeAus, ausnahmenAus, einrichtungsSkript } from "../netlify/functions/mcp/firebase-verwaltung.mjs";
import { FIREBASE } from "../netlify/functions/mcp/instanz.mjs";
let n = 0, f = 0; const ok = (b, t) => { n++; if (!b) { f++; console.log("FEHLER " + t); } };
const O = "https://zentrale.test", env = (k) => ({ KI_NUTZER: "fabian@test.de", GEMINI_API_KEY: "g", GITHUB_TOKEN: "gh" })[k];
const J = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { "content-type": "application/json" } });
const regeln = (bed) => "rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /nutzer/{uid} {\n      allow read, write: if " + bed + ";\n    }\n  }\n}\n";
const ALT = regeln("request.auth.uid == uid"), NEU = regeln("request.auth != null && request.auth.uid == uid"), OFFEN = regeln("true"), P = "projects/fabians-kraftbuch";
let REPO, G, aufrufe; const speicherDaten = new Map();
const neuStart = () => { REPO = { "firestore.rules": NEU }; aufrufe = []; G = { ...(G || {}), saetze: { "alt-version-1": ALT }, live: "alt-version-1", naechste: 2, felder: {}, bote: true, recht: true, kaputt: "", luegt: false, wackelt: 0, traege: 0 }; };
const holen = async (url, o = {}) => {
  url = String(url); const m = o.method || "GET", u = new URL(url), b = o.body && /json/.test((o.headers || {})["content-type"] || "") ? JSON.parse(o.body) : null; aufrufe.push(m + " " + decodeURIComponent(url));
  if (url === "https://oauth2.googleapis.com/token") {
    const [k, i, s] = new URLSearchParams(o.body).get("assertion").split("."), a = JSON.parse(Buffer.from(i, "base64url"));
    const echt = G.zert && createVerify("RSA-SHA256").update(k + "." + i).verify(new X509Certificate(G.zert).publicKey, Buffer.from(s, "base64url"));
    return G.bote && echt && a.iss === BOTE && a.exp - a.iat <= 3600 ? J({ access_token: "at" }) : J({ error: "invalid_grant" }, 400);
  }
  if (u.host === "api.github.com") { const d = /contents\/(.+)$/.exec(decodeURIComponent(u.pathname))[1]; return REPO[d] != null ? new Response(REPO[d]) : J({}, 404); }
  if (o.headers.authorization !== "Bearer at") return J({}, 401);
  if (!G.recht) return J({ error: { code: 403, message: "The caller does not have permission" } }, 403);
  if (G.kaputt && (m + " " + decodeURIComponent(u.pathname)).includes(G.kaputt)) { G.kaputt = ""; return J({ error: { code: 500, message: "Internal" } }, 500); }
  if (G.wackelt) { G.wackelt--; return J({ error: { message: "unavailable" } }, 503); }
  if (u.host === "cloudresourcemanager.googleapis.com") return J({ permissions: b.permissions.filter((x) => x !== G.ohneRecht).map((x) => x.replace("datastore.indexes.", "datastore.schemas.")) });
  if (u.host === "firebaserules.googleapis.com") {
    const p = u.pathname.slice(4);
    if (/\/releases\/cloud\.firestore$/.test(p)) { if (m === "PATCH") { if (b.updateMask !== "rulesetName" || b.release.name !== p) return J({}, 400); { G.alt = G.live; G.traege = G.traegeNach || 0; G.live = b.release.rulesetName.split("/").pop(); } } return J({ name: p, rulesetName: p.replace(/releases.*/, "rulesets/") + (m === "GET" && G.traege-- > 0 ? G.alt : G.live), updateTime: "2026-12-24T11:19:00Z" }); }
    if (/:test$/.test(p)) {
      const t = b.source.files[0].content; if (/KAPUTT/.test(t)) return J({ issues: [{ severity: "ERROR", description: "Unexpected 'KAPUTT'", sourcePosition: { line: 5 } }] });
      return J({ testResults: b.testSuite.testCases.map((c) => ({ state: /if true/.test(t) && /\/nutzer\//.test(c.request.path) ? "FAILURE" : "SUCCESS" })) });
    }
    if (/\/rulesets$/.test(p)) { if (m === "POST") { const v = "neu-version-" + G.naechste++; G.saetze[v] = b.source.files[0].content; return J({ name: p + "/" + v }); } return J({ rulesets: Object.keys(G.saetze).map((v) => ({ name: p + "/" + v, createTime: "2026-12-01T10:00:00Z" })) }); }
    const v = p.split("/").pop(); return G.saetze[v] ? J({ name: p, source: { files: [{ name: "firestore.rules", content: G.luegt && v !== "alt-version-1" ? "anders" : G.saetze[v] }] } }) : J({ error: { message: "nicht da" } }, 404);
  }
  if (u.host === "firestore.googleapis.com") {
    const [, gr, feld] = /collectionGroups\/([^/]+)\/fields(?:\/(.+))?$/.exec(decodeURIComponent(u.pathname));
    if (u.searchParams.has("pageSize")) return J({ error: { message: "Invalid page size. Only 0 is supported.." } }, 400);
    if (m === "GET") return J({ fields: [{ name: P + "/databases/(default)/collectionGroups/__default__/fields/*", indexConfig: { indexes: [{}, {}] } }, ...Object.entries(G.felder).map(([k, x]) => ({ name: P + "/databases/(default)/collectionGroups/" + k.replace("/", "/fields/"), indexConfig: { indexes: x } }))] });
    if (u.searchParams.get("updateMask") !== "indexConfig") return J({}, 400);
    if (b.indexConfig) G.felder[gr + "/" + feld] = b.indexConfig.indexes; else delete G.felder[gr + "/" + feld];
    return J({ name: "operations/1" });
  }
  throw new Error("Unerwartet: " + url);
};
const speicher = { lies: async (k) => speicherDaten.get(k) || null, schreib: async (k, v) => { speicherDaten.set(k, v); } };
const pruefeToken = async (t) => { if (t === "id-fabian") return { uid: "u1", email: "fabian@test.de" }; if (t === "id-fremd") return { uid: "u2", email: "fremd@test.de" }; throw new Error("x"); };
const A = erstelleAnschluss({ env, holen, speicher, pruefeToken, material, projekt, firebase: FIREBASE, zentrale: erstelle({ env, fetch: holen, material, projekt }) });
const api = async (d, tok = "id-fabian") => { const r = await A.bearbeite(new Request(O + "/api/firebase-zugang", { method: "POST", headers: tok ? { authorization: "Bearer " + tok } : {}, body: JSON.stringify(d) })); return { status: r.status, j: await r.json() }; };
const werk = async (arg) => { try { return await A.intern.werkzeug("firebase_regeln", { repo: "kraftbuch", ...arg }, {}); } catch (e) { return "FEHLER: " + e.message; } };
const shell = async () => (await A.bearbeite(new Request(O + "/firebase-zugang.sh"))).text();
const geaendert = () => aufrufe.filter((x) => /^(PATCH|PUT|DELETE) |^POST .*\/rulesets$/.test(x));

// Bausteine
{ const p = neuesPaar(Date.now()), c = new X509Certificate(p.zert); ok(c.verify(c.publicKey) && c.checkPrivateKey(createPrivateKey(p.pk)) && c.subject === "CN=unused" && c.publicKey.asymmetricKeyDetails.modulusLength === 2048 && new Date(c.validTo) > Date.now() + 4.9 * 365 * 864e5 && new Date(c.validFrom) < Date.now(), "Zertifikat gültig, passt zum Schlüssel, etwa 5 Jahre"); }
ok(JSON.stringify(pfadeAus("// match /weg/{x} {\nservice a { match /databases/{database}/documents { function f() { return get(/databases/$(database)/documents/a/$(b)).data.x == '}{'; }\n match /a/{b} { match /c/{d=**} { } } match /e/{f} { } } }")) === JSON.stringify(["/databases/(default)/documents/a/probe", "/databases/(default)/documents/a/probe/c/probe/probe", "/databases/(default)/documents/e/probe"]), "Pfade aus Regeln: verschachtelt, Kommentare und Texte egal");
for (const [repo, a] of Object.entries(APPS)) { let t = ""; try { t = readFileSync(new URL("../../" + repo + "/" + a.regeln, import.meta.url), "utf8"); } catch (e) { continue; } ok(pfadeAus(t).length >= 1 && pfadeAus(t).every((x) => x.startsWith("/databases/(default)/documents/") && !/[{}]/.test(x)), "Echte Regeln von " + repo + ": Pfade gefunden (" + pfadeAus(t).length + ")"); }
{ const wirft = (x) => { try { ausnahmenAus(JSON.stringify({ fieldOverrides: [x] })); return false; } catch (e) { return true; } };
  ok(ausnahmenAus('{"indexes":[],"fieldOverrides":[{"collectionGroup":"daten","fieldPath":"plan.tage","indexes":[]}]}')[0] === "daten/plan.tage" && wirft({ collectionGroup: "daten", fieldPath: "*", indexes: [] }) && wirft({ collectionGroup: "__default__", fieldPath: "a", indexes: [] }) && wirft({ collectionGroup: "daten", fieldPath: "a", indexes: [{ order: "ASCENDING" }] }) && wirft({ collectionGroup: "daten", fieldPath: "a" }) && wirft({ collectionGroup: "a/b", fieldPath: "a", indexes: [] }), "Index-Datei: nur einzelne, ganz abgeschaltete Felder"); }
ok(ROLLE.every((r) => /^(firebaserules|datastore\.indexes)\./.test(r)) && !ROLLE.some((r) => /entities|delete/.test(r)), "Rolle: keine Nutzerdaten, nichts löschen");

// Einrichtung
neuStart();
ok((await api({}, "")).status === 401 && (await api({}, "id-fremd")).status === 403 && !speicherDaten.size, "Einrichtung nur für Fabian");
ok(/noch nicht eingerichtet/.test(await werk({})) && /zuerst die Seite/.test(await shell()), "Ohne Zugang: klare Meldung");
let s = (await api({ aktion: "stand" })).j; ok(s.bote === false && !JSON.stringify(s).includes("PRIVATE"), "Erster Besuch legt das Schlüsselpaar an, Antwort ohne Schlüssel");
const sh = await shell(); G.zert = /-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/.exec(sh)[0];
ok(!/PRIVATE/.test(sh) && !/BEGIN|MII/.test(speicherDaten.get("firebase-zugang")), "Öffentlicher Befehl ohne privaten Schlüssel, Speicher verschlüsselt");
G.bote = false; s = (await api({ aktion: "stand" })).j; ok(s.bote === false && !s.meldung && await shell() === sh, "Bote noch unbekannt, Schlüssel bleibt gleich");
ok(/kennt den Regeln-Boten/.test(await werk({})), "Werkzeug sagt, was fehlt");
G.bote = true; G.recht = false; s = (await api({ aktion: "stand" })).j; ok(s.bote && Object.values(s.apps).every((x) => x === false) && Object.keys(s.apps).length === 4, "Rechte fehlen noch");
G.recht = true; s = (await api({ aktion: "stand" })).j; ok(s.bote && Object.values(s.apps).every((x) => x === true), "Alles eingerichtet");
G.ohneRecht = "datastore.indexes.update"; s = (await api({ aktion: "stand" })).j; ok(s.bote && Object.values(s.apps).every((x) => x === false), "Fehlendes Schreibrecht fällt bei der Einrichtung auf"); G.ohneRecht = "";
// Der Befehl selbst mit nachgestelltem gcloud
{ const d = mkdtempSync(join(tmpdir(), "fb-")), lauf = (extra) => { writeFileSync(join(d, "gcloud"), "#!/bin/bash\necho \"$*\" >> " + d + "/log\n" + extra + "\ncase \"$*\" in *'keys list'*) echo alterschluessel;; *upload*) cat >/dev/null;; *describe*) exit 1;; esac\nexit 0\n"); chmodSync(join(d, "gcloud"), 0o755); writeFileSync(join(d, "log"), ""); const r = spawnSync("bash", [], { input: sh, env: { PATH: d + ":" + process.env.PATH }, encoding: "utf8" }); return { aus: r.stdout + r.stderr, log: readFileSync(join(d, "log"), "utf8") }; };
  const a = lauf(""); ok(/FERTIG/.test(a.aus) && (a.log.match(/add-iam-policy-binding/g) || []).length === 4 && (a.log.match(/roles create/g) || []).length === 4 && a.log.includes("--permissions=" + ROLLE.join(",")) && a.log.indexOf("keys upload") < a.log.indexOf("keys delete alterschluessel") && !/roles\/(owner|editor|datastore|firebase)/.test(a.log), "Befehl: Bote, Schlüssel (alter danach weg), kleine Rolle in vier Projekten");
  const b = lauf("[[ \"$*\" == *'datastore.indexes'* ]] && exit 1"); ok(/FERTIG/.test(b.aus) && /datastore\.schemas\.update/.test(b.log), "Befehl: neuer Name der Index-Rechte als Ersatz");
  const c = lauf("[[ \"$*\" == *'add-iam-policy-binding prufungstrainer'* ]] && exit 1"); ok(/FEHLER: prufungstrainer/.test(c.aus) && /ok: fabians-volleyball/.test(c.aus) && !/FERTIG/.test(c.aus), "Befehl: Fehler in einem Projekt wird gemeldet, der Rest läuft");
  const e = lauf("[[ \"$*\" == *'services enable'* ]] && exit 1"); ok(/ABBRUCH/.test(e.aus) && !/keys upload/.test(e.log), "Befehl: falsches Konto bricht sofort ab");
  ok(spawnSync("bash", ["-n"], { input: einrichtungsSkript(null) }).status === 0, "Befehl ohne Zertifikat ist gültig"); }

// Regeln
const standAus = (t, wort = "veroeffentlichen") => (new RegExp(wort + " mit stand ([0-9a-f]{12}\\.[0-9a-f]{12})").exec(t) || [])[1];
neuStart(); let v = await werk({});
ok(/ANDERS/.test(v) && /-\s+5│.*request\.auth\.uid == uid;/.test(v) && /\+\s+5│.*!= null/.test(v) && /Ohne Anmeldung erlaubt: nichts/.test(v) && standAus(v) && !geaendert().length, "Vergleich zeigt Unterschiede und ändert nichts");
ok(/veraltet/.test(await werk({ aktion: "veroeffentlichen" })) && /veraltet/.test(await werk({ aktion: "veroeffentlichen", stand: "0.0" })) && !geaendert().length, "Ohne aktuellen stand keine Änderung");
const st = standAus(v); REPO["firestore.rules"] += "// neu\n"; ok(/veraltet/.test(await werk({ aktion: "veroeffentlichen", stand: st })), "Repo seit dem Vergleich geändert"); REPO["firestore.rules"] = NEU;
G.saetze["konsole-3"] = ALT + "// in der Konsole\n"; G.live = "konsole-3"; ok(/veraltet/.test(await werk({ aktion: "veroeffentlichen", stand: st })) && G.live === "konsole-3", "Live seit dem Vergleich geändert"); G.live = "alt-version-1";
v = await werk({ aktion: "veroeffentlichen", stand: st }); ok(/live und nachgelesen \(Version neu-version-2, Stand von main\)/.test(v) && G.live === "neu-version-2" && G.saetze["neu-version-2"] === NEU && G.saetze["alt-version-1"] === ALT && /zurueck, version alt-version-1/.test(v), "Veröffentlicht, alte Version bleibt");
ok(/gleich mit firestore\.rules/.test(await werk({})), "Danach gleich mit dem Repo");
v = await werk({ aktion: "zurueck", version: "alt-version-1", stand: /stand ([0-9a-f]{12})\.$/.exec(v)[1] }); ok(/frühere Version/.test(v) && G.live === "alt-version-1", "Zurück auf die alten Regeln");
ok(/version fehlt/.test(await werk({ aktion: "zurueck", version: "../../x", stand: st })), "Fremde Kennung abgelehnt");
// Sperren
neuStart(); REPO["firestore.rules"] = OFFEN; v = await werk({}); ok(/Sperre: Ohne Anmeldung wäre neu erlaubt: get \/nutzer\/probe/.test(v) && !standAus(v), "Offene Regeln: Vergleich sperrt");
REPO["firestore.rules"] = NEU; v = standAus(await werk({})); { const { kurzHash } = await import("../netlify/functions/mcp/firebase-verwaltung.mjs"); REPO["firestore.rules"] = OFFEN; ok(/neu erlaubt/.test(await werk({ aktion: "veroeffentlichen", stand: v.split(".")[0] + "." + kurzHash(OFFEN) })) && !geaendert().length, "Offene Regeln: auch mit richtigem stand gesperrt");
  REPO["firestore.rules"] = NEU + "KAPUTT"; ok(/Schreibfehler.*Zeile 5/.test(await werk({ aktion: "veroeffentlichen", stand: v.split(".")[0] + "." + kurzHash(NEU + "KAPUTT\n") })) && !geaendert().length, "Schreibfehler: nichts geändert"); }
G.saetze["offen-version"] = OFFEN; ok(/neu erlaubt/.test(await werk({ aktion: "zurueck", version: "offen-version", stand: v })) && G.live === "alt-version-1", "Auch zurueck öffnet nichts für alle");
// Scheitern beim Umschalten und Nachlesen
neuStart(); v = standAus(await werk({})); G.kaputt = "PATCH /v1/" + P; let e = await werk({ aktion: "veroeffentlichen", stand: v }); ok(/gelten wieder die alten Regeln \(Version alt-version-1\)/.test(e) && G.live === "alt-version-1", "Umschalten scheitert: alte Regeln");
neuStart(); v = standAus(await werk({})); G.luegt = true; e = await werk({ aktion: "veroeffentlichen", stand: v }); ok(/stimmt der Stand nicht/.test(e) && G.live === "alt-version-1", "Nachlesen stimmt nicht: zurückgestellt");
neuStart(); v = standAus(await werk({})); G.wackelt = 2; ok(/live und nachgelesen/.test(await werk({ aktion: "veroeffentlichen", stand: v })) && G.live === "neu-version-2", "Kurzer Ausfall bei Google wird wiederholt");
neuStart(); v = standAus(await werk({})); G.traegeNach = 2; ok(/live und nachgelesen/.test(await werk({ aktion: "veroeffentlichen", stand: v })) && G.live === "neu-version-2", "Google zeigt kurz den alten Stand: nachfragen statt zurückstellen"); G.traegeNach = 0;
neuStart(); delete REPO["firestore.rules"]; v = await werk({ repo: "ki-zentrale" }); ok(/Im Repo fehlt firestore\.rules/.test(v) && v.includes(ALT), "Regeln fehlen im Repo: Live-Text zum Ablegen");

// Suchindizes
neuStart(); REPO["firestore.indexes.json"] = JSON.stringify({ indexes: [], fieldOverrides: ["essen", "koerper"].map((x) => ({ collectionGroup: "daten", fieldPath: x, indexes: [] })) }); G.felder = { "feed/text": [] };
v = await werk({}); const ist = standAus(v, "index_aus"); ok(ist && /noch abzuschalten: daten\/essen, daten\/koerper/.test(v) && /nicht im Repo \(bleibt unverändert\): feed\/text/.test(v) && !geaendert().length, "Vergleich zeigt offene Ausnahmen");
ok(/veraltet/.test(await werk({ aktion: "index_aus" })) && !geaendert().length, "index_aus nur mit stand");
G.kaputt = "PATCH /v1/" + P + "/databases/(default)/collectionGroups/daten/fields/koerper"; e = await werk({ aktion: "index_aus", stand: ist }); ok(/Bei daten\/koerper gescheitert/.test(e) && /Schon abgeschaltet: daten\/essen/.test(e), "Abbruch mittendrin wird genau gemeldet");
v = await werk({ aktion: "index_aus", stand: standAus(await werk({}), "index_aus") }); ok(/angenommen für daten\/koerper/.test(v) && JSON.stringify(G.felder) === '{"feed/text":[],"daten/essen":[],"daten/koerper":[]}' && G.live === "alt-version-1", "Rest abgeschaltet, Regeln unberührt");
ok(/Alle Ausnahmen aus dem Repo sind gesetzt/.test(await werk({})), "Danach alles gesetzt");
ok(/wieder die normalen/.test(await werk({ aktion: "index_an", feld: "daten/essen" })) && !("daten/essen" in G.felder) && /bestehende Ausnahme/.test(await werk({ aktion: "index_an", feld: "nutzer/name" })), "Index wieder an, nur bei bestehender Ausnahme");
ok(/repo muss/.test(await werk({ repo: "constructor" })) && /aktion muss/.test(await werk({ aktion: "loeschen" })), "Unbekannte App und Aktion abgelehnt");
// Seite und Trennen
const seite = await A.bearbeite(new Request(O + "/firebase-zugang")), html = await seite.text(); ok(seite.status === 200 && seite.headers.get("x-frame-options") === "DENY" && html.includes("curl " + O + "/f | bash") && !/CERTIFICATE|PRIVATE/.test(html), "Seite ohne Schlüssel");
ok(await (await A.bearbeite(new Request(O + "/f"))).text() === sh, "Kurze Adresse zum Abtippen liefert denselben Befehl");
s = (await api({ aktion: "trennen" })).j; ok(s.getrennt && /noch nicht eingerichtet/.test(await werk({})), "Trennen löscht den Schlüssel");
await api({ aktion: "stand" }); ok(await shell() !== sh && /kennt den Regeln-Boten/.test(await werk({})), "Neu verbinden nimmt ein neues Schlüsselpaar");
console.log(f ? `Firebase-Verwaltung: ${f} von ${n} fehlgeschlagen.` : `Firebase-Verwaltung: alle ${n} Prüfungen bestanden.`); process.exit(f ? 1 : 0);
