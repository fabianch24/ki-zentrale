// Claude von selbst starten (ab 28.12.2026, Fabian: „Ja, kostenlos einbauen“). Eine geplante Claude-Aufgabe hat eine Startadresse
// (claude.ai/code/routines, Auslöser „API“). Der Arbeiter schickt dorthin nur die Kennung des Auftrags; Claude arbeitet in Anthropics Cloud
// über Fabians Abo, ohne API-Guthaben. Doku: platform.claude.com/docs/en/api/claude-code/routines-fire (Vorschau, kann sich ändern).
// Netlify-Variablen: CLAUDE_START_URL (Adresse), CLAUDE_START_TOKEN (Schlüssel, trägt nur Fabian ein), CLAUDE_STARTS_TAG (Tagesgrenze, sonst 5),
// CLAUDE_START=aus schaltet ab. Felder am Auftrag: cs = Startzeit, cl = Adresse der Sitzung, ch = Hinweis für Fabian.
const ADRESSE = /^https:\/\/api\.anthropic\.com\/v1\/claude_code\/routines\/trig_[A-Za-z0-9]+\/fire$/;
const SITZUNG = /^https:\/\/claude\.ai\/code\/session_[A-Za-z0-9]+$/;
const AUTOMATIK = /^(mb|fw|wp|gw|gv|bs)\d/, ALT = 3 * 864e5;

export const startBereit = (env) => env("CLAUDE_START") !== "aus" && ADRESSE.test(String(env("CLAUDE_START_URL") || "")) && String(env("CLAUDE_START_TOKEN") || "").trim().length > 20;
export const grenzeTag = (env) => { const n = Number(env("CLAUDE_STARTS_TAG")); return Number.isInteger(n) && n >= 1 && n <= 50 ? n : 5; };

// Nur was Fabian selbst geschickt hat (wer0 = von einer KI angelegt) und frisch ist. Nach einer Antwort oder Rückmeldung (te neuer als cs) darf neu gestartet werden.
export const darfStarten = (id, x, jetzt) => !!x && !x.weg && (x.s || "offen") === "offen" && x.an === "claude" && !x.wer0 && !AUTOMATIK.test(id) && /^[a-z][a-z0-9]{3,30}$/.test(id)
  && jetzt - Math.max(x.t || 0, x.te || 0) < ALT && !(x.cs && x.cs >= (x.te || 0));

// Startet wartende Aufträge, ältester zuerst. schreibe(id, felder) speichert am Auftrag. Liefert einen kurzen Satz für die Konsole ("" = nichts zu tun).
export async function starteClaude({ auftraege, schreibe, holen, env, speicher, jetzt, tag, ende }) {
  const offen = Object.entries(auftraege).filter(([id, x]) => darfStarten(id, x, jetzt())).sort((a, b) => (a[1].t || 0) - (b[1].t || 0));
  if (!offen.length) return "";
  if (!startBereit(env)) return "Claude musst du selbst starten.";
  const pause = Number(await speicher.lies("claudepause")) || 0;
  if (jetzt() < pause) return "Claude startet später von selbst.";
  const grenze = grenzeTag(env), setze = async (id, x, felder) => { const r = await schreibe(id, felder); if (r) Object.assign(x, felder); return r; };
  let zahl = 0; try { const z = JSON.parse((await speicher.lies("claudestarts")) || "{}"); if (z.tag === tag) zahl = Number(z.n) || 0; } catch (e) { /* neu zählen */ }
  let gestartet = 0;
  for (const [id, x] of offen) {
    if (jetzt() > ende - 12000) break;
    if (zahl >= grenze) { const ch = "Heute waren es schon " + grenze + " Starts. Claude fängt morgen von selbst an."; if (x.ch !== ch) await setze(id, x, { ch }); if (!gestartet) return ch; continue; }
    // Erst zählen und vermerken, dann starten: jeder Aufruf der Adresse legt eine neue Sitzung an, doppelt wäre doppelte Nutzung
    zahl++; await speicher.schreib("claudestarts", JSON.stringify({ tag, n: zahl }));
    if (!(await setze(id, x, { cs: jetzt(), cl: "", ch: "" }))) continue;
    let r; try {
      r = await holen(env("CLAUDE_START_URL"), { method: "POST", redirect: "error", headers: { authorization: "Bearer " + String(env("CLAUDE_START_TOKEN")).trim(), "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify({ text: "Auftrag " + id }), signal: AbortSignal.timeout(10000) });
    } catch (e) { await setze(id, x, { ch: "Unklar, ob der Start geklappt hat. Sieh kurz in Claude nach." }); continue; } // nicht wiederholen: die Sitzung kann trotzdem laufen
    if (r.ok) { let j = {}; try { j = await r.json(); } catch (e) { /* ohne Link */ } const cl = String(j.claude_code_session_url || ""); if (SITZUNG.test(cl)) await setze(id, x, { cl }); gestartet++; continue; }
    zahl--; await speicher.schreib("claudestarts", JSON.stringify({ tag, n: zahl }));
    const spaeter = r.status === 429 || r.status >= 500, warte = Math.min(Math.max(Number(r.headers.get("retry-after")) || 900, 300), 6 * 3600);
    const ch = spaeter ? "Claude ist gerade ausgelastet und wird später von selbst gestartet." : "Claude ließ sich nicht starten (Fehler " + r.status + "). Schlüssel oder Aufgabe prüfen.";
    await setze(id, x, { cs: 0, ch }); await speicher.schreib("claudepause", String(jetzt() + (spaeter ? warte : 3600) * 1000));
    return ch;
  }
  return gestartet ? (gestartet === 1 ? "Claude fängt an." : "Claude fängt mit " + gestartet + " Aufträgen an.") : "";
}
