// Test des Claude-Anschlusses (netlify/functions/mcp/anschluss.mjs): OAuth-Ablauf wie bei Claude, MCP-Aufrufe, Werkzeuge.
// Kein Netz: Modelle, Google-Anmeldung und Firestore sind nachgestellt. Nutzt den echten Kern und die gebauten Unterlagen.
import { readFileSync } from "node:fs";
import crypto from "node:crypto";
import material from "../kern/material.mjs";
import projekt from "../kern/projekt.mjs";
import { erstelle } from "../kern/kern.mjs";
import { verbinden as verbindenEcht } from "../netlify/functions/mcp/unimail.mjs";
import { erstelleAnschluss, rueckrufErlaubt, groesseText, vonFirestore, zuFirestore } from "../netlify/functions/mcp/anschluss.mjs";
import { FIREBASE } from "../netlify/functions/mcp/mcp.mjs";
let fehler = 0, n = 0;
const ok = (b, t) => { n++; if (!b) { fehler++; console.log("FEHLER " + t); } };
const O = "https://prufungstrainer.netlify.app", RUECK = "https://claude.ai/api/mcp/auth_callback";
const ENV = { KI_NUTZER: "fabian@test.de", GEMINI_API_KEY: "g-test", GROQ_API_KEY: "q-test", GITHUB_TOKEN: "gh-test" };
let gestartet = null;
const REPO = { "src/app/10-kern.js": "const a = 1;\nconst b = 2;\nconst c = 3;\n", "README.md": "# Klausurtrainer\n", "wissen/aufgabe-4-abcdefghijklmnop.txt": "# Aufgabe 4.pdf\nPfad: BW-A Sb2/Aufgaben\nId: abcdefghijklmnopqrst\n## S1\nErste Seite Text\n## S2\nZweite Seite Text\n",
  "wissen/stand.json": JSON.stringify({ dateien: { x1: { name: "Spinner (2007).pdf", datei: "spinner.txt", ocr: true }, x2: { name: "Bild.docx", datei: "" }, x3: { name: "Folien.pdf", datei: "f.txt" } } }) };
const GIT = { kopf: "kopf1", blobs: [], baum: null, commit: null, ref: null, konflikt: false };
const env = (k) => ENV[k];
const protokollZeilen = [];
let dazwischen = null, konflikte = 0, stand = 0, firestore = null, modellAufrufe = 0, ablageRuf = null, ordnerAngelegt = null;
const antwortJson = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { "content-type": "application/json" } });
const holen = async (url, opt = {}) => {
  url = String(url);
  // Ganzer TikTok-Kanal: Profilseite, Videoliste in zwei Seiten, Auflöser, eigenes Firestore-Dokument
  if (url === "https://www.tiktok.com/@testkanal") return new Response('<script>{"secUid":"MS4wLjABAAAAtesttesttesttest","videoCount":5}</script>');
  if (url.startsWith("https://www.tiktok.com/api/creator/item_list/")) { const v = (n) => ({ id: "700000" + n, createTime: 1798000000 + n * 1000, desc: "Tipp " + n, video: { duration: 30 }, stats: { playCount: n * 10 } }); const erste = Number(new URL(url).searchParams.get("cursor")) > 1798000003000; return antwortJson(erste ? { itemList: [v(4), v(3)], hasMorePrevious: true } : { itemList: [v(2), v(1)], hasMorePrevious: false }); }
  if (url.includes("tikwm.com") && url.includes("testkanal")) return antwortJson({ data: { play: "https://beispiel.test/v.mp4" } });
  if (globalThis.__kanal && url.includes("/v1beta/files/")) return antwortJson({ state: "ACTIVE", uri: "u", mimeType: "video/mp4" });
  if (url.includes("/daten/kanaele")) { if (opt.method === "PATCH") { globalThis.__kanaele = { ...JSON.parse(opt.body), updateTime: "2027-01-01T00:00:00Z" }; return antwortJson({}); } return globalThis.__kanaele ? antwortJson(globalThis.__kanaele) : antwortJson({}, 404); }
  if (url.includes("generativelanguage.googleapis.com/upload/v1beta/files") && !url.includes("upload_id")) return new Response("{}", { headers: { "x-goog-upload-url": "https://generativelanguage.googleapis.com/upload/v1beta/files?upload_id=abc" } });
  if (url.includes("upload_id=abc")) return antwortJson({ file: { name: "files/abc123", expirationTime: "2026-12-15T00:00:00Z" } });
  if (url === "https://beispiel.test/bild.png") return new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "content-type": "image/png" } });
  if (url.startsWith("https://beispiel.test/")) return new Response("<html><head><style>x{}</style></head><body><nav>Menü</nav><h1>Titel</h1><p>Ein Absatz &amp; mehr.</p></body></html>", { headers: { "content-type": "text/html" } });
  if (url.includes("generativelanguage") && globalThis.__haengt && /gemini-3\.\d-flash:|flash-latest:|gemini-2\.5-flash:/.test(url)) { const halt = setInterval(() => {}, 1000); await new Promise((_, no) => opt.signal.addEventListener("abort", () => { clearInterval(halt); no(new Error("abgebrochen")); })); }
  if (url.includes("generativelanguage")) { modellAufrufe++; return antwortJson({ candidates: [{ content: { parts: [{ text: "Antwort von Gemini" }] }, finishReason: "STOP" }] }); }
  if (url.includes("api.groq.com")) { modellAufrufe++; return antwortJson({ choices: [{ message: { content: "Antwort von Groq" }, finish_reason: "stop" }] }); }
  if (url.includes("instagram.com/reel/OHNE") || url.includes("kkclip.com") || url.includes("kkinstagram.com")) return new Response("Open in App", { status: 200 });
  if (url.includes("tikwm.com")) return antwortJson({ code: -1, msg: "Url parsing is failed" });
  if (url.includes("securetoken.googleapis.com")) return /refresh_token=rt-fabian/.test(opt.body) ? antwortJson({ id_token: "fb-id" }) : antwortJson({ error: "x" }, 400);
  if (url.includes("firestore.googleapis.com")) {
    if ((opt.headers || {}).authorization !== "Bearer fb-id") return antwortJson({}, 403);
    if (opt.method === "PATCH" && url.includes("/daten/protokoll")) { protokollZeilen.push({ url, ...JSON.parse(opt.body) }); return antwortJson({}); } // Ereignisprotokoll (nicht das Gedächtnis)
    if (opt.method === "PATCH") {
      // Zusammenstoß nachstellen: eine andere Sitzung schreibt zwischen Lesen und Speichern
      if (dazwischen && /currentDocument\./.test(url)) { dazwischen(); dazwischen = null; konflikte++; return antwortJson({ error: { status: "FAILED_PRECONDITION" } }, 400); }
      const { updateTime, ...doc } = JSON.parse(opt.body); firestore = { ...doc, updateTime: "2026-12-22T00:00:0" + (++stand % 10) + "Z" }; return antwortJson({ ...firestore, name: "x" }); }
    return firestore ? antwortJson(firestore) : antwortJson({ error: { code: 404 } }, 404);
  }
  if (url.startsWith("https://api.github.com/search/code?")) { // Code-Suche von GitHub (ab 5.50)
    if ((opt.headers || {}).authorization !== "Bearer gh-test") return antwortJson({}, 401);
    return /q=const%20b/.test(url) ? antwortJson({ items: [{ path: "src/app/10-kern.js", text_matches: [{ fragment: "const a = 1;\nconst b = 2;" }] }] }) : antwortJson({ items: [] });
  }
  if (url === "https://fabians-ki-zentrale.netlify.app/stand.json") return new Response(JSON.stringify({ commit: "a".repeat(40), zweig: "claude/test" }), { status: 200 });
  if (url.startsWith("https://api.github.com/repos/fabianch24/ki-zentrale/compare/")) return new Response(JSON.stringify({ ahead_by: 2, status: "ahead" }), { status: 200 });
  if (url.startsWith("https://api.github.com/repos/fabianch24/kraftbuch/")) { // ab der Trennung: zweites Repo
    if ((opt.headers || {}).authorization !== "Bearer gh-test") return antwortJson({}, 401);
    const p = url.slice(url.indexOf("/kraftbuch/") + 10);
    if (p.startsWith("/commits?sha=main")) return antwortJson([{ sha: "beef001234", commit: { message: "3.110: Kraftbuch-Test", author: { date: "2026-12-11T10:00:00Z" } } }]);
    if (p === "/commits/beef001234") return antwortJson({ files: [{ filename: "src/30-ansichten.js", status: "modified" }] });
    const inhalt = p.match(/^\/contents\/(.+)\?ref=(.+)$/);
    if (inhalt && decodeURIComponent(inhalt[1]) === "src/40-start.js") return new Response("const VERSION = \"3.110\";\n");
    if (p === "/actions/workflows/kraftbuch.yml/dispatches" && opt.method === "POST") { gestartet = { ...JSON.parse(opt.body), repo: "kraftbuch" }; return new Response(null, { status: 204 }); }
    return antwortJson({ message: "Not Found" }, 404);
  }
  if (url.startsWith("https://api.github.com/repos/fabianch24/klausurtrainer/")) {
    if ((opt.headers || {}).authorization !== "Bearer gh-test") return antwortJson({}, 401);
    const p = url.slice(url.indexOf("/klausurtrainer/") + 15);
    const lauf = { id: 111, run_number: 3, name: "Neue Vorlesungen", status: "completed", conclusion: "failure", created_at: "2026-11-16T22:20:00Z", run_started_at: "2026-11-16T22:20:05Z", updated_at: "2026-11-16T22:32:20Z", head_commit: { message: "Klausurtrainer 5.14.1\nDetails" } };
    if (/^\/actions\/(workflows\/vorlesungen\.yml\/)?runs\?per_page=\d+$/.test(p)) return antwortJson({ workflow_runs: [lauf] });
    if (p.startsWith("/actions/runs/111/jobs")) return antwortJson({ jobs: [{ id: 222, name: "lernpfad", status: "completed", conclusion: "failure", steps: [{ name: "Bauen und prüfen", status: "completed", conclusion: "failure" }, { name: "Veröffentlichen", status: "completed", conclusion: "skipped" }] }] });
    if (p === "/actions/jobs/222/logs") return new Response("2026-11-16T22:30:00.1234567Z OK   alles gut\n2026-11-16T22:30:01.1234567Z    Zusammenfassung bwa-sb1 V5 → ragt seitlich aus th\n2026-11-16T22:30:02.1234567Z Layout-Funde: 2\n2026-11-16T22:30:03.1234567Z ##[error]Process completed with exit code 1.\n", { status: 200 });
    if (p === "/actions/workflows/vorlesungen.yml/dispatches" && opt.method === "POST") { gestartet = JSON.parse(opt.body); return new Response(null, { status: 204 }); }
    // Repository (repo_*): ein kleiner Stand mit zwei Dateien
    if (p.startsWith("/commits?sha=main")) return antwortJson([{ sha: "c0ffee1234", commit: { message: "Lernpfad: neue Einheit\nmehr", author: { date: "2026-11-17T10:00:00Z" } } }]);
    if (p === "/commits/c0ffee1234") return antwortJson({ files: [{ filename: "src/inhalt/fd1/v05.json", status: "added" }, { filename: "vorlesungen/verarbeitet.json", status: "modified" }] });
    if (p === "/git/trees/main?recursive=1") return antwortJson({ tree: Object.keys(REPO).map((path) => ({ path, type: "blob", size: REPO[path].length })).concat([{ path: "src", type: "tree" }]) });
    const inhalt = p.match(/^\/contents\/(.+)\?ref=(.+)$/);
    if (inhalt) { const datei = decodeURIComponent(inhalt[1]); return REPO[datei] != null && /raw/.test((opt.headers || {}).accept || "") ? new Response(REPO[datei]) : antwortJson({ message: "Not Found" }, 404); }
    if (p === "/git/ref/heads/main") return antwortJson({ object: { sha: GIT.kopf } });
    if (p === "/git/ref/heads/claude/test-zweig") return GIT.zweigDa ? antwortJson({ object: { sha: "zw1" } }) : antwortJson({ message: "Not Found" }, 404);
    if (p === "/git/refs" && opt.method === "POST") { GIT.neuerZweig = JSON.parse(opt.body); GIT.zweigDa = true; return antwortJson({ object: { sha: GIT.neuerZweig.sha } }, 201); }
    if (p === "/git/refs/heads/claude/test-zweig" && opt.method === "PATCH") { GIT.zweigRef = JSON.parse(opt.body); return antwortJson({ object: { sha: "neu1234567" } }); }
    if (p === "/git/trees/claude%2Ftest-zweig?recursive=1") return antwortJson({ tree: [{ path: "nur-im-zweig.txt", type: "blob", size: 5 }] });
    if (p.startsWith("/git/commits/")) return antwortJson({ tree: { sha: "baum-" + p.slice(13) } });
    if (p === "/git/blobs" && opt.method === "POST") { const b = JSON.parse(opt.body); GIT.blobs.push(b); return antwortJson({ sha: "blob" + GIT.blobs.length }, 201); }
    if (p === "/git/trees" && opt.method === "POST") { GIT.baum = JSON.parse(opt.body); return antwortJson({ sha: "baum-neu" }, 201); }
    if (p === "/git/commits" && opt.method === "POST") { GIT.commit = JSON.parse(opt.body); return antwortJson({ sha: "neu1234567" }, 201); }
    if (p === "/git/refs/heads/main" && opt.method === "PATCH") { if (GIT.konflikt) { GIT.konflikt = false; GIT.kopf = "kopf2"; return antwortJson({ message: "Update is not a fast forward" }, 422); } GIT.ref = JSON.parse(opt.body); return antwortJson({ object: { sha: GIT.ref.sha } }); }
    return antwortJson({ message: "Not Found" }, 404);
  }
  if (url.startsWith("https://script.google.com/macros/s/")) { // Claude-Ablage über das Google-Skript (ab 08.12.2026)
    const d = JSON.parse(opt.body); ablageRuf = d;
    if (d.token !== "fb-id") return antwortJson({ ok: false, fehler: "anmeldung" });
    if (d.was === "claude-liste") return antwortJson({ ok: true, pfad: d.pfad, eintraege: [{ name: "Gedächtnis", ordner: true, geaendert: "2026-12-08T08:00:00Z" }, { name: "Leitfaden.md", ordner: false, groesse: 2048, geaendert: "2026-12-08T08:00:00Z" }] });
    if (d.was === "claude-lesen") return antwortJson(d.pfad.endsWith(".docx") ? { ok: true, name: "Guide.docx", geaendert: "2026-12-08T08:00:00Z", absaetze: ["Guide", "Machen"] } : { ok: true, name: "Leitfaden.md", geaendert: "2026-12-08T08:00:00Z", text: "# Leitfaden\nZeile 2\nZeile 3\n" });
    if (d.was === "claude-schreiben" && d.pfad.startsWith("Neu/") && !(ordnerAngelegt || []).includes("Neu/Tief")) return antwortJson({ ok: false, fehler: "ordner fehlt: Neu" });
    if (d.was === "claude-ordnen" && d.schritte[0].ordner) ordnerAngelegt = [...(ordnerAngelegt || []), d.schritte[0].ordner];
    if (d.was === "claude-ordnen") return antwortJson({ ok: true, probe: d.probe, ergebnisse: d.schritte.map((x, i) => ({ nr: i + 1, status: d.probe ? "wuerde" : i ? "ziel-da" : "ok", text: x.weg ? "Papierkorb " + x.weg : x.von + " -> " + x.nach })) });
    if (d.was === "claude-ersetzen") return antwortJson({ ok: true, name: "x", geaendert: "2026-12-08T10:00:00Z", neu: d.neu });
    if (d.was === "claude-schreiben") return antwortJson(d.stand === "alt" ? { ok: false, fehler: "geaendert", geaendert: "2026-12-08T09:30:00Z" } : { ok: true, name: "Leitfaden.md", geaendert: "2026-12-08T09:00:00Z" });
  }
  return antwortJson({}, 404);
};
const zentrale = erstelle({ env, fetch: holen, material, projekt, plugins: [] });
const pruefeToken = async (t) => { if (t === "id-fabian") return { uid: "u-fabian", email: "fabian@test.de" }; if (t === "id-fremd") return { uid: "u-x", email: "x@test.de" }; throw new Error("anmeldung"); };
let mailNachbau = null;
const A = erstelleAnschluss({ env, holen, zentrale, material, projekt, firebase: FIREBASE, pruefeToken, imap: (cfg) => (mailNachbau || verbindenEcht)(cfg) });
const anfrage = (pfad, opt = {}) => A.bearbeite(new Request(O + pfad, opt));
const post = (pfad, body, kopf = {}) => anfrage(pfad, { method: "POST", headers: { "content-type": "application/json", ...kopf }, body: typeof body === "string" ? body : JSON.stringify(body) });

