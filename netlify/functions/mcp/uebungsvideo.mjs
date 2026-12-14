// Übungsvideo mit Veo (ab 14.12.2026, umgezogen aus dem Kraftbuch-Ablauf .github/workflows/uebungsvideo.yml).
// Aus Start- und Endbild einer Übung (RepDB-Bilder) macht Veo (Gemini-Schnittstelle) ein 8-Sekunden-Video und legt es im Repo kraftbuch unter werkzeug/rohvideo/<id>.mp4 ab.
// Ein Veo-Aufruf KOSTET GELD und braucht einen bezahlten Schlüssel (Netlify-Variable GEMINI_VEO_KEY; der kostenlose GEMINI_API_KEY kann kein Veo).
// Läuft als Netlify-Hintergrundfunktion (bis 15 Minuten, Netlify-Zeitlimit); der Stand steht im privaten Speicher (Blobs, Schlüssel uebungsvideo-<id>).
import { createHash } from "node:crypto";

export const BILDER = "https://raw.githubusercontent.com/RepDB/exercise-dataset/f12da458a90f353a86c953f204304d5a8bd98275/images/flat";
export const ZIEL_REPO = "fabianch24/kraftbuch";
export const PROMPT = "Flat vector illustration exactly as in the images, same style and colors. The man performs one smooth, slow repetition of the exercise, moving continuously from the first image to the last image. Static camera, no zoom, no cuts, no text, no logos, no watermark, plain background unchanged.";
export const idOk = (id) => typeof id === "string" && /^[a-z0-9][a-z0-9-]{1,60}$/.test(id);
const API = "https://generativelanguage.googleapis.com/v1beta";
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// Gemeinsames Geheimnis zwischen Werkzeug und Hintergrundfunktion (nur die Zentrale selbst darf starten)
export const geheim = (env) => createHash("sha256").update("uebungsvideo-v1|" + (env("KI_ANSCHLUSS_GEHEIM") || ["GEMINI_API_KEY", "GROQ_API_KEY", "GITHUB_TOKEN"].map((k) => env(k)).filter(Boolean).join("|"))).digest("hex");
export const veoKey = (env) => env("GEMINI_VEO_KEY") || env("GEMINI_API_KEY");

// Bild auf 16:9 setzen: Hintergrundfarbe aus der Ecke, Bild 720x720 mittig, 1280x720 (wie im alten Ablauf mit ImageMagick). Braucht sharp; fehlt es, kommt eine klare Meldung (kein Veo-Aufruf).
export async function auf16zu9(webp) {
  let sharp; try { const name = "sharp"; sharp = (await import(name)).default; } catch (e) { throw new Error("Bildanpassung nicht verfügbar (sharp fehlt in der Funktion): " + String((e && e.message) || e).slice(0, 100)); }
  const { data } = await sharp(webp).extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  const bg = { r: data[0], g: data[1], b: data[2], alpha: 1 };
  const mitte = await sharp(webp).resize(720, 720, { fit: "inside", background: bg }).flatten({ background: bg }).toBuffer();
  return sharp({ create: { width: 1280, height: 720, channels: 3, background: bg } }).composite([{ input: mitte, gravity: "center" }]).png().toBuffer();
}

