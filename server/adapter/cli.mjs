// Adapter für KIs mit Kommandozeile (offizielle Programme, angemeldet mit Fabians Abo, kein API-Schlüssel):
// Claude Code (`claude -p`), Codex (`codex exec`), Antigravity/Gemini (`agy` bzw. `gemini`, siehe konfig). Der Auftrag kommt über die Standardeingabe,
// die Antwort aus Standardausgabe, JSON-Feld oder Datei. Erkennt Limit- und Anmeldefehler an Text und Ausgang.
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const STANDARD = {
  claude: { befehl: "claude", args: ["-p", "--output-format", "json", "--tools", "", "--no-session-persistence"], antwort: "json:result", entferne_env: ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN"] },
  codex: { befehl: "codex", args: ["exec", "--skip-git-repo-check", "--sandbox", "read-only", "--ephemeral", "--color", "never", "-o", "{datei}", "-"], antwort: "datei", entferne_env: ["OPENAI_API_KEY"] },
  gemini: { befehl: "agy", args: ["-p"], antwort: "stdout", entferne_env: ["GEMINI_API_KEY", "GOOGLE_API_KEY"], hinweis: "Gemini CLI ist für Abos seit 18.6.2026 abgeschaltet; Antigravity (agy) vor Gebrauch mit pruefen.mjs testen" },
};
const LIMIT = /(usage limit|rate limit|limit reached|quota|too many requests|429|weekly limit|5-hour limit|try again (in|at|after))/i;
const LOGIN = /(not logged in|please (log ?in|sign ?in)|login (required|expired)|invalid (api key|credentials)|authentication|unauthori[sz]ed|401|expired.*(login|token)|run .*\/login|codex login)/i;

export function klassifiziere(text) { return LOGIN.test(text) ? "login" : LIMIT.test(text) ? "limit" : "normal"; }

export async function laufe(konf, prompt, { timeoutMs = 600000, cwd = null, env = process.env } = {}) {
  const dir = cwd || await mkdtemp(join(tmpdir(), "verbund-")), datei = join(dir, "antwort.txt");
  const e = { ...env }; for (const k of konf.entferne_env || []) delete e[k]; // niemals ein API-Schlüssel: nur die Abo-Anmeldung der Programme zählt
  const args = (konf.args || []).map((a) => a.replace("{datei}", datei));
  try {
    const { code, aus, err, zeit } = await new Promise((ok) => {
      const p = spawn(konf.befehl, args, { cwd: dir, env: e, stdio: ["pipe", "pipe", "pipe"] });
      let aus = "", err = "", zeit = false; const t = setTimeout(() => { zeit = true; p.kill("SIGKILL"); }, timeoutMs);
      p.stdout.on("data", (d) => { if (aus.length < 2e6) aus += d; }); p.stderr.on("data", (d) => { if (err.length < 2e5) err += d; });
      p.on("error", (x) => { clearTimeout(t); ok({ code: -1, aus, err: "Programm nicht startbar: " + x.message, zeit }); });
      p.on("close", (c) => { clearTimeout(t); ok({ code: c, aus, err, zeit }); });
      p.stdin.on("error", () => {}); p.stdin.end(prompt);
    });
    let text = "";
    if (konf.antwort === "datei") text = await readFile(datei, "utf8").catch(() => "");
    else if (konf.antwort && konf.antwort.startsWith("json:")) { try { const j = JSON.parse(aus); text = String(j[konf.antwort.slice(5)] || ""); if (j.is_error) return Promise.reject(Object.assign(new Error(text || "Fehler"), { art: klassifiziere(text) })); } catch (x) { text = ""; } }
    else text = aus;
    text = text.trim();
    if (zeit) throw Object.assign(new Error("Zeitüberschreitung nach " + Math.round(timeoutMs / 1000) + " s"), { art: "normal" });
    if (code !== 0 || !text) { const m = (err + "\n" + aus).trim().slice(-600) || "Ausgang " + code; throw Object.assign(new Error(m), { art: klassifiziere(m) }); }
    return { text };
  } finally { if (!cwd) await rm(dir, { recursive: true, force: true }).catch(() => {}); }
}
