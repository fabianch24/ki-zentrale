// Geplante Funktion (alle 30 Minuten, UTC; ab 14.12.2026): Wächter für das automatische Abholen der Aufgabenblätter und Folien.
// Der GitHub-Ablauf „Neue Vorlesungen“ (Repo klausurtrainer) holt OLAT-Dateien und prüft Moodle. GitHub-Zeitpläne verspäten sich oder fallen
// aus. Läuft der Ablauf länger als WARTEN_MIN Minuten nicht (und läuft gerade keiner), startet diese Funktion einen kurzen Lauf (schnell=true).
// Ab 25.12.2026: Rund um die Vorlesungen, deren Folien nur aus OLAT kommen (Sprachwissenschaft, Arithmetik), reichen FRISCH_MIN Minuten,
// damit die Folien zum Mitschreiben da sind (Fabian, 22.12.). Zeiten wie STUNDENPLAN_START in klausurtrainer/werkzeug/abruf/Code.gs.
// Kostet nichts (Repos öffentlich, Actions kostenlos). Läuft nur auf der veröffentlichten Version. Schlüssel GITHUB_TOKEN braucht „Actions: Read and write“.
// Aus schalten: Netlify-Variable ABHOLEN_WACHE=aus.
const REPO = "fabianch24/klausurtrainer", ABLAUF = "vorlesungen.yml", WARTEN_MIN = 180, FRISCH_MIN = 25;
const FENSTER = { Mon: [["09:30", "12:45"]], Tue: [["07:30", "08:45"]] }; // Uhrzeit Frankfurt

export function wartezeit(jetzt) {
  const t = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(jetzt)).map((p) => [p.type, p.value]));
  const uhr = t.hour + ":" + t.minute;
  return (FENSTER[t.weekday] || []).some(([von, bis]) => uhr >= von && uhr <= bis) ? FRISCH_MIN : WARTEN_MIN;
}

export async function pruefe({ holen = fetch, env = process.env, jetzt = Date.now() } = {}) {
  const kopf = { accept: "application/vnd.github+json", "user-agent": "ki-zentrale-abholen-wache", ...(env.GITHUB_TOKEN ? { authorization: "Bearer " + env.GITHUB_TOKEN } : {}) };
  const r = await holen("https://api.github.com/repos/" + REPO + "/actions/workflows/" + ABLAUF + "/runs?per_page=10", { headers: kopf, signal: AbortSignal.timeout(15000) });
  if (!r.ok) return { aktion: "fehler", grund: "GitHub " + r.status };
  const laeufe = (await r.json()).workflow_runs || [];
  if (laeufe.some((l) => l.status !== "completed")) return { aktion: "keine", grund: "ein Lauf ist unterwegs" };
  // Als „gelaufen“ zählt jeder beendete Lauf (auch rot): rote Läufe meldet der Ablauf selbst; so entsteht keine Dauerschleife
  const letzter = laeufe.find((l) => l.status === "completed");
  const alter = letzter ? Math.round((jetzt - Date.parse(letzter.updated_at)) / 60000) : null;
  if (alter !== null && alter < wartezeit(jetzt)) return { aktion: "keine", grund: "letzter Lauf vor " + alter + " Minuten", alter };
  if (!env.GITHUB_TOKEN) return { aktion: "fehler", grund: "GITHUB_TOKEN fehlt", alter };
  const s = await holen("https://api.github.com/repos/" + REPO + "/actions/workflows/" + ABLAUF + "/dispatches", {
    method: "POST", headers: { ...kopf, "content-type": "application/json" }, body: JSON.stringify({ ref: "main", inputs: { schnell: "true" } }), signal: AbortSignal.timeout(15000) });
  return s.status === 204 ? { aktion: "gestartet", alter } : { aktion: "fehler", grund: "Start " + s.status, alter };
}

export default async () => {
  if (process.env.ABHOLEN_WACHE === "aus") return;
  try { console.log(JSON.stringify({ abholen: await pruefe() })); } catch (e) { console.log(JSON.stringify({ abholen: { aktion: "fehler", grund: String((e && e.message) || e).slice(0, 160) } })); }
};
export const config = { schedule: "*/30 * * * *" };
