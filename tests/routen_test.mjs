// Jede Adresse, die der Server beantwortet, muss auch an die Netlify-Funktion angeschlossen sein (config.path in mcp.mjs).
// Anlass 22.12.2026: /api/repodatei stand im Code, aber nicht in der Liste; Speichern in der Konsole ging live nie.
import assert from "node:assert/strict";
import fs from "node:fs";
import { config } from "../netlify/functions/mcp/mcp.mjs";
const code = fs.readFileSync(new URL("../netlify/functions/mcp/anschluss.mjs", import.meta.url), "utf8");
const pfade = [...new Set([...code.matchAll(/\bpfad === "(\/[^"]*)"/g)].map((m) => m[1]))];
assert.ok(pfade.length > 15, "Adressen im Code gefunden");
const fehlt = pfade.filter((p) => !config.path.includes(p));
assert.deepEqual(fehlt, [], "nicht angeschlossen: " + fehlt.join(", "));
console.log("routen_test: " + pfade.length + " Adressen angeschlossen");
