/* ETF-Kurs (ab 26.12.2026, Fabian): Live-Kurs (Tradegate), Kerzen (Xetra über Yahoo), Stückzahl-Rechner und Regel-Monitor. Keine Orders, keine Signale.
   Die Eingaben (Freibetrag, Kaufkurs …) sind privat und liegen NUR auf diesem Gerät (localStorage), nie im Code, im Repo oder in der Datenbank. */
const el = (tag, txt, cls, attr) => { const e = document.createElement(tag); if (txt != null && txt !== "") e.textContent = txt; if (cls) e.className = cls; if (attr) for (const k in attr) e.setAttribute(k, attr[k]); return e; };
const f = (x, d = 2) => x.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }), euro = (x) => f(x) + " €";
export const zahl = (s) => { let t = String(s ?? "").replace(/[^\d.,-]/g, ""); if (t.includes(",")) t = t.replace(/\./g, "").replace(",", "."); return parseFloat(t); };
// Stückzahl, deren Gewinn (nach 1 € Gebühr, 70 % zählen beim Aktienfonds) noch in den freien Betrag passt. Gilt nur für die älteste Charge (FIFO).
export function rechne({ kurs, frei, kauf, stueck, vp, abstand }) {
  const je = kurs - kauf - vp, platz = frei - abstand;
  if (!(kurs > 0 && kauf > 0 && stueck > 0 && vp >= 0 && abstand >= 0 && platz >= 0)) return null;
  const roh = je > 0 ? Math.floor((platz / 0.7 + 1) / je + 1e-9) : Math.floor(stueck), n = Math.max(0, Math.min(roh, Math.floor(stueck)));
  return { n, voll: roh > Math.floor(stueck), gewinn: n ? n * je - 1 : 0, zaehlt: n ? (n * je - 1) * 0.7 : 0, bis: n && je > 0 ? Math.floor(((platz / 0.7 + 1) / n + kauf + vp) * 100) / 100 : null };
}
const berlin = () => { const o = {}; for (const p of new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date())) o[p.type] = p.value; return { m: +o.hour * 60 + +o.minute, we: /^S/.test(o.weekday) }; };
const offen = (a, b) => { const u = berlin(); return !u.we && u.m >= a && u.m < b; };
const FELDER = [["frei", "Freier Freibetrag (€)"], ["kauf", "Kaufkurs der ältesten Anteile (€)"], ["stueck", "Stück aus diesem Kauf"], ["vp", "Vorabpauschale je Stück (€)"], ["abstand", "Sicherheitsabstand (€)"]];
// Ablauf für Verkauf mit sofortigem Rückkauf (n = berechnete Stückzahl, 0 = noch offen). Bewusst ohne persönliche Beträge: das Repo ist öffentlich.
export const schritte = (n) => [
  ["s1", "9:45 Uhr: Vorbereiten", "Broker-App öffnen. Oben prüfen, dass alle Felder ausgefüllt sind. Das Guthaben als Puffer bis zum Rückkauf nicht ausgeben."],
  ["s2", "10:00 Uhr: Kurs und Abstand ansehen", "Den Verkaufskurs (Geld) aus der Broker-App ganz oben bei „Stückzahl“ eintragen. Kaufkurs minus Verkaufskurs sollte höchstens etwa 0,20 € sein. Ist es mehr, bis 15:45 bis 17:00 Uhr warten."],
  ["s3", "Probe: 1 Stück verkaufen", "Handeln, Verkaufen, Stückzahl 1, Order-Art Limit, Limit = Geldkurs, Ausführung Bestpreis. Danach prüfen, ob das Geld beim Kaufen sofort verfügbar ist."],
  ["s4", n > 1 ? n - 1 + " Stück verkaufen" : "Den Rest verkaufen", "Verkaufskurs oben noch einmal neu eintragen. Limit etwa 0,10 € unter dem Geldkurs, gültig heute. Das Limit ist nur die Untergrenze."],
  ["s5", n > 0 ? "Sofort " + n + " Stück zurückkaufen" : "Sofort dieselbe Stückzahl zurückkaufen", "Direkt danach kaufen, Limit etwa 0,10 € über dem Briefkurs, gültig heute. Nach einer Minute nicht ausgeführt? Limit nachziehen."],
  ["s6", "Kontrolle", "In den Verkaufsabrechnungen muss die Steuer 0,00 € sein. In der Steuerübersicht sollte fast nichts mehr frei sein, die Anzeige kann sich verspäten."]];
