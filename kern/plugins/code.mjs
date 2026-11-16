// Erweiterung „Code lesen“: liest das GitHub-Repository der App (nur lesen). Damit kann die Werkstatt echten Code ansehen.
// Braucht GITHUB_TOKEN (fein eingestellter Schlüssel nur für dieses Repository).
export default {
  id: "code", name: "Code lesen", fuer: "besitzer", braucht: "GITHUB_TOKEN",
  beschreibung: "Liest Fabians Repository der Lern-App auf GitHub (nur lesen). aktion \"liste\" zeigt Dateien unter einem Pfad, \"lesen\" gibt eine Datei mit Zeilennummern zurück (von/bis für Ausschnitte). Nutze es, bevor du Änderungen am Code vorschlägst.",
  parameter: { type: "object", properties: { aktion: { type: "string", enum: ["liste", "lesen"] }, pfad: { type: "string", description: "z. B. src/app/85-ki.js oder src/app/" }, von: { type: "integer" }, bis: { type: "integer" } }, required: ["aktion"] },
  async ausfuehren({ aktion, pfad = "", von, bis }, k) {
    pfad = String(pfad || "").replace(/^\/+/, "");
    if (pfad.split("/").includes("..")) throw new Error("Pfad nicht erlaubt");
    if (aktion === "liste") {
      const r = await k.github("/git/trees/main?recursive=1");
      const dateien = (r.j.tree || []).filter((x) => x.type === "blob" && x.path.startsWith(pfad)).map((x) => x.path);
      return { pfad, anzahl: dateien.length, dateien: dateien.slice(0, 200) };
    }
    if (aktion === "lesen") {
      if (!pfad) throw new Error("Pfad fehlt");
      const r = await k.github("/contents/" + pfad.split("/").map(encodeURIComponent).join("/") + "?ref=main");
      if (Array.isArray(r.j)) return { pfad, ordner: r.j.map((x) => x.name) };
      const text = new TextDecoder().decode(Uint8Array.from(atob(String(r.j.content || "").replace(/\s/g, "")), (c) => c.charCodeAt(0)));
      const zeilen = text.split("\n"), a = Math.max(1, Number(von) || 1), b = Math.min(zeilen.length, Number(bis) || a + 299);
      return { pfad, zeilen: zeilen.length, von: a, bis: b, text: zeilen.slice(a - 1, b).map((z, i) => a + i + ": " + z).join("\n").slice(0, 14000) };
    }
    throw new Error("Unbekannte Aktion");
  },
};
