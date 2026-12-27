// Netlify-Funktion „mcp“: der Claude-Anschluss der KI-Zentrale (MCP-Server mit OAuth). Logik in anschluss.mjs, Instanz in instanz.mjs. Adresse für Claude: <Website>/mcp
import { anschluss } from "./instanz.mjs";
export { FIREBASE } from "./instanz.mjs";

export default (req) => anschluss.bearbeite(req);
export const config = { path: ["/mcp", "/mcp/klein", "/.well-known/oauth-protected-resource/mcp/klein", "/.well-known/oauth-authorization-server/mcp/klein", "/konsole", "/api/faehigkeiten", "/api/repodatei", "/api/kurs", "/api/drive", "/api/hochladen", "/api/sofort", "/api/gespraech", "/api/selbsttest", "/api/sicherung", "/konsole/hilfe", "/google-skripte", "/google-skripte/zurueck", "/api/google-skripte", "/firebase-zugang", "/firebase-zugang.sh", "/f", "/api/firebase-zugang", "/api/video/start", "/api/video/chunk", "/oauth/register", "/oauth/authorize", "/oauth/token", "/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp",
  "/.well-known/oauth-authorization-server", "/.well-known/oauth-authorization-server/mcp", "/.well-known/openid-configuration"] };