// Grundlagen
ok(JSON.stringify(FIREBASE) === JSON.stringify(JSON.parse(readFileSync(new URL("../cloud.json", import.meta.url), "utf8"))), "Firebase-Kennung im Anschluss = cloud.json");
ok(rueckrufErlaubt(RUECK) && rueckrufErlaubt("http://localhost:33418/callback") && !rueckrufErlaubt("https://claude.ai.boese.de/cb") && !rueckrufErlaubt("https://example.com/cb") && rueckrufErlaubt("https://antigravity.google/oauth-callback") && !rueckrufErlaubt("https://antigravity.google/anderer-pfad") && !rueckrufErlaubt("https://antigravity.google.boese.de/oauth-callback"), "Nur Rückrufe zu Claude, Antigravity und localhost");
const roh = { v: 1, knoten: { fabian: { n: "Fabian", typ: "person", a: ["ich"], f: ["studiert Grundschullehramt"], z: 2, t: 1.5 } }, kanten: [{ von: "fabian", zu: "fw1", rel: "lernt", k: "EXTRACTED" }], t: 3 };
ok(JSON.stringify(vonFirestore(zuFirestore(roh))) === JSON.stringify(roh), "Firestore-Format hin und zurück");

// OAuth wie Claude: Metadaten, Registrierung, Anmeldeseite, Zulassen, Code gegen Ausweis
const res = await (await anfrage("/.well-known/oauth-protected-resource")).json(), srv = await (await anfrage("/.well-known/oauth-authorization-server")).json();
ok(res.resource === O + "/mcp" && res.authorization_servers[0] === O && srv.token_endpoint === O + "/oauth/token" && srv.code_challenge_methods_supported.includes("S256"), "Metadaten für Claude (RFC 9728 und 8414)");
ok((await post("/oauth/register", { redirect_uris: ["https://boese.de/cb"] })).status === 400, "Registrierung mit fremder Rückruf-Adresse abgelehnt");
const reg = await post("/oauth/register", { redirect_uris: [RUECK], client_name: "Claude" }), client = await reg.json();
ok(reg.status === 201 && client.client_id.startsWith("kt1.") && client.token_endpoint_auth_method === "none", "Registrierung ohne Speicher (verschlüsselte Client-Kennung)");
const verifier = crypto.randomBytes(32).toString("base64url"), challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
const q = new URLSearchParams({ response_type: "code", client_id: client.client_id, redirect_uri: RUECK, code_challenge: challenge, code_challenge_method: "S256", state: "st-1", scope: "ki" });
const seite = await anfrage("/oauth/authorize?" + q);
const html = await seite.text();
ok(seite.status === 200 && /Zulassen/.test(html) && seite.headers.get("x-frame-options") === "DENY" && /frame-ancestors 'none'/.test(seite.headers.get("content-security-policy")), "Anmeldeseite mit Schutz gegen Einbetten");
ok(!/<\/script><script/.test(html.replace(/<script type="module"[\s\S]*?<\/script>/, "")), "Anmeldeseite ohne eingeschleustes Skript");
const q2 = new URLSearchParams(q); q2.set("redirect_uri", "https://claude.ai/anders");
ok((await anfrage("/oauth/authorize?" + q2)).status === 400, "Rückruf-Adresse muss zur Registrierung passen");
const daten = { client_id: client.client_id, redirect_uri: RUECK, state: "st-1", code_challenge: challenge, scope: "ki" };
ok((await post("/oauth/authorize", { ...daten, idToken: "id-fremd", refreshToken: "rt-x" })).status === 403, "Nur Fabian (KI_NUTZER) darf zulassen");
const zu = await (await post("/oauth/authorize", { ...daten, idToken: "id-fabian", refreshToken: "rt-fabian" })).json();
const weiter = new URL(zu.weiter);
ok(weiter.origin + weiter.pathname === RUECK && weiter.searchParams.get("state") === "st-1" && weiter.searchParams.get("code"), "Zulassen leitet mit Code und state zu Claude");
const code = weiter.searchParams.get("code");
const form = (p) => anfrage("/oauth/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(p).toString() });
ok((await form({ grant_type: "authorization_code", code, redirect_uri: RUECK, client_id: client.client_id, code_verifier: "falsch".repeat(8) })).status === 400, "Falscher PKCE-Prüfwert abgelehnt");
const t = await (await form({ grant_type: "authorization_code", code, redirect_uri: RUECK, client_id: client.client_id, code_verifier: verifier })).json();
ok(t.access_token && t.refresh_token && t.token_type === "Bearer" && t.expires_in > 86400, "Code gegen Ausweis getauscht");
const t2 = await (await form({ grant_type: "refresh_token", refresh_token: t.refresh_token, client_id: client.client_id })).json();
ok(t2.access_token && t2.access_token !== t.access_token, "Ausweis erneuern mit Refresh-Token");

// MCP
const mcp = (body, tok = t.access_token) => post("/mcp", body, tok ? { authorization: "Bearer " + tok, accept: "application/json, text/event-stream" } : {});
const ohne = await mcp({ jsonrpc: "2.0", id: 1, method: "tools/list" }, null);
ok(ohne.status === 401 && /resource_metadata=".*oauth-protected-resource"/.test(ohne.headers.get("www-authenticate")), "Ohne Ausweis: 401 mit Hinweis auf die Metadaten");
ok((await mcp({ jsonrpc: "2.0", id: 1, method: "tools/list" }, "kt1.gefaelscht")).status === 401, "Gefälschter Ausweis: 401");
const ini = await (await mcp({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "claude", version: "1" } } })).json();
ok(ini.result.protocolVersion === "2025-06-18" && ini.result.capabilities.tools && ini.result.serverInfo.name === "ki-zentrale", "initialize");
ok((await mcp({ jsonrpc: "2.0", method: "notifications/initialized" })).status === 202, "Benachrichtigung: 202 ohne Inhalt");
{ // Kaputte Anfragen dürfen nie einen 500er auslösen (null, Zahl, Liste mit null, Argumente als Text)
  const r1 = await mcp(null), r2 = await mcp(5), r3 = await mcp([null, { jsonrpc: "2.0", id: 9, method: "ping" }]);
  ok(r1.status === 200 && (await r1.json()).error.code === -32600 && r2.status === 200, "null/Zahl als Anfrage: Fehler -32600 statt 500");
  const l3 = await r3.json();
  ok(Array.isArray(l3) && l3.length === 2 && l3[0].error.code === -32600 && l3[1].result, "Liste mit null: nur der kaputte Eintrag scheitert");
  const r4 = await (await mcp({ jsonrpc: "2.0", id: 10, method: "tools/call", params: { name: "kontext", arguments: "kein objekt" } })).json();
  ok(r4.error ? r4.error.code === -32602 : true, "Argumente als Text: kein Absturz");
}
const liste = await (await mcp({ jsonrpc: "2.0", id: 2, method: "tools/list" })).json();
ok(liste.result.tools.length === 46 && liste.result.tools.find((w) => w.name === "kontext").annotations.readOnlyHint === true && liste.result.tools.find((w) => w.name === "lagebericht").annotations.readOnlyHint === true && liste.result.tools.find((w) => w.name === "meldungen_lesen").annotations.readOnlyHint === true && liste.result.tools.every((w) => w.inputSchema && w.inputSchema.type === "object" && w.description) && liste.result.tools.find((w) => w.name === "repo_aendern").annotations.destructiveHint === true && liste.result.tools.find((w) => w.name === "repo_lesen").annotations.readOnlyHint === true, "tools/list: 46 Werkzeuge mit Schema (ab 5.50 mit repo_suchen und lagebericht), Schreiben als solches markiert");
const vorl = await (await mcp({ jsonrpc: "2.0", id: 3, method: "prompts/list" })).json();
ok(vorl.result.prompts.some((x) => x.name === "tagesstart") && vorl.result.prompts.length >= 5, "prompts/list: Vorlagen vorhanden");
const vg = await (await mcp({ jsonrpc: "2.0", id: 4, method: "prompts/get", params: { name: "abgabe", arguments: { fach: "Sb1" } } })).json();
ok(/Sb1/.test(vg.result.messages[0].content.text) && vg.result.messages[0].role === "user", "prompts/get: Vorlage mit Argument");
const kl = await (await post("/mcp/klein", { jsonrpc: "2.0", id: 5, method: "tools/list" }, { authorization: "Bearer " + t.access_token, accept: "application/json" })).json();
ok(kl.result.tools.length === 15 && kl.result.tools.every((w) => w.name) && JSON.stringify(kl.result.tools).length < JSON.stringify(liste.result.tools).length / 2, "/mcp/klein: nur 15 Kernwerkzeuge, weniger als halb so groß");
const kl401 = await post("/mcp/klein", { jsonrpc: "2.0", id: 6, method: "tools/list" }, {}); ok(kl401.status === 401 && /oauth-protected-resource\/mcp\/klein/.test(kl401.headers.get("www-authenticate")), "/mcp/klein: 401 verweist auf eigene Metadaten");
const klMeta = await (await anfrage("/.well-known/oauth-protected-resource/mcp/klein")).json(); ok(/\/mcp\/klein$/.test(klMeta.resource), "/mcp/klein: Metadaten nennen die eigene Adresse");
const ruf = async (name, args, tok) => (await (await mcp({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name, arguments: args } }, tok)).json()).result;
const f = await ruf("ki_frage", { aufgabe: "Fasse zusammen: Graphem und Phonem." });
ok(!f.isError && /Antwort von (Gemini|Groq)/.test(f.content[0].text) && /—.*s$/.test(f.content[0].text), "ki_frage: Antwort mit Herkunft");
const fp = await ruf("ki_frage", { aufgabe: "Fasse zusammen: Graphem und Phonem.", pruefen: true });
ok(!fp.isError && /Gegenprobe \(/.test(fp.content[0].text), "ki_frage mit pruefen: Gegenprobe eines zweiten Modells");
const rlf = await ruf("repo_lesen", { pfad: "src/app/10-kern.js", frage: "Was steht hier?" });
ok(!rlf.isError && /Ausgelagert an ein kostenloses Modell/.test(rlf.content[0].text) && /Antwort von (Gemini|Groq)/.test(rlf.content[0].text), "repo_lesen mit frage: Antwort vom Modell statt Dateitext");
const rlm = await ruf("repo_lesen", { pfade: ["src/app/10-kern.js", "src/app/10-kern.js"], frage: "Was steht hier?" });
ok(!rlm.isError && /2 Dateien/.test(rlm.content[0].text) && /Ausgelagert/.test(rlm.content[0].text), "repo_lesen mit pfade und frage: mehrere Dateien in einem Aufruf");
const ulf = await ruf("unterlagen_lesen", { name: "Aufgabe 4", frage: "Was ist verlangt?" });
ok(!ulf.isError && /Ausgelagert an ein kostenloses Modell/.test(ulf.content[0].text), "unterlagen_lesen mit frage: ausgelagert");
const sw = await ruf("ki_schwarm", { aufgabe: "Erkläre Graphem und Phonem mit Beispielen." });
ok(!sw.isError && /Team:\n1\./.test(sw.content[0].text) && /Geprüft und zusammengeführt/.test(sw.content[0].text), "ki_schwarm: verteilt, prüft, führt zusammen");
const fu = await ruf("ki_frage", { aufgabe: 'werkzeug ki_modelle {}' });
ok(!fu.isError && /gemini-lite/.test(fu.content[0].text), "ki_frage: Umweg 'werkzeug <name> {json}' ruft ein anderes Werkzeug");
const fx = await ruf("ki_frage", { aufgabe: "werkzeug gibtsnicht {}" });
ok(fx.isError && /unbekannt/.test(fx.content[0].text), "ki_frage: Umweg mit unbekanntem Werkzeug meldet Fehler");
const r = await ruf("ki_rat", { aufgabe: "Was ist ein Morphem?", anzahl: 2 });
ok(!r.isError && (r.content[0].text.match(/^### /gm) || []).length === 2, "ki_rat: zwei Modelle aus verschiedenen Familien");
const vy = await ruf("video_ansehen", { url: "https://youtu.be/dQw4w9WgXcQ", frage: "Worum geht es?", von: 10, bis: 60 });
ok(!vy.isError && /Antwort von Gemini/.test(vy.content[0].text) && /YouTube direkt/.test(vy.content[0].text), "video_ansehen: YouTube-Link direkt an Gemini, mit Ausschnitt");
globalThis.__haengt = true;
const vzz = await ruf("video_ansehen", { url: "https://youtu.be/dQw4w9WgXcQ", frage: "Zeitüberschreitung?" });
globalThis.__haengt = false;
globalThis.__haengt = true;
const fl = await ruf("ki_frage", { aufgabe: "Kurz: was ist ein Morphem?", modell: "gemini-flash" });
globalThis.__haengt = false;
ok(!fl.isError && /Antwort von/.test(fl.content[0].text) && /Ersatz: Gemini Flash hat nicht geantwortet: /.test(fl.content[0].text), "ki_frage: hängt das gewählte Modell, antwortet ein schnelles Ersatzmodell");
ok(!vzz.isError && /Antwort von Gemini/.test(vzz.content[0].text) && /flash-lite/.test(vzz.content[0].text), "video_ansehen: Flash zu langsam, automatisch Flash-Lite");
const vt = await ruf("video_ansehen", { url: "https://www.tiktok.com/@x/video/1" });
ok(!vt.isError && /TikTok-Video nicht auflösbar/.test(vt.content[0].text), "video_ansehen: TikTok ohne Auflösung meldet klar, was zu tun ist");
globalThis.__kanal = true;
const k1 = await ruf("video_ansehen", { url: "https://www.tiktok.com/@testkanal?_r=1", anzahl: 3 });
ok(!k1.isError && /4 Videos abrufbar \(Profil zählt 5\), davon 3 gesehen/.test(k1.content[0].text) && /video\/7000004/.test(k1.content[0].text) && /Antwort von Gemini/.test(k1.content[0].text) && /Noch 1 offen/.test(k1.content[0].text), "video_ansehen: Kanal-Link listet alle Seiten und sieht die neuesten an");
const k2 = await ruf("video_ansehen", { url: "@testkanal" });
ok(!k2.isError && /video\/7000001/.test(k2.content[0].text) && !/video\/7000004/.test(k2.content[0].text) && /vollständig gesehen/.test(k2.content[0].text), "video_ansehen: Gesehenes wird übersprungen");
const k3 = await ruf("video_ansehen", { url: "@testkanal", liste: true });
ok((k3.content[0].text.match(/^✓ /gm) || []).length === 4 && /Antwort von Gemini/.test(k3.content[0].text), "video_ansehen: Kanal-Liste mit gemerkten Kurzfassungen");
globalThis.__kanal = false;
const ig = await ruf("video_ansehen", { url: "https://www.instagram.com/reel/OHNE12345/?x=1" });
ok(!ig.isError && /Instagram-Video nicht abrufbar/.test(ig.content[0].text) && /Nichts über den Inhalt raten/.test(ig.content[0].text), "video_ansehen: Reel ohne Video wird klar gemeldet, nicht geraten");
const vl = await ruf("video_ansehen", { url: "http://localhost/x.mp4" });
ok(/Nur öffentliche https/.test(vl.content[0].text), "video_ansehen: lokale Adresse abgelehnt");
const wl = await ruf("web_lesen", { url: "https://beispiel.test/seite", frage: "Was steht da?" });
ok(!wl.isError && /Ausgelagert/.test(wl.content[0].text) && /Antwort von Gemini/.test(wl.content[0].text), "web_lesen: Seite gelesen, Modell antwortet");
const wo = await ruf("web_lesen", { url: "https://beispiel.test/seite" });
ok(/Titel/.test(wo.content[0].text) && !/Menü|style/.test(wo.content[0].text), "web_lesen ohne frage: bereinigter Text, ohne Menü und Stil");
ok(/Nur öffentliche/.test((await ruf("web_lesen", { url: "https://localhost/x" })).content[0].text), "web_lesen: lokale Adresse abgelehnt");
const dl = await ruf("datei_lesen", { url: "https://beispiel.test/blatt.html" });
ok(!dl.isError && /HTML/.test(dl.content[0].text) && /Titel/.test(dl.content[0].text) && !/Menü/.test(dl.content[0].text), "datei_lesen: Datei wird in Text umgewandelt");
ok(/Nur öffentliche/.test((await ruf("datei_lesen", { url: "https://localhost/x.docx" })).content[0].text), "datei_lesen: lokale Adresse abgelehnt");
ok(/Freigegebene Quellen/.test((await ruf("skill_holen", {})).content[0].text) && /nicht eingerichtet/.test((await ruf("doku_suchen", { bibliothek: "react", frage: "x" })).content[0].text), "skill_holen und doku_suchen sind im Anschluss verdrahtet");
const bi = await ruf("bild_ansehen", { url: "https://beispiel.test/bild.png", frage: "Was ist zu sehen?" });
ok(!bi.isError && /Antwort von Gemini/.test(bi.content[0].text), "bild_ansehen: Bild an Gemini");
ok(/kein unterstütztes Bild/.test((await ruf("bild_ansehen", { url: "https://beispiel.test/seite" })).content[0].text), "bild_ansehen: HTML ist kein Bild");
const vz = await ruf("video_lernzettel", { url: "https://youtu.be/dQw4w9WgXcQ", titel: "Test Vorlesung", speichern: false });
ok(!vz.isError && /# Lernzettel: Test Vorlesung/.test(vz.content[0].text) && /Antwort von Gemini/.test(vz.content[0].text), "video_lernzettel: Lernzettel mit Titel");
const hilfe = await anfrage("/konsole/hilfe"), hilfeT = await hilfe.text();
ok(hilfe.status === 200 && /Hilfe/.test(hilfeT) && /tagesstart/.test(hilfeT) && /wochenplan/.test(hilfeT) && !/<script/i.test(hilfeT) && /default-src 'none'/.test(hilfe.headers.get("content-security-policy")), "Hilfe-Seite: öffentlich, ohne Skript, listet die Werkzeuge");
const sic = await anfrage("/api/sicherung"); ok(sic.status === 401, "Sicherung ohne Anmeldung: 401");
const st0 = await anfrage("/api/selbsttest"); ok(st0.status === 401, "Selbsttest ohne Anmeldung: 401");
const stL = await (await anfrage("/api/selbsttest", { headers: { authorization: "Bearer id-fabian" } })).json(); ok(Array.isArray(stL.werkzeuge) && stL.werkzeuge.includes("tagesstart") && stL.summe >= 40, "Selbsttest: Liste der prüfbaren Werkzeuge");
const stX = await anfrage("/api/selbsttest?w=repo_aendern", { headers: { authorization: "Bearer id-fabian" } }); ok(stX.status === 400, "Selbsttest: schreibende Werkzeuge werden nie aufgerufen");
const fa0 = await anfrage("/api/faehigkeiten");
ok(fa0.status === 401, "Fähigkeiten: ohne Anmeldung abgelehnt");
const fa = await (await anfrage("/api/faehigkeiten", { headers: { authorization: "Bearer id-fabian" } })).json();
const faAlle = fa.gruppen.flatMap((g) => g.werkzeuge);
ok(fa.summe === faAlle.length && ["skill_holen", "datei_lesen", "doku_suchen", "tagesstart"].every((n) => faAlle.some((w) => w.name === n)) && !faAlle.some((w) => w.gruppe === "Weitere"), "Fähigkeiten: alle Werkzeuge gruppiert, neue enthalten");
ok(faAlle.every((w) => w.satz && typeof w.bereit === "boolean"), "Fähigkeiten: Satz und Status je Werkzeug");
ok(fa.wege && fa.wege.length >= 5 && faAlle.filter((w) => w.hart).map((w) => w.name).includes("repo_aendern") && !faAlle.find((w) => w.name === "repo_lesen").aendert, "Fähigkeiten: Arbeitswege und Kennzeichnung ändernder Werkzeuge");
const vs0 = await anfrage("/api/video/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ groesse: 1000, name: "a.mp4" }) });
ok(vs0.status === 401, "Video-Upload: ohne Anmeldung abgelehnt");
const vs = await anfrage("/api/video/start", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer id-fabian" }, body: JSON.stringify({ groesse: 1000, name: "a.mp4", typ: "video/mp4" }) });
const vsj = await vs.json();
ok(vs.status === 200 && /upload_id=abc/.test(vsj.ziel), "Video-Upload: start liefert Upload-Adresse");
const vc = await anfrage("/api/video/chunk?offset=0&ende=1&ziel=" + encodeURIComponent(vsj.ziel), { method: "POST", headers: { authorization: "Bearer id-fabian" }, body: new Uint8Array(10) });
ok((await vc.json()).datei === "files/abc123", "Video-Upload: letztes Stück liefert Kennung");
const vx = await anfrage("/api/video/chunk?offset=0&ende=1&ziel=" + encodeURIComponent("https://evil.example/upload/x"), { method: "POST", headers: { authorization: "Bearer id-fabian" }, body: new Uint8Array(10) });
ok(vx.status === 400, "Video-Upload: fremde Ziel-Adresse abgelehnt");
const vl2 = await ruf("video_ansehen", { liste: true });
ok(!vl2.isError, "video_ansehen mit liste läuft");
const ts = await ruf("tagesstart", { voll: true });
ok(!ts.isError && /Fristen:/.test(ts.content[0].text) && /Offene Punkte:|Baustellen an den Apps/.test(ts.content[0].text), "tagesstart: Fristen, Punkte, Aufträge");
ok(!/Uni-Mails/.test(ts.content[0].text), "tagesstart ohne Mail-Zugang: kein Mail-Abschnitt");
Object.assign(ENV, { UNI_MAIL_BENUTZER: "s1", UNI_MAIL_PASSWORT: "pw" });
mailNachbau = () => ({ on() {}, async connect() {}, async getMailboxLock() { return { release() {} }; }, async search() { return [5]; }, async *fetch() { yield { uid: 5, envelope: { date: new Date("2026-12-14T10:00:00Z"), subject: "Abgabe verschoben", from: [{ address: "doz@uni-frankfurt.de" }] }, flags: new Set() }; }, async logout() {} });
const ts2 = await ruf("tagesstart", { voll: true });
{ const k = await ruf("tagesstart", {}); ok(!k.isError && k.content[0].text.length < 1500 && /Fristen:/.test(k.content[0].text) && /Aufträge:/.test(k.content[0].text), "tagesstart kompakt: unter 1.500 Zeichen (" + k.content[0].text.length + ")"); }
ok(/Neue Uni-Mails/.test(ts2.content[0].text) && /Abgabe verschoben/.test(ts2.content[0].text), "tagesstart zeigt ungelesene Uni-Mails");
mailNachbau = () => ({ on() {}, async connect() { throw new Error("kaputt"); }, async logout() {} });
ok(!(await ruf("tagesstart", {})).isError, "tagesstart bei Mail-Fehler weiter ok");
mailNachbau = null; delete ENV.UNI_MAIL_BENUTZER; delete ENV.UNI_MAIL_PASSWORT;
const m = await ruf("ki_modelle", {});
ok(/gemini-lite/.test(m.content[0].text) && /Groq/.test(m.content[0].text), "ki_modelle");
const u = await ruf("unterlagen_suchen", { suche: "Graphem Minimalpaar", fach: "fw1-spr", anzahl: 3 });
ok(/Sprachwissenschaft · Vorlesung \d+/.test(u.content[0].text), "unterlagen_suchen: Stellen mit Quelle");
const ug = await ruf("unterlagen_suchen", { suche: "Stellenwerttafel Bündeln", fach: "g1-ari", anzahl: 2 });
ok(!ug.isError && /Arithmetik · /.test(ug.content[0].text), "unterlagen_suchen: auch Arithmetik (ab 5.53)");
const p = await ruf("projekt_suchen", { suche: "Lernpfad-Automatik", anzahl: 2 });
ok(/Bauplan|Datei/.test(p.content[0].text), "projekt_suchen: Bauplan");
const g0 = await ruf("gedaechtnis_suchen", {});
ok(/Keine passenden Knoten|0 Knoten/.test(g0.content[0].text), "Gedächtnis anfangs leer");
const gm = await ruf("gedaechtnis_merken", { knoten: [{ n: "Fabian", typ: "person", f: ["schreibt am 17.02.2027 die Klausur Sprachwissenschaft"] }, { n: "Sprachwissenschaft", typ: "fach", a: ["FW1"] }], kanten: [{ von: "Fabian", zu: "FW1", rel: "schreibt Klausur", k: "EXTRACTED" }] });
ok(/ACHTUNG: bald voll/.test(groesseText({ knoten: { a: { f: ["x".repeat(800000)] } } })), "Füllstand warnt ab 70 %");
ok(/Speicher \d+ % voll \(\d+ von 1024 KB/.test(gm.content[0].text) && !/ACHTUNG/.test(gm.content[0].text), "gedaechtnis_merken nennt den Füllstand");
ok(/Gemerkt: 2 Knoten, 1 Kanten/.test(gm.content[0].text) && firestore && firestore.fields.knoten, "gedaechtnis_merken schreibt nach Firestore (Alias FW1 = Sprachwissenschaft)");
const gs = await ruf("gedaechtnis_suchen", { suche: "Klausur" });
ok(/Fabian \(person\).*17\.02\.2027/.test(gs.content[0].text) && /Fabian → schreibt Klausur → Sprachwissenschaft/.test(gs.content[0].text), "gedaechtnis_suchen findet Knoten und Kante");
const gw = await ruf("gedaechtnis_weg", { pfad: ["Fabian", "FW1"] });
ok(!gw.isError && /Fabian → schreibt Klausur → Sprachwissenschaft \(Stärke 2\)/.test(gw.content[0].text), "gedaechtnis_weg stärkt eine benutzte Verbindung");
const gwx = await ruf("gedaechtnis_weg", { pfad: ["Fabian", "Unbekannt"] });
ok(/Nicht im Gedächtnis: Unbekannt/.test(gwx.content[0].text), "gedaechtnis_weg: Unbekanntes wird genannt, nichts erfunden");
const gs2 = await ruf("gedaechtnis_suchen", { suche: "Klausur" });
ok(/Sprachwissenschaft \(Stärke 2\)/.test(gs2.content[0].text), "gedaechtnis_suchen zeigt die Stärke der Verbindung");
const kx = await ruf("kontext", { fach: "fw1-spr", frage: "Graphem Minimalpaar" });
ok(!kx.isError && /## Gedächtnis[\s\S]*Sprachwissenschaft \(fach/.test(kx.content[0].text) && /## Unterlagen\n1\. Sprachwissenschaft · /.test(kx.content[0].text), "kontext: Gedächtnis zum Fach und Stellen aus den Unterlagen in einem Aufruf (ab 5.53)");
// Aufräumen (ab 5.26): lose Knoten melden, Liste, umbenennen mit Zusammenführen, löschen, Kanten weg
const gl1 = await ruf("gedaechtnis_merken", { knoten: [{ n: "Vokaltrapez", typ: "konzept" }, { n: "Zungenhöhe", typ: "konzept" }, { n: "Folie43", typ: "termin" }, { n: "Phonetik", typ: "vorlesung" }, { n: "Lautlehre", typ: "konzept", f: ["andere Bezeichnung"] }],
  kanten: [{ von: "Vokaltrapez", zu: "Zungenhöhe", rel: "zeigt" }, { von: "Folie43", zu: "Vokaltrapez", rel: "zeigt" }, { von: "Lautlehre", zu: "Vokaltrapez", rel: "erklärt" }] });
ok(/Gemerkt: 5 Knoten/.test(gl1.content[0].text) && !/Ohne Verbindung/.test(gl1.content[0].text), "gedaechtnis_merken: neue Knoten bleiben nie lose (Phonetik wird automatisch an Fabian gehängt)");
await ruf("gedaechtnis_merken", { knoten: [{ n: "Testprojekt", typ: "projekt", p: "privat" }, { n: "Testregel", typ: "regel", p: "privat" }] });
const tl = (await ruf("gedaechtnis_pflegen", { liste: true })).content[0].text; 
ok(/Testregel → gehört zu → Testprojekt/.test(tl), "gedaechtnis_merken: Knoten mit Projekt p hängt am Projektknoten");
await ruf("gedaechtnis_pflegen", { loeschen: ["Testregel", "Testprojekt"] });
const gp0 = await ruf("gedaechtnis_pflegen", { liste: true });
ok(/- Vokaltrapez \[konzept, 3\]/.test(gp0.content[0].text) && /Phonetik → gehört zu → Fabian/.test(gp0.content[0].text) && /Inseln ohne Weg zu Fabian: (?=.*Vokaltrapez)(?=.*Folie43)/.test(gp0.content[0].text), "gedaechtnis_pflegen liste: Knoten mit Zahl der Verbindungen, lose Knoten und Inseln");
const gp1 = await ruf("gedaechtnis_pflegen", { umbenennen: [{ alt: "Lautlehre", neu: "Phonetik", typ: "vorlesung" }], loeschen: ["Folie43", "Gibtsnicht"], kanten_weg: [{ von: "Vokaltrapez", zu: "Zungenhöhe" }] });
const gp2 = await ruf("gedaechtnis_pflegen", { liste: true }), tp2 = gp2.content[0].text;
ok(/zusammengeführt: Lautlehre → Phonetik/.test(gp1.content[0].text) && /gelöscht: Folie43/.test(gp1.content[0].text) && /Nicht im Gedächtnis: Gibtsnicht/.test(gp1.content[0].text)
  && /- Phonetik \[vorlesung, \d\] auch: Lautlehre · andere Bezeichnung/.test(tp2) && /Phonetik → erklärt → Vokaltrapez/.test(tp2) && !/Folie43/.test(tp2) && !/Vokaltrapez → zeigt → Zungenhöhe/.test(tp2),
  "gedaechtnis_pflegen: zusammenführen (alter Name wird Alias, Kanten wandern mit), löschen, Kanten weg, Unbekanntes wird genannt");
await ruf("gedaechtnis_pflegen", { loeschen: ["Phonetik", "Vokaltrapez", "Zungenhöhe"] });
const gl = await ruf("github_laeufe", { ablauf: "vorlesungen.yml", anzahl: 3 });
ok(!gl.isError && /#3 Neue Vorlesungen · fehlgeschlagen · 12 Min · .* · Nummer 111 · „Klausurtrainer 5\.14\.1“/.test(gl.content[0].text), "github_laeufe: Lauf mit Ergebnis, Dauer, Nummer und erster Zeile der Nachricht");
const gd = await ruf("github_lauf", { nummer: "111" });
ok(!gd.isError && gd.content[0].text.includes("- Bauen und prüfen: fehlgeschlagen") && gd.content[0].text.includes("ragt seitlich aus th") && gd.content[0].text.includes("##[error]") && !gd.content[0].text.includes("alles gut"), "github_lauf: Schritte und nur die wichtigen Protokollzeilen");
const gst = await ruf("github_starten", { ablauf: "vorlesungen.yml" });
ok(!gst.isError && gestartet && gestartet.ref === "main", "github_starten: startet den Lernpfad-Ablauf auf main");
const gx = await ruf("github_starten", { ablauf: "ki-agent.yml" });
ok(gx.isError, "github_starten: andere Abläufe werden nicht gestartet");
// Repository ohne PC: lesen, Stand, ändern (mit Wiederholung, wenn main sich gerade bewegt hat)
const rs = await ruf("repo_stand", { anzahl: 1 });
ok(!rs.isError && /c0ffee1 · .* · Lernpfad: neue Einheit/.test(rs.content[0].text) && /\+src\/inhalt\/fd1\/v05\.json, vorlesungen\/verarbeitet\.json/.test(rs.content[0].text), "repo_stand: Commits mit geänderten Dateien");
const rl0 = await ruf("repo_lesen", {});
ok(!rl0.isError && /src\/app\/10-kern\.js \(\d+ B\)/.test(rl0.content[0].text) && !/^src \(/m.test(rl0.content[0].text), "repo_lesen ohne Pfad: Dateiliste");
const rl = await ruf("repo_lesen", { pfad: "src/app/10-kern.js", von: 2, bis: 3 });
ok(!rl.isError && rl.content[0].text.includes("Zeilen 2–3 von 4") && rl.content[0].text.includes("    2│const b = 2;") && !rl.content[0].text.includes("const a"), "repo_lesen: Zeilen mit Nummern");
ok((await ruf("repo_lesen", { pfad: "../geheim" })).isError, "repo_lesen: kein Pfad nach oben");
// Ab 5.50: repo_suchen (Ordner und Code-Suche) und lagebericht
const rsu = await ruf("repo_suchen", { suche: "CONST B", unter: "src" });
ok(!rsu.isError && /^src\/app\/10-kern\.js:2│const b = 2;/m.test(rsu.content[0].text) && /1 von 1 Dateien unter src/.test(rsu.content[0].text), "repo_suchen: Fundstelle mit Pfad und Zeile im Ordner");
const rsg = await ruf("repo_suchen", { suche: "const b" });
ok(!rsg.isError && /10-kern\.js \(Ausschnitt\):2│const b = 2;/.test(rsg.content[0].text), "repo_suchen: ohne Ordner über die Code-Suche von GitHub");
const rsw = await ruf("repo_suchen", { suche: "klausurtrainer" });
ok(!rsw.isError && /^README\.md:1│# Klausurtrainer/m.test(rsw.content[0].text) && !/wissen\//.test(rsw.content[0].text), "repo_suchen: findet die Code-Suche nichts, durchsucht die Zentrale das Repository selbst (ab 5.53)");
const rsd = await ruf("repo_suchen", { suche: "const c", unter: "src/app/10-kern.js" });
ok(!rsd.isError && /10-kern\.js:3│const c = 3;/.test(rsd.content[0].text), "repo_suchen: unter darf auch eine Datei sein");
const ul = await ruf("unterlagen_lesen", { name: "Aufgabe 4" });
ok(!ul.isError && /Aufgabe 4\.pdf \(BW-A Sb2\/Aufgaben\) · 2 Abschnitte/.test(ul.content[0].text) && /Erste Seite[\s\S]*Zweite Seite/.test(ul.content[0].text), "unterlagen_lesen: Datei über den Namen");
const ul2 = await ruf("unterlagen_lesen", { kennung: "abcdefghijklmnop", seiten: "2" });
ok(!ul2.isError && /Zweite Seite/.test(ul2.content[0].text) && !/Erste Seite/.test(ul2.content[0].text), "unterlagen_lesen: nur gewählte Seiten über die Kennung");
ok(/Keine Datei/.test((await ruf("unterlagen_lesen", { name: "gibt es nicht" })).content[0].text), "unterlagen_lesen: nichts erfunden");
ok((await ruf("repo_suchen", { suche: "x", unter: "src" })).isError && (await ruf("repo_suchen", { suche: "abc", unter: "../x" })).isError, "repo_suchen: zu kurze Suche und Pfad nach oben abgelehnt");
ok(/10-kern\.js · \d+ Zeilen · \d+ Einträge/.test((await ruf("repo_lesen", { pfad: "src/app/10-kern.js", gliederung: true })).content[0].text), "repo_lesen gliederung: antwortet über den Connector");
ok(/== src\/app\/10-kern\.js · \d+–\d+\n/.test((await ruf("repo_suchen", { suche: "const c", unter: "src", kontext: 1 })).content[0].text), "repo_suchen kontext: Ausschnitt mit Zeilen ringsum");
ok((await ruf("repo_suchen", { suche: "const c", kontext: 2 })).isError, "repo_suchen kontext ohne unter abgelehnt");
await ruf("gedaechtnis_merken", { knoten: [{ n: "Verlaufstest", typ: "termin", f: ["Abgabe Testarbeit bis 2027-01-13"] }] });
const gmw1 = (await ruf("gedaechtnis_merken", { knoten: [{ n: "Verlaufstest", f: ["Abgabe Testarbeit bis 2027-01-20"] }] })).content[0].text;
ok(/widerspricht sich vielleicht: Verlaufstest/.test(gmw1), "gedaechtnis_merken meldet Widerspruch");
const gmw2 = (await ruf("gedaechtnis_merken", { knoten: [{ n: "Verlaufstest", ersetzt: ["2027-01-13", "gibt es nicht"], f: ["x".repeat(500)] }] })).content[0].text;
ok(/Abgelöst \(liegt unter „früher“\): 1/.test(gmw2) && /Nicht gefunden zum Ablösen: gibt es nicht/.test(gmw2) && /1 Fakt\(en\) gekürzt/.test(gmw2), "gedaechtnis_merken: ersetzt und Kürzung gemeldet: " + gmw2);
const gmw3 = (await ruf("gedaechtnis_suchen", { suche: "Verlaufstest", voll: true })).content[0].text;
ok(/früher: bis \d{4}-\d\d-\d\d: Abgabe Testarbeit bis 2027-01-13/.test(gmw3) && !/früher: /.test((await ruf("gedaechtnis_suchen", { suche: "Verlaufstest" })).content[0].text), "gedaechtnis_suchen zeigt Früheres nur mit voll");
const lb = await ruf("lagebericht", {});
ok(!lb.isError && /Abläufe \(letzter Lauf\): Neue Vorlesungen #3 fehlgeschlagen/.test(lb.content[0].text) && /Lernpfad: neue Einheit/.test(lb.content[0].text) && /3 Dateien, 1 per Texterkennung gelesen, 1 ohne Text \(Bild\.docx\)/.test(lb.content[0].text), "lagebericht: Abläufe, Commits und Texterkennung in einem Aufruf");
ok(/KI-Zentrale live: Commit aaaaaaa \(Zweig claude\/test\), 2 Commits davon fehlen auf main/.test(lb.content[0].text), "lagebericht warnt, wenn live ein Stand läuft, der nicht auf main ist");
GIT.konflikt = true;
const ra = await ruf("repo_aendern", { nachricht: "5.18: Test", dateien: [{ pfad: "src/app/10-kern.js", ersetzen: [{ alt: "const b = 2;", neu: "const b = 20;" }] }, { pfad: "neu/datei.txt", inhalt: "hallo" }], loeschen: ["README.md"] });
ok(!ra.isError && /Commit neu1234 auf klausurtrainer\/main: 2 Datei\(en\) geändert, 1 gelöscht/.test(ra.content[0].text) && GIT.ref && GIT.ref.sha === "neu1234567" && GIT.ref.force === false, "repo_aendern: ein Commit auf main");
ok(GIT.commit.parents[0] === "kopf2" && GIT.baum.base_tree === "baum-kopf2", "repo_aendern: nach Konflikt auf dem neuen Stand wiederholt");
ok(GIT.blobs.some((b) => b.content === "const a = 1;\nconst b = 20;\nconst c = 3;\n") && GIT.baum.tree.some((e) => e.path === "README.md" && e.sha === null), "repo_aendern: Ersetzung genau angewendet, Löschen im Baum");
const vorher = GIT.blobs.length;
const rf = await ruf("repo_aendern", { nachricht: "x", dateien: [{ pfad: "src/app/10-kern.js", ersetzen: [{ alt: "gibt es nicht", neu: "y" }] }] });
ok(rf.isError && /kommt nicht vor/.test(rf.content[0].text) && GIT.blobs.length === vorher, "repo_aendern: fehlende Stelle → nichts geändert");
const rg = await ruf("repo_aendern", { nachricht: "x", dateien: [{ pfad: "src/x.js", inhalt: "const k = 'AIza" + "x".repeat(35) + "';" }] });
ok(rg.isError && /geheimen Schlüssel/.test(rg.content[0].text), "repo_aendern: Schlüssel werden abgewiesen");
ok((await ruf("repo_aendern", { nachricht: "x", dateien: [{ pfad: ".git/config", inhalt: "x" }] })).isError, "repo_aendern: nichts unter .git");
const rz = await ruf("repo_aendern", { nachricht: "Zweig", zweig: "claude/test-zweig", dateien: [{ pfad: "neu/z.txt", inhalt: "z" }] });
ok(!rz.isError && /auf klausurtrainer\/claude\/test-zweig: 1 Datei/.test(rz.content[0].text) && /main ist unberührt/.test(rz.content[0].text) && GIT.neuerZweig && GIT.neuerZweig.ref === "refs/heads/claude/test-zweig" && GIT.neuerZweig.sha === GIT.kopf && GIT.zweigRef && GIT.zweigRef.sha === "neu1234567", "repo_aendern: mit zweig wird der Zweig aus main angelegt, main bleibt unberührt");
ok(/Direkt auf main/.test(ra.content[0].text) && /nichts geprüft/.test(ra.content[0].text), "repo_aendern: Rückmeldung auf main warnt, dass ohne GitHub-Minuten nichts geprüft wird");
ok((await ruf("repo_aendern", { nachricht: "x", zweig: "../main", dateien: [{ pfad: "a.txt", inhalt: "x" }] })).isError, "repo_aendern: ungültiger Zweigname abgelehnt");
const rzl = await ruf("repo_suchen", { suche: "nur-im", zweig: "claude/test-zweig", unter: "nur-im-zweig.txt" });
ok(!rzl.isError && !/Keine Textdateien/.test(rzl.content[0].text), "repo_suchen: zweig wird gelesen (Dateiliste des Zweigs)");
// Ab der Trennung (11.12.2026): Werkzeuge mit repo arbeiten auch im Kraftbuch und in der KI-Zentrale
const kb = await ruf("repo_stand", { repo: "kraftbuch", anzahl: 1 });
ok(!kb.isError && /beef001 · .* · 3\.110: Kraftbuch-Test/.test(kb.content[0].text) && /src\/30-ansichten\.js/.test(kb.content[0].text), "repo_stand mit repo kraftbuch liest das Kraftbuch-Repo");
const kbl = await ruf("repo_lesen", { repo: "kraftbuch", pfad: "src/40-start.js" });
ok(!kbl.isError && kbl.content[0].text.includes('    1│const VERSION = "3.110";'), "repo_lesen mit repo kraftbuch");
ok((await ruf("repo_lesen", { repo: "fremd", pfad: "x.js" })).isError, "repo: nur die drei eigenen Repos");
const kbs = await ruf("github_starten", { repo: "kraftbuch", ablauf: "kraftbuch.yml" });
ok(!kbs.isError && gestartet.repo === "kraftbuch" && gestartet.ref === "main", "github_starten im Kraftbuch: kraftbuch.yml");
ok((await ruf("github_starten", { repo: "kraftbuch", ablauf: "vorlesungen.yml" })).isError && (await ruf("github_starten", { repo: "ki-zentrale", ablauf: "kraftbuch.yml" })).isError, "github_starten: nur die Abläufe des gewählten Repos");
ok(/Letzter Commit: kraftbuch: .*3\.110: Kraftbuch-Test/.test(lb.content[0].text), "lagebericht: letzter Commit der anderen Repos");
// Claude-Ablage (ab 08.12.2026): Dokumente\Claude über das Google-Skript, mit Fabians Firebase-Ausweis
const al = await ruf("ablage_liste", {});
ok(!al.isError && /Leitfaden\.md/.test(al.content[0].text) && /\[Ordner\] Gedächtnis/.test(al.content[0].text) && ablageRuf.token === "fb-id" && ablageRuf.was === "claude-liste", "ablage_liste: über das Google-Skript mit Fabians Ausweis");
const ae = await ruf("ablage_lesen", { pfad: "Leitfaden.md", von: 2, bis: 2 });
ok(!ae.isError && /Zeile 2/.test(ae.content[0].text) && !/Zeile 3/.test(ae.content[0].text) && /stand 2026-12-08T08:00:00Z/.test(ae.content[0].text), "ablage_lesen: Text mit Stand, Zeilen von/bis");
const af = await ruf("ablage_lesen", { pfad: "Leitfaden.md", frage: "Worum geht es?" });
ok(!af.isError && /Ausgelagert an ein kostenloses Modell/.test(af.content[0].text), "ablage_lesen mit frage: ausgelagert");
const aw = await ruf("ablage_lesen", { pfad: "Guide.docx" });
ok(!aw.isError && /  2│Machen/.test(aw.content[0].text), "ablage_lesen: Word-Absätze mit Nummer");
const as = await ruf("ablage_aendern", { pfad: "Leitfaden.md", ersetzen: [{ alt: "Zeile 2", neu: "Zeile zwei" }], stand: "2026-12-08T08:00:00Z" });
ok(!as.isError && /Gespeichert/.test(as.content[0].text) && ablageRuf.was === "claude-schreiben" && ablageRuf.ersetzen[0].neu === "Zeile zwei" && ablageRuf.stand, "ablage_aendern: Ersetzungen an das Google-Skript");
const fo = await ruf("ablage_aendern", { pfad: "Neu/Tief/a.md", inhalt: "x", neu: true });
ok(!fo.isError && /Angelegt|Gespeichert/.test(fo.content[0].text) && ordnerAngelegt[0] === "Neu/Tief", "ablage_aendern: fehlender Ordner wird bei neuer Datei angelegt");
const ak = await ruf("ablage_aendern", { pfad: "Leitfaden.md", inhalt: "x", stand: "alt" });
ok(ak.isError && /inzwischen geändert/.test(ak.content[0].text), "ablage_aendern: geänderte Datei wird nicht überschrieben");
ok((await ruf("ablage_aendern", { pfad: "x.md", inhalt: "k=AIza" + "x".repeat(35) })).isError && (await ruf("ablage_aendern", { pfad: "x.md" })).isError, "ablage_aendern: keine Schlüssel, ohne Inhalt nichts");
const ao = await ruf("ablage_ordnen", { schritte: [{ von: "Studium/a.pdf", nach: "Studium/_Archiv/a.pdf" }, { von: "b", nach: "c" }] });
ok(!ao.isError && /Erledigt: 1 geändert, 1 übersprungen/.test(ao.content[0].text) && ablageRuf.was === "claude-ordnen" && ablageRuf.probe === false && ablageRuf.token === "fb-id", "ablage_ordnen: verschieben über das Google-Skript");
const ap = await ruf("ablage_ordnen", { probe: true, schritte: [{ von: "a", nach: "b" }] });
ok(!ap.isError && /Probe \(nichts geändert\): 1 würden gehen/.test(ap.content[0].text), "ablage_ordnen: Probe");
const aw2 = await ruf("ablage_ordnen", { probe: true, schritte: [{ weg: "Studium/x.pdf" }] });
ok(!aw2.isError && ablageRuf.schritte[0].weg === "Studium/x.pdf" && /Papierkorb Studium\/x\.pdf/.test(aw2.content[0].text), "ablage_ordnen: weg = Papierkorb");
ok((await ruf("ablage_ordnen", { schritte: Array.from({ length: 5 }, () => ({ von: "a", nach: "b" })) })).isError, "ablage_ordnen: höchstens 4 Schritte");
const unbekannt = await (await mcp({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "rm_rf", arguments: {} } })).json();
ok(unbekannt.error && unbekannt.error.code === -32602, "Unbekanntes Werkzeug: Fehler");
ok((await anfrage("/mcp", { method: "GET" })).status === 405, "GET /mcp: 405");
const abgelaufen = await erstelleAnschluss({ env, holen, zentrale, material, projekt, firebase: FIREBASE, pruefeToken, jetzt: () => Date.now() + 31 * 86400000 }).bearbeite(new Request(O + "/mcp", { method: "POST", headers: { authorization: "Bearer " + t.access_token }, body: "{}" }));
ok(abgelaufen.status === 401, "Abgelaufener Ausweis: 401");
ENV.KI_NUTZER = "jemand@anders.de";
ok((await mcp({ jsonrpc: "2.0", id: 1, method: "tools/list" })).status === 401, "Fabian aus KI_NUTZER entfernt: Ausweis gilt nicht mehr");
ENV.KI_NUTZER = "fabian@test.de";
{ const vorher = protokollZeilen.length;
  await ruf("gedaechtnis_merken", { knoten: [{ n: "Pausenuhr", p: "kraftbuch" }] });
  await ruf("gedaechtnis_suchen", { suche: "Sideout Editor" });
  await ruf("gedaechtnis_suchen", { suche: "Kraftbuch und Klausurtrainer" });
  const p = protokollZeilen.slice(vorher).map((z) => Object.values(z.fields.e.mapValue.fields)[0].mapValue.fields).map((f) => f.p ? f.p.stringValue : "");
  ok(p.join(",") === "kraftbuch,volleyball,", "Protokoll: Projekt aus p der Knoten oder aus der Suche, bei zwei Namen keins (" + p.join(",") + ")"); }
ok(protokollZeilen.length >= 5 && protokollZeilen.every((z) => /updateMask\.fieldPaths=e\./.test(z.url)) && !JSON.stringify(protokollZeilen).includes("Antwort von Gemini"), "Protokoll: jede Werkzeug-Anfrage wird als Zeile aufgezeichnet, ohne Antworttext");
{ const k = await (await anfrage("/konsole")).text(); ok(k.includes("/konsole.css") && k.includes("/konsole-seite.js") && !k.includes("background:#2f6fde"), "Konsole: Design des Entwurfs und Seitenskript sind in der Hülle"); }
ok(modellAufrufe >= 3, "Modelle wurden über den Kern gefragt");
{ // Konsole: jeder Werkzeugname hat eine Bezeichnung in Alltagssprache
  const seite = readFileSync(new URL("../konsole/seite.js", import.meta.url), "utf8"), liste = (await (await mcp({ jsonrpc: "2.0", id: 31, method: "tools/list" })).json()).result.tools;
  const fehlt = liste.map((t) => t.name).filter((n) => !new RegExp("[\"|]" + n + ":").test(seite));
  ok(liste.length > 40 && !fehlt.length, "Konsole: Alltagsnamen für alle Werkzeuge" + (fehlt.length ? " (fehlt: " + fehlt.join(", ") + ")" : ""));
}
{ // Wochenrückblick (ab 18.12.2026)
  const J = Date.UTC(2026, 11, 18, 12), e = { a: { t: J - 1000, wer: "claude", w: "repo_lesen", p: "kraftbuch", ms: 900, ok: true }, b: { t: J - 2000, wer: "claude", w: "repo_lesen", p: "kraftbuch", ms: 1500, ok: false, q: "x.js" },
    c: { t: J - 3 * 86400000, wer: "gemini", w: "ki_frage", ms: 400, ok: true }, d: { t: J - 20 * 86400000, wer: "codex", w: "alt", ok: true }, kaputt: null };
  const b = A.intern.protokollBericht(e, 7, J);
  ok(/3 Aufrufe, 1 Fehler \(33 %\)/.test(b) && /claude 2, gemini 1/.test(b) && !/codex/.test(b) && /repo_lesen 2/.test(b) && /Letzte Fehler: 12-18 11:59 repo_lesen \(x\.js\)/.test(b) && /repo_lesen 1\.2 s \(2\)/.test(b), "Wochenrückblick: zählt je KI/Werkzeug, Fehlerquote, langsame und letzte Fehler, alte Zeilen fallen weg");
  ok(/Letzte Fehler: .*ki_frage: Zeitüberschreitung/.test(A.intern.protokollBericht({ a: { t: J - 1000, wer: "claude", w: "ki_frage", ok: false, ms: 5, f: "Zeitüberschreitung" } }, 7, J)), "Wochenrückblick: Grund eines Fehlers");
  ok(/Skills: vom Connector geladen: produkt-chef 1; per Werkzeug skill_holen: pdf 1/.test(A.intern.protokollBericht({ a: { t: J - 9, w: "skill_holen", q: "produkt-chef", ms: 0, n: 0, ok: true }, b: { t: J - 8, w: "skill_holen", q: "pdf", ms: 40, n: 900, ok: true } }, 7, J)), "Wochenrückblick: Skills vom Connector getrennt gezählt");
  ok(/^Keine Protokollzeilen/.test(A.intern.protokollBericht({}, 7, J)) && /^Keine Protokollzeilen/.test(A.intern.protokollBericht(undefined, 7, J)), "Wochenrückblick: leeres Protokoll");
  ok(/Meiste Antwortmenge \(etwa Tausend Tokens\): repo_lesen 10, ki_frage 2\n/.test(A.intern.protokollBericht({ a: { t: J - 9, w: "ki_frage", n: 8000 }, b: { t: J - 8, w: "repo_lesen", n: 30000 }, c: { t: J - 7, w: "repo_lesen", n: 10000 }, d: { t: J - 6, w: "klein", n: 100 } }, 7, J)), "Wochenrückblick: größte Antwortmengen je Werkzeug");
  const r = await (await mcp({ jsonrpc: "2.0", id: 20, method: "tools/call", params: { name: "wochenrueckblick", arguments: { tage: 3 } } })).json();
  ok(r.result && !r.result.isError || (r.result && /Protokoll|Firestore/.test(r.result.content[0].text)), "Wochenrückblick: Aufruf über den Connector antwortet");
}
{ // Gleichzeitiges Merken (22.12.2026): nichts geht verloren
  await ruf("gedaechtnis_merken", { knoten: [{ n: "Grundstock", typ: "fakt" }] });
  dazwischen = () => { firestore.fields.knoten.mapValue.fields["von-anderer-sitzung"] = { mapValue: { fields: { n: { stringValue: "Von anderer Sitzung" }, typ: { stringValue: "fakt" }, f: { arrayValue: {} } } } }; };
  const r = await ruf("gedaechtnis_merken", { knoten: [{ n: "Eigener Eintrag", typ: "fakt" }] });
  const k = firestore.fields.knoten.mapValue.fields;
  ok(!r.isError && konflikte === 1 && k["von-anderer-sitzung"] && k["eigener-eintrag"], "gedaechtnis_merken: bei Zusammenstoß neu gelesen, beide Einträge bleiben"); }
// Randfälle (17.12.2026): jedes Werkzeug mit leeren, falsch getypten und riesigen Argumenten: nie ein Absturz, immer eine geordnete Antwort
{ const liste = (await (await mcp({ jsonrpc: "2.0", id: 3, method: "tools/list" })).json()).result.tools; let schlecht = [];
  const Fälle = [{}, { suche: 5, text: {}, frage: [], anzahl: "abc", pfad: null }, { text: "x".repeat(200000), frage: "y".repeat(50000), suche: "z".repeat(50000), pfad: "../../etc/passwd", repo: "gibtesnicht" }, { suche: "'; DROP --", thema: "<script>alert(1)</script>", url: "javascript:alert(1)" }];
  for (const w of liste) for (const [i, fall] of Fälle.entries()) { try { const r = await ruf(w.name, fall); if (!r || !Array.isArray(r.content) || typeof r.content[0].text !== "string") schlecht.push(w.name + "#" + i + " ohne geordnete Antwort"); } catch (e) { schlecht.push(w.name + "#" + i + " " + e.message); } }
  ok(!schlecht.length, "Randfälle: " + schlecht.slice(0, 5).join("; ")); }
{ await ruf("gedaechtnis_merken", { knoten: [{ n: "Abgabe Probe 2099-01-01", typ: "termin" }, { n: "Punkt Probe", typ: "aufgabe" }] });
  const vor = (await ruf("tagesstart", { voll: true })).content[0].text;
  await ruf("gedaechtnis_merken", { knoten: [{ n: "Abgabe Probe 2099-01-01", f: ["Erledigt: hochgeladen"] }, { n: "Punkt Probe", f: ["erledigt am 25.12."] }] });
  const nach = (await ruf("tagesstart", { voll: true })).content[0].text;
  ok(/Abgabe Probe/.test(vor) && /Punkt Probe/.test(vor) && !/Abgabe Probe/.test(nach) && !/Punkt Probe/.test(nach), "Erledigte Termine und Punkte erinnern nicht mehr"); }
// Ganze Dateien hochladen: Einmal-Link von ablage_aendern, dann PUT (ab 26.12.2026)
{ const lager = new Map(), spe = { async lies(k) { return lager.get(k) || null; }, async schreib(k, v) { lager.set(k, v); } };
  let zeit = Date.parse("2026-12-26T12:00:00Z");
  const H = erstelleAnschluss({ env, holen, zentrale, material, projekt, firebase: FIREBASE, pruefeToken, speicher: spe, jetzt: () => zeit });
  const wz = (arg) => H.intern.werkzeug("ablage_aendern", arg, { rt: "rt-fabian", uid: "u-fabian" }).then((x) => ({ t: x }), (e) => ({ f: e.message }));
  const link = async (arg) => (/x-einmal: ([0-9a-f]{64})/.exec((await wz(arg)).t || "") || [])[1];
  const put = (schein, body) => H.bearbeite(new Request(O + "/api/hochladen", { method: "PUT", headers: schein ? { "x-einmal": schein } : {}, body }));
  const pdf = Buffer.from("%PDF-1.7 Testdatei");
  ok(/nicht\. Zum Anlegen/.test((await wz({ pfad: "Test/Probe.pdf", hochladen: true })).f) && /gibt es schon/.test((await wz({ pfad: "Leitfaden.md", hochladen: true, neu: true })).f) && /Dateiart/.test((await wz({ pfad: "Test/x.exe", hochladen: true, neu: true })).f), "hochladen: fehlende, vorhandene und fremde Dateiart");
  const neu = await link({ pfad: "Test/Probe.pdf", hochladen: true, neu: true });
  ok((await H.bearbeite(new Request(O + "/api/hochladen", { method: "PUT", headers: { "x-einmal": neu, "content-type": "application/x-www-form-urlencoded" }, body: pdf }))).status === 415, "Als Formular gesendet: abgelehnt, der Link bleibt gültig");
  ok(!!neu && ![...lager.keys(), ...lager.values()].some((x) => x.includes(neu)), "hochladen: Link ausgestellt, nur der Fingerabdruck gespeichert");
  ok((await put("0".repeat(64), pdf)).status === 401 && (await put("", pdf)).status === 401, "hochladen: ohne gültigen Link nichts");
  ok((await put(neu, Buffer.from("MZ kein PDF"))).status === 415, "hochladen: falscher Inhalt abgelehnt");
  ok((await put(neu, Buffer.concat([pdf, Buffer.alloc(4 * 1024 * 1024)]))).status === 413, "hochladen: höchstens 4 MB");
  const r = await put(neu, pdf), rj = await r.json();
  ok(r.status === 200 && /Angelegt/.test(rj.meldung) && ablageRuf.was === "claude-ersetzen" && ablageRuf.neu === true && ablageRuf.pfad === "Test/Probe.pdf" && Buffer.from(ablageRuf.daten, "base64").equals(pdf), "hochladen: neue Datei kommt unverändert beim Google-Skript an");
  ok((await put(neu, pdf)).status === 401, "hochladen: Link gilt nur einmal");
  const md = await link({ pfad: "Leitfaden.md", hochladen: true });
  ok((await put(md, "neu")).status === 200 && ablageRuf.stand === "2026-12-08T08:00:00Z" && !ablageRuf.neu, "hochladen: Ersetzen gibt den Stand mit");
  const alt = await link({ pfad: "Leitfaden.md", hochladen: true }); zeit += 601000;
  ok((await put(alt, "neu")).status === 401, "hochladen: nach 10 Minuten abgelaufen");
}
console.log(fehler ? `Claude-Anschluss: ${fehler} von ${n} Prüfungen fehlgeschlagen.` : `Claude-Anschluss: alle ${n} Prüfungen bestanden.`);
process.exit(fehler ? 1 : 0);
