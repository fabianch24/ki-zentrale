// Geplante Funktion (alle 2 Minuten, UTC): beantwortet Konsolen-Aufträge „für Gemini“ (und routet „automatisch“) kostenlos ohne PC.
// Läuft nur auf der veröffentlichten Version. Zugang: gemerkter Refresh-Token aus dem letzten Claude-Aufruf (siehe anschluss.mjs, arbeiter).
import { anschluss } from "../mcp/instanz.mjs";

export default async () => { try { console.log(JSON.stringify({ arbeiter: await anschluss.arbeiter() })); } catch (e) { console.log(JSON.stringify({ arbeiter: "Fehler", f: String((e && e.message) || e).slice(0, 120) })); } };
export const config = { schedule: "*/2 * * * *" };
