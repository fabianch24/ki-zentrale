// Selbsttest auf dem Server: fragt jede eingerichtete KI einmal „Antworte nur mit OK“ und zeigt, ob Anmeldung und Programm funktionieren.
// Aufruf: node server/pruefen.mjs   (kein API-Schlüssel: die Programme müssen mit dem Abo angemeldet sein)
import { readFile } from "node:fs/promises"; import { fileURLToPath } from "node:url"; import { dirname, join } from "node:path";
import { laufe, STANDARD } from "./adapter/cli.mjs";
const hier = dirname(fileURLToPath(import.meta.url)), k = JSON.parse(await readFile(process.env.VERBUND_KONFIG || join(hier, "konfig.json"), "utf8").catch(() => "{}"));
for (const ki of k.kis || ["claude", "codex"]) {
  const konf = { ...STANDARD[ki], ...((k.cli || {})[ki] || {}) }, t0 = Date.now();
  try { const { text } = await laufe(konf, "Antworte nur mit dem Wort OK.", { timeoutMs: 120000 }); console.log(`${ki}: ${/ok/i.test(text) ? "FUNKTIONIERT" : "antwortet, aber unerwartet: " + text.slice(0, 80)} (${Math.round((Date.now() - t0) / 1000)} s)`); }
  catch (e) { console.log(`${ki}: FEHLER (${e.art || "?"}): ${String(e.message).slice(0, 200)}`); if (e.art === "login") console.log(ki === "claude" ? "  -> claude auth login (oder claude setup-token)" : ki === "codex" ? "  -> codex login --device-auth" : "  -> Anmeldung des Programms wiederholen"); }
}
