/* Bearbeiten in der Konsole (ab 21.12.2026, Fabian: alle Infos von der Website aus bearbeitbar).
   Drei Teile, alle nur für Fabians Konto: (1) Gedächtnisknoten anlegen/ändern/löschen (Regeln, Fristen, Entscheidungen, Offenes …),
   (2) Aufträge anlegen/ändern/löschen, (3) Projektstand: UEBERGABE.md, CLAUDE.md, LIESMICH.md, konzept.md der Repos lesen und speichern (Server /api/repodatei).
   Leitlinie bleibt: nur Infos über KIs und Projekte, keine Lerninhalte der Apps. Quelle konsole/edit.js, bauen.py kopiert nach website/konsole-edit.js. */
export const TYPEN = { regel: "Regel", termin: "Frist / Termin", frage: "Offener Punkt (Frage)", aufgabe: "Offener Punkt (Aufgabe)", entscheidung: "Entscheidung", vorliebe: "Vorliebe", idee: "Idee", fakt: "Fakt", lektion: "Lektion", fehler: "Fehler", ziel: "Ziel", projekt: "Projekt", person: "Person", ort: "Ort", organisation: "Organisation", fach: "Fach", vorlesung: "Vorlesung", literatur: "Literatur", konzept: "Begriff", werkzeug: "Werkzeug", quelle: "Quelle", ordner: "Ordner", datei: "Datei", ding: "Sonstiges" };
export const PROJEKTE = { "": "(kein Projekt)", klausurtrainer: "Klausurtrainer", kraftbuch: "Kraftbuch", "ki-zentrale": "KI-Zentrale", studium: "Studium", volleyball: "Volleyball", privat: "Privat", allgemein: "Allgemein" };
// Der Server erlaubt nur diese Projekte im Netz (kern.mjs NETZ_PROJEKTE); Volleyball steht darum nur bei Dateien und Aufträgen.
const NETZ_P = ["", "klausurtrainer", "kraftbuch", "ki-zentrale", "studium", "privat", "allgemein"];
const GRUPPEN = [["neu", "Neu (7 Tage)", []], ["regel", "Regeln", ["regel", "vorliebe"]], ["termin", "Fristen & Termine", ["termin"]], ["offen", "Offene Punkte", ["frage", "aufgabe"]], ["entsch", "Entscheidungen & Lektionen", ["entscheidung", "lektion", "fehler", "idee", "ziel"]], ["fakt", "Fakten", ["fakt", "projekt", "person", "ort", "organisation", "werkzeug", "quelle", "konzept", "ding"]]];
export const slug = (x) => String(x || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
export const el = (tag, txt, cls, attr) => { const e = document.createElement(tag); if (txt != null && txt !== "") e.textContent = txt; if (cls) e.className = cls; if (attr) for (const k in attr) e.setAttribute(k, attr[k]); return e; };
const knopf = (t, f, cls) => { const b = el("button", t, cls || "ghost"); b.type = "button"; b.onclick = f; return b; };
const feld = (label, c) => { const l = el("label", "", "ed-feld"); l.append(el("span", label, "leise"), c); return l; };
const auswahl = (opt, wert) => { const s = el("select"); for (const [v, n] of opt) s.append(new Option(n, v)); s.value = wert; return s; };

/* ---- Knoten ändern (reine Funktionen, getestet in tests/edit_test.mjs) ---- */
// Vorhandene Zeilen und Namen bleiben wörtlich (ab 22.12.2026): Früher schnitt das Speichern lange Zeilen still auf 200 Zeichen ab.
export const glatt = (x) => String(x).replace(/\n/g, " ");
const sauber = (x) => String(x).replace(/\s+/g, " ").trim();
function liste(text, trenner, alt, maxZahl, maxLang, wort) {
  const merk = new Map((alt || []).map((x) => [sauber(x), x])), aus = [];
  for (const roh of String(text || "").split(trenner)) { const z = sauber(roh); if (!z) continue;
    if (merk.has(z)) { aus.push(merk.get(z)); continue; }
    if (z.length > maxLang) return { fehler: wort + " ist zu lang (" + z.length + " Zeichen, höchstens " + maxLang + "): „" + z.slice(0, 40) + " …“" };
    aus.push(z); }
  if (aus.length > Math.max(maxZahl, (alt || []).length)) return { fehler: "Höchstens " + maxZahl + " Einträge bei „" + wort + "“. Bitte zusammenfassen." };
  return { aus };
}
// werte = { n, typ, p, a: "x, y", f: "Zeile\nZeile" }; id = null: neu. Gibt { netz } oder { fehler }.
export function knotenSpeichern(N, id, werte, wer = "Fabian") {
  const alt = id ? N.knoten[id] : null;
  if (id && !alt) return { fehler: "Den Eintrag gibt es nicht mehr (inzwischen gelöscht oder umbenannt)." };
  const roh = sauber(werte.n || ""), gleich = !!alt && roh === sauber(alt.n), n = gleich ? alt.n : roh.slice(0, 60);
  if (!n) return { fehler: "Der Name fehlt." };
  const neuId = gleich ? id : slug(n); if (!neuId) return { fehler: "Der Name braucht Buchstaben oder Zahlen." };
  if (neuId !== id && N.knoten[neuId]) return { fehler: "„" + N.knoten[neuId].n + "“ gibt es schon." };
  if (id === "fabian" && neuId !== "fabian") return { fehler: "Der Knoten „fabian“ bleibt." };
  const fa = liste(werte.f, "\n", alt && alt.f, 12, 600, "Info"); if (fa.fehler) return fa;
  const al = liste(werte.a, ",", alt && alt.a, 8, 60, "Auch"); if (al.fehler) return al;
  // Während das Formular offen war, hat vielleicht eine KI etwas ergänzt: diese Zeilen nicht überschreiben
  if (alt && Array.isArray(werte.basis)) for (const z of alt.f || []) if (!werte.basis.includes(z) && !fa.aus.includes(z)) fa.aus.push(z);
  const t = Date.now(), p = NETZ_P.includes(werte.p) ? werte.p : "";
  const typ = TYPEN[werte.typ] ? werte.typ : (alt && !werte.typ ? alt.typ : "ding");
  const k = { ...(alt || { z: 0 }), n, typ, a: al.aus.filter((x) => slug(x) !== neuId), f: fa.aus, t, w: alt ? alt.w || wer : wer };
  if (p) k.p = p; else if (!alt || NETZ_P.includes(alt.p || "")) delete k.p;
  const knoten = { ...N.knoten }; if (id && id !== neuId) delete knoten[id]; knoten[neuId] = k;
  const kanten = (N.kanten || []).map((e) => (id && id !== neuId ? { ...e, von: e.von === id ? neuId : e.von, zu: e.zu === id ? neuId : e.zu } : e));
  const hatKante = kanten.some((e) => e.von === neuId || e.zu === neuId);
  if (!hatKante && neuId !== "fabian" && knoten.fabian) { // keine losen Knoten: an den Projektknoten, sonst an Fabian
    const hub = p && knoten[p] ? p : "fabian"; kanten.push({ von: neuId, zu: hub, rel: "gehört zu", k: "EXTRACTED", t, z: 1, w: wer });
  }
  return { netz: { ...N, knoten, kanten, t }, id: neuId };
}
export function knotenLoeschen(N, id) {
  if (id === "fabian" || !N.knoten[id]) return null;
  const knoten = { ...N.knoten }; delete knoten[id];
  return { ...N, knoten, kanten: (N.kanten || []).filter((e) => e.von !== id && e.zu !== id), t: Date.now() };
}
export function kanteAnlegen(N, von, zu, rel, wer = "Fabian") {
  const r = String(rel || "").replace(/\s+/g, " ").trim().slice(0, 40) || "hängt zusammen mit";
  if (!N.knoten[von] || !N.knoten[zu] || von === zu) return null;
  if ((N.kanten || []).some((e) => e.von === von && e.zu === zu && e.rel === r)) return N;
  return { ...N, kanten: [...(N.kanten || []), { von, zu, rel: r, k: "EXTRACTED", t: Date.now(), z: 1, w: wer }], t: Date.now() };
}
export function kanteLoeschen(N, von, zu, rel) {
  return { ...N, kanten: (N.kanten || []).filter((e) => !(e.von === von && e.zu === zu && e.rel === rel)), t: Date.now() };
}
export const findeKnoten = (N, text) => { const s = slug(text); if (N.knoten[s]) return s; const t = String(text || "").toLowerCase().trim(); return Object.keys(N.knoten).find((i) => N.knoten[i].n.toLowerCase() === t) || null; };

/* ---- Rückgängig (ab 22.12.2026): Es wird nur der Unterschied gemerkt und nur dort zurückgesetzt, wo seither niemand anderes etwas geändert hat. ---- */
const kanon = (x) => (x && typeof x === "object" ? (Array.isArray(x) ? "[" + x.map(kanon).join() + "]" : "{" + Object.keys(x).sort().filter((k) => x[k] !== undefined).map((k) => k + ":" + kanon(x[k])).join() + "}") : JSON.stringify(x));
const kid = (e) => e.von + "\u0001" + e.zu + "\u0001" + e.rel;
export function netzUnterschied(vor, nach) {
  const knoten = [];
  for (const id of new Set([...Object.keys(vor.knoten), ...Object.keys(nach.knoten)])) if (kanon(vor.knoten[id]) !== kanon(nach.knoten[id])) knoten.push({ id, vor: vor.knoten[id], nach: nach.knoten[id] });
  const v = new Set((vor.kanten || []).map(kid)), n = new Set((nach.kanten || []).map(kid));
  return { knoten, plus: (nach.kanten || []).filter((e) => !v.has(kid(e))), minus: (vor.kanten || []).filter((e) => !n.has(kid(e))) };
}
export function netzZurueck(N, d) {
  const knoten = { ...N.knoten }; let ausgelassen = 0;
  for (const x of d.knoten) {
    if (kanon(N.knoten[x.id]) !== kanon(x.nach)) { ausgelassen++; continue; }
    if (x.vor) knoten[x.id] = x.vor; else delete knoten[x.id];
  }
  const weg = new Set(d.plus.map(kid));
  let kanten = (N.kanten || []).filter((e) => !weg.has(kid(e)));
  const da = new Set(kanten.map(kid));
  for (const e of d.minus) if (!da.has(kid(e))) kanten.push(e);
  kanten = kanten.filter((e) => knoten[e.von] && knoten[e.zu]);
  return { netz: { ...N, knoten, kanten, t: Date.now() }, ausgelassen };
}
// Die eigene Änderung auf den frischen Serverstand legen (nicht das ganze Netz überschreiben): Was eine KI inzwischen gemerkt hat, bleibt.
export function netzAnwenden(N, d) {
  const knoten = { ...N.knoten };
  for (const x of d.knoten) {
    if (!x.nach) { delete knoten[x.id]; continue; }
    const da = knoten[x.id], neu = (da && x.vor ? (da.f || []).filter((f) => !(x.vor.f || []).includes(f) && !(x.nach.f || []).includes(f)) : []);
    knoten[x.id] = neu.length ? { ...x.nach, f: [...(x.nach.f || []), ...neu] } : x.nach;
  }
  const weg = new Set(d.minus.map(kid)), kanten = (N.kanten || []).filter((e) => !weg.has(kid(e))), da = new Set(kanten.map(kid));
  for (const e of d.plus) if (!da.has(kid(e))) kanten.push(e);
  return { ...N, knoten, kanten: kanten.filter((e) => knoten[e.von] && knoten[e.zu]), t: Date.now() };
}
// Lesen und Schreiben in einem Schritt (Firestore-Transaktion); aendere(netz) liefert den neuen Stand
async function mitFrischemNetz(fs, ref, holeNetz, aendere) {
  if (!fs.runTransaction) return fs.setDoc(ref, aendere(holeNetz()));
  return fs.runTransaction(ref.firestore, async (t) => { const s = await t.get(ref); t.set(ref, aendere(s.exists() ? { knoten: {}, kanten: [], ...s.data() } : holeNetz())); });
}
const VERLAUF = []; let leiste = null, weg = 0;
export function merke(text, zurueck) { VERLAUF.push({ text, zurueck }); if (VERLAUF.length > 20) VERLAUF.shift(); zeigeLeiste(); }
export async function rueckgaengig() {
  const e = VERLAUF.pop(); if (!e) return;
  let m;
  try { m = (await e.zurueck()) || "Zurückgenommen: " + e.text; } catch (x) { VERLAUF.push(e); m = "Nicht zurückgenommen: " + (x.code || x.message); }
  zeigeLeiste(m);
}
function zeigeLeiste(meldung) {
  if (typeof document === "undefined" || !document.body) return;
  if (!leiste) { leiste = el("div", "", "ed-undo"); leiste.setAttribute("role", "status"); document.body.append(leiste);
    document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && VERLAUF.length && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "")) { e.preventDefault(); rueckgaengig(); } }); }
  const oben = VERLAUF[VERLAUF.length - 1];
  leiste.replaceChildren(el("span", meldung || (oben ? oben.text : "")), ...(oben ? [knopf("Rückgängig", rueckgaengig, "ak")] : []), knopf("✕", () => { leiste.hidden = true; }));
  leiste.lastChild.setAttribute("aria-label", "Hinweis schließen");
  leiste.hidden = false;
  clearTimeout(weg); weg = setTimeout(() => { leiste.hidden = true; }, 10000); // verdeckt sonst Knöpfe; Strg+Z geht weiter
}
// Netz speichern und den Schritt merken. holeNetz liefert den neuesten Stand (live), damit Rückgängig nichts Fremdes überschreibt.
export async function schreibeNetz(fs, ref, holeNetz, neu, text) {
  const d = netzUnterschied(holeNetz(), neu);
  await mitFrischemNetz(fs, ref, holeNetz, (frisch) => netzAnwenden(frisch, d));
  if (d.knoten.length || d.plus.length || d.minus.length) merke(text, async () => { let r; await mitFrischemNetz(fs, ref, holeNetz, (frisch) => (r = netzZurueck(frisch, d)).netz); return r.ausgelassen ? "Teilweise zurückgenommen: " + r.ausgelassen + " Eintrag wurde seither anders geändert." : ""; });
}