export async function bilderBereiten(id, holen) {
  const aus = {};
  for (const n of ["start", "peak"]) {
    const r = await holen(BILDER + "/" + id + "-" + n + ".webp", { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error("Bild " + id + "-" + n + " nicht gefunden (HTTP " + r.status + "). Kennung aus dem RepDB-Datensatz prüfen.");
    aus[n] = await auf16zu9(Buffer.from(await r.arrayBuffer()));
  }
  return aus;
}

// Neuestes passendes Veo-3-Modell (wie im alten Ablauf: 3.1, nicht fast, nicht preview bevorzugt)
export function waehleModell(liste) {
  const namen = (liste.models || []).filter((m) => /veo-3/.test(m.name) && (m.supportedGenerationMethods || []).includes("predictLongRunning")).map((m) => m.name.replace("models/", ""));
  const t = (re) => namen.filter((n) => re(n));
  return [...t((n) => /3\.1/.test(n) && !/fast/.test(n) && !/preview/.test(n)), ...t((n) => /3\.1/.test(n) && !/fast/.test(n)), ...t((n) => /3\.1/.test(n)), ...namen][0] || "";
}

async function json(r, was) { const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { /* kein JSON */ } if (!r.ok) throw new Error(was + ": HTTP " + r.status + " " + t.slice(0, 300)); return j; }

// Video in das Repo kraftbuch legen (Contents-Schnittstelle); legt eine vorhandene Datei neu an
export async function ablegen({ id, mp4, env, holen }) {
  const tok = env("GITHUB_TOKEN"); if (!tok) throw new Error("GITHUB_TOKEN fehlt");
  const url = "https://api.github.com/repos/" + ZIEL_REPO + "/contents/werkzeug/rohvideo/" + id + ".mp4";
  const kopf = { authorization: "Bearer " + tok, accept: "application/vnd.github+json", "user-agent": "ki-zentrale-uebungsvideo", "content-type": "application/json" };
  const alt = await holen(url + "?ref=main", { headers: kopf, signal: AbortSignal.timeout(20000) });
  const sha = alt.ok ? (await alt.json()).sha : undefined;
  const r = await holen(url, { method: "PUT", headers: kopf, body: JSON.stringify({ message: "Übungsvideo roh: " + id, content: Buffer.from(mp4).toString("base64"), branch: "main", ...(sha ? { sha } : {}) }), signal: AbortSignal.timeout(60000) });
  await json(r, "Ablegen in " + ZIEL_REPO);
}

// Der ganze Ablauf. opts: { id, modell, nurBilder, op } (op = schon laufender Veo-Vorgang: nur abholen, kostet nichts)
export async function lauf({ id, modell = "auto", nurBilder = false, op = "", env, holen = fetch, status = async () => {}, ablage = ablegen, takt = 15000, versuche = 52 }) {
  if (!idOk(id)) throw new Error("Ungültige Kennung.");
  const key = veoKey(env); if (!key) throw new Error("Schlüssel fehlt (GEMINI_VEO_KEY)");
  const kopf = { "x-goog-api-key": key };
  if (!op) {
    await status("Bilder holen und auf 16:9 setzen");
    const bilder = await bilderBereiten(id, holen);
    if (nurBilder) { await status("fertig: Bildanpassung funktioniert (start " + bilder.start.length + " Byte, ende " + bilder.peak.length + " Byte), Veo nicht aufgerufen", "fertig"); return { bilder }; }
    const liste = await json(await holen(API + "/models?pageSize=200", { headers: kopf, signal: AbortSignal.timeout(20000) }), "Modellliste");
    const m = modell === "auto" ? waehleModell(liste) : modell;
    if (!m) throw new Error("kein Veo-3-Modell in der Liste (Schlüssel ohne Veo-Zugang?)");
    await status("Veo startet mit " + m);
    const body = { instances: [{ prompt: PROMPT, image: { bytesBase64Encoded: bilder.start.toString("base64"), mimeType: "image/png" }, lastFrame: { bytesBase64Encoded: bilder.peak.toString("base64"), mimeType: "image/png" } }],
      parameters: { aspectRatio: "16:9", durationSeconds: 8, resolution: "720p", personGeneration: "allow_adult" } };
    const s = await json(await holen(API + "/models/" + m + ":predictLongRunning", { method: "POST", headers: { ...kopf, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) }), "Veo-Start");
    op = s && s.name; if (!op) throw new Error("kein Vorgang gestartet");
    await status("Veo läuft, Vorgang " + op, "laeuft", op);
  }
  let erg = null;
  for (let i = 0; i < versuche; i++) {
    const o = await json(await holen(API + "/" + op, { headers: kopf, signal: AbortSignal.timeout(30000) }), "Veo-Abfrage");
    if (o && o.done) { erg = o; break; }
    await warte(takt);
  }
  if (!erg) throw new Error("Veo noch nicht fertig; später mit fortsetzen: true abholen (kostet nichts)");
  if (erg.error) throw new Error("Veo meldet: " + JSON.stringify(erg.error).slice(0, 300));
  const uri = erg.response && erg.response.generateVideoResponse && erg.response.generateVideoResponse.generatedSamples && erg.response.generateVideoResponse.generatedSamples[0] && erg.response.generateVideoResponse.generatedSamples[0].video && erg.response.generateVideoResponse.generatedSamples[0].video.uri;
  if (!uri) throw new Error("kein Video im Ergebnis: " + JSON.stringify(erg.response || {}).slice(0, 300));
  const v = await holen(uri, { headers: kopf, redirect: "follow", signal: AbortSignal.timeout(120000) });
  if (!v.ok) throw new Error("Video holen: HTTP " + v.status);
  const mp4 = Buffer.from(await v.arrayBuffer());
  await ablage({ id, mp4, env, holen });
  await status("fertig: werkzeug/rohvideo/" + id + ".mp4 im Repo kraftbuch (" + Math.round(mp4.length / 1024) + " KB)", "fertig", op);
  return { bytes: mp4.length };
}