const NOTFALL = [
  ["Verkauf wird nicht ausgeführt", "Limit auf den aktuellen Geldkurs setzen und die Stückzahl oben neu prüfen."],
  ["Nur ein Teil wird verkauft", "Zwei Minuten warten. Dann den Rest löschen, genau die verkaufte Menge zurückkaufen und mit dem Rest neu starten."],
  ["Kurs springt nach dem Verkauf hoch", "Nicht auf einen Rückgang warten. Limit nachziehen und zurückkaufen."],
  ["Erlös ist nicht gleich verfügbar", "Das zeigt schon der Probeverkauf mit 1 Stück. Dann nicht weiter verkaufen und Claude schreiben."],
  ["Ein Stück zu viel verkauft", "Kein Drama: Nur auf den überschrittenen Teil fallen rund 28 % Steuer an."],
  ["App gestört oder Markt sehr unruhig", "Abwarten und am Nachmittag oder am 29.12. nachholen. Auch das zählt noch für 2026."]];
const KEY = "konsole-etf", ZEIT = [["1d", "1 Tag"], ["3mo", "3 Monate"], ["1y", "1 Jahr"]];

// Werte aus einem Link („…/konsole#etf&frei=…&kauf=…“). Der Teil hinter # erreicht nie den Server. Nur bekannte Felder mit Zahlen.
export function ausLink(text) {
  const t = String(text || ""), i = t.indexOf("#etf&"); if (i < 0) return null;
  const p = new URLSearchParams(t.slice(i + 5).trim()), w = {};
  for (const [id] of FELDER) { const v = p.get(id); if (v && /^\d{1,7}([.,]\d{1,4})?$/.test(v)) w[id] = v; }
  return Object.keys(w).length ? w : null;
}