/* ---- Fristen: Countdown (nur hier im Bearbeiten-Bereich, nie auf der Hauptseite) ---- */
export function frist(k, jetzt = new Date()) {
  const heute = Date.UTC(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate()), alle = [];
  for (const f of [k.n, ...(k.f || [])]) for (const m of String(f || "").matchAll(/(\d{4})-(\d{2})-(\d{2})/g)) { const t = Date.UTC(+m[1], +m[2] - 1, +m[3]); if (new Date(t).getUTCDate() === +m[3]) alle.push(t); }
  if (!alle.length) return null;
  const vorn = alle.filter((t) => t >= heute), t = vorn.length ? Math.min(...vorn) : Math.max(...alle), tage = Math.round((t - heute) / 864e5);
  return { t, tage, text: tage === 0 ? "heute" : tage === 1 ? "morgen" : tage === -1 ? "gestern" : tage > 0 ? "in " + tage + " Tagen" : "vor " + -tage + " Tagen" };
}
// Sortierung: kommende zuerst (nächste oben), dann vergangene (neueste oben), ohne Datum ans Ende
export const fristRang = (k, jetzt) => { const f = frist(k, jetzt); return !f ? 2e6 : f.tage >= 0 ? f.tage : 1e6 - f.tage; };

/* Formular für einen Knoten (neu oder ändern). fertig(werte) wird beim Speichern gerufen und liefert Text bei Fehler. */
export function knotenFormular(k, { fertig, abbruch, loeschen, vorbelegt }) {
  const f = el("form", "", "ed-form"), n = el("input", "", "", { type: "text", maxlength: "60", placeholder: "Name, z. B. Prüfungsanmeldung" }), typ = auswahl(Object.entries(TYPEN), (k && k.typ) || (vorbelegt && vorbelegt.typ) || "fakt"),
    p = auswahl(NETZ_P.map((v) => [v, PROJEKTE[v]]), (k && k.p) || (vorbelegt && vorbelegt.p) || ""), a = el("input", "", "", { type: "text", placeholder: "Auch bekannt als (mit Komma getrennt)" }), fa = el("textarea", "", "", { rows: "5", placeholder: "Eine Info pro Zeile. Bei Fristen mit Datum JJJJ-MM-TT, z. B. „Abgabe 2027-01-13“." });
  n.value = (k && k.n) || ""; a.value = ((k && k.a) || []).join(", "); fa.value = ((k && k.f) || []).map(glatt).join("\n"); const basis = k ? [...(k.f || [])] : null;
  const meld = el("p", "", "leise"), sp = el("button", "Speichern", "ak"); sp.type = "submit";
  f.append(feld("Name", n), feld("Art", typ), feld("Projekt", p), feld("Auch", a), feld("Infos", fa), meld, el("div"));
  f.lastChild.append(sp, knopf("Abbrechen", abbruch), ...(loeschen ? [knopf("Vergessen", loeschen, "ghost warn")] : []));
  f.onsubmit = async (e) => { e.preventDefault(); sp.disabled = true; meld.textContent = "Speichert …"; const r = await fertig({ n: n.value, typ: typ.value, p: p.value, a: a.value, f: fa.value, basis }); sp.disabled = false; meld.textContent = r || ""; };
  return f;
}

