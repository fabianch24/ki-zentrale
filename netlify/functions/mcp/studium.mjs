// Studium-Ansicht (15.12.2026): liest Fabians Google-Kalender über die geheime iCal-Adresse (Netlify-Variable STUDIUM_KALENDER, nie im Code/Chat).
// Moodle-Abgaben und Termine landen über das Google-Skript „Studium-Abruf“ schon im Kalender. Nur lesen. Die Adresse verlässt den Server nie.
const TZ = "Europe/Berlin";
const berlin = (ms) => { const p = Object.fromEntries(new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second); };
// Zeiten als „Berliner Wanduhr in UTC-Millisekunden“ (nur zum Rechnen und Sortieren)
function zeit(wert, param) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?$/.exec(wert || ""); if (!m) return null;
  if (!m[4]) return { t: Date.UTC(+m[1], +m[2] - 1, +m[3]), ganz: true };
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  return { t: m[7] ? berlin(t) : t, ganz: false };
}
const entschuetze = (s) => String(s || "").replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();
export function lies(ics) {
  const zeilen = []; for (const z of String(ics).replace(/\r/g, "").split("\n")) { if (/^[ \t]/.test(z) && zeilen.length) zeilen[zeilen.length - 1] += z.slice(1); else zeilen.push(z); }
  const liste = []; let e = null;
  for (const z of zeilen) {
    if (z === "BEGIN:VEVENT") { e = { ex: [] }; continue; }
    if (z === "END:VEVENT") { if (e) liste.push(e); e = null; continue; }
    if (!e) continue;
    const i = z.indexOf(":"); if (i < 0) continue; const [name, ...par] = z.slice(0, i).split(";"), w = z.slice(i + 1), N = name.toUpperCase();
    if (N === "DTSTART") e.s = zeit(w, par); else if (N === "DTEND") e.e = zeit(w, par); else if (N === "SUMMARY") e.titel = entschuetze(w); else if (N === "LOCATION") e.ort = entschuetze(w);
    else if (N === "RRULE") e.r = Object.fromEntries(w.split(";").map((x) => x.split("="))); else if (N === "EXDATE") for (const x of w.split(",")) { const q = zeit(x); if (q) e.ex.push(q.t); }
    else if (N === "RECURRENCE-ID") e.rid = zeit(w); else if (N === "STATUS") e.status = w;
  }
  return liste;
}
const TAGE = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
export function ereignisse(ics, vonMs, bisMs) {
  const aus = [], T = 864e5, ueberschrieben = new Set(); const ev = lies(ics);
  for (const e of ev) if (e.rid && e.s) ueberschrieben.add((e.titel || "") + "|" + e.rid.t);
  for (const e of ev) {
    if (!e.s || e.status === "CANCELLED") continue;
    const dauer = e.e ? e.e.t - e.s.t : e.s.ganz ? T : 0, tun = (start) => { if (start + dauer >= vonMs && start <= bisMs && !e.ex.includes(start) && !(!e.rid && ueberschrieben.has((e.titel || "") + "|" + start))) aus.push({ t: start, ende: start + dauer, ganz: e.s.ganz, titel: e.titel || "(ohne Titel)", ort: e.ort || "" }); };
    if (!e.r) { tun(e.s.t); continue; }
    const r = e.r, schritt = Math.max(1, +r.INTERVAL || 1), bis = r.UNTIL ? (zeit(r.UNTIL.replace(/Z$/, "")) || {}).t : Infinity, anz = r.COUNT ? +r.COUNT : Infinity; let n = 0;
    if (r.FREQ === "DAILY") for (let t = e.s.t; t <= Math.min(bisMs, bis) && n < anz; t += schritt * T, n++) tun(t);
    else if (r.FREQ === "WEEKLY") {
      const tage = r.BYDAY ? r.BYDAY.split(",").map((d) => TAGE.indexOf(d.slice(-2))).filter((x) => x >= 0) : [new Date(e.s.t).getUTCDay()], tag0 = Math.floor(e.s.t / T) * T, zeitTeil = e.s.t - tag0;
      const wochenStart = tag0 - ((new Date(e.s.t).getUTCDay() + 6) % 7) * T; // Montag der ersten Woche
      for (let w = wochenStart; w <= Math.min(bisMs, bis) && n < anz; w += schritt * 7 * T) for (const d of [...tage].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))) { const t = w + ((d + 6) % 7) * T + zeitTeil; if (t < e.s.t || t > bis || n >= anz) continue; n++; tun(t); }
    } else if (r.FREQ === "MONTHLY" || r.FREQ === "YEARLY") { const d0 = new Date(e.s.t); for (let k = 0; n < anz; k += schritt, n++) { const d = new Date(Date.UTC(d0.getUTCFullYear() + (r.FREQ === "YEARLY" ? k : 0), d0.getUTCMonth() + (r.FREQ === "MONTHLY" ? k : 0), d0.getUTCDate(), d0.getUTCHours(), d0.getUTCMinutes())).getTime(); if (d > Math.min(bisMs, bis)) break; tun(d); } }
    else tun(e.s.t);
  }
  return aus.sort((a, b) => a.t - b.t);
}
// Antwort für die Konsole: nächste Tage, Abgaben („Abgabe: …“) getrennt gekennzeichnet; Zeiten als Berliner Wanduhr „JJJJ-MM-TTTHH:MM“
const iso = (t, ganz) => new Date(t).toISOString().slice(0, ganz ? 10 : 16);
export async function studium(env, holen, jetzt = Date.now(), tage = 60) {
  const url = env("STUDIUM_KALENDER"); if (!url) return { fehler: "Netlify-Variable STUDIUM_KALENDER fehlt." };
  let text; try { const r = await holen(url, { headers: { accept: "text/calendar" } }); if (!r.ok) return { fehler: "Kalender nicht lesbar (HTTP " + r.status + ")." }; text = await r.text(); } catch (e) { return { fehler: "Kalender nicht erreichbar." }; }
  if (!/BEGIN:VCALENDAR/.test(text)) return { fehler: "Die Adresse liefert keinen Kalender." };
  const heute = Math.floor(berlin(jetzt) / 864e5) * 864e5, liste = ereignisse(text, heute, heute + tage * 864e5);
  return { stand: jetzt, ereignisse: liste.slice(0, 300).map((x) => ({ start: iso(x.t, x.ganz), ende: iso(x.ende, x.ganz), ganztag: x.ganz, titel: x.titel, ort: x.ort, abgabe: /^abgabe\b/i.test(x.titel) })) };
}

