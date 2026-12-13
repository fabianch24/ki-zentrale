// Prüft die Ablaufsteuerung des KI-Verbunds (kern/verbund.mjs): Abläufe, Wiederholungen, Grenzen, Doppelschutz, Abbruch.
import * as V from "../kern/verbund.mjs";
let n = 0, f = 0; const ok = (b, t) => { n++; if (!b) { f++; console.log("FEHLER " + t); } };
const T0 = 1_000_000_000_000; let z = T0, zf = (() => { let i = 0; return () => (++i % 100) / 100; })();
const neu = (o) => V.neuerAuftrag({ x: "Erkläre Selbstwirksamkeit", ...o }, z, zf);
const hole = (best, kis, einst) => { const p = V.naechster(best, { kis, jetzt: z, einst }); return p && { ...p, j: best[p.id] }; };
// Hilfsfunktion: ein Arbeiter erledigt einen Schritt mit gegebenem Text
function lauf(best, ki, text, art) {
  const p = hole(best, [ki]); if (!p) return null;
  let j = V.beanspruche(p.j, p.n, "w1", z); best[p.id] = j;
  j = art ? V.fehler(j, p.n, "w1", "bumm", z, art) : V.fertig(j, p.n, "w1", text, z); best[p.id] = j; return j;
}

/* einzeln */
{ const b = {}, j = neu({ ki: "claude" }); b[j.id] = j;
  ok(j.sch.length === 1 && j.s === "offen", "einzeln: ein Schritt");
  ok(!hole(b, ["codex"]), "Codex bekommt keinen Claude-Schritt");
  const e = lauf(b, "claude", "Antwort A"); ok(e.s === "erledigt" && e.e === "Antwort A", "einzeln: erledigt mit Ergebnis"); }

/* Prüfen: Claude schreibt, Codex prüft, einmal überarbeiten, dann OK */
{ const b = {}, j = neu({ modus: "pruefen", ki: "claude", pruefer: "codex" }); b[j.id] = j;
  let e = lauf(b, "claude", "Fassung 1"); ok(e.s === "laeuft" && e.sch.length === 2 && e.sch[1].ki === "codex", "pruefen: danach prüft Codex");
  e = lauf(b, "codex", "URTEIL: ÜBERARBEITEN\n- Quelle fehlt"); ok(e.sch.length === 3 && e.sch[2].rolle === "ueberarbeiten" && e.runde === 1, "pruefen: Überarbeitung nach Urteil");
  ok(/Quelle fehlt/.test(V.eingabe(e, 2)) && /Fassung 1/.test(V.eingabe(e, 2)), "Überarbeitung bekommt Fassung und Prüfung");
  e = lauf(b, "claude", "Fassung 2"); ok(e.sch.length === 4 && e.sch[3].rolle === "pruefen", "pruefen: zweite Prüfung");
  e = lauf(b, "codex", "URTEIL: OK\nPasst."); ok(e.s === "erledigt" && e.e === "Fassung 2" && /in Ordnung/.test(e.grund), "pruefen: OK beendet mit letzter Fassung"); }

/* Rundengrenze und Stillstand */
{ const b = {}, j = neu({ modus: "pruefen", ki: "claude", pruefer: "gemini", runden: 1 }); b[j.id] = j;
  lauf(b, "claude", "F1"); lauf(b, "gemini", "URTEIL: ÜBERARBEITEN"); lauf(b, "claude", "F2"); const e = lauf(b, "gemini", "URTEIL: ÜBERARBEITEN");
  ok(e.s === "erledigt" && /Rundengrenze/.test(e.grund) && e.e === "F2", "Rundengrenze beendet, letzte Fassung bleibt");
  const c = {}, k = neu({ modus: "pruefen", ki: "claude", pruefer: "gemini", runden: 4 }); c[k.id] = k;
  lauf(c, "claude", "gleich"); lauf(c, "gemini", "URTEIL: ÜBERARBEITEN"); lauf(c, "claude", "gleich"); const e2 = lauf(c, "gemini", "URTEIL: ÜBERARBEITEN");
  ok(e2.s === "erledigt" && /Stillstand/.test(e2.grund), "Stillstand (gleiche Fassung) beendet die Schleife"); }
ok(V.urteilAus("Hm gut") === "aendern" && V.urteilAus("**URTEIL: OK**") === "ok" && V.urteilAus("urteil: ok") === "ok", "Urteil lesen; unklar = nachbessern");

/* parallel + zusammenführen */
{ const b = {}, j = neu({ modus: "parallel", kis: ["claude", "codex", "gemini"], zusammen: "claude" }); b[j.id] = j;
  ok(j.sch.length === 3, "parallel: drei Schritte");
  lauf(b, "codex", "C"); lauf(b, "gemini", "G"); ok(b[j.id].s === "laeuft", "parallel wartet auf alle");
  lauf(b, "claude", "A"); ok(b[j.id].sch.length === 4 && b[j.id].sch[3].rolle === "zusammen", "parallel: Zusammenführung angelegt");
  ok(/ANTWORT von codex/.test(V.eingabe(b[j.id], 3)), "Zusammenführung sieht alle Antworten");
  const e = lauf(b, "claude", "Beste"); ok(e.s === "erledigt" && e.e === "Beste", "parallel: Ergebnis der Zusammenführung"); }

