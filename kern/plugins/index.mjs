// Erweiterungen (Plug-ins) der KI-Zentrale. Jede Erweiterung ist eine Datei in diesem Ordner und steht hier in der Liste.
// Neue Erweiterung: Datei nach dem Muster von rechner.mjs anlegen, hier eintragen, in tests/ki_kern_test.mjs prüfen.
// Aufbau: { id, name, fuer: "alle" | "besitzer", beschreibung, parameter (JSON-Schema), ausfuehren(eingabe, kontext) }
//   kontext: { jetzt(), holen (fetch), env(name), unterlagen(frage, anzahl), github(pfad, optionen), wer }
//   ausfuehren gibt ein kleines Objekt zurück (wird dem Modell als Ergebnis gezeigt) oder wirft einen Fehler mit kurzer Meldung.
import rechner from "./rechner.mjs";
import uhrzeit from "./uhrzeit.mjs";
import unterlagen from "./unterlagen.mjs";
import webseite from "./webseite.mjs";
import code from "./code.mjs";

export default [rechner, uhrzeit, unterlagen, webseite, code];
