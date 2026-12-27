/* Gedächtnisnetz in der Konsole (ab 11.12.2026, umgezogen aus dem Klausurtrainer, dort entfernt).
   Liest nutzer/<uid>/daten/ki-gedaechtnis (Knoten, Kanten) live, zeigt es als drehbares 3D-Netz mit Suche, Pfad und „Vergessen“.
   Gepflegt wird das Netz von den Werkzeugen gedaechtnis_* der KI-Zentrale (alle Projekte, alle KIs), nicht von dieser Seite.
   Dateien: Quelle konsole/netz.js, bauen.py kopiert sie nach website/konsole-netz.js. Keine fremde Bibliothek. */
import { knotenFormular, knotenSpeichern, knotenLoeschen, kanteAnlegen, kanteLoeschen, findeKnoten, schreibeNetz } from "/konsole-edit.js";
import { menue, ebene } from "/konsole-ui.js";
const TYP = { person: "Person", ort: "Ort", organisation: "Organisation", projekt: "Projekt", fach: "Fach", vorlesung: "Vorlesung", literatur: "Literatur", konzept: "Begriff",
  vorliebe: "Vorliebe", ziel: "Ziel", termin: "Termin", aufgabe: "Aufgabe", ordner: "Ordner", datei: "Datei", regel: "Regel", ding: "Sonstiges", entscheidung: "Entscheidung", idee: "Idee", fakt: "Fakt", lektion: "Lektion", frage: "Frage", fehler: "Fehler", werkzeug: "Werkzeug", quelle: "Quelle" };
const ARBEIT = new Set(["ordner", "datei"]), NABE = new Set(["projekt", "organisation", "ort", "person", "aufgabe"]);
const PROJ = { klausurtrainer: ["Klausurtrainer", "#ffba5c"], kraftbuch: ["Kraftbuch", "#7be3b5"], "ki-zentrale": ["KI-Zentrale", "#d9f95c"], volleyball: ["Sideout", "#6fb8ff"], studium: ["Studium", "#ff6b4a"], privat: ["Privat", "#c9a2ff"], allgemein: ["Allgemein", "#b7a58c"] };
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
  return { projekt: zu, faecher: benutzt, farbe: new Map(benutzt.map((q) => [q, PROJ[q][1]])), name: (q) => PROJ[q][0], von: (id) => (zu.has(id) ? PROJ[zu.get(id)][1] : id === "fabian" ? "#f7efe2" : "#a8957c") };
}
function anordnen3(ids, kanten) { // Fruchterman-Reingold in drei Dimensionen
  const n = ids.length, pos = new Map(), k = 2.4 / Math.cbrt(Math.max(1, n)), gold = Math.PI * (3 - Math.sqrt(5));
  ids.forEach((id, i) => { const y = 1 - (2 * (i + 0.5)) / Math.max(1, n), r = Math.sqrt(Math.max(0, 1 - y * y)), w = gold * i; pos.set(id, { x: Math.cos(w) * r, y, z: Math.sin(w) * r }); });
  let temp = 0.3;
  for (let it = 0; it < 220; it++) {
    const d = new Map(ids.map((id) => [id, { x: 0, y: 0, z: 0 }]));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = pos.get(ids[i]), b = pos.get(ids[j]); let dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
      const dist = Math.max(0.01, Math.hypot(dx, dy, dz)), f = (k * k) / dist; dx /= dist; dy /= dist; dz /= dist;
      const p = d.get(ids[i]), q = d.get(ids[j]); p.x += dx * f; p.y += dy * f; p.z += dz * f; q.x -= dx * f; q.y -= dy * f; q.z -= dz * f;
    }
    for (const e of kanten) {
      const a = pos.get(e.von), b = pos.get(e.zu); let dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
      const dist = Math.max(0.01, Math.hypot(dx, dy, dz)), f = (dist * dist) / k; dx /= dist; dy /= dist; dz /= dist;
      const p = d.get(e.von), q = d.get(e.zu); p.x -= dx * f; p.y -= dy * f; p.z -= dz * f; q.x += dx * f; q.y += dy * f; q.z += dz * f;
    }
    for (const id of ids) { const p = pos.get(id), v = d.get(id), len = Math.max(0.0001, Math.hypot(v.x, v.y, v.z)), m = Math.min(len, temp) / len; p.x += v.x * m; p.y += v.y * m; p.z += v.z * m; }
    temp *= 0.965;
  }
  const mitte = { x: 0, y: 0, z: 0 }; for (const p of pos.values()) { mitte.x += p.x / n; mitte.y += p.y / n; mitte.z += p.z / n; }
  const radien = []; for (const p of pos.values()) { p.x -= mitte.x; p.y -= mitte.y; p.z -= mitte.z; radien.push(Math.hypot(p.x, p.y, p.z)); }
  radien.sort((a, b) => a - b);
  const mass = Math.max(0.0001, radien[Math.floor((radien.length - 1) * 0.85)]);
  for (const p of pos.values()) { const r = Math.hypot(p.x, p.y, p.z) / mass, f = r > 1.15 ? 1.15 / r : 1; p.x *= f / mass; p.y *= f / mass; p.z *= f / mass; }
  return pos;
}

