// Test der Bearbeiten-Funktionen der Konsole (konsole/edit.js): Knoten anlegen, ändern, umbenennen, löschen, Verbindungen.
import assert from "node:assert/strict";
globalThis.document = { createElement: () => ({}) };
const { knotenSpeichern, knotenLoeschen, kanteAnlegen, kanteLoeschen, findeKnoten, slug } = await import("../konsole/edit.js");
let ok = 0; const pruefe = (b, t) => { assert.ok(b, t); ok++; };
const N0 = { knoten: { fabian: { n: "Fabian", typ: "person", a: [], f: [], z: 1, t: 1 }, klausurtrainer: { n: "Klausurtrainer", typ: "projekt", a: [], f: [], z: 1, t: 1 } }, kanten: [] };
let r = knotenSpeichern(N0, null, { n: "Prüfungsanmeldung", typ: "termin", p: "studium", a: "Anmeldung", f: "Bis 2027-01-31\n\n  Online  " });
pruefe(r.id === "pruefungsanmeldung" && r.netz.knoten[r.id].f.length === 2 && r.netz.knoten[r.id].p === "studium", "neu angelegt");
pruefe(r.netz.kanten.some((e) => e.von === r.id && e.zu === "fabian"), "nicht lose: an Fabian gehängt");
pruefe(Object.keys(N0.knoten).length === 2, "Original unverändert");
const N1 = r.netz;
pruefe(knotenSpeichern(N1, null, { n: "" , typ: "fakt"}).fehler, "Name fehlt");
pruefe(knotenSpeichern(N1, null, { n: "prüfungsanmeldung", typ: "fakt" }).fehler, "Doppelter Name");
pruefe(knotenSpeichern(N1, "fabian", { n: "Peter", typ: "person" }).fehler, "fabian bleibt");
r = knotenSpeichern(N1, "pruefungsanmeldung", { n: "Prüfung anmelden", typ: "aufgabe", p: "", a: "", f: "Frist 2027-01-31" });
pruefe(r.id === "pruefung-anmelden" && !r.netz.knoten["pruefungsanmeldung"] && !("p" in r.netz.knoten[r.id]), "umbenannt, Projekt entfernt");
pruefe(r.netz.kanten.every((e) => e.von !== "pruefungsanmeldung" && e.zu !== "pruefungsanmeldung"), "Kanten umgehängt");
const N2 = kanteAnlegen(r.netz, "pruefung-anmelden", "klausurtrainer", "betrifft");
pruefe(N2.kanten.length === r.netz.kanten.length + 1, "Kante angelegt");
pruefe(kanteAnlegen(N2, "pruefung-anmelden", "klausurtrainer", "betrifft").kanten.length === N2.kanten.length, "keine doppelte Kante");
pruefe(kanteAnlegen(N2, "x", "klausurtrainer", "a") === null, "Kante zu unbekanntem Knoten");
pruefe(kanteLoeschen(N2, "pruefung-anmelden", "klausurtrainer", "betrifft").kanten.length === N2.kanten.length - 1, "Kante gelöscht");
pruefe(findeKnoten(N2, "Prüfung anmelden") === "pruefung-anmelden" && findeKnoten(N2, "nix") === null, "finden");
const N3 = knotenLoeschen(N2, "pruefung-anmelden");
pruefe(!N3.knoten["pruefung-anmelden"] && N3.kanten.length === 0 && knotenLoeschen(N2, "fabian") === null, "gelöscht, fabian geschützt");
pruefe(knotenSpeichern(N0, null, { n: "x", typ: "unsinn", p: "volleyball" }).netz.knoten.x.typ === "ding", "Typ und Projekt geprüft");

