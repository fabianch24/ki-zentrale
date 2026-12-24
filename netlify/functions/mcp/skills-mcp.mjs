// Eigene Skills direkt über den Connector (MCP-Revision 2026-07-28, Erweiterung io.modelcontextprotocol/skills): Claude sieht sie dann in
// jedem Chat und Projekt und lädt den passenden selbst, ohne dass eine Regel darauf hinweisen muss. Spec: claude.com/docs/connectors/building/skills
// Die Dateien kommen aus .claude/skills/ (bauen.py erzeugt kern/skills.mjs). Ältere Clients (initialize) merken von all dem nichts.
import SKILLS from "../../../kern/skills.mjs";

export const NEU = "2026-07-28";
export const ERWEITERUNG = "io.modelcontextprotocol/skills";
const META = "io.modelcontextprotocol/protocolVersion";
export const istNeu = (m) => !!m && typeof m === "object" && !Array.isArray(m) && (m.method === "server/discover" || !!(m.params && m.params._meta && m.params._meta[META] !== undefined));

const eintrag = (s) => ({ uri: s.uri, frontmatter: s.frontmatter, resources: s.dateien.map(({ uri, digest, size }) => ({ uri, digest, size })) });
const DATEIEN = new Map(SKILLS.flatMap((s) => s.dateien.map((d) => [d.uri, d])));
const HALTBAR = { ttlMs: 3600000, cacheScope: "private" };

// Antwort auf eine Anfrage im neuen Format: { status, json } (ohne json = 202). alt(m) beantwortet Werkzeuge und Vorlagen wie bisher.
export async function neueAnfrage(m, { kopf, alt, anweisung, server, geladen }) {
  const id = m.id ?? null;
  const fehler = (status, code, message, data) => ({ status, json: { jsonrpc: "2.0", id, error: { code, message, ...(data ? { data } : {}) } } });
  if (m.jsonrpc !== "2.0" || typeof m.method !== "string") return fehler(400, -32600, "Ungültige Anfrage");
  const meta = (m.params && m.params._meta) || {}, version = meta[META];
  if (version !== NEU) return fehler(400, -32022, "Nicht unterstützte Protokollversion: " + version, { supported: [NEU], requested: String(version ?? "") });
  if (kopf && kopf !== version) return fehler(400, -32020, "Kopfzeile MCP-Protocol-Version passt nicht zur Anfrage");
  if (m.id === undefined) return { status: 202 };
  const ok = (result, extra) => ({ status: 200, json: { jsonrpc: "2.0", id, result: { ...result, resultType: "complete", ...extra, _meta: { ...result._meta, "io.modelcontextprotocol/serverInfo": server } } } });
  const uri = m.params && m.params.uri;
  switch (m.method) {
    case "server/discover": return ok({ supportedVersions: [NEU], capabilities: { tools: {}, prompts: {}, resources: {}, extensions: { [ERWEITERUNG]: {} } }, instructions: anweisung }, HALTBAR);
    case "skills/list": return ok({ skills: SKILLS.map(eintrag) }, HALTBAR);
    case "skills/get": {
      const s = SKILLS.find((x) => x.uri === uri);
      if (!s) return fehler(200, -32602, "Kein Skill unter " + String(uri));
      await geladen(s.frontmatter.name);
      return ok({ skill: eintrag(s) }, HALTBAR);
    }
    case "resources/list": return ok({ resources: [] }, HALTBAR);
    case "resources/templates/list": return ok({ resourceTemplates: [] }, HALTBAR);
    case "resources/read": {
      const d = DATEIEN.get(uri);
      if (!d) return fehler(200, -32602, "Keine Datei unter " + String(uri));
      return ok({ contents: [{ uri: d.uri, mimeType: d.mimeType, text: d.text }] }, HALTBAR);
    }
    case "tools/list": case "tools/call": case "prompts/list": case "prompts/get": {
      const aus = await alt(m);
      if (aus.error) return { status: 200, json: aus };
      return ok(aus.result, m.method.endsWith("/list") ? HALTBAR : undefined);
    }
    default: return fehler(404, -32601, "Methode unbekannt");
  }
}
