// Erweiterung „Uhr und Kalender“: heutiges Datum und Uhrzeit in Berlin, Wochentag, Tage bis zu einem Datum.
export default {
  id: "uhrzeit", name: "Uhr und Kalender", fuer: "alle",
  beschreibung: "Gibt Datum, Uhrzeit und Wochentag in Deutschland zurück und auf Wunsch die Tage bis zu einem Datum (JJJJ-MM-TT). Nutze es für Fragen nach heute, Fristen und Countdowns.",
  parameter: { type: "object", properties: { bis: { type: "string", description: "optional, Datum JJJJ-MM-TT" } } },
  async ausfuehren({ bis }, k) {
    const jetzt = new Date(k.jetzt()), tz = { timeZone: "Europe/Berlin" };
    const aus = { datum: new Intl.DateTimeFormat("de-DE", { ...tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(jetzt), uhrzeit: new Intl.DateTimeFormat("de-DE", { ...tz, hour: "2-digit", minute: "2-digit" }).format(jetzt) };
    if (bis) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(bis)) throw new Error("Datum bitte als JJJJ-MM-TT");
      const heute = new Intl.DateTimeFormat("sv-SE", tz).format(jetzt), tage = Math.round((Date.parse(bis + "T12:00:00Z") - Date.parse(heute + "T12:00:00Z")) / 86400000);
      Object.assign(aus, { bis, tage, wochen: Math.round((tage / 7) * 10) / 10 });
    }
    return aus;
  },
};