/* ---- Die Panels ---- */
export function zeigeInfos(box, { fs, db, uid, idToken }) {
  const ref = (n) => fs.doc(db, "nutzer", uid, "daten", n), D = { N: { knoten: {}, kanten: [] }, auf: {} }, S = { gruppe: "regel", p: "", suche: "", offen: null };
  const wurzel = el("div", "", "ed-wurzel"); box.append(wurzel);
  const gedP = el("section", "", "panel"), aufP = el("section", "", "panel"), dateiP = el("section", "", "panel"); wurzel.append(gedP, aufP, dateiP);
  const speichereNetz = (n, text) => schreibeNetz(fs, ref("ki-gedaechtnis"), () => D.N, n, text);
  /* (1) Gedächtnis */
  function zeichneGed() {
    const N = D.N, gr = GRUPPEN.find((g) => g[0] === S.gruppe) || GRUPPEN[0], q = slug(S.suche);
    gedP.replaceChildren(el("h4", "Gedächtnis bearbeiten"), el("p", "Regeln, Fristen, offene Punkte und Entscheidungen für alle KIs. Änderungen sind sofort für Claude, Codex und Gemini sichtbar.", "leise"));
    const kopf = el("div", "", "chips"); for (const g of GRUPPEN) kopf.append(knopf(g[1], () => { S.gruppe = g[0]; S.offen = null; zeichneGed(); }, "chip" + (g[0] === S.gruppe ? " an" : "")));
    const sp = auswahl(NETZ_P.map((v) => [v, v ? PROJEKTE[v] : "alle Projekte"]), S.p), su = el("input", "", "", { type: "search", placeholder: "Filtern …" }); su.value = S.suche;
    sp.onchange = () => { S.p = sp.value; zeichneGed(); }; su.onchange = () => { S.suche = su.value; zeichneGed(); };
    const neu = knopf("+ Neu", () => { S.offen = "+"; zeichneGed(); }, "ak"); const z = el("div", "", "zeile"); z.append(sp, su, neu); gedP.append(kopf, z);
    const abbruch = () => { S.offen = null; zeichneGed(); };
    if (S.offen === "+") gedP.append(knotenFormular(null, { vorbelegt: { typ: gr[2][0] || "fakt", p: S.p }, abbruch, fertig: async (w) => { const r = knotenSpeichern(D.N, null, w); if (r.fehler) return r.fehler; try { await speichereNetz(r.netz, "Angelegt: " + r.netz.knoten[r.id].n); S.offen = null; zeichneGed(); } catch (x) { return "Nicht gespeichert: " + (x.code || x.message); } } }));
    let ids = Object.keys(N.knoten).filter((id) => (gr[0] === "neu" ? (N.knoten[id].t || 0) > Date.now() - 7 * 864e5 : gr[2].includes(N.knoten[id].typ)) && (!S.p || N.knoten[id].p === S.p) && (!q || slug([N.knoten[id].n, ...(N.knoten[id].f || [])].join(" ")).includes(q)));
    ids.sort((a, b) => (S.gruppe === "termin" ? fristRang(N.knoten[a]) - fristRang(N.knoten[b]) : (N.knoten[b].t || 0) - (N.knoten[a].t || 0)));
    gedP.append(el("p", ids.length + " Einträge", "leise"));
    const ul = el("ul", "", "ed-liste");
    for (const id of ids.slice(0, 80)) {
      const k = N.knoten[id], li = el("li"); ul.append(li);
      if (S.offen === id) { li.append(knotenFormular(k, { abbruch,
        fertig: async (w) => { const r = knotenSpeichern(D.N, id, w); if (r.fehler) return r.fehler; try { await speichereNetz(r.netz, "Geändert: " + r.netz.knoten[r.id].n); S.offen = null; zeichneGed(); } catch (x) { return "Nicht gespeichert: " + (x.code || x.message); } },
        loeschen: id === "fabian" ? null : async () => { if (!confirm("„" + k.n + "“ aus dem Gedächtnis löschen?")) return; const n = knotenLoeschen(D.N, id); if (n) try { await speichereNetz(n, "Vergessen: " + k.n); S.offen = null; zeichneGed(); } catch (x) { alert("Nicht gelöscht: " + (x.code || x.message)); } } })); continue; }
      const kopfz = el("div", "", "ed-kopf"); const fr = k.typ === "termin" ? frist(k) : null;
      kopfz.append(el("b", k.n), ...(fr ? [el("span", fr.text, "ed-frist" + (fr.tage < 0 ? " vorbei" : fr.tage <= 3 ? " bald" : ""))] : []), el("span", " " + (TYPEN[k.typ] || k.typ) + (k.p ? " · " + (PROJEKTE[k.p] || k.p) : "") + (k.w ? " · von " + k.w : ""), "leise"), knopf("Bearbeiten", () => { S.offen = id; zeichneGed(); }));
      li.append(kopfz); if ((k.f || []).length) { const u = el("ul"); for (const f of k.f) u.append(el("li", f)); li.append(u); }
      if ((k.frueher || []).length) { const d = el("details"); d.append(el("summary", "Früher (" + k.frueher.length + ")", "leise")); const u = el("ul", "", "leise"); for (const f of k.frueher) u.append(el("li", f)); d.append(u); li.append(d); }
    }
    gedP.append(ul); if (ids.length > 80) gedP.append(el("p", "Nur die ersten 80 gezeigt: oben filtern.", "leise"));
  }
  /* (2) Aufträge */
  const STAND = { offen: "offen", arbeit: "in Arbeit", frage: "Rückfrage", erledigt: "erledigt" }, AN = { egal: "egal", claude: "Claude", codex: "Codex", gemini: "Gemini" };
  let aufOffen = null, zeigeErledigt = false;
  const eintrag = (id, o) => fs.setDoc(ref("auftraege"), { eintraege: { [id]: o } }, { mergeFields: [new fs.FieldPath("eintraege", id)] });
  const schreibeAuftrag = async (id, neu, text) => { const vor = D.auf[id]; await eintrag(id, neu); merke(text, async () => { await eintrag(id, vor || { ...neu, weg: true }); }); };
  function zeichneAuf() {
    aufP.replaceChildren(el("h4", "Aufträge bearbeiten"), el("p", "Claude, Codex und Gemini holen offene Aufträge ab (auftraege_lesen).", "leise"));
    const z = el("div", "", "zeile"), ch = el("input", "", "", { type: "checkbox" }); ch.checked = zeigeErledigt; ch.onchange = () => { zeigeErledigt = ch.checked; zeichneAuf(); };
    const lb = el("label", "", "leise"); lb.append(ch, document.createTextNode(" auch erledigte zeigen")); z.append(knopf("+ Neuer Auftrag", () => { aufOffen = "+"; zeichneAuf(); }, "ak"), lb); aufP.append(z);
    const form = (id, a) => {
      const f = el("form", "", "ed-form"), x = el("textarea", "", "", { rows: "4", placeholder: "Was soll gemacht werden?" }), an = auswahl(Object.entries(AN), a.an || "egal"), pr = auswahl(Object.entries(PROJEKTE), a.p || ""), s = auswahl(Object.entries(STAND), a.s || "offen"), e = el("textarea", "", "", { rows: "2", placeholder: "Ergebnis (optional)" }), m = el("p", "", "leise"), sp = el("button", "Speichern", "ak");
      x.value = a.x || ""; e.value = a.e || ""; sp.type = "submit"; f.append(feld("Auftrag", x), feld("Für", an), feld("Projekt", pr), feld("Stand", s), feld("Ergebnis", e), m, el("div")); f.lastChild.append(sp, knopf("Abbrechen", () => { aufOffen = null; zeichneAuf(); }), ...(id ? [knopf("Löschen", async () => { if (!confirm("Auftrag löschen?")) return; try { await schreibeAuftrag(id, { ...(D.auf[id] || a), weg: true }, "Auftrag gelöscht"); aufOffen = null; zeichneAuf(); } catch (er) { m.textContent = "Nicht gelöscht: " + (er.code || er.message); } }, "ghost warn")] : []));
      f.onsubmit = async (ev) => { ev.preventDefault(); const t = x.value.trim().slice(0, 4000); if (!t) { m.textContent = "Der Auftragstext fehlt."; return; }
        const nid = id || "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        // Nur übernehmen, was im Formular wirklich geändert wurde: Eine KI kann den Auftrag inzwischen bearbeitet haben
        const o = { ...((id && D.auf[id]) || a) }, setze = (k, wert, war) => { if (id && wert === war) return; if (wert) o[k] = wert; else delete o[k]; };
        setze("x", t, String(a.x || "").trim()); setze("an", an.value, a.an || "egal"); setze("s", s.value, a.s || "offen"); setze("p", pr.value, a.p || ""); setze("e", e.value.trim().slice(0, 4000), String(a.e || "").trim());
        o.t = o.t || Date.now(); o.te = Date.now(); delete o.weg;
        try { await schreibeAuftrag(nid, o, (id ? "Auftrag geändert: " : "Auftrag angelegt: ") + t.slice(0, 40)); aufOffen = null; zeichneAuf(); } catch (er) { m.textContent = "Nicht gespeichert: " + (er.code || er.message); } };
      return f;
    };
    if (aufOffen === "+") aufP.append(form(null, {}));
    const liste = Object.entries(D.auf).filter(([, a]) => a && !a.weg && (zeigeErledigt || a.s !== "erledigt")).sort((a, b) => (b[1].t || 0) - (a[1].t || 0)), ul = el("ul", "", "ed-liste");
    for (const [id, a] of liste.slice(0, 40)) { const li = el("li"); ul.append(li); if (aufOffen === id) { li.append(form(id, a)); continue; }
      const k = el("div", "", "ed-kopf"); k.append(el("b", (STAND[a.s] || "offen") + " · für " + (AN[a.an] || "egal") + (a.p ? " · " + (PROJEKTE[a.p] || a.p) : "")), el("span", " " + new Date(a.t || 0).toLocaleDateString("de-DE"), "leise"), knopf("Bearbeiten", () => { aufOffen = id; zeichneAuf(); })); li.append(k, el("p", String(a.x || "").slice(0, 400)), ...(a.e ? [el("p", "Ergebnis: " + String(a.e).slice(0, 300), "leise")] : [])); }
    aufP.append(ul, ...(liste.length ? [] : [el("p", "Keine Aufträge.", "leise")]));
  }
  /* (3) Projektstand: Dateien im Repo */
  const REPOS = [["klausurtrainer", "Klausurtrainer"], ["kraftbuch", "Kraftbuch"], ["ki-zentrale", "KI-Zentrale"], ["volleyball", "Volleyball"]], DATEIEN = ["UEBERGABE.md", "CLAUDE.md", "LIESMICH.md", "konzept.md"];
  function zeichneDatei() {
    const rs = auswahl(REPOS, "klausurtrainer"), ds = auswahl(DATEIEN.map((d) => [d, d]), "UEBERGABE.md"), ta = el("textarea", "", "ed-datei", { rows: "18", spellcheck: "false" }), m = el("p", "", "leise"), sp = knopf("Speichern (Commit auf main)", null, "ak"); let geladen = "";
    const api = async (opt, q) => { const r = await fetch("/api/repodatei" + (q || ""), { ...opt, headers: { authorization: "Bearer " + await idToken(), "content-type": "application/json" } }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.meldung || "Fehler " + r.status); return j; };
    let wo = null; // Repo und Datei des geladenen Textes
    const speichern = async (ziel, text, alt) => api({ method: "POST", body: JSON.stringify({ ...ziel, text, alt }) });
    const laden = async () => {
      if (wo && ta.value !== geladen && !confirm("Ungespeicherte Änderungen an " + wo.repo + "/" + wo.pfad + " verwerfen?")) { rs.value = wo.repo; ds.value = wo.pfad; return; }
      const ziel = { repo: rs.value, pfad: ds.value }; wo = null; m.textContent = "Lädt …"; sp.disabled = true;
      try { const j = await api({}, "?repo=" + ziel.repo + "&pfad=" + encodeURIComponent(ziel.pfad)); if (ziel.repo !== rs.value || ziel.pfad !== ds.value) return; ta.value = geladen = j.text; wo = ziel; m.textContent = j.text.length + " Zeichen geladen."; sp.disabled = false; }
      catch (e) { ta.value = geladen = ""; m.textContent = "Nicht geladen: " + e.message; } };
    rs.onchange = ds.onchange = laden;
    sp.onclick = async () => { if (!wo) return; if (ta.value === geladen) { m.textContent = "Nichts geändert."; return; } const ziel = wo, neu = ta.value, vorher = geladen; if (!confirm(ziel.repo + "/" + ziel.pfad + " speichern? Das ist ein Commit auf main (Markdown startet keinen GitHub-Lauf).")) return; sp.disabled = true; m.textContent = "Speichert …";
      try { await speichern(ziel, neu, vorher); geladen = neu; m.textContent = "Gespeichert.";
        merke("Datei gespeichert: " + ziel.repo + "/" + ziel.pfad, async () => { await speichern(ziel, vorher, neu); if (wo === ziel && ta.value === neu) ta.value = geladen = vorher; }); }
      catch (e) { m.textContent = "Nicht gespeichert: " + e.message; } sp.disabled = false; };
    const z = el("div", "", "zeile"); z.append(rs, ds, knopf("Neu laden", laden), sp);
    dateiP.replaceChildren(el("h4", "Projektstand & Übergaben (Dateien im Repo)"), el("p", "Die Übergabe-Dokumente, die jede Claude-Sitzung zuerst liest. Nur diese vier Dateien je Repo.", "leise"), z, ta, m);
    laden();
  }
  const abos = [fs.onSnapshot(ref("ki-gedaechtnis"), (d) => { D.N = d.exists() ? { knoten: {}, kanten: [], ...d.data() } : { knoten: {}, kanten: [] }; if (S.offen === null) zeichneGed(); }, (e) => gedP.replaceChildren(el("p", "Gedächtnis nicht lesbar: " + (e.code || e.message) + ". Seite neu laden.", "leise"))),
    fs.onSnapshot(ref("auftraege"), (d) => { D.auf = (d.exists() && d.data().eintraege) || {}; if (aufOffen === null) zeichneAuf(); }, (e) => aufP.replaceChildren(el("p", "Aufträge nicht lesbar: " + (e.code || e.message) + ". Seite neu laden.", "leise")))];
  zeichneGed(); zeichneAuf(); zeichneDatei();
  return () => abos.forEach((a) => a());
}
