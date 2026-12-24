/* App-Bedienung der Konsole (ab 22.12.2026, Fabian: wie bei richtigen Apps): Drei-Punkte-Menü, langes Drücken (am PC Rechtsklick), Blätter von unten.
   Quelle konsole/konsole-ui.js, bauen.py kopiert nach website/konsole-ui.js. Ohne Abhängigkeiten. */
const neu = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const schmal = () => window.innerWidth < 900;
let offen = [];

/* ---- Zurück wie in einer App (ab 24.12.2026): Zurück-Wischen und Zurück-Taste schließen zuerst das oberste Fenster, dann die Unterseite.
   Der Browser-Verlauf wird nach jeder Änderung an die Tiefe angeglichen: tiefe = Unterseite (0/1) + offene Fenster. ---- */
let basis = () => 0, zumStart = () => {}, geplant = 0, unterwegs = false;
const stand = () => (history.state && history.state.t) || 0;
function gleicheAb() {
  geplant = 0; if (unterwegs) return;
  const soll = basis() + offen.length, ist = stand();
  if (soll > ist) for (let t = ist + 1; t <= soll; t++) history.pushState({ t }, "");
  else if (soll < ist) { unterwegs = true; history.go(soll - ist); }
}
export const abgleich = () => { if (!geplant) geplant = setTimeout(gleicheAb, 0); };
function zurueckGegangen() {
  if (unterwegs) { unterwegs = false; abgleich(); return; }
  while (basis() + offen.length > stand()) { if (offen.length) offen[offen.length - 1](); else { zumStart(); break; } }
  abgleich();
}
export function verlaufStart({ tiefe, start }) {
  basis = tiefe; zumStart = start;
  history.scrollRestoration = "manual"; // die Stelle merkt sich die Konsole selbst, der Browser würde springen
  history.replaceState({ t: 0 }, ""); window.addEventListener("popstate", zurueckGegangen); abgleich();
  return () => { window.removeEventListener("popstate", zurueckGegangen); basis = () => 0; };
}
// Ein Fenster anmelden; schliesse() wird beim Zurückgehen gerufen. Gibt das Abmelden zurück.
export function ebene(schliesse) {
  offen.push(schliesse); abgleich();
  return () => { offen = offen.filter((x) => x !== schliesse); abgleich(); };
}

// Grundgerüst: abgedunkelter Hintergrund, Schließen mit Tippen daneben oder Esc, Fokus kommt zurück
function decke(cls, onZu) {
  const vorher = document.activeElement, d = neu("div", "ui-decke " + cls);
  let zu = false;
  const schliesse = () => { if (zu) return; zu = true; d.remove(); ab(); document.removeEventListener("keydown", esc, true); if (vorher && vorher.isConnected && vorher.focus) vorher.focus({ preventScroll: true }); if (onZu) onZu(); };
  const esc = (e) => { if (e.key === "Escape" && offen[offen.length - 1] === schliesse) { e.preventDefault(); e.stopPropagation(); schliesse(); } };
  // „pointerdown“ statt „click“: Der Klick, der nach langem Drücken noch kommt, darf das Menü nicht sofort wieder schließen
  d.addEventListener("pointerdown", (e) => { if (e.target === d) { e.preventDefault(); schliesse(); } });
  document.addEventListener("keydown", esc, true); const ab = ebene(schliesse); document.body.append(d);
  return { d, schliesse };
}
export const alleZu = () => { for (const s of [...offen].reverse()) s(); };