/* Wiederholung, Limit, Anmeldung, Fehler */
{ const b = {}, j = neu({ ki: "claude", versuche: 2 }); b[j.id] = j;
  let e = lauf(b, "claude", "", "normal"); ok(e.sch[0].s === "wartet" && e.sch[0].v === 1 && e.sch[0].nach > z, "Fehler: Wiederholung mit Wartezeit");
  ok(!hole(b, ["claude"]), "Während der Wartezeit kein neuer Versuch"); z += 31000; ok(!!hole(b, ["claude"]), "Nach der Wartezeit wieder dran");
  e = lauf(b, "claude", "", "normal"); ok(e.s === "fehler" && e.sch[0].s === "fehler", "Versuche aufgebraucht: Auftrag Fehler");
  const c = {}, k = neu({ ki: "codex" }); c[k.id] = k; e = lauf(c, "codex", "", "limit"); ok(e.sch[0].s === "wartet" && e.sch[0].v === 0 && e.sch[0].nach >= z + 1800000, "Limit: 30 Minuten warten, kein Versuch verbraucht");
  const d = {}, m = neu({ ki: "codex" }); d[m.id] = m; e = lauf(d, "codex", "", "login"); ok(e.sch[0].s === "wartet" && e.sch[0].nach >= z + 3600000, "Anmeldung abgelaufen: eine Stunde warten"); }

/* Doppelte Meldung, falscher Arbeiter, Lease */
{ const b = {}, j = neu({ ki: "claude" }); b[j.id] = j; const p = hole(b, ["claude"]);
  const r = V.beanspruche(j, 0, "w1", z); b[j.id] = r;
  ok(V.fertig(r, 0, "w2", "x", z) === null, "Fremder Arbeiter darf nicht melden");
  ok(!hole(b, ["claude"]), "Reservierter Schritt wird nicht doppelt vergeben");
  const e = V.fertig(r, 0, "w1", "X", z); ok(e.s === "erledigt" && V.fertig(e, 0, "w1", "Y", z) === null, "Zweite Meldung wird ignoriert");
  const t = z + 11 * 60000, g = V.pflege(r, t); ok(g.sch[0].s === "wartet" && g.sch[0].v === 1, "Abgelaufene Reservierung: Schritt wird neu angeboten"); void p; }

/* Grenzen: täglich, Pause, Zeit, Abbruch, Schrittgrenze */
{ const b = {}, ein = { taeglich: { claude: 1 } }; const j1 = neu({ ki: "claude", x: "eins eins" }), j2 = neu({ ki: "claude", x: "zwei zwei" }); b[j1.id] = j1; b[j2.id] = j2;
  lauf(b, "claude", "ok"); ok(V.heutigeNutzung(b, z).claude === 1, "Nutzung der letzten 24 Stunden gezählt");
  ok(!hole(b, ["claude"], ein), "Tagesgrenze verhindert weiteren Schritt"); ok(!!hole(b, ["claude"]), "ohne Grenze geht es weiter");
  ok(!hole(b, ["claude"], { pause: true }), "Pause stoppt alles");
  const r = V.pflege(j2, z + 61 * 60000); ok(r.s === "abbruch" && /Zeitgrenze/.test(r.grund), "Zeitgrenze bricht ab");
  const a = V.abbrechen(j2, z); ok(a.s === "abbruch" && V.abbrechen(a, z) === null, "Abbrechen einmal möglich");
  const w = { ...j2, abbruch: true }; ok(V.pflege(w, z).s === "abbruch", "Abbruch-Merker aus der Konsole wirkt");
  let fehlt = false; try { neu({ modus: "pruefen", ki: "claude", schritte: 1 }); } catch (e) { fehlt = true; } ok(fehlt, "Schrittgrenze zu klein für Ablauf wird abgelehnt");
  ok(neu({ ki: "claude", runden: 99 }).g.runden === V.HART.runden, "Grenzen werden hart gedeckelt"); }

/* Doppelschutz beim Anlegen */
{ const b = {}, j = neu({ ki: "claude" }); b[j.id] = j; const j2 = V.neuerAuftrag({ x: "Erkläre Selbstwirksamkeit", ki: "claude" }, z + 5000, zf);
  ok(!!V.doppelt(b, j2), "Gleicher Text und Ablauf innerhalb von 10 Minuten: doppelt");
  const j3 = V.neuerAuftrag({ x: "Erkläre Selbstwirksamkeit", ki: "claude" }, z + 11 * 60000, zf); ok(!V.doppelt(b, j3), "Nach 10 Minuten darf derselbe Text wieder");
  const s1 = V.neuerAuftrag({ x: "abc def", ki: "codex", idem: "K1" }, z, zf); b[s1.id] = s1; ok(!!V.doppelt(b, V.neuerAuftrag({ x: "ganz anders", ki: "codex", idem: "K1" }, z + 99 * 3600000, zf)), "Eigener Schlüssel gilt dauerhaft"); }

/* Aufräumen und Firestore-Format */
{ const b = {}; for (let i = 0; i < 40; i++) { const j = V.neuerAuftrag({ x: "Auftrag " + i, ki: "claude" }, T0 + i * 1000, () => i / 100); j.s = "erledigt"; j.ende = T0 + i * 1000; j.sch[0].aus = "x".repeat(2000); b[j.id] = j; }
  const v = V.verdichte(b, T0 + 3 * 86400000, 20); ok(v.weg.length === 20 && v.kuerzen.length === 15, "Aufräumen: 20 alte weg, ältere gekürzt: " + v.weg.length + "/" + v.kuerzen.length);
  const j = neu({ modus: "parallel", kis: ["claude", "codex"] }); ok(JSON.stringify(V.vonFs(V.zuFs(j))) === JSON.stringify(j), "Firestore-Format verlustfrei"); }
console.log(f ? `Verbund: ${f} von ${n} fehlgeschlagen.` : `Verbund: alle ${n} Prüfungen bestanden.`); process.exit(f ? 1 : 0);
