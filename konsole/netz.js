/* Gedächtnisnetz in der Konsole (ab 11.12.2026, umgezogen aus dem Klausurtrainer, dort entfernt).
   Liest nutzer/<uid>/daten/ki-gedaechtnis (Knoten, Kanten) live, zeigt es als drehbares 3D-Netz mit Suche, Pfad und „Vergessen“.
   Gepflegt wird das Netz von den Werkzeugen gedaechtnis_* der KI-Zentrale (alle Projekte, alle KIs), nicht von dieser Seite.
   Dateien: Quelle konsole/netz.js, bauen.py kopiert sie nach website/konsole-netz.js. Keine fremde Bibliothek. */
const TYP = { person: "Person", ort: "Ort", organisation: "Organisation", projekt: "Projekt", fach: "Fach", vorlesung: "Vorlesung", literatur: "Literatur", konzept: "Begriff",
  vorliebe: "Vorliebe", ziel: "Ziel", termin: "Termin", aufgabe: "Aufgabe", ordner: "Ordner", datei: "Datei", regel: "Regel", ding: "Sonstiges", entscheidung: "Entscheidung", idee: "Idee", fakt: "Fakt", lektion: "Lektion", frage: "Frage", fehler: "Fehler", werkzeug: "Werkzeug", quelle: "Quelle" };
