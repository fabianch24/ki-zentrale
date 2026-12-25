// Skills über den Connector: neues Protokoll 2026-07-28 (server/discover, skills/list, skills/get, resources/read), alte Clients unverändert.
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { erstelleAnschluss } from "../netlify/functions/mcp/anschluss.mjs";
let fehler = 0, n = 0;
const ok = (b, t) => { n++; if (!b) { fehler++; console.log("FEHLER " + t); } };
const env = (k) => ({ KI_NUTZER: "fabian@test.de", KI_ANSCHLUSS_GEHEIM: "test-geheim-nur-fuer-den-test" })[k];
const protokoll = [];
const holen = async (url, opt = {}) => {
  if (String(url).includes("securetoken.googleapis.com")) return new Response(JSON.stringify({ id_token: "fb" }));
  if (opt.method === "PATCH") protokoll.push(JSON.parse(opt.body));
  return new Response("{}");
};
const A = erstelleAnschluss({ env, holen, zentrale: { intern: { zugang: () => "besitzer" } }, material: [], projekt: [], firebase: { projectId: "p", apiKey: "k" } });
const token = await A.intern.verpacke({ t: "a", exp: Math.floor(Date.now() / 1000) + 3600, uid: "u1", email: "fabian@test.de", rt: "rt" });
const ruf = async (body, kopf = {}, tok = token) => { const r = await A.bearbeite(new Request("https://t.example/mcp", { method: "POST", headers: { authorization: "Bearer " + tok, ...kopf }, body: JSON.stringify(body) })); const t = await r.text(); return { s: r.status, j: t ? JSON.parse(t) : null }; };
const meta = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} };
const neu = (method, params = {}) => ruf({ jsonrpc: "2.0", id: 1, method, params: { ...params, _meta: meta } }, { "mcp-protocol-version": "2026-07-28" });

let r = await neu("server/discover");
ok(r.s === 200 && r.j.result.supportedVersions[0] === "2026-07-28" && r.j.result.capabilities.extensions["io.modelcontextprotocol/skills"] && r.j.result.resultType === "complete" && r.j.result.instructions.includes("KI-Zentrale"), "server/discover");
r = await neu("skills/list");
const liste = r.j.result.skills;
ok(liste.length >= 4 && liste.every((s) => s.uri === "skill://" + s.frontmatter.name + "/SKILL.md" && s.frontmatter.description) && r.j.result.ttlMs > 0, "skills/list");
for (const s of liste) {
  const g = await neu("skills/get", { uri: s.uri });
  ok(JSON.stringify(g.j.result.skill) === JSON.stringify(s), "skills/get " + s.uri);
  for (const d of s.resources) {
    const x = (await neu("resources/read", { uri: d.uri })).j.result.contents[0];
    const roh = Buffer.from(x.text);
    ok(x.uri === d.uri && roh.length === d.size && d.digest === "sha256:" + crypto.createHash("sha256").update(roh).digest("hex") && roh.equals(readFileSync(new URL("../.claude/skills/" + d.uri.slice(8), import.meta.url))), "Datei bytegenau " + d.uri);
  }
}
ok(protokoll.length === liste.length, "Skill-Ladungen stehen im Protokoll");
ok((await neu("resources/read", { uri: "skill://../../package.json" })).j.error.code === -32602, "fremde Datei abgelehnt");
ok((await neu("skills/get", { uri: "skill://gibtsnicht/SKILL.md" })).j.error.code === -32602, "unbekannter Skill");
r = await neu("tools/list");
ok(r.j.result.tools.length >= 40 && r.j.result.resultType === "complete", "tools/list neu");
ok((await neu("ping")).s === 404, "ping gibt es im neuen Protokoll nicht");
r = await ruf({ jsonrpc: "2.0", id: 1, method: "server/discover", params: { _meta: { "io.modelcontextprotocol/protocolVersion": "2030-01-01" } } });
ok(r.s === 400 && r.j.error.code === -32022 && r.j.error.data.supported[0] === "2026-07-28", "fremde Version");
ok((await ruf({ jsonrpc: "2.0", method: "notifications/cancelled", params: { _meta: meta } })).s === 202, "Benachrichtigung");
ok((await ruf({ jsonrpc: "2.0", id: 1, method: "server/discover", params: { _meta: meta } }, {}, "falsch")).s === 401, "ohne Anmeldung nichts");
r = await ruf({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
ok(r.j.result.protocolVersion === "2025-06-18" && !r.j.result.capabilities.resources && !r.j.result.resultType, "initialize unverändert");
r = await ruf({ jsonrpc: "2.0", id: 1, method: "tools/list" });
ok(r.j.result.tools.length >= 40 && !r.j.result.resultType, "tools/list alt unverändert");
{ const i = (await ruf({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} })).j.result.instructions;
  ok(liste.every((s) => i.includes(s.frontmatter.name + " = ")) && i.length < 2048, "Anweisung nennt jeden eigenen Skill und bleibt unter 2048 Zeichen (" + i.length + ")"); }
console.log(fehler ? fehler + " von " + n + " Prüfungen fehlgeschlagen" : "Skills über MCP: alle " + n + " Prüfungen bestanden.");
process.exit(fehler ? 1 : 0);