// Moodle direkt (15.12.2026, Fabian will „echte Anmeldung wie bei Studo“): derselbe HRZ-Zugang wie die Uni-Mail (Netlify UNI_MAIL_BENUTZER und
// UNI_MAIL_PASSWORT), offizielle App-Anmeldung login/token.php (wie die Moodle-App und der OLAT-Ablauf im Klausurtrainer). Nur lesen.
// Passwort und Token werden nirgends gespeichert oder protokolliert; Fehler nennen nur den Moodle-Fehlercode.
const MOODLE = "https://moodle.studiumdigitale.uni-frankfurt.de/moodle";
export async function moodle(env, holen, jetzt = Date.now()) {
  // Schutz des HRZ-Kontos: Moodle wird nur abgefragt, wenn Fabian es mit STUDIUM_MOODLE=an freigibt (Standard aus). Nach einer Ablehnung kein zweiter Versuch
  // in den nächsten 6 Stunden (derselbe Server-Prozess), damit falsche Zugangsdaten das Konto nicht sperren.
  if (env("STUDIUM_MOODLE") !== "an") return { aus: true, fehler: "Moodle-Anmeldung ist aus (Schutz des Uni-Kontos). Einschalten: Netlify-Variable STUDIUM_MOODLE=an." };
  if (moodle.gesperrtBis > jetzt) return { fehler: "Letzte Moodle-Anmeldung wurde abgelehnt; neuer Versuch erst nach " + Math.ceil((moodle.gesperrtBis - jetzt) / 36e5) + " Std." };
  const benutzer = env("UNI_MAIL_BENUTZER"), passwort = env("UNI_MAIL_PASSWORT");
  if (!benutzer || !passwort) return { fehler: "Zugang fehlt (Netlify UNI_MAIL_BENUTZER und UNI_MAIL_PASSWORT)." };
  const post = async (url, daten) => { const r = await holen(url, { method: "POST", body: new URLSearchParams(daten).toString(), headers: { "content-type": "application/x-www-form-urlencoded" }, redirect: "error", signal: AbortSignal.timeout(20000) }); let j = null; try { j = await r.json(); } catch (e) { /* unten */ } return { r, j }; };
  let token;
  try { const { r, j } = await post(MOODLE + "/login/token.php", { username: benutzer, password: passwort, service: "moodle_mobile_app" }); token = j && j.token; if (!/^[0-9a-f]{32}$/i.test(token || "")) { if (j && j.errorcode === "invalidlogin") moodle.gesperrtBis = jetzt + 6 * 36e5; } if (!/^[0-9a-f]{32}$/i.test(token || "")) return { fehler: "Moodle-Anmeldung abgelehnt (" + ((j && j.errorcode) || "HTTP " + r.status) + ")." }; }
  catch (e) { return { fehler: "Moodle nicht erreichbar." }; }
  const ws = async (fn, args = {}) => { const d = { wstoken: token, wsfunction: fn, moodlewsrestformat: "json" }; const flach = (o, v) => { for (const k in o) { const n = v ? v + "[" + k + "]" : k; if (o[k] !== null && typeof o[k] === "object") flach(o[k], n); else d[n] = String(o[k]); } }; flach(args, ""); const { j } = await post(MOODLE + "/webservice/rest/server.php", d); if (j && j.exception) throw new Error(fn + ": " + (j.errorcode || "Fehler")); return j; };
  try {
    const info = await ws("core_webservice_get_site_info"), jetztS = Math.floor(jetzt / 1000);
    const kurse = (await ws("core_enrol_get_users_courses", { userid: info.userid })).filter((k) => k.visible !== 0 && (!k.enddate || k.enddate > jetztS - 60 * 86400));
    const name = Object.fromEntries(kurse.map((k) => [k.id, k.shortname || k.fullname]));
    const [ev, no] = await Promise.all([
      ws("core_calendar_get_action_events_by_timesort", { timesortfrom: jetztS - 7 * 86400, limitnum: 50 }).catch(() => ({ events: [] })),
      ws("gradereport_overview_get_course_grades", { userid: info.userid }).catch(() => ({ grades: [] }))]);
    const iso = (s) => new Date(berlin(s * 1000)).toISOString().slice(0, 16);
    return {
      kurse: kurse.map((k) => ({ id: k.id, name: k.fullname, kurz: k.shortname, url: MOODLE + "/course/view.php?id=" + k.id })),
      fristen: (ev.events || []).map((e) => ({ titel: e.name, kurs: (e.course && (e.course.shortname || e.course.fullname)) || name[e.course && e.course.id] || "", faellig: iso(e.timesort), url: e.url || "" })),
      noten: ((no && no.grades) || []).filter((g) => g.grade && g.grade !== "-").map((g) => ({ kurs: name[g.courseid] || String(g.courseid), note: g.grade }))
    };
  } catch (e) { return { fehler: "Moodle-Abruf ging nicht (" + String(e.message || e).slice(0, 80) + ")." }; }
}
