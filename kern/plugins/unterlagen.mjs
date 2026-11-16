// Erweiterung „Unterlagen“: sucht in den Vorlesungsunterlagen der Lern-App (Folien, Zusammenfassungen, Tutorien, Prüfungsangaben).
export default {
  id: "unterlagen", name: "Unterlagen", fuer: "besitzer",
  beschreibung: "Sucht in Fabians Vorlesungsunterlagen (Lese- und Literaturdidaktik, Bildungswissenschaften, Sprachwissenschaft) und gibt passende Auszüge mit Fundstelle zurück. Nutze es, wenn eine Frage den Stoff oder die Klausuren betrifft.",
  parameter: { type: "object", properties: { frage: { type: "string", description: "Suchbegriffe oder Frage" } }, required: ["frage"] },
  async ausfuehren({ frage }, k) { return { treffer: k.unterlagen(String(frage || "").slice(0, 300), 4) }; },
};
