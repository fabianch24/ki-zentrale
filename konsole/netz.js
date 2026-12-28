/* Gedächtnisnetz in der Konsole (ab 11.12.2026, umgezogen aus dem Klausurtrainer, dort entfernt).
   Liest nutzer/<uid>/daten/ki-gedaechtnis (Knoten, Kanten) live, zeigt es als Karte mit einem Kreis je Projekt (Suche, Pfad, „Vergessen“).
   Gepflegt wird das Netz von den Werkzeugen gedaechtnis_* der KI-Zentrale (alle Projekte, alle KIs), nicht von dieser Seite.
   Dateien: Quelle konsole/netz.js, bauen.py kopiert sie nach website/konsole-netz.js. Keine fremde Bibliothek. */
import { knotenFormular, knotenSpeichern, knotenLoeschen, kanteAnlegen, kanteLoeschen, findeKnoten, schreibeNetz } from "/konsole-edit.js";
import { menue, ebene } from "/konsole-ui.js";
const TYP = { person: "Person", ort: "Ort", organisation: "Organisation", projekt: "Projekt", fach: "Fach", vorlesung: "Vorlesung", literatur: "Literatur", konzept: "Begriff",
  vorliebe: "Vorliebe", ziel: "Ziel", termin: "Termin", aufgabe: "Aufgabe", ordner: "Ordner", datei: "Datei", regel: "Regel", ding: "Sonstiges", entscheidung: "Entscheidung", idee: "Idee", fakt: "Fakt", lektion: "Lektion", frage: "Frage", fehler: "Fehler", werkzeug: "Werkzeug", quelle: "Quelle" };