// Ab 22.12.2026: nichts still kürzen, Ergänzungen der KIs behalten, Rückgängig, Countdown
{ const { netzUnterschied, netzZurueck, frist, fristRang } = await import("../konsole/edit.js");
  const lang = "Zusammenfassung " + "x".repeat(400);
  const N = { knoten: { fabian: { n: "Fabian", typ: "person", a: [], f: [], z: 1, t: 1 }, "alt-id": { n: "Anderer Name", typ: "fakt", a: ["a".repeat(80)], f: [lang, "kurz"], z: 1, t: 1 } }, kanten: [{ von: "alt-id", zu: "fabian", rel: "zu" }] };
  let r = knotenSpeichern(N, "alt-id", { n: "Anderer Name", typ: "fakt", a: "a".repeat(80), f: lang + "\nkurz\nneu", basis: [lang, "kurz"] });
  pruefe(r.id === "alt-id" && r.netz.knoten["alt-id"].f[0] === lang && r.netz.knoten["alt-id"].f.length === 3 && r.netz.knoten["alt-id"].a[0].length === 80, "lange Zeilen, Aliase und Kennung bleiben");
  r = knotenSpeichern(N, "alt-id", { n: "Anderer Name", typ: "fakt", a: "", f: "kurz", basis: ["kurz"] });
  pruefe(r.netz.knoten["alt-id"].f.includes(lang), "inzwischen ergänzte Zeile bleibt");
  r = knotenSpeichern(N, "alt-id", { n: "Anderer Name", typ: "fakt", a: "", f: "kurz", basis: [lang, "kurz"] });
  pruefe(r.netz.knoten["alt-id"].f.length === 1, "bewusst gelöschte Zeile bleibt gelöscht");
  pruefe(knotenSpeichern(N, "alt-id", { n: "Anderer Name", typ: "fakt", f: "y".repeat(700) }).fehler, "zu lange neue Zeile meldet Fehler");
  pruefe(knotenSpeichern(N, "alt-id", { n: "Anderer Name", typ: "fakt", f: Array.from({ length: 13 }, (_, i) => "z" + i).join("\n") }).fehler, "zu viele Zeilen melden Fehler");
  pruefe(knotenSpeichern(N, "weg", { n: "Neu", typ: "fakt" }).fehler, "gelöschter Eintrag wird nicht neu angelegt");

  const geloescht = knotenLoeschen(N, "alt-id"), d = netzUnterschied(N, geloescht);
  const z = netzZurueck(geloescht, d);
  pruefe(z.ausgelassen === 0 && z.netz.knoten["alt-id"].f[0] === lang && z.netz.kanten.length === 1, "Löschen zurückgenommen, mit Verbindung");
  const geaendert = knotenSpeichern(N, "alt-id", { n: "Neu Benannt", typ: "fakt", f: "kurz" }).netz, d2 = netzUnterschied(N, geaendert);
  const fremd = { ...geaendert, knoten: { ...geaendert.knoten, dazu: { n: "Dazu", typ: "fakt", a: [], f: [], t: 2 } } };
  const z2 = netzZurueck(fremd, d2);
  pruefe(z2.netz.knoten["alt-id"] && !z2.netz.knoten["neu-benannt"] && z2.netz.knoten.dazu && z2.netz.kanten.length === 1 && z2.netz.kanten[0].von === "alt-id", "Umbenennen zurück, Fremdes bleibt");
  const fremd2 = { ...geaendert, knoten: { ...geaendert.knoten, "neu-benannt": { ...geaendert.knoten["neu-benannt"], f: ["von einer KI"] } } };
  pruefe(netzZurueck(fremd2, d2).ausgelassen === 1 && netzZurueck(fremd2, d2).netz.knoten["neu-benannt"].f[0] === "von einer KI", "seither geänderter Eintrag wird nicht überschrieben");

  const heute = new Date(2026, 11, 22, 0, 30), k = (...f) => ({ n: "T", f });
  pruefe(frist(k("Abgabe 2026-12-22"), heute).text === "heute" && frist(k("2026-12-23"), heute).text === "morgen" && frist(k("2027-01-13"), heute).tage === 22 && frist(k("2026-12-20"), heute).text === "vor 2 Tagen", "Countdown");
  pruefe(frist(k("Klausur 2027-02-11", "alt 2026-01-01", "2027-02-12"), heute).tage === 51 && frist(k("ohne Datum"), heute) === null && frist(k("2027-02-30"), heute) === null, "nächstes Datum, ungültige zählen nicht");
  pruefe(fristRang(k("2026-12-23"), heute) < fristRang(k("2027-01-13"), heute) && fristRang(k("2027-01-13"), heute) < fristRang(k("2026-12-20"), heute) && fristRang(k("2026-12-20"), heute) < fristRang(k("x"), heute), "Reihenfolge");
  pruefe(frist(k("Abgabe 2027-01-13", "Erledigt: hochgeladen"), heute) === null, "erledigt zählt nicht mehr");
}

// Ab 22.12.2026: Änderungen aus der Konsole legen sich auf den frischen Serverstand
{ const { netzUnterschied, netzAnwenden } = await import("../konsole/edit.js");
  const N = { knoten: { fabian: { n: "Fabian", f: [] }, a: { n: "A", typ: "fakt", a: [], f: ["alt"] } }, kanten: [] };
  const meins = knotenSpeichern(N, "a", { n: "A", typ: "fakt", a: "", f: "geändert", basis: ["alt"] }).netz;
  const server = { knoten: { ...N.knoten, a: { ...N.knoten.a, f: ["alt", "von Claude"] }, b: { n: "B", f: [] } }, kanten: [] };
  const z = netzAnwenden(server, netzUnterschied(N, meins));
  pruefe(z.knoten.b && z.knoten.a.f.join() === "geändert,von Claude", "fremde Einträge und Zeilen bleiben: " + z.knoten.a.f.join()); }
console.log("edit_test: " + ok + " Prüfungen ok");
