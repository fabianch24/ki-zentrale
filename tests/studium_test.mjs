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
console.log("studium_test ok");