export function zeigeNetz(box, { fs, db, uid }) {
  const ref = fs.doc(db, "nutzer", uid, "daten", "ki-gedaechtnis");
  const Z = { N: { knoten: {}, kanten: [] }, sel: null, pfad: [], ordner: false, suche: "", bearb: null, blick: { yaw: 0.6, pitch: -0.3 }, lage: null, ruhe: 0 };
  Z.ordner = true; // ab 14.12.2026 (Fabian): Ordner und Dateien immer sichtbar, kein Schalter
  const wurzel = el("section", "", "netz-buehne"); box.append(wurzel);
  const kopf = el("div"), rahmen = el("div"), info = el("div"), chips = el("div", "", "chips"), detail = el("div"), suchfeld = el("input", "", "", { type: "search", placeholder: "Im Gedächtnis suchen …" });
  const treffer = el("div", "", "chips"), lose = el("div");
  const oben = el("div", "", "netz-oben"), zoomer = el("div", "", "netz-zoom"), karte = el("div", "", "netz-karte");
  suchfeld.placeholder = "Suche im Gedächtnis …"; suchfeld.setAttribute("aria-label", "Im Gedächtnis suchen");
  oben.append(suchfeld, info, treffer); karte.append(kopf, detail);
  wurzel.append(rahmen, oben, zoomer, karte);
  for (const [t, n, f] of [["+", "Näher", 1.35], ["−", "Weiter weg", 1 / 1.35], ["⟲", "Ansicht zurücksetzen", 0]]) { const b = el("button", t, "", { "aria-label": n }); b.type = "button"; b.onclick = () => { const bl = Z.blick; if (f) bl.zoom = Math.max(0.4, Math.min(8, (bl.zoom || 1) * f)); else { bl.zoom = 1; bl.px = 0; bl.py = 0; } Z.ruhe = Date.now() + 5000; if (Z.male) Z.male(); }; zoomer.append(b); }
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
    const virt = []; for (const id of ids) { const q = F.projekt.get(id); if (q && q !== id && drin.has(q)) virt.push({ von: id, zu: q }); }
    rahmen.append(netz3(ids, kanten, F.von, grad, sel, new Set([...Object.keys(PROJ).filter((q) => drin.has(q)), ...ids.slice(0, B < 500 ? 8 : 16), ...(sel ? [sel] : [])]), B, H, virt));
    if (F.faecher.length) { const l = el("div", "", "netz-faecher"); for (const f of F.faecher) { const c = el("button", F.name(f), "netz-fach" + (sel === f ? " an" : "")); c.type = "button"; const i = el("i"); i.style.background = F.farbe.get(f); c.prepend(i); c.disabled = !N.knoten[f]; c.onclick = () => waehle(sel === f ? null : f, false); l.append(c); } info.append(l); }
    if (sel) {
      const k = N.knoten[sel], bez = N.kanten.filter((e) => (e.von === sel || e.zu === sel) && e.k !== "INFERRED"); // geschlossene (abgeleitete) Verbindungen in der Detailansicht ausgeblendet
      { const x = el("button", "Fertig", "ui-zu"); x.type = "button"; x.onclick = () => { Z.bearb = Z.form = null; waehle(null); }; detail.append(x); }
      detail.append(el("b", k.n), el("span", " " + (TYP[k.typ] || k.typ) + (k.p ? " · " + (PROJ[k.p] ? PROJ[k.p][0] : k.p) : "") + (k.w ? " · von " + k.w : ""), "leise"));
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
  function netz3(ids, kanten, farbe, grad, sel, beschriftet, B, H, virt) {
    const N = Z.N, sig = (virt || []).length + "|" + ids.join(",") + "|" + kanten.map((e) => e.von + ">" + e.zu).join(","), blick = Z.blick, dpr = Math.min(1.5, window.devicePixelRatio || 1);
    if (!Z.lage || Z.lage.sig !== sig) Z.lage = { sig, pos: anordnen3(ids, [...kanten, ...(virt || [])]) };
    const pos = Z.lage.pos, c = el("canvas", "", "", { role: "img", "aria-label": "Netz mit " + ids.length + " Knoten, drehbar" });
    c.width = Math.round(B * dpr); c.height = Math.round(H * dpr); c.style.cssText = "width:100%;height:100%;touch-action:pan-y";
    const pfad = Z.pfad.filter((id) => N.knoten[id]), pk = new Set(); for (let i = 1; i < pfad.length; i++) { pk.add(pfad[i - 1] + ">" + pfad[i]); pk.add(pfad[i] + ">" + pfad[i - 1]); }
    const nb = new Set(); if (sel) for (const e of kanten) { if (e.von === sel) nb.add(e.zu); if (e.zu === sel) nb.add(e.von); }
    const T = { linie: "rgba(244,224,188,.34)", blau: "#ffba5c", tinte: "#f7efe2", papier: "#0b0907" };
    let proj = new Map();
    blick.zoom = blick.zoom || 1; blick.px = blick.px || 0; blick.py = blick.py || 0;
    const bgC = document.createElement("canvas"); bgC.width = Math.round(B * dpr); bgC.height = Math.round(H * dpr);
    { const g2 = bgC.getContext("2d"); g2.scale(dpr, dpr); let z = 7; const zuf = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
      for (let i = 0; i < 90; i++) { g2.fillStyle = "rgba(255,214,150," + (0.08 + zuf() * 0.3).toFixed(2) + ")"; g2.beginPath(); g2.arc(zuf() * B, zuf() * H, 0.5 + zuf(), 0, 7); g2.fill(); } }
    const sprites = new Map(), glow = (farbe) => { let sp = sprites.get(farbe); if (!sp) { sp = document.createElement("canvas"); sp.width = sp.height = 64; const g = sp.getContext("2d"), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, farbe); r.addColorStop(0.35, farbe + "55"); r.addColorStop(1, farbe + "00"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); sprites.set(farbe, sp); } return sp; };
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zeichne = () => {
      const ctx = c.getContext("2d"); if (!ctx) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.clearRect(0, 0, B, H);
      ctx.drawImage(bgC, 0, 0, B, H);
      const zt = still ? 0 : Date.now() / 1000, cy = Math.cos(blick.yaw), sy = Math.sin(blick.yaw), cp = Math.cos(blick.pitch), sp = Math.sin(blick.pitch), R = Math.min(B * 0.4, H * (B > 700 ? 0.31 : 0.32)) * blick.zoom, D = 3.4, mx = B / 2 + blick.px, my = H / 2 + blick.py + (B > 700 ? -H * 0.06 : 44); proj = new Map();
      const abb = (p) => { const x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy, y2 = p.y * cp - z1 * sp, z2 = p.y * sp + z1 * cp, f = D / (D - z2); return { x: mx + x1 * R * f, y: my + y2 * R * f, f, z: z2, r: 0 }; };
      for (const id of ids) proj.set(id, abb(pos.get(id)));
      const tiefe = (z) => Math.min(1, Math.max(0, (z + 1) / 2));
      // holografische Ringe (Tiefenwirkung)
      ctx.lineWidth = 1; for (const [r0, ebene, al] of [[0.62, 0, 0.14], [1.0, 0, 0.1], [0.8, 1, 0.1]]) { ctx.strokeStyle = "rgba(255,186,92," + al + ")"; ctx.setLineDash(ebene ? [3, 6] : []); ctx.beginPath(); for (let k = 0; k <= 72; k++) { const w = (k / 72) * 2 * Math.PI, q = abb(ebene ? { x: 0, y: Math.cos(w) * r0, z: Math.sin(w) * r0 } : { x: Math.cos(w) * r0, y: 0, z: Math.sin(w) * r0 }); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); } ctx.setLineDash([]);
      let ei = 0;
      for (const e of kanten) { const a = proj.get(e.von), b = proj.get(e.zu), auf = pk.has(e.von + ">" + e.zu), an = auf || (sel && (e.von === sel || e.zu === sel)), t = tiefe((a.z + b.z) / 2);
        ctx.globalAlpha = an ? 1 : 0.22 + 0.4 * t; ctx.strokeStyle = an ? T.blau : T.linie; ctx.lineWidth = (auf ? 2.6 : an ? 1.9 : 1) + Math.min(1.5, Math.log2(e.z || 1) * 0.4);
        ctx.setLineDash(e.k !== "EXTRACTED" ? [4, 5] : []); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
        // Datenstrom: Lichtpunkt wandert entlang der Verbindung
        if (!still && (ei < 160 || an)) { const u = (zt * (an ? 0.5 : 0.22) + ((ei * 0.6180339) % 1)) % 1, gx = a.x + (b.x - a.x) * u, gy = a.y + (b.y - a.y) * u, gr = (an ? 11 : 7) * (0.6 + t * 0.6); ctx.globalAlpha = (an ? 1 : 0.35 + 0.5 * t); ctx.drawImage(glow("#ffba5c"), gx - gr, gy - gr, gr * 2, gr * 2); }
        ei++; }
      ctx.setLineDash([]);
      let ni = 0;
      for (const id of [...ids].sort((a, b) => proj.get(a).z - proj.get(b).z)) { const q = proj.get(id), puls = still ? 1 : 1 + 0.06 * Math.sin(zt * 2.2 + ni++); q.r = (5 + Math.min(9, (grad[id] || 0) * 1.3)) * q.f * Math.sqrt(blick.zoom) * puls;
        const fc = farbe(id), hex = /^#[0-9a-f]{6}$/i.test(fc); ctx.globalAlpha = id === sel || nb.has(id) ? 1 : 0.4 + 0.6 * tiefe(q.z);
        if (hex) { const gr = q.r * (id === sel ? 5 : 3.4); ctx.drawImage(glow(fc), q.x - gr, q.y - gr, gr * 2, gr * 2); }
        ctx.fillStyle = fc; ctx.globalAlpha *= 0.28; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 2 * Math.PI); ctx.fill();
        ctx.globalAlpha = id === sel || nb.has(id) ? 1 : 0.5 + 0.5 * tiefe(q.z); ctx.lineWidth = id === sel ? 2.6 : 1.6; ctx.strokeStyle = id === sel ? "#ffffff" : fc; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 2 * Math.PI); ctx.stroke();
        ctx.fillStyle = "#fff6e8"; ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.4, q.r * 0.34), 0, 2 * Math.PI); ctx.fill();
        if (id === sel) { const ph = (Date.now() % 2000) / 2000; ctx.globalAlpha = 1 - ph; ctx.lineWidth = 1.5; ctx.strokeStyle = fc; ctx.beginPath(); ctx.arc(q.x, q.y, q.r + 4 + ph * 18, 0, 2 * Math.PI); ctx.stroke(); ctx.globalAlpha = 1; } }
      ctx.globalAlpha = 1; ctx.font = "600 12px 'IBM Plex Mono',ui-monospace,Menlo,Consolas,monospace"; ctx.textAlign = "center"; ctx.lineJoin = "round";
      const rang = (id) => (id === sel ? 0 : pfad.includes(id) ? 1 : nb.has(id) ? 2 : 3), belegt = [], ZOOMNAH = blick.zoom > 1.8;
      // Namen nicht hinter Suchfeld, Filtern und Karten setzen, die über dem Netz liegen
      { const cr = c.getBoundingClientRect(); for (const o of document.querySelectorAll(".marke, .netz-oben>*, .netz-zoom, .b-fragen, .b-neu, .b-auf, .b-akt, .b-kis")) { const r = o.getBoundingClientRect(); if (r.width && r.height) belegt.push({ l: r.left - cr.left, r: r.right - cr.left, o: r.top - cr.top, u: r.bottom - cr.top }); } }
      for (const id of ids.filter((i) => i === sel || pfad.includes(i) || nb.has(i) || beschriftet.has(i) || (ZOOMNAH && proj.get(i).z > -0.2)).sort((a, b) => rang(a) - rang(b) || proj.get(b).z - proj.get(a).z)) {
        const q = proj.get(id), name = N.knoten[id].n, t = name.length > 22 ? name.slice(0, 21) + "…" : name, w = ctx.measureText(t).width;
        const x = Math.min(B - w / 2 - 4, Math.max(w / 2 + 4, q.x)), y = Math.max(14, q.y - q.r - 6), bx = { l: x - w / 2 - 2, r: x + w / 2 + 2, o: y - 11, u: y + 3 };
        if (id !== sel && belegt.some((b) => bx.l < b.r && bx.r > b.l && bx.o < b.u && bx.u > b.o)) continue; belegt.push(bx);
        ctx.lineWidth = 3; ctx.strokeStyle = "#0b0907"; ctx.strokeText(t, x, y); ctx.fillStyle = T.tinte; ctx.fillText(t, x, y); }
      ctx.textAlign = "left";
    };
    const ruhe = () => { Z.ruhe = Date.now() + 5000; };
    let zug = null;
    const lokal = (ev) => { const r = c.getBoundingClientRect(); return { x: ((ev.clientX - r.left) * B) / r.width, y: ((ev.clientY - r.top) * H) / r.height }; };
    c.addEventListener("pointerdown", (ev) => { zug = { x: ev.clientX, y: ev.clientY, yaw: blick.yaw, pitch: blick.pitch, px: blick.px, py: blick.py, weit: false, schieb: ev.shiftKey || ev.button === 1 || ev.button === 2 }; try { c.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ } ruhe(); });
    c.addEventListener("pointermove", (ev) => { if (!zug) return; const dx = ev.clientX - zug.x, dy = ev.clientY - zug.y; if (Math.abs(dx) + Math.abs(dy) > 5) zug.weit = true;
      if (zug.schieb) { blick.px = zug.px + dx; blick.py = zug.py + dy; } else { blick.yaw = zug.yaw + dx * 0.01; if (ev.pointerType === "mouse") blick.pitch = Math.max(-1.3, Math.min(1.3, zug.pitch + dy * 0.01)); } ruhe(); zeichne(); });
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
      blick.px = (m.x - B / 2) - (m.x - B / 2 - blick.px) * k; blick.py = (m.y - H / 2) - (m.y - H / 2 - blick.py) * k; blick.zoom = z1; ruhe(); zeichne(); }, { passive: false });
    // Zwei Finger am Handy: auf- und zuziehen zoomt um die Mitte der Finger
    let kneif = null;
    const paar = (ev) => { const [a, b] = ev.touches; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, ...lokal({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }) }; };
    c.addEventListener("touchstart", (ev) => { if (ev.touches.length !== 2) return; zug = null; langAb(); kneif = { ...paar(ev), zoom: blick.zoom, px: blick.px, py: blick.py }; ruhe(); }, { passive: true });
    c.addEventListener("touchmove", (ev) => { if (!kneif || ev.touches.length !== 2) return; ev.preventDefault(); const p = paar(ev), z = Math.max(0.4, Math.min(8, (kneif.zoom * p.d) / kneif.d)), k = z / kneif.zoom;
      blick.px = p.x - B / 2 - (kneif.x - B / 2 - kneif.px) * k; blick.py = p.y - H / 2 - (kneif.y - H / 2 - kneif.py) * k; blick.zoom = z; ruhe(); zeichne(); }, { passive: false });
    for (const art of ["touchend", "touchcancel"]) c.addEventListener(art, (ev) => { if (ev.touches.length < 2) kneif = null; });
    c.addEventListener("dblclick", () => { blick.zoom = 1; blick.px = 0; blick.py = 0; ruhe(); zeichne(); });
    c.addEventListener("pointerup", (ev) => { const war = zug; zug = null; if (!war || war.weit) return; const m = lokal(ev), x = m.x, y = m.y;
      let best = null, bd = 1e9; for (const [id, q] of proj) { const d = Math.hypot(q.x - x, q.y - y); if (d < Math.max(16, q.r + 6) && d < bd) { bd = d; best = id; } } waehle(best === Z.sel ? null : best, false); });
    Z.male = zeichne; zeichne();
    let letzte = 0, sichtbar = true; if (window.IntersectionObserver) new IntersectionObserver((e) => { sichtbar = e[0].isIntersecting; }).observe(c);
    const schritt = (zt) => { if (!c.isConnected) return; if (!still && !zug && sichtbar && zt - letzte > 33 && document.visibilityState === "visible") { letzte = zt; if (Date.now() > Z.ruhe && blick.zoom < 1.15 && !sel) blick.yaw += 0.004; zeichne(); } requestAnimationFrame(schritt); };
    requestAnimationFrame(schritt);
    return c;
  }
  const ab = fs.onSnapshot(ref, (d) => { const x = d.exists() ? d.data() : {}; Z.N = { knoten: x.knoten || {}, kanten: Array.isArray(x.kanten) ? x.kanten : [], t: x.t || 0 }; zeichneAlles(); },
    (e) => { wurzel.replaceChildren(el("p", "Gedächtnis nicht lesbar: " + e.code, "leise")); });
  zeichneAlles();
  let rz = 0; const neuGroesse = () => { clearTimeout(rz); rz = setTimeout(() => { if (wurzel.isConnected && wurzel.clientWidth && (wurzel.clientWidth !== Z.b || Math.abs(wurzel.clientHeight - Z.h) > 90)) zeichneAlles(); }, 200); }; window.addEventListener("resize", neuGroesse);
  return () => { ab(); window.removeEventListener("resize", neuGroesse); wurzel.remove(); };
}