export function zeigeKurs(box, { idToken, werte: neu }) {
  let S = {}; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* leer */ }
  const merke = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* egal */ } };
  let q = null, qZeit = 0, kerzen = null, raum = "1d", fehler = "", zu = false, laeuft = false, uhr = 0;
  const karte = (titel, cls) => { const k = el("section", "", "karte " + (cls || "")); if (titel) k.append(el("h2", titel)); box.append(k); return k; };
  // Übernahme aus dem Link: erst zeigen, dann auf Tippen speichern. Die App vom Home-Bildschirm hat einen eigenen Speicher, dort hilft die Zwischenablage.
  const felder = new Map(), angebot = el("section", "", "karte etf-angebot"); box.append(angebot);
  const biete = (w) => { const ja = el("button", "Übernehmen", "ak", { type: "button" }); ja.onclick = () => { Object.assign(S, w, { hand: "", handZeit: 0 }); merke(); for (const [id, i] of felder) i.value = S[id] || ""; angebot.hidden = true; rechner(); };
    angebot.replaceChildren(el("h2", "Werte aus deinem Link"), el("p", FELDER.filter(([id]) => w[id]).map(([id, name]) => name + ": " + w[id]).join(", ")), ja); angebot.hidden = false; };
  if (neu) biete(neu);
  else if (!FELDER.some(([id]) => S[id]) && navigator.clipboard && navigator.clipboard.readText) { const b = el("button", "Werte aus kopiertem Link holen", "", { type: "button" }), hinweis = el("p", "", "leise");
    b.onclick = async () => { let w = null; try { w = ausLink(await navigator.clipboard.readText()); } catch (e) { /* abgelehnt */ } if (w) biete(w); else hinweis.textContent = "In der Zwischenablage ist kein Werte-Link."; }; angebot.append(b, hinweis); }
  else angebot.hidden = true;
  const kopf = karte("", "etf-kopf"), preis = el("p", "–", "etf-preis"), stand = el("p", "Kurs wird geladen …", "leise"), werte = el("dl", "", "etf-werte");
  kopf.append(el("h2", "Vanguard FTSE All-World (VWCE)"), preis, stand, werte);
  const chart = karte("", "etf-chart"), seg = el("div", "", "segment"), bild = el("div", "", "etf-bild"), unter = el("p", "", "leise"); chart.append(seg, bild, unter);
  for (const [r, n] of ZEIT) { const b = el("button", n, r === raum ? "an" : "", { type: "button", "aria-pressed": String(r === raum) }); b.onclick = () => { raum = r; kerzen = null; for (const x of seg.children) { x.classList.toggle("an", x === b); x.setAttribute("aria-pressed", String(x === b)); } zeichne(); hole(); }; seg.append(b); }
  const erg = karte("Stückzahl", "etf-erg"), zahlN = el("p", "–", "etf-preis"), satz = el("p"), achtung = el("p", "", "warn"), mehr = el("p", "", "leise"), form = el("div", "", "etf-form"), handBox = el("div", "", "etf-hand"); erg.append(handBox, zahlN, satz, achtung, mehr, form); for (const e of [zahlN, achtung]) e.setAttribute("aria-live", "polite");
  // Der Kurs aus der Broker-App steht ganz oben, denn nur er zählt für die Order (Fabian, 27.12.2026).
  for (const [id, name] of [["hand", "Verkaufskurs aus deiner Broker-App (€)"]].concat(FELDER)) { const l = el("label", name), i = el("input", "", "", { inputmode: "decimal", autocomplete: "off" }); i.value = S[id] || ""; if (id === "hand") i.placeholder = "hier eintragen"; felder.set(id, i); i.oninput = () => { S[id] = i.value; if (id === "hand") S.handZeit = Date.now(); merke(); rechner(); }; l.append(i); (id === "hand" ? handBox : form).append(l); }
  erg.append(el("p", "Bleibt nur auf diesem Gerät. 30 % des Gewinns sind beim Aktienfonds steuerfrei. Keine Steuerberatung, keine Orders.", "leise"));
  const regeln = el("ul", "", "etf-regeln"); karte("Regeln").append(regeln);

  const ablauf = el("ol", "", "etf-schritte"), haken = new Map(), kAblauf = karte("So läuft Verkauf und Rückkauf", "etf-breit");
  for (const [id] of schritte(0)) { const li = el("li"), l = el("label"), i = el("input", "", "", { type: "checkbox" }), t = el("span"), b = el("b"), s = el("span"); i.checked = !!(S.haken && S.haken[id]); i.onchange = () => { S.haken = { ...S.haken, [id]: i.checked }; merke(); }; t.append(b, s); l.append(i, t); li.append(l); ablauf.append(li); haken.set(id, { i, b, s }); }
  const neuB = el("button", "Haken zurücksetzen", "", { type: "button" }); neuB.onclick = () => { S.haken = {}; merke(); for (const h of haken.values()) h.i.checked = false; }; kAblauf.append(ablauf, neuB);
  const not = el("dl", "", "etf-not"); for (const [a, b] of NOTFALL) { const z = el("div"); z.append(el("dt", a), el("dd", b)); not.append(z); } karte("Wenn etwas anders läuft", "etf-breit").append(not);

  const eintrag = (ms) => new Date(ms).toLocaleString("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + " Uhr";
  function rechner() {
    const hand = zahl(S.hand), frisch = q && Date.now() - qZeit < 90000, kurs = hand > 0 ? hand : q ? q.bid : NaN;
    const r = rechne({ kurs, frei: zahl(S.frei), kauf: zahl(S.kauf), stueck: zahl(S.stueck), vp: zahl(S.vp || "0"), abstand: zahl(S.abstand || "0") });
    zahlN.textContent = r ? r.n + " Stück" : "–";
    satz.textContent = !r ? "Trag unten Freibetrag, Kaufkurs und Stück ein." : !r.n ? "Kein Stück passt in den freien Betrag." : r.voll ? "Die ganze erste Charge passt hinein. Für spätere Käufe extra rechnen." : "Gilt bis zu einem Kurs von " + euro(r.bis) + ".";
    mehr.textContent = r && r.n ? "Gerechnet mit " + euro(kurs) + (hand > 0 ? " (dein Kurs" + (S.handZeit ? ", eingetragen " + eintrag(S.handZeit) : "") + ")" : " (" + (frisch && offen(450, 1320) ? "Tradegate, live" : "letzter Tradegate-Kurs") + ", nur zur Orientierung: es zählt der Kurs in deiner Broker-App)") + ": Gewinn " + euro(r.gewinn) + ", davon zählen " + euro(r.zaehlt) + "." : "";
    // Leere Felder nicht still mit 0 rechnen, alten Kurs von Hand nicht übersehen (Fabian, 27.12.2026: 49 statt 48 Stück).
    const leer = [["abstand", "Sicherheitsabstand"], ["vp", "Vorabpauschale"]].filter(([id]) => !String(S[id] || "").trim()), ab = hand > 0 && frisch && offen(450, 1320) ? hand - q.bid : 0, w = [];
    for (const [id] of FELDER) felder.get(id).classList.toggle("fehlt", !String(S[id] || "").trim());
    if (r && leer.length) w.push(leer.map((x) => x[1]).join(" und ") + (leer.length > 1 ? " sind leer und zählen" : " ist leer und zählt") + " als 0 €. Bitte unten eintragen, sonst kann die Stückzahl zu hoch sein.");
    if (Math.abs(ab) > 0.3) w.push("Dein Kurs von Hand liegt " + euro(Math.abs(ab)) + (ab > 0 ? " über" : " unter") + " dem Tradegate-Kurs. Ist er noch aktuell?");
    if (hand > 0 && offen(450, 1320) && !(Date.now() - S.handZeit < 9e5)) w.push("Dein Kurs von Hand ist älter als 15 Minuten. Bitte neu ablesen.");
    achtung.textContent = w.join(" "); achtung.hidden = !w.length;
    for (const [id, titel, text] of schritte(r ? r.n : 0)) { const h = haken.get(id); if (h.b.textContent !== titel) h.b.textContent = titel; if (!h.s.textContent) h.s.textContent = text; }
    const sp = q ? q.ask - q.bid : NaN, u = berlin(), z = (ok, t) => el("li", t, ok === true ? "ok" : ok === false ? "no" : "");
    regeln.replaceChildren(
      z(offen(540, 1050), "Xetra offen (9:00 bis 17:30 Uhr)"),
      z(!u.we && ((u.m >= 600 && u.m < 660) || (u.m >= 945 && u.m < 1020)), "Zeitfenster 10 bis 11 Uhr, Ersatz 15:45 bis 17 Uhr"),
      z(frisch && offen(450, 1320) ? sp <= 0.2 + 1e-9 : null, "Spread höchstens 0,20 €" + (q ? ", gerade " + euro(sp) : "")),
      z(hand > 0 ? true : null, "Verkaufskurs aus der Broker-App eingetragen"),
      z(r ? r.n > 0 : null, r && r.n ? r.n + " Stück bleiben im Freibetrag" : "Stückzahl noch offen"));
  }
  function kopfzeile() {
    const frisch = q && Date.now() - qZeit < 90000;
    if (q) {
      const d = q.bid - q.close;
      preis.replaceChildren(el("span", euro(q.bid)), el("small", (d >= 0 ? "+" : "−") + f(Math.abs(d / q.close * 100)) + " %", d >= 0 ? "gut" : "warn"));
      werte.replaceChildren(...[["Geld (Verkauf)", euro(q.bid)], ["Brief (Kauf)", euro(q.ask)], ["Spread", euro(q.ask - q.bid)], ["Tageshoch", euro(q.high)], ["Tagestief", euro(q.low)], ["Vortag", euro(q.close)]].map(([a, b]) => { const z = el("div"); z.append(el("dt", a), el("dd", b)); return z; }));
    }
    stand.textContent = fehler ? fehler + (q ? " Angezeigt wird der letzte Stand." : "") : !q ? "Kurs wird geladen …" : (offen(450, 1320) && frisch ? "Live" : offen(450, 1320) ? "Veraltet" : "Börse zu, letzter Kurs") + " · Tradegate, abgerufen " + new Date(qZeit).toLocaleTimeString("de-DE") + " Uhr. Für die Order zählt nur der Kurs in deiner Broker-App.";
    stand.classList.toggle("warn", !!fehler);
  }
  function zeichne() {
    const W = bild.clientWidth, H = 240, NS = "http://www.w3.org/2000/svg";
    unter.textContent = raum === "1d" ? "Kerzen je 15 Minuten, Xetra über Yahoo, etwa 15 Minuten verzögert." : "Tageskerzen Xetra über Yahoo.";
    if (!kerzen || !kerzen.length || !W) { bild.replaceChildren(el("p", kerzen ? "Keine Kerzen für diesen Zeitraum." : "Kerzen werden geladen …", "leise")); return; }
    const s = document.createElementNS(NS, "svg"), t = (name, a, txt) => { const e = document.createElementNS(NS, name); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; s.append(e); return e; };
    s.setAttribute("viewBox", "0 0 " + W + " " + H); s.setAttribute("role", "img"); s.setAttribute("aria-label", "Kerzenchart des ETF");
    const lo = Math.min(...kerzen.map((k) => k[3])), hi = Math.max(...kerzen.map((k) => k[2])), R = W - 56, b = (R - 4) / kerzen.length, y = (v) => 10 + (hi - v) * (H - 38) / (hi - lo || 1);
    for (const v of [hi, (hi + lo) / 2, lo]) { t("line", { x1: 0, x2: R, y1: y(v), y2: y(v), class: "gitter" }); t("text", { x: W, y: y(v) + 4, "text-anchor": "end" }, f(v)); }
    kerzen.forEach((k, i) => { const x = 4 + (i + 0.5) * b - 2, c = k[4] >= k[1] ? "auf" : "ab", a = y(Math.max(k[1], k[4])), z = y(Math.min(k[1], k[4])), w = Math.max(1, b * 0.65);
      t("line", { x1: x, x2: x, y1: y(k[2]), y2: y(k[3]), class: c }); t("rect", { x: x - w / 2, y: a, width: w, height: Math.max(1, z - a), class: c }); });
    const wann = (ms) => new Date(ms).toLocaleString("de-DE", raum === "1d" ? { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" } : { day: "2-digit", month: "2-digit", year: "2-digit" });
    t("text", { x: 0, y: H - 6 }, wann(kerzen[0][0])); t("text", { x: R, y: H - 6, "text-anchor": "end" }, wann(kerzen[kerzen.length - 1][0]));
    bild.replaceChildren(s);
  }
  async function hole() {
    if (laeuft || zu) return; laeuft = true; const r = raum;
    try {
      const a = await fetch("/api/kurs?r=" + r, { headers: { authorization: "Bearer " + await idToken() }, signal: AbortSignal.timeout(20000) }), j = await a.json();
      if (!a.ok) throw new Error(j.meldung || "Kurs nicht erreichbar.");
      if (j.kurs) { q = j.kurs; qZeit = Date.now() - (j.alter || 0); }
      fehler = j.kurs ? "" : "Live-Kurs gerade nicht erreichbar.";
      if (r === raum && j.kerzen) kerzen = j.kerzen; else if (r === raum && !kerzen) kerzen = [];
    } catch (e) { fehler = "Kurs nicht erreichbar, ich versuche es weiter."; }
    laeuft = false; if (zu) return; kopfzeile(); zeichne(); rechner(); if (r !== raum) hole();
  }
  let n = 0;
  const takt = () => { if (document.hidden) return; n++; kopfzeile(); rechner(); if (n % (offen(450, 1320) ? 20 : 300) === 0) hole(); };
  const sichtbar = () => { if (!document.hidden) hole(); };
  uhr = setInterval(takt, 1000); document.addEventListener("visibilitychange", sichtbar); window.addEventListener("resize", zeichne);
  rechner(); zeichne(); hole();
  return () => { zu = true; clearInterval(uhr); document.removeEventListener("visibilitychange", sichtbar); window.removeEventListener("resize", zeichne); };
}
