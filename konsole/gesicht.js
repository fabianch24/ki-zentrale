/* Gezeichnete Gesichter des KI-Teams (ab 27.12.2026), selbst gezeichnet als SVG, keine Bilddateien. Menschen = kostenlose Mitarbeiter, Roboter = Claude und Codex.
   Quelle konsole/gesicht.js, bauen.py kopiert nach website/konsole-gesicht.js. Angaben zu Haut, Haar, Frisur und Oberteil stehen in kern/team.mjs. */
const NS = "http://www.w3.org/2000/svg";
const teil = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); return e; };
const pfad = (d, fill, mehr) => teil("path", { d, fill, ...mehr });
const kreis = (cx, cy, r, fill) => teil("circle", { cx, cy, r, fill });
// hinten = hinter dem Kopf, vorn = über der Stirn
const FRISUR = {
  dutt: { hinten: (f) => [kreis(48, 13, 9, f), pfad("M27 42c-2-16 8-25 21-25s23 9 21 25l-2 9H29z", f)], vorn: (f) => [pfad("M29 41c0-14 8-20 19-20s19 6 19 20c-8-2-13-6-16-12-4 7-12 11-22 12z", f)] },
  kurz: { hinten: () => [], vorn: (f) => [pfad("M28 40c-3-15 7-23 20-23s23 8 20 23l-3-1c0-6-3-9-7-10-7 2-15 2-21 0-3 1-6 4-6 10z", f)] },
  locken: { hinten: (f) => [[29, 34, 10], [27, 47, 9], [67, 34, 10], [69, 47, 9], [38, 23, 10], [58, 23, 10], [48, 19, 10]].map(([x, y, r]) => kreis(x, y, r, f)), vorn: (f) => [[37, 28, 6], [46, 26, 7], [56, 27, 6]].map(([x, y, r]) => kreis(x, y, r, f)) },
  seite: { hinten: () => [], vorn: (f) => [pfad("M28 42c-4-17 7-26 22-25 13 0 21 9 18 25l-3-2c-1-5-3-8-6-11-8 3-18 3-25-2-2 4-4 8-4 14z", f)] },
  lang: { hinten: (f) => [pfad("M26 43c0-18 9-27 22-27s22 9 22 27v26c0 5-5 7-10 5H36c-5 2-10 0-10-5z", f)], vorn: (f) => [pfad("M29 42c0-15 8-21 19-21s19 6 19 21c-7-2-14-8-17-14-4 7-12 12-21 14z", f)] },
  bob: { hinten: (f) => [pfad("M26 43c0-18 9-26 22-26s22 8 22 26v12c0 5-5 6-9 4H35c-4 2-9 1-9-4z", f)], vorn: (f) => [pfad("M29 38c0-12 8-18 19-18s19 6 19 18c-12-3-26-3-38 0z", f)] },
  wuschel: { hinten: () => [], vorn: (f) => [pfad("M27 41c-4-6-2-13 2-16 0-5 6-9 11-8 4-4 12-4 15 0 6-1 11 3 11 8 5 4 5 11 2 16l-3-2c0-5-2-8-4-10-4 2-7 1-9-1-4 3-9 3-12 0-3 3-7 3-9 2-1 3-2 6-2 10z", f)] } };
export function gesicht(p, groesse) {
  const s = teil("svg", { viewBox: "0 0 96 96", width: groesse, height: groesse, "aria-hidden": "true", class: "gesicht g-" + p.abt }), strich = { fill: "none", stroke: "#2a1a14", "stroke-width": 2.4, "stroke-linecap": "round" };
  s.append(teil("circle", { cx: 48, cy: 48, r: 48, class: "g-grund" }));
  const maske = "g" + p.id + Math.random().toString(36).slice(2, 7), c = teil("clipPath", { id: maske }), g = teil("g", { "clip-path": "url(#" + maske + ")" }); c.append(teil("circle", { cx: 48, cy: 48, r: 48 })); s.append(c, g);
  if (p.frisur === "roboter") {
    g.append(pfad("M16 100c1-19 13-26 32-26s31 7 32 26z", p.oben), teil("rect", { x: 42, y: 62, width: 12, height: 14, fill: p.haar }), teil("rect", { x: 46.5, y: 13, width: 3, height: 12, fill: p.haar }), kreis(48, 13, 4.5, p.oben),
      teil("rect", { x: 20, y: 38, width: 7, height: 15, rx: 3, fill: p.haar }), teil("rect", { x: 69, y: 38, width: 7, height: 15, rx: 3, fill: p.haar }), teil("rect", { x: 25, y: 23, width: 46, height: 42, rx: 13, fill: p.haut }), teil("rect", { x: 31, y: 34, width: 34, height: 15, rx: 7.5, fill: "#2a1a14" }), kreis(40, 41.5, 3.2, "#fff"), kreis(56, 41.5, 3.2, "#fff"),
      pfad("M41 56h14", "none", { ...strich }));
    return s;
  }
  const f = FRISUR[p.frisur] || FRISUR.kurz;
  g.append(...f.hinten(p.haar), pfad("M14 102c1-20 14-28 34-28s33 8 34 28z", p.oben), pfad("M41 60h14v13c0 5-14 5-14 0z", p.haut), pfad("M41 64c4 4 10 4 14 0v4c-4 3-10 3-14 0z", "#000", { opacity: 0.12 }),
    kreis(29, 45, 4.5, p.haut), kreis(67, 45, 4.5, p.haut), teil("ellipse", { cx: 48, cy: 43, rx: 19, ry: 22, fill: p.haut }), ...f.vorn(p.haar), kreis(40.5, 45, 2.3, "#2a1a14"), kreis(55.5, 45, 2.3, "#2a1a14"), pfad("M41 54c4 4.5 10 4.5 14 0", "none", strich));
  if (p.brille) g.append(teil("circle", { cx: 40.5, cy: 45, r: 6.5, ...strich, "stroke-width": 1.8 }), teil("circle", { cx: 55.5, cy: 45, r: 6.5, ...strich, "stroke-width": 1.8 }), pfad("M47 44.5h2", "none", { ...strich, "stroke-width": 1.8 }));
  return s;
}
