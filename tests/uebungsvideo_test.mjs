// Prüft den Übungsvideo-Ablauf mit nachgebauten Antworten (kein Veo-Aufruf, kein Geld). Echte Bilder nur, wenn RepDB erreichbar ist.
import assert from "node:assert";
import { lauf, waehleModell, idOk, geheim, bilderBereiten } from "../netlify/functions/mcp/uebungsvideo.mjs";
import sharp from "sharp";

assert.ok(idOk("pec-deck") && !idOk("../x") && !idOk("A b") && !idOk(""));
assert.equal(waehleModell({ models: [{ name: "models/veo-3.0-generate-001", supportedGenerationMethods: ["predictLongRunning"] }, { name: "models/veo-3.1-fast-generate-preview", supportedGenerationMethods: ["predictLongRunning"] }, { name: "models/veo-3.1-generate-preview", supportedGenerationMethods: ["predictLongRunning"] }, { name: "models/veo-2", supportedGenerationMethods: ["x"] }] }), "veo-3.1-generate-preview");
assert.equal(waehleModell({ models: [] }), "");
const e = { GEMINI_VEO_KEY: "k", GITHUB_TOKEN: "g" }, env = (k) => e[k];
assert.equal(geheim(env), geheim(env)); assert.notEqual(geheim(env), geheim((k) => ({ GITHUB_TOKEN: "andere" })[k]));

// Bild als echtes webp erzeugen und durch die Anpassung schicken
const webp = await sharp({ create: { width: 400, height: 400, channels: 3, background: "#ddeeff" } }).webp().toBuffer();
const log = [];
const holen = async (u, o = {}) => {
  log.push([u, o.method || "GET"]);
  if (u.includes("raw.githubusercontent.com")) return { ok: true, status: 200, arrayBuffer: async () => webp };
  if (u.endsWith("/models?pageSize=200")) return { ok: true, status: 200, text: async () => JSON.stringify({ models: [{ name: "models/veo-3.1-generate-preview", supportedGenerationMethods: ["predictLongRunning"] }] }) };
  if (u.includes(":predictLongRunning")) { assert.ok(JSON.parse(o.body).instances[0].lastFrame); return { ok: true, status: 200, text: async () => JSON.stringify({ name: "models/x/operations/1" }) }; }
  if (u.endsWith("/models/x/operations/1")) return { ok: true, status: 200, text: async () => JSON.stringify({ done: true, response: { generateVideoResponse: { generatedSamples: [{ video: { uri: "https://v/1" } }] } } }) };
  if (u === "https://v/1") return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer };
  throw new Error("unerwartet " + u);
};
const st = []; const ab = [];
const stand = async (t, s) => st.push(s || t);
// Nur Bilder: kein Veo
await lauf({ id: "pec-deck", nurBilder: true, env, holen, status: stand });
assert.ok(!log.some(([u]) => u.includes("predictLongRunning") || u.includes("models?")), "nur_bilder ruft Veo nicht auf");
// Ganzer Lauf
await lauf({ id: "pec-deck", env, holen, status: stand, ablage: async (x) => ab.push(x), takt: 1 });
assert.equal(ab.length, 1); assert.equal(ab[0].id, "pec-deck"); assert.equal(ab[0].mp4.length, 3);
assert.equal(st.at(-1), "fertig");
// Fortsetzen: kein Start, kein Bild
log.length = 0; await lauf({ id: "pec-deck", op: "models/x/operations/1", env, holen, status: stand, ablage: async () => {}, takt: 1 });
assert.ok(!log.some(([u]) => u.includes("predictLongRunning") || u.includes("raw.github")), "fortsetzen kostet nichts");
// Ohne Schlüssel und mit falscher Kennung
await assert.rejects(lauf({ id: "pec-deck", env: () => undefined, holen }), /Schlüssel/);
await assert.rejects(lauf({ id: "../x", env, holen }), /Ungültig/);
// Ergebnisgröße der Anpassung
const b = await bilderBereiten("pec-deck", holen); const m = await sharp(b.start).metadata();
assert.equal(m.width, 1280); assert.equal(m.height, 720);
console.log("uebungsvideo: ok");