const ARBEIT = new Set(["ordner", "datei"]), NABE = new Set(["projekt", "organisation", "ort", "person", "aufgabe"]);
const PROJ = { klausurtrainer: ["Klausurtrainer", "#b86b00"], kraftbuch: ["Kraftbuch", "#14784f"], "ki-zentrale": ["KI-Zentrale", "#6b4fc4"], volleyball: ["Sideout", "#2364c4"], studium: ["Studium", "#c2402a"], privat: ["Privat", "#a23b82"], allgemein: ["Allgemein", "#69707d"] };
const norm = (x) => "-" + String(x || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") + "-";
const el = (tag, txt, cls, attr) => { const e = document.createElement(tag); if (txt != null && txt !== "") e.textContent = txt; if (cls) e.className = cls; if (attr) for (const k in attr) e.setAttribute(k, attr[k]); return e; };

function teile(N, nur) { // Zusammenhangsteile; der mit „fabian“ (sonst der größte) ist der Hauptteil
  const nach = new Map(Object.keys(N.knoten).filter((id) => !nur || nur.has(id)).map((id) => [id, []])), t = [], drin = new Set();
  for (const e of N.kanten) if (nach.has(e.von) && nach.has(e.zu)) { nach.get(e.von).push(e.zu); nach.get(e.zu).push(e.von); }
  for (const id of nach.keys()) { if (drin.has(id)) continue; const teil = [id], offen = [id]; drin.add(id);
    while (offen.length) for (const x of nach.get(offen.pop())) if (!drin.has(x)) { drin.add(x); teil.push(x); offen.push(x); } t.push(teil); }
  t.sort((a, b) => b.includes("fabian") - a.includes("fabian") || b.length - a.length);
  return new Set(t[0] || []);
}
function projektVon(k) { return k.p && PROJ[k.p] ? k.p : k.typ === "fach" || k.typ === "vorlesung" ? "studium" : ""; }
function farben(N, ids, kanten) { // Farbe = Projekt (Feld p); Knoten ohne p erben vom nächsten Knoten mit Projekt (höchstens drei Schritte, nicht über Fabian)
  const nach = new Map(ids.map((id) => [id, []])), abstand = new Map(), zu = new Map();
  for (const e of kanten) if (nach.has(e.von) && nach.has(e.zu)) { nach.get(e.von).push(e.zu); nach.get(e.zu).push(e.von); }
  const quellen = ids.filter((id) => projektVon(N.knoten[id]));
  for (const f of quellen) { const d = new Map([[f, 0]]), offen = [f];
    while (offen.length) { const a = offen.shift(); if (d.get(a) >= 3) continue; for (const b of nach.get(a)) if (!d.has(b) && b !== "fabian" && !projektVon(N.knoten[b])) { d.set(b, d.get(a) + 1); offen.push(b); } }
    for (const [id, x] of d) abstand.set(id, [...(abstand.get(id) || []), [projektVon(N.knoten[f]), x]]); }
  for (const id of ids) { const own = projektVon(N.knoten[id]); if (own) { zu.set(id, own); continue; } const l = (abstand.get(id) || []).sort((a, b) => a[1] - b[1]); if (l.length && (l.length === 1 || l[0][1] < l[1][1] || l[0][0] === l[1][0])) zu.set(id, l[0][0]); }
  const benutzt = [...new Set([...zu.values()])];
  return { projekt: zu, faecher: benutzt, farbe: new Map(benutzt.map((q) => [q, PROJ[q][1]])), name: (q) => PROJ[q][0], von: (id) => (zu.has(id) ? PROJ[zu.get(id)][1] : id === "fabian" ? "#16181d" : PROJ.allgemein[1]) };
}
const PUNKT = 26, GOLD = Math.PI * (3 - Math.sqrt(5)); // Abstand zweier Punkte in Kartenmaßen
// Ein Kreis je Projekt, die Punkte darin spiralförmig (wichtigste in der Mitte), die Kreise ohne Überlappung gepackt. hoch = Höhe/Breite der Fläche.
export function anordnen(ids, gruppeVon, hoch) {
  const g = new Map(); for (const id of ids) { const q = gruppeVon(id); if (!g.has(q)) g.set(q, []); g.get(q).push(id); }
  const kreise = [...g].map(([q, l]) => ({ q, l, r: PUNKT * 0.6 * Math.sqrt(l.length) + 24 })).sort((a, b) => b.r - a.r), fertig = [], pos = new Map(), h = Math.max(0.6, Math.min(1.8, hoch || 1));
  for (const k of kreise) {
    let best = null;
    if (!fertig.length) best = { x: 0, y: 0 };
    else for (const f of fertig) for (let w = 0; w < 48; w++) { const a = (w / 48) * 2 * Math.PI, x = f.x + Math.cos(a) * (f.r + k.r + 18), y = f.y + Math.sin(a) * (f.r + k.r + 18);
      if (fertig.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + k.r + 16)) continue;
      const d = Math.hypot(x * h, y); if (!best || d < best.d) best = { x, y, d }; }
    k.x = best.x; k.y = best.y; fertig.push(k);
    k.l.forEach((id, i) => { const r = i ? PUNKT * 0.6 * Math.sqrt(i + 0.4) : 0, a = i * GOLD; pos.set(id, { x: k.x + Math.cos(a) * r, y: k.y + Math.sin(a) * r + 6 }); });
  }
  const rand = fertig.length ? { l: Math.min(...fertig.map((k) => k.x - k.r)), r: Math.max(...fertig.map((k) => k.x + k.r)), o: Math.min(...fertig.map((k) => k.y - k.r)), u: Math.max(...fertig.map((k) => k.y + k.r)) } : { l: -1, r: 1, o: -1, u: 1 };
  return { pos, kreise: fertig, rand };
}

