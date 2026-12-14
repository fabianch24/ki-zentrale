// Hintergrundfunktion (Netlify, bis 15 Minuten; der Name endet auf -background): erzeugt ein Übungsvideo mit Veo. Gestartet nur vom Werkzeug „uebungsvideo“
// (gemeinsames Geheimnis im Kopf x-geheim). Die Logik steht in ../mcp/uebungsvideo.mjs. Der Stand liegt im Speicher (Blobs „ki-zentrale“, Schlüssel uebungsvideo-<id>).
import { lauf, geheim, idOk } from "../mcp/uebungsvideo.mjs";

const env = (k) => (globalThis.Netlify && globalThis.Netlify.env ? globalThis.Netlify.env.get(k) : undefined) ?? process.env[k];
const speichern = async (id, o) => { try { const { getStore } = await import("@netlify/blobs"); await getStore("ki-zentrale").set("uebungsvideo-" + id, JSON.stringify({ t: Date.now(), ...o })); } catch (e) { console.log("Speicher: " + String((e && e.message) || e).slice(0, 100)); } };

export default async (req) => {
  if (req.method !== "POST" || req.headers.get("x-geheim") !== geheim(env)) return new Response("nein", { status: 403 });
  let b = {}; try { b = await req.json(); } catch (e) { /* leer */ }
  if (!idOk(b.id)) return new Response("id", { status: 400 });
  const status = (text, stand = "laeuft", op = b.op || "") => speichern(b.id, { stand, text, op });
  try { await lauf({ id: b.id, modell: b.modell || "auto", nurBilder: !!b.nurBilder, op: b.op || "", env, status }); }
  catch (e) { const f = String((e && e.message) || e).slice(0, 400); console.log(JSON.stringify({ uebungsvideo: "Fehler", f })); await status("FEHLER: " + f, "fehler"); }
  return new Response("ok");
};