// Menü: am Handy als Blatt von unten, am PC als kleines Fenster am Zeiger. aktionen = [{ t, f, warn, sicher }]; sicher = erst beim zweiten Tippen
export function menue({ titel, aktionen, x, y, anker }) {
  const { d, schliesse } = decke(schmal() ? "ui-unten" : "ui-frei");
  const k = neu("div", "ui-menue"); k.setAttribute("role", "menu"); if (titel) k.setAttribute("aria-label", titel);
  if (titel) k.append(neu("p", "ui-titel", titel));
  for (const a of aktionen.filter(Boolean)) {
    const b = neu("button", "ui-punkt" + (a.warn ? " warn" : ""), a.t); b.type = "button"; b.setAttribute("role", "menuitem");
    let scharf = false;
    b.onclick = () => { if (a.sicher && !scharf) { scharf = true; b.textContent = a.sicher; return; } schliesse(); a.f(); };
    k.append(b);
  }
  k.addEventListener("keydown", (e) => { if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; e.preventDefault(); const l = [...k.querySelectorAll("button")], i = l.indexOf(document.activeElement); l[(i + (e.key === "ArrowDown" ? 1 : l.length - 1)) % l.length].focus(); });
  d.append(k);
  if (!schmal()) {
    if (x == null && anker) { const r = anker.getBoundingClientRect(); x = r.right - k.offsetWidth; y = r.bottom + 4; }
    k.style.left = Math.max(8, Math.min(x || 8, window.innerWidth - k.offsetWidth - 8)) + "px";
    k.style.top = Math.max(8, Math.min(y || 8, window.innerHeight - k.offsetHeight - 8)) + "px";
  }
  const erster = k.querySelector("button"); if (erster) erster.focus({ preventScroll: true });
  return schliesse;
}

// Blatt: Detailansicht oder Formular (Handy von unten, PC mittig). Gibt { koerper, schliesse } zurück.
export function blatt({ titel, onZu, mehr }) {
  const { d, schliesse } = decke("ui-blatt-decke", onZu);
  const k = neu("div", "ui-blatt"); k.setAttribute("role", "dialog"); k.setAttribute("aria-modal", "true"); k.setAttribute("aria-label", titel || "Fenster");
  const kopf = neu("div", "ui-blatt-kopf"), x = neu("button", "ui-zu", "Fertig"), koerper = neu("div", "ui-blatt-koerper");
  x.type = "button"; x.onclick = schliesse;
  kopf.append(neu("b", "", titel || ""), ...(mehr ? [mehrKnopf(titel, mehr)] : []), x);
  k.append(kopf, koerper); d.append(k); x.focus({ preventScroll: true });
  return { koerper, schliesse };
}

// Die drei Punkte. aktionen ist eine Liste oder eine Funktion, die sie beim Öffnen liefert.
export function mehrKnopf(titel, aktionen) {
  const b = neu("button", "ui-mehr", "⋯"); b.type = "button"; b.setAttribute("aria-label", "Mehr: " + (titel || "")); b.setAttribute("aria-haspopup", "menu");
  b.onclick = (e) => { e.stopPropagation(); menue({ titel, anker: b, aktionen: typeof aktionen === "function" ? aktionen() : aktionen }); };
  return b;
}

// Langes Drücken (Finger) und Rechtsklick (Maus) öffnen dasselbe Menü. Der Klick danach wird geschluckt.
export function halten(ziel, titel, aktionen) {
  let uhr = 0, start = null, gefeuert = 0;
  const liste = () => (typeof aktionen === "function" ? aktionen() : aktionen);
  const frei = (e) => !e.target.closest("input,textarea,select,a,.ui-mehr,form");
  const ab = () => { clearTimeout(uhr); uhr = 0; ziel.classList.remove("ui-druck"); };
  const auf = (x, y) => { ab(); if (Date.now() - gefeuert < 700) return; gefeuert = Date.now(); if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) { /* egal */ } } menue({ titel, x, y, aktionen: liste() }); };
  ziel.classList.add("ui-haltbar");
  ziel.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" || !frei(e)) return; start = { x: e.clientX, y: e.clientY }; ab(); ziel.classList.add("ui-druck"); uhr = setTimeout(() => auf(start.x, start.y), 450); });
  ziel.addEventListener("pointermove", (e) => { if (uhr && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) ab(); });
  for (const art of ["pointerup", "pointercancel", "pointerleave"]) ziel.addEventListener(art, ab);
  ziel.addEventListener("contextmenu", (e) => { if (!frei(e)) return; e.preventDefault(); e.stopPropagation(); auf(e.clientX, e.clientY); });
  ziel.addEventListener("click", (e) => { if (Date.now() - gefeuert < 700) { e.preventDefault(); e.stopPropagation(); } }, true);
  return ziel;
}
