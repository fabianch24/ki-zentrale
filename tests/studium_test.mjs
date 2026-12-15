import assert from "node:assert/strict";
import { ereignisse, studium } from "../netlify/functions/mcp/studium.mjs";
const ics = `BEGIN:VCALENDAR
BEGIN:VEVENT
DTSTART;TZID=Europe/Berlin:20261216T100000
DTEND;TZID=Europe/Berlin:20261216T120000
RRULE:FREQ=WEEKLY;BYDAY=WE;COUNT=3
EXDATE;TZID=Europe/Berlin:20261223T100000
SUMMARY:Arithmetik Übung
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:20261220
SUMMARY:Abgabe: Sb1 A5
END:VEVENT
BEGIN:VEVENT
DTSTART:20261231T090000Z
SUMMARY:LitDid\\, Selbsteinschätzung
END:VEVENT
END:VCALENDAR`;
const von = Date.UTC(2026, 11, 15), l = ereignisse(ics, von, von + 60 * 864e5);
assert.deepEqual(l.map((x) => x.titel), ["Arithmetik Übung", "Abgabe: Sb1 A5", "Arithmetik Übung", "LitDid, Selbsteinschätzung"]);
assert.equal(new Date(l[3].t).toISOString().slice(0, 16), "2026-12-31T10:00"); // UTC 09:00 = Berlin 10:00
const a = await studium((k) => (k === "STUDIUM_KALENDER" ? "https://x/k.ics" : ""), async () => ({ ok: true, text: async () => ics }), Date.UTC(2026, 11, 15, 12));
assert.equal(a.ereignisse.length, 4); assert.equal(a.ereignisse.find((x) => x.abgabe).start, "2026-12-20");
assert.equal((await studium(() => "", null)).fehler, "Netlify-Variable STUDIUM_KALENDER fehlt.");
import { moodle } from "../netlify/functions/mcp/studium.mjs";
const T = "a".repeat(32), E = (k) => ({ UNI_MAIL_BENUTZER: "s1", UNI_MAIL_PASSWORT: "geheim", STUDIUM_MOODLE: "an" })[k] || "", gesehen = [];
const mh = async (url, o) => { gesehen.push(url + " " + o.body); const b = new URLSearchParams(o.body), f = b.get("wsfunction"); const antwort = (x) => ({ ok: true, status: 200, json: async () => x });
  if (url.endsWith("login/token.php")) return antwort(b.get("password") === "geheim" ? { token: T } : { error: "x", errorcode: "invalidlogin" });
  assert.equal(b.get("wstoken"), T);
  if (f === "core_webservice_get_site_info") return antwort({ userid: 7 });
  if (f === "core_enrol_get_users_courses") return antwort([{ id: 5, fullname: "Einführung in Unterricht", shortname: "Sb1", visible: 1 }, { id: 6, fullname: "alt", shortname: "x", visible: 1, enddate: 1000 }]);
  if (f === "core_calendar_get_action_events_by_timesort") return antwort({ events: [{ name: "A5 ist fällig", timesort: Date.UTC(2026, 0, 20, 10) / 1000, course: { id: 5, shortname: "Sb1" }, url: "https://m/x" }] });
  if (f === "gradereport_overview_get_course_grades") return antwort({ grades: [{ courseid: 5, grade: "1,3" }, { courseid: 6, grade: "-" }] });
  throw new Error("unerwartet " + f); };
const mo = await moodle(E, mh, Date.UTC(2026, 11, 15));
assert.deepEqual(mo.kurse.map((k) => k.kurz), ["Sb1"]); assert.equal(mo.fristen[0].faellig, "2026-01-20T11:00"); assert.deepEqual(mo.noten, [{ kurs: "Sb1", note: "1,3" }]);
const F = (k) => (k === "UNI_MAIL_BENUTZER" ? "s1" : k === "STUDIUM_MOODLE" ? "an" : "falsch"), n0 = gesehen.length;
assert.match((await moodle(F, mh)).fehler, /abgelehnt \(invalidlogin\)/);
const zweiter = await moodle(F, mh); assert.match(zweiter.fehler, /erst nach/); assert.equal(gesehen.length, n0 + 1); // nur EIN Anmeldeversuch (Konto schonen)
assert.ok(!JSON.stringify(zweiter).includes("falsch"));
assert.equal((await moodle((k) => (k === "STUDIUM_MOODLE" ? "" : "x"), mh)).aus, true);
moodle.gesperrtBis = 0;
assert.match((await moodle((k) => (k === "STUDIUM_MOODLE" ? "an" : ""), mh)).fehler, /Zugang fehlt/);
console.log("studium_test ok");
