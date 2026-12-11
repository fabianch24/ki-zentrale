// Netlify-Funktion „mcp“: der Claude-Anschluss der KI-Zentrale (MCP-Server mit OAuth). Die Logik steht in anschluss.mjs,
// die Modelle, Unterlagen und Regeln kommen aus dem Kern der KI-Zentrale (../ki). Adresse für Claude: <Website>/mcp
import material from "../../../kern/material.mjs";
import projekt from "../../../kern/projekt.mjs";
import plugins from "../../../kern/plugins/index.mjs";
import { erstelle } from "../../../kern/kern.mjs";
import { erstelleAnschluss } from "./anschluss.mjs";

// Öffentliche Firebase-Kennung der Website (dieselbe wie in src/cloud.json; tests/anschluss_test.mjs prüft das).
export const FIREBASE = {"apiKey": "AIzaSyA2RDFBhYB7TRuGvPVbT-yW67BZLd4Prj8", "authDomain": "prufungstrainer.firebaseapp.com", "projectId": "prufungstrainer", "storageBucket": "prufungstrainer.firebasestorage.app", "messagingSenderId": "464367447614", "appId": "1:464367447614:web:25a9c87901c0015eaaeb6f"};
const env = (k) => (globalThis.Netlify && globalThis.Netlify.env ? globalThis.Netlify.env.get(k) : undefined) ?? process.env[k];
const holen = (...a) => fetch(...a);
const anschluss = erstelleAnschluss({ env, holen, zentrale: erstelle({ env, fetch: holen, material, projekt, plugins }), material, projekt, firebase: FIREBASE });

export default (req) => anschluss.bearbeite(req);
export const config = { path: ["/mcp", "/konsole", "/oauth/register", "/oauth/authorize", "/oauth/token", "/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp",
  "/.well-known/oauth-authorization-server", "/.well-known/oauth-authorization-server/mcp", "/.well-known/openid-configuration"] };