export function zeigeNetz(box, { fs, db, uid }) {
  const ref = fs.doc(db, "nutzer", uid, "daten", "ki-gedaechtnis");
  const Z = { N: { knoten: {}, kanten: [] }, sel: null, pfad: [], ordner: false, suche: "", bearb: null, blick: { zoom: 1, px: 0, py: 0 }, lage: null };
  Z.ordner = true; // ab 14.12.2026 (Fabian): Ordner und Dateien immer sichtbar, kein Schalter
  const wurzel = el("section", "", "netz-buehne"); box.append(wurzel);
  const kopf = el("div"), rahmen = el("div"), info = el("div"), chips = el("div", "", "chips"), detail = el("div"), suchfeld = el("input", "", "", { type: "search", placeholder: "Im Gedächtnis suchen …" });
  const treffer = el("div", "", "chips"), lose = el("div");
  const oben = el("div", "", "netz-oben"), zoomer = el("div", "", "netz-zoom"), karte = el("div", "", "netz-karte");
  suchfeld.placeholder = "Suche im Gedächtnis …"; suchfeld.setAttribute("aria-label", "Im Gedächtnis suchen");
  oben.append(suchfeld, info, treffer); karte.append(kopf, detail);
  wurzel.append(rahmen, oben, zoomer, karte);
  for (const [t, n, f] of [["+", "Näher", 1.35], ["−", "Weiter weg", 1 / 1.35], ["⟲", "Ansicht zurücksetzen", 0]]) { const b = el("button", t, "", { "aria-label": n }); b.type = "button"; b.onclick = () => { const bl = Z.blick; if (f) bl.zoom = Math.max(0.4, Math.min(8, (bl.zoom || 1) * f)); else { bl.zoom = 1; bl.px = 0; bl.py = 0; } if (Z.male) Z.male(); }; zoomer.append(b); }
  suchfeld.oninput = () => { Z.suche = suchfeld.value; liste(); };
  const waehle = (id, weiter) => { if (!id) { Z.sel = null; Z.pfad = []; } else { const i = Z.pfad.indexOf(id); Z.pfad = !weiter ? [id] : i >= 0 ? Z.pfad.slice(0, i + 1) : [...Z.pfad, id].slice(-8); Z.sel = id; } zeichneAlles(); };
  const knopfFuer = (id, cls) => { const b = el("button", Z.N.knoten[id].n, cls || "chip" + (id === Z.sel ? " an" : "")); b.type = "button"; b.onclick = () => waehle(id === Z.sel ? null : id, false); return b; };
  function liste() {
    const N = Z.N, q = norm(Z.suche).slice(1, -1); treffer.replaceChildren();
    if (!q) return;
    const t = Object.entries(N.knoten).filter(([id, k]) => norm([k.n, ...(k.a || []), ...(k.f || [])].join(" ")).includes(q)).slice(0, 30);
    treffer.append(...(t.length ? t.map(([id]) => knopfFuer(id)) : [el("span", "Nichts gefunden.", "leise")]));
  }
  async function vergiss(id) {
    const k = Z.N.knoten[id]; if (!k || id === "fabian") return;
    const n = { ...Z.N, knoten: { ...Z.N.knoten }, kanten: Z.N.kanten.filter((e) => e.von !== id && e.zu !== id), t: Date.now() }; delete n.knoten[id]; if (Z.sel === id) { Z.sel = null; Z.pfad = []; }
    try { await schreibeNetz(fs, ref, () => Z.N, n, "Vergessen: " + k.n); } catch (x) { alert("Nicht gelöscht: " + (x.code || x.message)); }
  }
  function zeichneAlles() {
    const N = Z.N, alle = Object.keys(N.knoten), grad = {}; for (const e of N.kanten) { grad[e.von] = (grad[e.von] || 0) + 1; grad[e.zu] = (grad[e.zu] || 0) + 1; }
    kopf.replaceChildren(); karte.hidden = !(Z.sel && N.knoten[Z.sel]);
    if (!karte.hidden && !Z.ab) Z.ab = ebene(() => { Z.bearb = Z.form = null; waehle(null); }); else if (karte.hidden && Z.ab) { Z.ab(); Z.ab = null; }
    rahmen.replaceChildren(); chips.replaceChildren(); detail.replaceChildren(); lose.replaceChildren(); info.replaceChildren();
    if (!alle.length) { info.append(el("p", "Noch leer. Claude, Codex und Gemini füllen es über die Werkzeuge gedaechtnis_merken und gedaechtnis_weg.", "leise")); return; }
    const haupt = teile(N), arbeit = alle.filter((id) => ARBEIT.has(N.knoten[id].typ)).length;
    const bild = teile(N, new Set(alle.filter((id) => haupt.has(id) && (Z.ordner || !ARBEIT.has(N.knoten[id].typ)))));
    const rangFn = (a, b) => (grad[b] || 0) - (grad[a] || 0) || (N.knoten[b].t || 0) - (N.knoten[a].t || 0), sort = [...bild].sort(rangFn);
    // Ab 14.12.2026 (Fabian: alle vier Projekte sichtbar): Hubs und Fabian immer, dann je Projekt die wichtigsten Knoten (Studium hat sonst fast alle Knoten)
    const F0 = farben(N, sort, N.kanten.filter((e) => bild.has(e.von) && bild.has(e.zu)));
    const gewaehlt = new Set(["fabian", ...Object.keys(PROJ)].filter((id) => bild.has(id) && N.knoten[id]));
    for (const q of Object.keys(PROJ)) { let c = 0; for (const id of sort) { if (c >= 24) break; if (!gewaehlt.has(id) && projektVon(N.knoten[id]) === q) { gewaehlt.add(id); c++; } } }
    { let c = 0; for (const id of sort) { if (c >= 20) break; if (!gewaehlt.has(id) && !F0.projekt.get(id) && !projektVon(N.knoten[id])) { gewaehlt.add(id); c++; } } } // ohne Projekt: wenige dazu
    // Keine frei schwebenden Punkte (Fabian 14.12.): Knoten ohne Nachbarn in der Auswahl bekommen ihren stärksten Nachbarn dazu, sonst fallen sie weg
    for (let runde = 0; runde < 2; runde++) { const hat = new Set(); for (const e of N.kanten) if (gewaehlt.has(e.von) && gewaehlt.has(e.zu) && e.von !== e.zu) { hat.add(e.von); hat.add(e.zu); }
      for (const id of [...gewaehlt]) { if (hat.has(id)) continue; const nb = N.kanten.filter((e) => (e.von === id || e.zu === id) && bild.has(e.von) && bild.has(e.zu)).map((e) => (e.von === id ? e.zu : e.von)).sort((a, b) => (grad[b] || 0) - (grad[a] || 0))[0]; if (nb && runde === 0) gewaehlt.add(nb); else if (runde === 1) gewaehlt.delete(id); } }
    const ids = sort.filter((id) => gewaehlt.has(id)), drin = new Set(ids);
    const kanten = N.kanten.filter((e) => drin.has(e.von) && drin.has(e.zu)), F = farben(N, ids, kanten);
    Z.b = wurzel.clientWidth; Z.h = wurzel.clientHeight;
    const B = Math.max(280, wurzel.clientWidth || 640), H = Math.max(280, wurzel.clientHeight || 460), sel = Z.sel && N.knoten[Z.sel] ? Z.sel : null;
    if (F.faecher.length) { const l = el("div", "", "netz-faecher"); for (const f of F.faecher) { const c = el("button", F.name(f), "netz-fach" + (sel === f ? " an" : "")); c.type = "button"; const i = el("i"); i.style.background = F.farbe.get(f); c.prepend(i); c.disabled = !N.knoten[f]; c.onclick = () => waehle(sel === f ? null : f, false); l.append(c); } info.append(l); }
    rahmen.append(karte2(ids, kanten, F, grad, sel, B, H));
    if (sel) {
      const k = N.knoten[sel], bez = N.kanten.filter((e) => (e.von === sel || e.zu === sel) && e.k !== "INFERRED"); // geschlossene (abgeleitete) Verbindungen in der Detailansicht ausgeblendet
      { const x = el("button", "Fertig", "ui-zu"); x.type = "button"; x.onclick = () => { Z.bearb = Z.form = null; waehle(null); }; detail.append(x); }
      detail.append(el("b", k.n), el("span", " " + (TYP[k.typ] || k.typ) + (k.p ? ", " + (PROJ[k.p] ? PROJ[k.p][0] : k.p) : "") + (k.w ? " · von " + k.w : ""), "leise"));
      if ((k.a || []).length) detail.append(el("p", "Auch: " + k.a.join(", "), "leise"));
      if ((k.f || []).length) { const u = el("ul"); for (const f of k.f) u.append(el("li", f)); detail.append(u); }
      if ((k.frueher || []).length) { const d = el("details"), u = el("ul", "", "leise"); d.append(el("summary", "Früher (" + k.frueher.length + ")", "leise"), u); for (const f of k.frueher) u.append(el("li", f)); detail.append(d); }
      if (bez.length) { const u = el("ul"); for (const e of bez) { const li = el("li"), a = e.von === sel ? e.zu : e.von, b = el("button", N.knoten[a].n, "chip"); b.type = "button"; b.onclick = () => waehle(a, true);
        li.append(...(e.von === sel ? [k.n + " " + e.rel + " ", b] : [b, " " + e.rel + " " + k.n]), el("span", e.k === "INFERRED" ? " (geschlossen)" : e.k === "AMBIGUOUS" ? " (unsicher)" : "", "leise"));
        if (Z.bearb === sel) { const x = el("button", "×", "ghost"); x.type = "button"; x.title = "Verbindung entfernen"; x.onclick = async () => { try { await schreibeNetz(fs, ref, () => Z.N, kanteLoeschen(Z.N, e.von, e.zu, e.rel), "Verbindung entfernt: " + e.rel); } catch (er) { detail.append(el("p", "Nicht gespeichert: " + er.code, "leise")); } }; li.append(x); } u.append(li); } detail.append(u); }
      const speichere = async (n, text) => { try { await schreibeNetz(fs, ref, () => Z.N, n, text); return ""; } catch (x) { return "Nicht gespeichert: " + (x.code || x.message); } };
      const eb = el("button", Z.bearb === sel ? "Bearbeiten schließen" : "Bearbeiten", "ghost"); eb.type = "button"; eb.onclick = () => { Z.bearb = Z.bearb === sel ? null : sel; Z.form = null; zeichneAlles(); }; const tasten = el("div", "", "ed-knoepfe"); tasten.append(eb); detail.append(tasten);
      if (Z.bearb === sel && Z.form && Z.form.id === sel) detail.append(Z.form.box); // offenes Formular behalten: Eingaben gehen beim Neuzeichnen nicht verloren
      else if (Z.bearb === sel) {
        const box = el("div"); Z.form = { id: sel, box }; detail.append(box);
        box.append(knotenFormular(k, { abbruch: () => { Z.bearb = Z.form = null; zeichneAlles(); },
          fertig: async (w) => { const r = knotenSpeichern(Z.N, sel, w); if (r.fehler) return r.fehler; const f = await speichere(r.netz, "Geändert: " + r.netz.knoten[r.id].n); if (!f) { Z.bearb = Z.form = null; Z.sel = r.id; Z.pfad = [r.id]; zeichneAlles(); } return f; } }));
        const kf = el("form", "", "ed-form"), ziel = el("input", "", "", { type: "text", placeholder: "Verbunden mit (Name eines Knotens)" }), rel = el("input", "", "", { type: "text", placeholder: "Beziehung, z. B. gehört zu", maxlength: "40" }), m = el("p", "", "leise"), ok = el("button", "Verbindung anlegen", "ghost"); ok.type = "submit";
        kf.append(el("b", "Neue Verbindung"), ziel, rel, ok, m);
        kf.onsubmit = async (e) => { e.preventDefault(); const zid = findeKnoten(Z.N, ziel.value); if (!zid) { m.textContent = "Kein Knoten mit diesem Namen."; return; } const n = kanteAnlegen(Z.N, sel, zid, rel.value); if (!n) { m.textContent = "Das geht nicht."; return; } m.textContent = (await speichere(n, "Verbindung angelegt")) || "Angelegt."; };
        box.append(kf);
      }
      if (sel !== "fabian") { const w = el("button", "Vergessen", "ghost warn"); w.type = "button"; w.onclick = () => { if (confirm("„" + k.n + "“ aus dem Gedächtnis löschen?")) vergiss(sel); }; tasten.append(w); }
    }
        liste();
  }
  function karte2(ids, kanten, F, grad, sel, B, H) {
    const N = Z.N, blick = Z.blick, dpr = Math.min(2, window.devicePixelRatio || 1), gruppeVon = (id) => F.projekt.get(id) || "allgemein";
    // Oben liegen Suchfeld und Filter über der Karte, unten die Zoom-Knöpfe
    const OBEN = oben.offsetHeight ? oben.offsetHeight + 16 : 104, UNTEN = 52, FH = Math.max(160, H - OBEN - UNTEN);
    const sig = ids.map((id) => id + ":" + gruppeVon(id)).join(",") + "|" + Math.round(FH / B * 5);
    if (!Z.lage || Z.lage.sig !== sig) Z.lage = { sig, ...anordnen(ids, gruppeVon, FH / B) };
    const L = Z.lage, pos = L.pos, mass = Math.min((B - 16) / (L.rand.r - L.rand.l), FH / (L.rand.u - L.rand.o), 1.7), cx = (L.rand.l + L.rand.r) / 2, cy = (L.rand.o + L.rand.u) / 2;
    const c = el("canvas", "", "", { role: "img", "aria-label": "Gedächtniskarte mit " + ids.length + " Einträgen, ein Kreis je Projekt" });
    c.width = Math.round(B * dpr); c.height = Math.round(H * dpr); c.style.cssText = "width:100%;height:100%;touch-action:pan-y";
    const pfad = Z.pfad.filter((id) => N.knoten[id]), pk = new Set(); for (let i = 1; i < pfad.length; i++) { pk.add(pfad[i - 1] + ">" + pfad[i]); pk.add(pfad[i] + ">" + pfad[i - 1]); }
    const nb = new Set(); if (sel) for (const e of kanten) { if (e.von === sel) nb.add(e.zu); if (e.zu === sel) nb.add(e.von); }
    let proj = new Map();
    const zeichne = () => {
      const ctx = c.getContext("2d"); if (!ctx) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, B, H); ctx.globalAlpha = 1;
      const m = mass * blick.zoom, mx = B / 2 + blick.px, my = OBEN + FH / 2 + blick.py, abb = (p) => ({ x: mx + (p.x - cx) * m, y: my + (p.y - cy) * m });
      proj = new Map();
      for (const id of ids) { const q = abb(pos.get(id)); q.r = Math.max(2.5, Math.min(11, 4 + (grad[id] || 0) * 0.55) * Math.min(1.5, Math.max(0.55, m))); proj.set(id, q); }
      for (const k of L.kreise) { const q = abb(k), farbe = PROJ[k.q] ? PROJ[k.q][1] : PROJ.allgemein[1]; ctx.beginPath(); ctx.arc(q.x, q.y, k.r * m, 0, 7); ctx.fillStyle = farbe + "14"; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = farbe + "33"; ctx.stroke(); }
      // Linien: ohne Auswahl nur ganz zart innerhalb eines Kreises, sonst die der Auswahl und des Weges
      for (const e of kanten) { const a = proj.get(e.von), b = proj.get(e.zu), an = pk.has(e.von + ">" + e.zu) || (sel && (e.von === sel || e.zu === sel)); if (!an && (sel || gruppeVon(e.von) !== gruppeVon(e.zu))) continue;
        ctx.strokeStyle = an ? "#16181d" : (F.farbe.get(gruppeVon(e.von)) || PROJ.allgemein[1]) + "2b"; ctx.lineWidth = an ? 1.6 : 1; ctx.setLineDash(an && e.k !== "EXTRACTED" ? [4, 4] : []); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ctx.setLineDash([]);
      for (const id of ids) { const q = proj.get(id); ctx.globalAlpha = sel && id !== sel && !nb.has(id) ? 0.25 : 1; ctx.fillStyle = F.von(id); ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = "#fff"; ctx.stroke(); if (id === sel) { ctx.lineWidth = 2.5; ctx.strokeStyle = "#16181d"; ctx.beginPath(); ctx.arc(q.x, q.y, q.r + 3, 0, 7); ctx.stroke(); } }
      ctx.globalAlpha = 1; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
      const belegt = [], frei = (x) => !belegt.some((b) => x.l < b.r && x.r > b.l && x.o < b.u && x.u > b.o);
      const schild = (t, x, y, schrift, farbe, muss) => { ctx.font = schrift; const w = ctx.measureText(t).width; x = Math.min(B - w / 2 - 4, Math.max(w / 2 + 4, x)); const bx = { l: x - w / 2 - 4, r: x + w / 2 + 4, o: y - 9, u: y + 9 };
        if (!muss && !frei(bx)) return false; belegt.push(bx); ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.strokeText(t, x, y); ctx.fillStyle = farbe; ctx.fillText(t, x, y); return true; };
      for (const k of L.kreise) { const q = abb(k); schild(PROJ[k.q] ? PROJ[k.q][0] : "Allgemein", q.x, q.y - k.r * m + 11, "700 13px system-ui,sans-serif", PROJ[k.q] ? PROJ[k.q][1] : PROJ.allgemein[1], true); }
      const rang = (id) => (id === sel ? 0 : pfad.includes(id) ? 1 : nb.has(id) ? 2 : 3);
      const wer = [...ids].filter((id) => id !== gruppeVon(id) && (rang(id) < 3 || (!sel && (blick.zoom > 1.6 || (grad[id] || 0) > 3)))).sort((a, b) => rang(a) - rang(b) || (grad[b] || 0) - (grad[a] || 0));
      let n = 0; const hoechstens = blick.zoom > 1.6 ? 60 : B < 500 ? 8 : 22;
      for (const id of wer) { if (n >= hoechstens && rang(id) === 3) break; const q = proj.get(id), name = N.knoten[id].n, t = name.length > 24 ? name.slice(0, 23) + "…" : name; if (q.x < 0 || q.x > B || q.y < 0 || q.y > H) continue;
        if (schild(t, q.x, q.y + q.r + 9, "500 12px system-ui,sans-serif", "#16181d", id === sel)) n++; }
    };
    const ruhe = () => {};
    let zug = null;
    const lokal = (ev) => { const r = c.getBoundingClientRect(); return { x: ((ev.clientX - r.left) * B) / r.width, y: ((ev.clientY - r.top) * H) / r.height }; };
    c.addEventListener("pointerdown", (ev) => { zug = { x: ev.clientX, y: ev.clientY, px: blick.px, py: blick.py, weit: false }; try { c.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ } ruhe(); });
    c.addEventListener("pointermove", (ev) => { if (!zug) return; const dx = ev.clientX - zug.x, dy = ev.clientY - zug.y; if (Math.abs(dx) + Math.abs(dy) > 5) zug.weit = true;
      blick.px = zug.px + dx; if (ev.pointerType === "mouse" || blick.zoom > 1) blick.py = zug.py + dy; zeichne(); });
    c.addEventListener("pointercancel", () => { zug = null; });
    const treffe = (ev) => { const m = lokal(ev); let best = null, bd = 1e9; for (const [id, q] of proj) { const d = Math.hypot(q.x - m.x, q.y - m.y); if (d < Math.max(20, q.r + 8) && d < bd) { bd = d; best = id; } } return best; };
    const punktMenue = (id, x, y) => { const k = N.knoten[id]; if (!k) return; menue({ titel: k.n, x, y, aktionen: [{ t: "Öffnen", f: () => waehle(id, false) }, { t: "Bearbeiten", f: () => { Z.bearb = id; Z.form = null; waehle(id, false); } },
      id === "fabian" ? null : { t: "Vergessen", warn: true, sicher: "Wirklich vergessen?", f: () => vergiss(id) }] }); };
    let lang = 0;
    const langAb = () => { clearTimeout(lang); lang = 0; };
    c.addEventListener("contextmenu", (ev) => { ev.preventDefault(); const id = treffe(ev); if (id && !zug?.weit) { zug = null; langAb(); punktMenue(id, ev.clientX, ev.clientY); } });
    c.addEventListener("pointerdown", (ev) => { if (ev.pointerType === "mouse") return; const id = treffe(ev); langAb(); if (id) lang = setTimeout(() => { zug = null; punktMenue(id, ev.clientX, ev.clientY); }, 450); });
    c.addEventListener("pointermove", (ev) => { if (zug && zug.weit) langAb(); });
    for (const art of ["pointerup", "pointercancel"]) c.addEventListener(art, langAb);
    c.addEventListener("wheel", (ev) => { ev.preventDefault(); const z0 = blick.zoom, z1 = Math.max(0.4, Math.min(8, z0 * Math.exp(-ev.deltaY * (ev.deltaMode === 1 ? 0.05 : 0.0016)))), m = lokal(ev), k = z1 / z0;
      blick.px = (m.x - B / 2) - (m.x - B / 2 - blick.px) * k; blick.py = (m.y - OBEN - FH / 2) - (m.y - OBEN - FH / 2 - blick.py) * k; blick.zoom = z1; ruhe(); zeichne(); }, { passive: false });
    // Zwei Finger am Handy: auf- und zuziehen zoomt um die Mitte der Finger
    let kneif = null;
    const paar = (ev) => { const [a, b] = ev.touches; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, ...lokal({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }) }; };
    c.addEventListener("touchstart", (ev) => { if (ev.touches.length !== 2) return; zug = null; langAb(); kneif = { ...paar(ev), zoom: blick.zoom, px: blick.px, py: blick.py }; ruhe(); }, { passive: true });
    c.addEventListener("touchmove", (ev) => { if (!kneif || ev.touches.length !== 2) return; ev.preventDefault(); const p = paar(ev), z = Math.max(0.4, Math.min(8, (kneif.zoom * p.d) / kneif.d)), k = z / kneif.zoom;
      blick.px = p.x - B / 2 - (kneif.x - B / 2 - kneif.px) * k; blick.py = p.y - OBEN - FH / 2 - (kneif.y - OBEN - FH / 2 - kneif.py) * k; blick.zoom = z; ruhe(); zeichne(); }, { passive: false });
    for (const art of ["touchend", "touchcancel"]) c.addEventListener(art, (ev) => { if (ev.touches.length < 2) kneif = null; });
    c.addEventListener("dblclick", () => { blick.zoom = 1; blick.px = 0; blick.py = 0; ruhe(); zeichne(); });
    c.addEventListener("pointerup", (ev) => { const war = zug; zug = null; if (!war || war.weit) return; const m = lokal(ev), x = m.x, y = m.y;
      let best = null, bd = 1e9; for (const [id, q] of proj) { const d = Math.hypot(q.x - x, q.y - y); if (d < Math.max(16, q.r + 6) && d < bd) { bd = d; best = id; } } waehle(best === Z.sel ? null : best, false); });
    Z.male = zeichne; zeichne();
    return c;
  }
  const ab = fs.onSnapshot(ref, (d) => { const x = d.exists() ? d.data() : {}; Z.N = { knoten: x.knoten || {}, kanten: Array.isArray(x.kanten) ? x.kanten : [], t: x.t || 0 }; zeichneAlles(); },
    (e) => { wurzel.replaceChildren(el("p", "Gedächtnis nicht lesbar: " + e.code, "leise")); });
  zeichneAlles();
  let rz = 0; const neuGroesse = () => { clearTimeout(rz); rz = setTimeout(() => { if (wurzel.isConnected && wurzel.clientWidth && (wurzel.clientWidth !== Z.b || Math.abs(wurzel.clientHeight - Z.h) > 90)) zeichneAlles(); }, 200); }; window.addEventListener("resize", neuGroesse);
  return () => { ab(); window.removeEventListener("resize", neuGroesse); wurzel.remove(); };
}