const ARBEIT = new Set(["ordner", "datei"]), NABE = new Set(["projekt", "organisation", "ort", "person", "aufgabe"]);
const PROJ = { klausurtrainer: ["Klausurtrainer", "#0b8f8f"], kraftbuch: ["Kraftbuch", "#d9822b"], "ki-zentrale": ["KI-Zentrale", "#5b7cfa"], studium: ["Studium", "#c2417a"], privat: ["Privat", "#8a6fd1"], allgemein: ["Allgemein", "#7a8794"] };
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
  return { projekt: zu, faecher: benutzt, farbe: new Map(benutzt.map((q) => [q, PROJ[q][1]])), name: (q) => PROJ[q][0], von: (id) => (zu.has(id) ? PROJ[zu.get(id)][1] : id === "fabian" ? "#dff6ff" : "#8a93a6") };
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
  const Z = { N: { knoten: {}, kanten: [] }, sel: null, pfad: [], ordner: false, suche: "", blick: { yaw: 0.6, pitch: -0.3 }, lage: null, ruhe: 0 };
  Z.ordner = true; // ab 14.12.2026 (Fabian): Ordner und Dateien standardmäßig sichtbar
  const wurzel = el("section", "", "panel"); box.append(wurzel);
  const kopf = el("div"), rahmen = el("div"), info = el("div"), chips = el("div", "", "chips"), detail = el("div"), suchfeld = el("input", "", "", { type: "search", placeholder: "Im Gedächtnis suchen …" });
  const treffer = el("div", "", "chips"), schalter = el("button", "", "ghost"), lose = el("div");
  wurzel.append(kopf, rahmen, info, chips, detail, el("hr"), suchfeld, treffer, lose, schalter);
  schalter.onclick = () => { Z.ordner = !Z.ordner; zeichneAlles(); };
  suchfeld.oninput = () => { Z.suche = suchfeld.value; liste(); };
  const waehle = (id, weiter) => { if (!id) { Z.sel = null; Z.pfad = []; } else { const i = Z.pfad.indexOf(id); Z.pfad = !weiter ? [id] : i >= 0 ? Z.pfad.slice(0, i + 1) : [...Z.pfad, id].slice(-8); Z.sel = id; } zeichneAlles(); };
  const knopfFuer = (id, cls) => { const b = el("button", Z.N.knoten[id].n, cls || "chip" + (id === Z.sel ? " an" : "")); b.type = "button"; b.onclick = () => waehle(id === Z.sel ? null : id, false); return b; };
  function liste() {
    const N = Z.N, q = norm(Z.suche).slice(1, -1); treffer.replaceChildren();
    if (!q) return;
    const t = Object.entries(N.knoten).filter(([id, k]) => norm([k.n, ...(k.a || []), ...(k.f || [])].join(" ")).includes(q)).slice(0, 30);
    treffer.append(...(t.length ? t.map(([id]) => knopfFuer(id)) : [el("span", "Nichts gefunden.", "leise")]));
  }
  function zeichneAlles() {
    const N = Z.N, alle = Object.keys(N.knoten), grad = {}; for (const e of N.kanten) { grad[e.von] = (grad[e.von] || 0) + 1; grad[e.zu] = (grad[e.zu] || 0) + 1; }
    kopf.replaceChildren(el("h4", "Gedächtnis · gemeinsam für alle Projekte und KIs"), el("span", alle.length + " Knoten · " + N.kanten.length + " Verbindungen", "leise"));
    rahmen.replaceChildren(); chips.replaceChildren(); detail.replaceChildren(); lose.replaceChildren(); info.replaceChildren();
    if (!alle.length) { info.append(el("p", "Noch leer. Claude, Codex und Gemini füllen es über die Werkzeuge gedaechtnis_merken und gedaechtnis_weg.", "leise")); schalter.hidden = true; return; }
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
    const B = Math.max(280, Math.min(1400, (wurzel.clientWidth || 640) - 28)), hp = (box.clientHeight || 0), H = hp > 640 ? Math.min(820, Math.max(420, Math.round(hp * 0.64))) : B < 500 ? 460 : B > 800 ? 600 : 480, sel = Z.sel && N.knoten[Z.sel] ? Z.sel : null;
    const virt = []; for (const id of ids) { const q = F.projekt.get(id); if (q && q !== id && drin.has(q)) virt.push({ von: id, zu: q }); }
    rahmen.append(netz3(ids, kanten, F.von, grad, sel, new Set([...Object.keys(PROJ).filter((q) => drin.has(q)), ...ids.slice(0, B < 500 ? 8 : 16), ...(sel ? [sel] : [])]), B, H, virt));
    info.append(el("p", "Ziehen dreht · Antippen wählt einen Knoten · über die Beziehungen gehst du einen Pfad entlang", "leise"));
    if (Z.pfad.filter((id) => N.knoten[id]).length > 1) { const p = el("div", "Pfad: ", "leise"); Z.pfad.filter((id) => N.knoten[id]).forEach((id, i, l) => { p.append(knopfFuer(id, "chip" + (id === sel ? " an" : "")), i < l.length - 1 ? document.createTextNode(" › ") : ""); }); info.append(p); }
    if (F.faecher.length) { const l = el("p", "", "leise"); for (const f of F.faecher) { const i = el("i"); i.style.cssText = "display:inline-block;width:10px;height:10px;border-radius:50%;margin:0 4px 0 10px;background:" + F.farbe.get(f); l.append(i, F.name(f)); } info.append(l); }
    if (sel) {
      const k = N.knoten[sel], bez = N.kanten.filter((e) => e.von === sel || e.zu === sel);
      detail.append(el("b", k.n), el("span", " " + (TYP[k.typ] || k.typ) + (k.p ? " · " + (PROJ[k.p] ? PROJ[k.p][0] : k.p) : "") + (k.w ? " · von " + k.w : ""), "leise"));
      if ((k.a || []).length) detail.append(el("p", "Auch: " + k.a.join(", "), "leise"));
      if ((k.f || []).length) { const u = el("ul"); for (const f of k.f) u.append(el("li", f)); detail.append(u); }
      if (bez.length) { const u = el("ul"); for (const e of bez) { const li = el("li"), a = e.von === sel ? e.zu : e.von, b = el("button", N.knoten[a].n, "chip"); b.type = "button"; b.onclick = () => waehle(a, true);
        li.append(...(e.von === sel ? [k.n + " " + e.rel + " ", b] : [b, " " + e.rel + " " + k.n]), el("span", e.k === "INFERRED" ? " (geschlossen)" : e.k === "AMBIGUOUS" ? " (unsicher)" : "", "leise")); u.append(li); } detail.append(u); }
      if (sel !== "fabian") { const w = el("button", "Vergessen", "ghost"); w.type = "button"; w.onclick = async () => { if (!confirm("„" + k.n + "“ aus dem Gedächtnis löschen?")) return;
        const n = { ...Z.N, knoten: { ...Z.N.knoten }, kanten: Z.N.kanten.filter((e) => e.von !== sel && e.zu !== sel), t: Date.now() }; delete n.knoten[sel]; Z.sel = null; Z.pfad = [];
        try { await fs.setDoc(ref, n); } catch (x) { detail.append(el("p", "Nicht gelöscht: " + x.code, "leise")); } }; detail.append(w); }
    }
    const lo = alle.filter((id) => !haupt.has(id)).sort((a, b) => (N.knoten[b].t || 0) - (N.knoten[a].t || 0));
    if (lo.length) { lose.append(el("p", lo.length + " Knoten ohne Verbindung zum Netz (Claude kann sie mit gedaechtnis_pflegen einordnen):", "leise")); const c = el("div", "", "chips"); for (const id of lo.slice(0, 24)) c.append(knopfFuer(id)); lose.append(c); }
    schalter.hidden = !arbeit; schalter.textContent = (Z.ordner ? "✓ " : "") + "Ordner und Dateien zeigen (" + arbeit + ")"; schalter.type = "button";
    liste();
  }
  function netz3(ids, kanten, farbe, grad, sel, beschriftet, B, H, virt) {
    const N = Z.N, sig = (virt || []).length + "|" + ids.join(",") + "|" + kanten.map((e) => e.von + ">" + e.zu).join(","), blick = Z.blick, dpr = Math.min(1.5, window.devicePixelRatio || 1);
    if (!Z.lage || Z.lage.sig !== sig) Z.lage = { sig, pos: anordnen3(ids, [...kanten, ...(virt || [])]) };
    const pos = Z.lage.pos, c = el("canvas", "", "", { role: "img", "aria-label": "Netz mit " + ids.length + " Knoten, drehbar" });
    c.width = Math.round(B * dpr); c.height = Math.round(H * dpr); c.style.cssText = "width:" + B + "px;height:" + H + "px;max-width:100%;touch-action:pan-y;border-radius:14px";
    const pfad = Z.pfad.filter((id) => N.knoten[id]), pk = new Set(); for (let i = 1; i < pfad.length; i++) { pk.add(pfad[i - 1] + ">" + pfad[i]); pk.add(pfad[i] + ">" + pfad[i - 1]); }
    const nb = new Set(); if (sel) for (const e of kanten) { if (e.von === sel) nb.add(e.zu); if (e.zu === sel) nb.add(e.von); }
    const css = getComputedStyle(wurzel), v = (n, d) => css.getPropertyValue(n).trim() || d, T = { linie: "rgba(80,200,255,.55)", blau: v("--acc", "#27e0ff"), tinte: v("--ink", "#dff6ff"), papier: "#04060c" };
    c.style.background = "#04060c"; let proj = new Map();
    const bgC = document.createElement("canvas"); bgC.width = Math.round(B * dpr); bgC.height = Math.round(H * dpr);
    { const g2 = bgC.getContext("2d"); g2.scale(dpr, dpr); const g = g2.createRadialGradient(B / 2, H / 2, 10, B / 2, H / 2, Math.max(B, H) * 0.65); g.addColorStop(0, "#0b1d33"); g.addColorStop(0.55, "#060d1a"); g.addColorStop(1, "#02040a"); g2.fillStyle = g; g2.fillRect(0, 0, B, H);
      g2.strokeStyle = "rgba(80,200,255,.07)"; g2.lineWidth = 1; g2.beginPath(); for (let x = 0; x < B; x += 48) { g2.moveTo(x, 0); g2.lineTo(x, H); } for (let y = 0; y < H; y += 48) { g2.moveTo(0, y); g2.lineTo(B, y); } g2.stroke(); }
    const sprites = new Map(), glow = (farbe) => { let sp = sprites.get(farbe); if (!sp) { sp = document.createElement("canvas"); sp.width = sp.height = 64; const g = sp.getContext("2d"), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, farbe); r.addColorStop(0.35, farbe + "55"); r.addColorStop(1, farbe + "00"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); sprites.set(farbe, sp); } return sp; };
    const zeichne = () => {
      const ctx = c.getContext("2d"); if (!ctx) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.clearRect(0, 0, B, H);
      ctx.drawImage(bgC, 0, 0, B, H);
      const cy = Math.cos(blick.yaw), sy = Math.sin(blick.yaw), cp = Math.cos(blick.pitch), sp = Math.sin(blick.pitch), R = Math.min(B, H) * 0.46, D = 3.4; proj = new Map();
      for (const id of ids) { const p = pos.get(id), x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy, y2 = p.y * cp - z1 * sp, z2 = p.y * sp + z1 * cp, f = D / (D - z2); proj.set(id, { x: B / 2 + x1 * R * f, y: H / 2 + y2 * R * f, f, z: z2, r: 0 }); }
      const tiefe = (z) => Math.min(1, Math.max(0, (z + 1) / 2));
      for (const e of kanten) { const a = proj.get(e.von), b = proj.get(e.zu), auf = pk.has(e.von + ">" + e.zu), an = auf || (sel && (e.von === sel || e.zu === sel));
        ctx.globalAlpha = an ? 1 : 0.25 + 0.45 * tiefe((a.z + b.z) / 2); ctx.strokeStyle = an ? T.blau : T.linie; ctx.lineWidth = (auf ? 3.2 : an ? 2.2 : 1.2) + Math.min(2, Math.log2(e.z || 1) * 0.5);
        ctx.setLineDash(e.k !== "EXTRACTED" ? [4, 4] : []); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ctx.setLineDash([]);
      for (const id of [...ids].sort((a, b) => proj.get(a).z - proj.get(b).z)) { const q = proj.get(id); q.r = (5 + Math.min(9, (grad[id] || 0) * 1.3)) * q.f;
        ctx.globalAlpha = id === sel || nb.has(id) ? 1 : 0.4 + 0.6 * tiefe(q.z); ctx.fillStyle = farbe(id); { const fc = farbe(id); if (/^#[0-9a-f]{6}$/i.test(fc)) { const gr = q.r * (id === sel ? 5 : 3.2); ctx.drawImage(glow(fc), q.x - gr, q.y - gr, gr * 2, gr * 2); } } ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 2 * Math.PI); ctx.fill();
        if (id === sel) { const ph = (Date.now() % 2000) / 2000; ctx.globalAlpha = 1 - ph; ctx.lineWidth = 1.5; ctx.strokeStyle = farbe(id); ctx.beginPath(); ctx.arc(q.x, q.y, q.r + 4 + ph * 18, 0, 2 * Math.PI); ctx.stroke(); ctx.globalAlpha = 1; }
        ctx.lineWidth = id === sel ? 3 : 1.5; ctx.strokeStyle = id === sel ? T.tinte : T.papier; ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.font = "600 11px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.lineJoin = "round";
      const rang = (id) => (id === sel ? 0 : pfad.includes(id) ? 1 : nb.has(id) ? 2 : 3), belegt = [];
      for (const id of ids.filter((i) => i === sel || pfad.includes(i) || nb.has(i) || beschriftet.has(i)).sort((a, b) => rang(a) - rang(b) || proj.get(b).z - proj.get(a).z)) {
        const q = proj.get(id), name = N.knoten[id].n, t = name.length > 20 ? name.slice(0, 19) + "…" : name, w = ctx.measureText(t).width;
        const x = Math.min(B - w / 2 - 4, Math.max(w / 2 + 4, q.x)), y = Math.max(14, q.y - q.r - 5), bx = { l: x - w / 2 - 2, r: x + w / 2 + 2, o: y - 11, u: y + 3 };
        if (id !== sel && belegt.some((b) => bx.l < b.r && bx.r > b.l && bx.o < b.u && bx.u > b.o)) continue; belegt.push(bx);
        ctx.lineWidth = 3; ctx.strokeStyle = T.papier; ctx.strokeText(t, x, y); ctx.fillStyle = T.tinte; ctx.fillText(t, x, y); }
    };
    let zug = null; const ruhe = () => { Z.ruhe = Date.now() + 5000; };
    c.addEventListener("pointerdown", (ev) => { zug = { x: ev.clientX, y: ev.clientY, yaw: blick.yaw, pitch: blick.pitch, weit: false }; ruhe(); });
    c.addEventListener("pointermove", (ev) => { if (!zug) return; const dx = ev.clientX - zug.x, dy = ev.clientY - zug.y; if (Math.abs(dx) + Math.abs(dy) > 5) zug.weit = true;
      blick.yaw = zug.yaw + dx * 0.01; if (ev.pointerType === "mouse") blick.pitch = Math.max(-1.3, Math.min(1.3, zug.pitch + dy * 0.01)); ruhe(); zeichne(); });
    c.addEventListener("pointercancel", () => { zug = null; });
    c.addEventListener("pointerup", (ev) => { const war = zug; zug = null; if (!war || war.weit) return; const r = c.getBoundingClientRect(), x = ((ev.clientX - r.left) * B) / r.width, y = ((ev.clientY - r.top) * H) / r.height;
      let best = null, bd = 1e9; for (const [id, q] of proj) { const d = Math.hypot(q.x - x, q.y - y); if (d < Math.max(16, q.r + 6) && d < bd) { bd = d; best = id; } } waehle(best === Z.sel ? null : best, false); });
    zeichne();
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let letzte = 0, sichtbar = true; if (window.IntersectionObserver) new IntersectionObserver((e) => { sichtbar = e[0].isIntersecting; }).observe(c);
    const schritt = (zt) => { if (!c.isConnected) return; if (!still && !zug && sichtbar && zt - letzte > 33 && Date.now() > Z.ruhe && document.visibilityState === "visible") { letzte = zt; blick.yaw += 0.005; zeichne(); } requestAnimationFrame(schritt); };
    requestAnimationFrame(schritt);
    return c;
  }
  const ab = fs.onSnapshot(ref, (d) => { const x = d.exists() ? d.data() : {}; Z.N = { knoten: x.knoten || {}, kanten: Array.isArray(x.kanten) ? x.kanten : [], t: x.t || 0 }; zeichneAlles(); },
    (e) => { wurzel.replaceChildren(el("p", "Gedächtnis nicht lesbar: " + e.code, "leise")); });
  zeichneAlles();
  let rz = 0; const neuGroesse = () => { clearTimeout(rz); rz = setTimeout(() => { if (wurzel.isConnected) zeichneAlles(); }, 200); }; window.addEventListener("resize", neuGroesse);
  return () => { ab(); window.removeEventListener("resize", neuGroesse); wurzel.remove(); };
}
