// Rauchtest gegen den veröffentlichten Connector (ab 13.12.2026): ruft jedes lesende Werkzeug einmal echt auf und meldet Fehler,
// Antwortlänge und Dauer. Schreibende Werkzeuge (repo_aendern, ablage_aendern, gedaechtnis_merken/pflegen/weg, github_starten,
// auftrag_melden, nutzung_melden) werden nur auf Vorhandensein geprüft, nicht aufgerufen. ki_frage/ki_rat laufen mit einer Mini-Aufgabe.
// Aufruf: KI_URL=https://fabians-ki-zentrale.netlify.app KI_TOKEN=<Access-Token> node tests/rauchtest.mjs
// Das Token (Bearer) kommt aus dem OAuth-Ablauf des Connectors (Claude speichert es; für den Test z. B. aus den Entwicklerwerkzeugen
// des Browsers bei der Anmeldung oder aus einem Codex-/Claude-Verbindungsprotokoll). Ohne KI_TOKEN beendet sich das Skript mit Hinweis.
const URL_ = (process.env.KI_URL || "https://fabians-ki-zentrale.netlify.app").replace(/\/$/, ""), TOKEN = process.env.KI_TOKEN;
if (!TOKEN) { console.log("KI_TOKEN fehlt (siehe Kopfkommentar). Nichts getestet."); process.exit(2); }
let nr = 0;
const rpc = async (method, params) => {
  const r = await fetch(URL_ + "/mcp", { method: "POST", headers: { authorization: "Bearer " + TOKEN, "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: ++nr, method, params }) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return (await r.json()).result;
};
const LESEND = {
  ki_modelle: {}, ki_frage: { aufgabe: "Antworte nur mit dem Wort: ok", max_tokens: 100 }, ki_rat: { aufgabe: "Antworte nur mit dem Wort: ok", anzahl: 2, max_tokens: 100 },
  unterlagen_suchen: { suche: "Morphem", anzahl: 2 }, projekt_suchen: { suche: "UEBERGABE Regeln", anzahl: 2 }, gedaechtnis_suchen: { suche: "Fabian", anzahl: 3 },
  meldungen_lesen: {}, github_laeufe: { anzahl: 2 }, repo_stand: {}, repo_lesen: { pfad: "UEBERGABE.md", von: 1, bis: 5, repo: "ki-zentrale" },
  repo_suchen: { suche: "Regeln", repo: "ki-zentrale", anzahl: 3 }, lagebericht: {}, kontext: { frage: "Abgabe-Hinweise", anzahl: 2 }, ablage_liste: {},
  auftraege_lesen: {}, tagesstart: {} };
const SCHREIBEND = ["repo_aendern", "ablage_aendern", "gedaechtnis_merken", "gedaechtnis_pflegen", "gedaechtnis_weg", "github_starten", "auftrag_melden", "nutzung_melden", "github_lauf", "unterlagen_lesen", "ablage_lesen", "video_ansehen"];
let fehler = 0, summe = 0;
const ok = (c, t) => { if (!c) fehler++; console.log((c ? "ok     " : "FEHLER ") + t); };
try {
  const ini = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "rauchtest", version: "1" } });
  ok(ini && ini.serverInfo && ini.serverInfo.name === "ki-zentrale", "initialize");
  const liste = (await rpc("tools/list", {})).tools || [], namen = new Set(liste.map((w) => w.name));
  ok(liste.length >= 28, "tools/list: " + liste.length + " Werkzeuge, ca. " + Math.round(JSON.stringify(liste).length / 3.2) + " Tokens");
  for (const n of Object.keys(LESEND).concat(SCHREIBEND)) ok(namen.has(n), "vorhanden: " + n);
  for (const [n, arg] of Object.entries(LESEND)) {
    if (!namen.has(n)) continue;
    const t0 = Date.now();
    try { const r = await rpc("tools/call", { name: n, arguments: arg }), text = (r.content && r.content[0] && r.content[0].text) || ""; summe += text.length; ok(!r.isError && text.length > 0, n + " · " + text.length + " Zeichen · " + (Date.now() - t0) + " ms" + (r.isError ? " · " + text.slice(0, 120) : "")); }
    catch (e) { ok(false, n + " · " + e.message); }
  }
  // Auslagern (frage) und Gegenprobe prüfen
  const a = await rpc("tools/call", { name: "repo_lesen", arguments: { repo: "ki-zentrale", pfad: "UEBERGABE.md", frage: "Wie heißt die Netlify-Seite?" } });
  ok(!a.isError && /Ausgelagert|Zeilen/.test(a.content[0].text), "repo_lesen mit frage");
  const g = await rpc("tools/call", { name: "ki_frage", arguments: { aufgabe: "Was ist 2+2? Nur die Zahl.", pruefen: true, max_tokens: 100 } });
  ok(!g.isError && /Gegenprobe/.test(g.content[0].text), "ki_frage mit pruefen");
} catch (e) { ok(false, "Abbruch: " + e.message); }
console.log(fehler ? "Rauchtest: " + fehler + " Fehler" : "Rauchtest: alles in Ordnung (" + summe + " Zeichen Antworten gesamt)");
process.exit(fehler ? 1 : 0);
