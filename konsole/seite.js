/* Konsole der KI-Zentrale (neu ab 11.12.2026, als App aufgebaut ab 22.12.2026, mit KI-Team ab 27.12.2026: doku/ki-team.md).
   Start: was auf Fabian wartet, neuer Auftrag, Team. Team: Mitarbeiter nach Abteilung, jeder mit eigenem Brett und eigener Anweisung. Dazu Aufträge, Gedächtnis, Aktivität; Seltenes im Menü ⋯.
   Daten (alle unter nutzer/<uid>/daten/, nur Fabians Konto): protokoll (jeder Werkzeug-Aufruf, schreibt der Server), auftraege, nutzung, team (Gelerntes), ki-gedaechtnis.
   Quelle konsole/seite.js, bauen.py kopiert nach website/konsole-seite.js. Aussehen: konsole/stil.css. Keine fremde Bibliothek außer dem Firebase-SDK der Seite. */
import { zeigeGedaechtnis, merke, sage, netzUnterschied, netzZurueck, auftragSchreiber, auftragFormular } from "/konsole-edit.js";
import { zeigeDoku } from "/konsole-doku.js";
import { menue, blatt, mehrKnopf, halten, alleZu, ebene, abgleich, verlaufStart, ziehen } from "/konsole-ui.js";
import { ABTEILUNGEN, TEAM, SPALTEN, REGELN_MAX, person, zustaendig, spalte, zuPruefen, regelDazu, VERLAUF, ohneVerlauf, mitZuarbeit, uebernehme, kuendbar, entlassene, BESPRECHUNG, erledigtVon, nameSauber, nameFrei, FRISUREN, HAUT, HAAR, OBEN, EIGENE_MAX, wannText } from "/konsole-team.js";
import { gesicht } from "/konsole-gesicht.js";
const el = (tag, txt, cls, attr) => { const e = document.createElement(tag); if (txt != null && txt !== "") e.textContent = txt; if (cls) e.className = cls; if (attr) for (const k in attr) e.setAttribute(k, attr[k]); return e; };
const PROJEKTE = [{ id: "klausurtrainer", name: "Klausurtrainer" }, { id: "kraftbuch", name: "Kraftbuch" }, { id: "ki-zentrale", name: "KI-Zentrale" }, { id: "volleyball", name: "Sideout" }, { id: "studium", name: "Studium" }];
const KIS = [["claude", "Claude"], ["codex", "Codex"], ["gemini", "Gemini"]];
const STAND = { offen: "offen", arbeit: "in Arbeit", frage: "Rückfrage", erledigt: "erledigt" };
const WOCHE = 7 * 864e5;
const zeit = (t) => new Date(t || 0).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const vor = (t) => { const m = Math.round((Date.now() - t) / 60000); return !t ? "nie" : m < 1 ? "gerade eben" : m < 60 ? "vor " + m + " Min." : m < 1440 ? "vor " + Math.round(m / 60) + " Std." : "vor " + Math.round(m / 1440) + " Tagen"; };

const ANSICHTEN = [["start", "Start"], ["team", "Büro"], ["auf", "Aufträge"], ["netz", "Gedächtnis"], ["hintergrund", "Aktivität"]];
const VORL = [["Wochenplan", "Wochenplan für die nächsten 7 Tage", "victor", ""], ["Mails zusammenfassen", "Fasse meine neuen Uni-Mails zusammen und nenne Fristen.", "paul", "studium"], ["Frist vorbereiten", "Bereite diese Frist vor (Checkliste und passende Unterlagen): ", "victor", "studium"], ["Einfach erklären", "Erkläre mir einfach: ", "mila", "studium"], ["Video oder Seite prüfen", "Lohnt sich das für mich? https://", "jonas", ""], ["Lernzettel aus Video", "Lernzettel aus diesem Video: https://", "claude", "studium"], ["Abgabe prüfen", "Prüfe meine Abgabe gegen Aufgabenblatt und Abgabe-Hinweise (Fach und Aufgabe: ): fehlt etwas, stimmt die Form?", "claude", "studium"], ["Code ändern", "Ändere im Repo (klausurtrainer, kraftbuch, volleyball oder ki-zentrale): ", "claude", ""]];
const projektName = (id) => (PROJEKTE.find((p) => p.id === id) || {}).name || id;
// Werkzeugnamen in Alltagssprache (Aktivität, Statistik); der Test in tests/anschluss_test.mjs verlangt jeden Namen
const AKT_NAMEN = Object.fromEntries("ki_frage:Gratis-Modell gefragt|ki_rat:Mehrere Modelle gefragt|ki_schwarm:KI-Schwarm gearbeitet|ki_modelle:Modelle angesehen|video_ansehen:Video angesehen|video_lernzettel:Lernzettel aus Video|web_lesen:Webseite gelesen|bild_ansehen:Bild angesehen|datei_lesen:Datei gelesen|doku_suchen:Bibliotheks-Doku geholt|unterlagen_suchen:Unterlagen durchsucht|unterlagen_lesen:Unterlage gelesen|projekt_suchen:Projekt-Doku durchsucht|kontext:Studien-Einstieg geholt|gedaechtnis_suchen:Gedächtnis durchsucht|gedaechtnis_merken:Ins Gedächtnis geschrieben|gedaechtnis_weg:Gedächtnis-Weg gestärkt|gedaechtnis_pflegen:Gedächtnis aufgeräumt|meldungen_lesen:App-Meldungen gelesen|github_laeufe:GitHub-Läufe angesehen|github_lauf:GitHub-Lauf angesehen|github_starten:GitHub-Ablauf gestartet|repo_stand:Letzte Commits angesehen|repo_lesen:Code gelesen|repo_suchen:Code durchsucht|repo_aendern:Code geändert|lagebericht:Lagebericht geholt|ablage_liste:Ordner angesehen|ablage_lesen:Dokument gelesen|ablage_aendern:Dokument geändert|ablage_ordnen:Dokumente sortiert|auftraege_lesen:Aufträge gelesen|auftrag_melden:Auftrag gemeldet|auftrag_neu:Auftrag angelegt|mitarbeiter:KI-Team genutzt|tagesstart:Tagesstart|wochenrueckblick:Wochenrückblick|nutzung_melden:Nutzung gemeldet|unimail_suchen:Uni-Mails durchsucht|unimail_lesen:Uni-Mail gelesen|unimail_fristen:Fristen in Mails gesucht|skill_holen:Skill geladen|skript_aktualisieren:Google-Skript veröffentlicht|firebase_regeln:Firebase-Regeln veröffentlicht|wochenplan:Wochenplan erstellt|lernkarten:Karteikarten erstellt".split("|").map((x) => x.split(/:(.*)/).slice(0, 2)));
const aktName = (w) => AKT_NAMEN[w] || String(w || "").replace(/_/g, " ");
const kiName = (w) => (KIS.find((k) => k[0] === w) || [0, w === "ki" ? "Unbekannt" : w])[1];
const erste = (t) => String(t || "").split("\n")[0].slice(0, 140);

export function starte(box, { fs, db, uid, email, idToken }) {
  try { localStorage.removeItem("konsole-etf"); } catch (e) { /* egal */ } // Reste einer entfernten Ansicht vom Gerät löschen (29.12.2026), Zeile kann ab Februar 2027 weg
  if (location.hash) history.replaceState(null, "", location.pathname + location.search); // Adresse ohne #-Anhang (Fabian, 15.12.)
  const ref = (n) => fs.doc(db, "nutzer", uid, "daten", n), D = { log: [], tage: {}, auf: [], nutzung: {}, team: {}, chat: {}, netz: { knoten: {} } }, ansichten = {};
  let netzAb = null, netzWeg = null, gedAb = null;
  const wf = el("div", "", "app"), bar = el("header", "", "app-kopf"), inhalt = el("div", "", "app-inhalt");
  // Leiste: am Handy und Tablet unten, am PC links. Netz und Liste liegen im Reiter „Gedächtnis“
  const tabs = el("nav", "", "tabs", { "aria-label": "Ansichten" }), handy = window.matchMedia("(max-width:699px)"), schmal = window.matchMedia("(max-width:899px)");
  wf.append(bar, inhalt, tabs); box.replaceChildren(wf);
  const sekt = {}; for (const [id] of ANSICHTEN) { sekt[id] = el("section", "", "sicht s-" + id, { "aria-label": ANSICHTEN.find((a) => a[0] === id)[1] }); inhalt.append(sekt[id]); }
  const knopf = (t, f, cls, attr) => { const b = el("button", t, cls, attr); b.type = "button"; b.onclick = f; return b; };
  let aktiv = "start";
  // Jede Ansicht behält ihre Stelle; sie übersteht auch ein Neuladen (iPhone beendet die App im Hintergrund)
  const rolle = {};
  const merkeOrt = () => { try { sessionStorage.setItem("konsole-ort", JSON.stringify({ sicht: aktiv, rolle: { ...rolle, [aktiv]: window.scrollY } })); } catch (e) { /* egal */ } };
  const wechsle = (id) => { if (!sekt[id]) return; alleZu(); schliesseSeite(); if (id === aktiv && wf.dataset.sicht) return;
    if (wf.dataset.sicht) rolle[aktiv] = window.scrollY;
    aktiv = id; wf.dataset.sicht = id; abgleich();
    for (const [i] of ANSICHTEN) sekt[i].hidden = i !== id;
    kopfZeile(); bau(id); window.scrollTo(0, rolle[id] || 0); merkeOrt(); if (id === "netz") window.dispatchEvent(new Event("resize")); };
  // Claude/ChatGPT/Gemini lassen sich nicht einbetten: eigenes schmales Fenster rechts neben der Konsole, wird für alle drei wiederverwendet
  let pop = null;
  const popup = (name, url) => {
    if (pop && !pop.closed) { try { pop.location.href = url; pop.focus(); return; } catch (e) { /* neu öffnen */ } }
    const sc = window.screen, w = Math.min(560, Math.round(sc.availWidth * 0.32)), h = sc.availHeight, l = (sc.availLeft || 0) + sc.availWidth - w, t = sc.availTop || 0;
    pop = window.open(url, "ki-zentrale-popup", "popup=yes,width=" + w + ",height=" + h + ",left=" + l + ",top=" + t + ",resizable=yes,scrollbars=yes");
    if (pop) { try { pop.opener = null; } catch (e) { /* egal */ } } else window.open(url, "_blank");
  };
  // Seiten über der Konsole (Dokumente, Werkzeuge, Statistik, eingebettete Apps): eine zur Zeit, „Zurück“ schließt
  let seite = null, doku = null, werkzeugBox = null, skillBox = null, personBox = null, personId = "";
  let seitenArt = null, seiteAb = null, dokuRolle = [];
  const rollend = () => [doku, ...doku.querySelectorAll(".seite-inhalt, .panel")];
  const schliesseSeite = () => { if (!seite) return; seitenArt = null; if (seite === doku) { dokuRolle = rollend().map((e) => e.scrollTop); seite.hidden = true; } else seite.remove(); seite = null; werkzeugBox = null; skillBox = null; personBox = null; seiteAb(); };
  const zuMach = (s, rueck) => () => { schliesseSeite(); if (rueck) setTimeout(rueck, 0); }; // rueck: wohin „Zurück“ führt, wenn die Seite von einer anderen aus kam
  const alsEbene = (s, rueck) => { seite = s; seiteAb = ebene(zuMach(s, rueck)); };
  const zeigeSeite = (titel, inhaltEl, extra, rueck) => { schliesseSeite();
    const s = el("div", "", "seite", { role: "dialog", "aria-label": titel }), kopf = el("div", "", "seite-kopf"), x = knopf("‹ Zurück", () => zuMach(s, rueck)(), "seite-zurueck");
    kopf.append(x, el("b", titel), ...(extra || [el("span")])); s.append(kopf, inhaltEl); s.dataset.art = titel; wf.append(s); alsEbene(s, rueck); x.focus({ preventScroll: true }); return s; };
  const oeffneDoku = () => { if (doku) { schliesseSeite(); doku.hidden = false; alsEbene(doku); seitenArt = { art: "doku" }; rollend().forEach((e, i) => { e.scrollTop = dokuRolle[i] || 0; }); return; } const k = el("div", "", "seite-inhalt s-doku"); doku = zeigeSeite("Dokumente", k); zeigeDoku(k, { idToken }); seitenArt = { art: "doku" }; };
  const oeffneSkills = () => { const k = el("div", "", "seite-inhalt"); zeigeSeite("Skills", k); seitenArt = { art: "skills" }; skillBox = k; bau("skills"); if (!FA) faLaden(); };
  const oeffneWerkzeuge = () => { const k = el("div", "", "seite-inhalt"); zeigeSeite("Werkzeuge", k); seitenArt = { art: "werkzeuge" }; werkzeugBox = k; bau("faehig"); if (!FA) faLaden(); };
  const einbetten = (name, url) => {
    const fr = el("iframe", "", "", { src: url, title: name, allow: "clipboard-write; fullscreen; microphone", referrerpolicy: "strict-origin-when-cross-origin", sandbox: "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals" });
    zeigeSeite(name, fr, [el("a", "Neuer Tab ↗", "", { href: url, target: "_blank", rel: "noopener" })]);
  };
  // Tagessummen, die der Server beim Kürzen des Protokolls anlegt (Feld t, je Tag dJJJJMMTT)
  const tagKennung = (ms) => "d" + new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(ms + 432e5).replace(/-/g, "");
  const statistik = () => {
    const f = el("div", "", "statistik seite-inhalt"), tage = [], t0 = new Date(); t0.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i--) { const a = t0.getTime() - i * 864e5; tage.push({ a, frei: 0, claude: 0, sonst: 0 }); }
    let frei = 0, gesamt = 0, zeichen = 0;
    for (const d of tage) { const s = D.tage[tagKennung(d.a)]; if (!s) continue; const fr = s.frei || 0, cl = Math.max(0, ((s.wer || {}).claude || 0) - fr); d.frei += fr; d.claude += cl; d.sonst += Math.max(0, s.n - fr - cl); gesamt += s.n; frei += fr; zeichen += s.z || 0; }
    for (const e of D.log) { const d = tage.find((t) => e.t >= t.a && e.t < t.a + 864e5); if (!d) continue; gesamt++; if (e.m) { d.frei++; frei++; } else if (e.wer === "claude") d.claude++; else d.sonst++; if (e.m && typeof e.n === "number") zeichen += e.n; }
    const max = Math.max(1, ...tage.map((t) => t.frei + t.claude + t.sonst));
    const bal = el("div", "", "st-bal");
    for (const t of tage) { const sp = el("div", "", "st-spalte", { title: new Date(t.a).toLocaleDateString("de-DE") + ": " + (t.frei + t.claude + t.sonst) + " Aufrufe" }); const teil = (n, k) => { const b = el("div", "", "st-teil " + k); b.style.height = (n / max * 100) + "%"; return b; }; sp.append(teil(t.sonst, "sonst"), teil(t.claude, "claude"), teil(t.frei, "frei"), el("span", new Date(t.a).toLocaleDateString("de-DE", { weekday: "short" }) + " " + (t.frei + t.claude + t.sonst), "st-tag")); bal.append(sp); }
    const gespart = Math.round(zeichen / 3.5 * 2);
    f.append(el("p", "Werkzeugaufrufe je Tag (7 Tage): grün = kostenloses Modell, blau = Claude, grau = übrige.", "leise"), bal,
      el("p", "Diese Woche: " + gesamt + " Aufrufe, davon " + frei + " an kostenlose Modelle (" + (gesamt ? Math.round(frei / gesamt * 100) : 0) + " %)."),
      el("p", "Grob geschätzt gespart: etwa " + gespart.toLocaleString("de-DE") + " Tokens (Antwortlänge der kostenlosen Modelle ÷ 3,5, mal 2 für das Lesen, das Claude sonst selbst hätte). Das ist eine Faustformel, keine Messung.", "leise"));
    { const je = new Map(); for (const e of D.log) if (e.ok !== false && typeof e.n === "number") { const r = je.get(e.w) || { s: 0, c: 0 }; r.s += e.n; r.c++; je.set(e.w, r); }
      const top = [...je].map(([w, r]) => [w, Math.round(r.s / r.c), r.c]).sort((x, y) => y[1] - x[1]).slice(0, 5);
      if (top.length) f.append(el("p", "Längste Antworten im Mittel (Zeichen): " + top.map(([w, m, c]) => aktName(w) + " " + m + " (" + c + "×)").join(", "), "leise")); }
    zeigeSeite("Statistik", f);
  };
  // Am Handy öffnen die Apps selbst: eingebettet wäre kaum Platz und die Anmeldung darin klappt am iPhone nicht
  const app = (name, url) => (handy.matches ? window.open(url, "_blank", "noopener") : einbetten(name, url));
  const appsMenue = () => menue({ titel: "Öffnen", x: window.innerWidth, y: 60, aktionen: [
    { t: "Klausurtrainer", f: () => app("Klausurtrainer", "https://prufungstrainer.netlify.app") }, { t: "Kraftbuch", f: () => app("Kraftbuch", "https://fabians-kraftbuch.netlify.app") },
    { t: "Moodle ↗", f: () => window.open("https://moodle.studiumdigitale.uni-frankfurt.de/moodle/my/courses.php", "_blank", "noopener") }, { t: "OLAT ↗", f: () => window.open("https://olat-ce.server.uni-frankfurt.de/olat/", "_blank", "noopener") },
    { t: "Claude ↗", f: () => popup("Claude", "https://claude.ai") }, { t: "ChatGPT ↗", f: () => popup("ChatGPT", "https://chatgpt.com") }, { t: "Gemini ↗", f: () => popup("Gemini", "https://gemini.google.com") }] });
  const hauptMenue = () => [...(schmal.matches ? [{ t: "Aktivität", f: () => wechsle("hintergrund") }] : []), { t: "Aktualisieren", f: () => aktualisieren() }, { t: "Gedächtnis bearbeiten", f: () => zeigeGed("liste") }, { t: "Dokumente", f: oeffneDoku }, { t: "Apps öffnen …", f: appsMenue }, { t: "Skills", f: () => oeffneSkills() }, { t: "Werkzeuge", f: oeffneWerkzeuge }, { t: "Statistik", f: statistik }];
  const marke = el("div", "", "marke"), gruss = el("h1", "Hallo"), lage = el("p", "", "lage"); marke.append(gruss, lage);
  const kopfZeile = () => { const links = aktiv === "start" ? [marke] : [el("h1", ANSICHTEN.find((a) => a[0] === aktiv)[1], "unter")];
    bar.replaceChildren(...links, knopf("⌕", () => oeffneSchnell(), "ui-mehr such", { "aria-label": "Suchen (Strg+K)" }), mehrKnopf("Menü", hauptMenue));
    for (const b of tabs.querySelectorAll(".tab")) { if (b.dataset.ziel === aktiv) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }
    const n = D.auf.filter((x) => spalte(x) === "du").length; for (const z of tabs.querySelectorAll(".tab-zahl")) { z.textContent = n || ""; z.hidden = !n; } };
  // Zeichen der Leiste: Haus, Menschen, Liste, Netz, Puls
  const ZEICHEN = { start: "M4 11 12 4l8 7M6 10v10h12V10", team: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.4-4 2.8-6 6.5-6s6.100 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.200M18 14.500c2 .8 3.200 2.600 3.500 5.500", auf: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01", netz: "M12 5 5 18h14L12 5Zm0 0v8m0 0-7 5m7-5 7 5", hintergrund: "M3 12h4l3-7 4 14 3-7h4" };
  for (const [id, name] of ANSICHTEN) { const b = knopf("", () => (aktiv === id && !seite ? window.scrollTo({ top: 0, behavior: "smooth" }) : wechsle(id)), "tab t-" + id), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), pf = document.createElementNS(NS, "path");
    b.dataset.ziel = id; svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); pf.setAttribute("d", ZEICHEN[id]); svg.append(pf); b.append(svg, el("span", name)); if (id === "start") b.append(el("span", "", "tab-zahl", { title: "wartet auf dich" })); tabs.append(b); }
  tabs.prepend(el("b", "KI-Zentrale", "tabs-name"));
  const bau = (id) => { const c = id === "faehig" ? werkzeugBox : id === "skills" ? skillBox : id === "person" ? personBox : sekt[id]; if (!c || !ansichten[id]) return; ansichten[id](c); };
  let neuZeit = 0; // Datenänderungen bündeln: höchstens alle 400 ms neu zeichnen
  // Während jemand in einem Bereich tippt, wird er nicht neu gezeichnet (jeder Werkzeugaufruf der KIs löst sonst ein Neuzeichnen aus und das Feld ist weg)
  const tippt = (b) => { const a = document.activeElement; return !!(a && b && b.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "checkbox"); };
  const entwurf = {}; // angefangene Antworten auf Rückfragen
  const neuJetzt = () => { neuZeit = 0; kopfZeile(); let spaeter = false;
    for (const id of ["start", "team", "auf", "hintergrund"]) if (tippt(sekt[id])) spaeter = true; else bau(id);
    if (tippt(personBox)) spaeter = true; else bau("person");
    bau("netz");
    if (spaeter) neuZeit = setTimeout(neuJetzt, 1500); };
  const neu = () => { if (!neuZeit) neuZeit = setTimeout(neuJetzt, 400); };

  /* ---- Aufträge: Aktionen und Zeilen ---- */
  const schreibe = auftragSchreiber(fs, ref("auftraege"), () => Object.fromEntries(D.auf.map((x) => [x.id, x])));
  const ohneId = (x) => { const { id, ...rest } = x; return rest; };
  const sofort = (n = 0) => idToken().then((k) => fetch("/api/sofort", { method: "POST", headers: { authorization: "Bearer " + k } })).then((r) => r.json()).then((j) => { if (j && /läuft/.test(j.meldung || "") && n < 3) setTimeout(() => sofort(n + 1), 12000); return j; }).catch(() => null);
  const ausblenden = async (x) => { const pfad = () => new fs.FieldPath("eintraege", x.id, "weg"); await fs.updateDoc(ref("auftraege"), pfad(), true); merke("Auftrag gelöscht", () => fs.updateDoc(ref("auftraege"), pfad(), false)); };
  const bearbeite = (x) => { const b = blatt({ titel: "Auftrag bearbeiten" }); b.koerper.append(auftragFormular(x.id, ohneId(x), { holeAlle: () => Object.fromEntries(D.auf.map((a) => [a.id, ohneId(a)])), schreibe, team: TEAM, wer: zustaendig(x), fertig: b.schliesse, abbruch: b.schliesse })); };
  const aktionen = (x) => () => [{ t: "Öffnen", f: () => oeffneAuftrag(x.id) }, { t: "Bearbeiten", f: () => bearbeite(x) },
    x.s === "erledigt" ? { t: "Wieder öffnen", f: () => schreibe(x.id, { ...ohneId(x), s: "offen", te: Date.now() }, "Wieder geöffnet") } : { t: "Als erledigt markieren", f: () => schreibe(x.id, { ...ohneId(x), s: "erledigt", wer: "Fabian", te: Date.now() }, "Als erledigt markiert") },
    ...(x.s === "erledigt" && x.e ? [{ t: "Weitergeben", f: () => weitergeben(x) }] : []),
    { t: "Als neuen Auftrag kopieren", f: () => { wechsle("start"); setzeEingabe(ohneVerlauf(x.x), person(x.ma) ? x.ma : "", x.p || ""); } },
    { t: "Text kopieren", f: () => navigator.clipboard && navigator.clipboard.writeText((x.x || "") + (x.e ? "\n\n" + x.e : "")).catch(() => {}) },
    { t: "Löschen", warn: true, f: () => ausblenden(x) }];
  // Der Auftragstext wächst mit Rückfragen und Rückmeldungen; gezeigt wird vorn nur, was Fabian zuerst geschrieben hat
  const verlauf = (t) => String(t || "").split(VERLAUF).slice(1).join("\n\n");
  const kopfText = (t, n) => { const v = verlauf(t), k = ohneVerlauf(t); return (k + (v ? "\n\n" + v.slice(-n) : "")).slice(0, 7800); }; // langer Verlauf: das Neueste zählt
  const aendere = (id, o) => fs.updateDoc(ref("auftraege"), ...Object.entries(o).flatMap(([k, v]) => [new fs.FieldPath("eintraege", id, k), v == null ? fs.deleteField() : v]));
  const antworte = (x, v) => { delete entwurf[x.id]; return aendere(x.id, { x: kopfText(x.x, 4000) + "\n\nRückfrage: " + String(x.e || "").slice(0, 600) + "\nAntwort von Fabian: " + v.slice(0, 1200), s: "offen", te: Date.now(), e: "", op: null }).then(() => sofort()); };
  const antwortFeld = (x, danach) => { const w = el("div", "", "antwort-box"), z = el("div", "", "antwort"), ant = el("input", "", "", { placeholder: (x.op || []).length ? "Oder selbst schreiben …" : "Antwort …", "aria-label": "Antwort" }), alle = [];
    const sende = (v) => { if (!v) { ant.focus(); return; } for (const b of alle) b.disabled = true; ant.blur(); antworte(x, v).then(() => { if (danach) danach(); }).catch(() => { for (const b of alle) b.disabled = false; }); };
    const senden = knopf("Antworten", () => sende(ant.value.trim()), (x.op || []).length ? "" : "ak"); alle.push(senden); ant.value = entwurf[x.id] || ""; ant.oninput = () => { entwurf[x.id] = ant.value; };
    ant.onkeydown = (e) => { if (e.key === "Enter") senden.onclick(); };
    if ((x.op || []).length) { const o = el("div", "", "wahlen"); for (const t of x.op.slice(0, 3)) { const b = knopf(String(t), () => sende(String(t)), "ak"); alle.push(b); o.append(b); } w.append(o); }
    z.append(ant, senden); w.append(z); return w; };
  const annehmen = async (x) => { await aendere(x.id, { pr: null }); merke("Angenommen", () => aendere(x.id, { pr: true })); };
  // Rückmeldung: „Nur diesmal“ schickt den Auftrag zurück, „Ab jetzt immer so“ schreibt sie zusätzlich in die Anweisung des Mitarbeiters
  const nachbessern = (x) => { const p = person(zustaendig(x)), b = blatt({ titel: "Was soll anders werden?" }), t = el("textarea", "", "", { rows: "4", placeholder: "Zum Beispiel: kürzer und mit einem Beispiel", "aria-label": "Rückmeldung" }), m = el("p", "", "leise", { role: "status" });
    const los = async (immer) => { const v = t.value.trim(); if (!v) { t.focus(); return; } for (const k of [eins, zwei]) k.disabled = true;
      try { if (immer) await lerne(p.id, v);
        await aendere(x.id, { x: kopfText(x.x, 2500) + "\n\nBisheriges Ergebnis: " + String(x.e || "").slice(0, 2500) + "\nRückmeldung von Fabian: " + v.slice(0, 1200), s: "offen", an: p.wer === "frei" ? "gemini" : p.wer, ma: p.id, te: Date.now(), pr: null, f: null, z: null }); b.schliesse(); sofort(); }
      catch (e) { m.textContent = "Nicht gespeichert: " + (e.code || e.message); for (const k of [eins, zwei]) k.disabled = false; } };
    const eins = knopf("Nur diesmal", () => los(false)), zwei = knopf("Ab jetzt immer so", () => los(true), "ak"), z = el("div", "", "wahlen"); z.append(zwei, eins);
    b.koerper.append(t, z, el("p", "„Ab jetzt immer so“ merkt sich " + p.name + " für alle weiteren Aufträge.", "leise"), m); t.focus(); };
  // Ergebnis an jemand anderen weitergeben: derselbe Auftrag wandert weiter, das Ergebnis geht als Zuarbeit mit
  const weitergeben = (x) => { const von = person(zustaendig(x)), b = blatt({ titel: "Weitergeben" }), wer = el("div", "", "wahlen"), t = el("textarea", "", "", { rows: "3", placeholder: "Was soll damit passieren? Zum Beispiel: Mach daraus Karteikarten", "aria-label": "Aufgabe" }), m = el("p", "", "leise", { role: "status" }); let an = "";
    const los = knopf("Weitergeben", async () => { const v = t.value.trim().replace(/\s*\n\s*/g, " "); if (!an) { m.textContent = "Wähle zuerst, wer weitermacht."; return; } if (!v) { t.focus(); return; } los.disabled = true;
      const p = person(an);
      try { await aendere(x.id, { x: mitZuarbeit(kopfText(x.x, 2500), von.id, x.e, an, v), s: "offen", an: p.wer === "frei" ? "gemini" : p.wer, ma: an, st: [...(x.st || []), von.id].slice(-6), te: Date.now(), pr: null, f: null, z: null, e: "", v: null, r: von.name + " hat an " + p.name + " übergeben" }); b.schliesse(); if (p.wer !== "codex") sofort(); }
      catch (e) { m.textContent = "Nicht gespeichert: " + (e.code || e.message); los.disabled = false; } }, "ak");
    for (const p of TEAM) if (p.id !== von.id) { const k = knopf("", () => { an = p.id; for (const a of wer.children) a.setAttribute("aria-pressed", String(a === k)); t.focus(); }, "wer-knopf", { "aria-pressed": "false" }); k.append(gesicht(p, 28), el("span", p.name)); wer.append(k); }
    const z = el("div", "", "wahlen"); z.append(los); b.koerper.append(wer, t, z, m); };
  const zuarbeit = (x) => { const n = [...new Set(x.st || [])].filter((id) => person(id) && id !== zustaendig(x)).map((id) => person(id).name); return n.length ? "mit " + n.join(" und ") : ""; };
  const teamSetze = (id, feld, wert) => fs.setDoc(ref("team"), { m: { [id]: { [feld]: wert } } }, { mergeFields: [new fs.FieldPath("m", id, feld)] });
  const regeln = (id) => { const g = D.team[id] || {}; return Array.isArray(g.r) ? g.r : []; };
  const lerne = (id, v) => teamSetze(id, "r", regelDazu(regeln(id), v, Date.now()));
  // Aufträge „für Claude“ startet der Server von selbst (claude-start.mjs, Felder cs = gestartet, cl = Adresse der Sitzung, ch = Hinweis).
  // Klappt das nicht (kein Schlüssel, Tagesgrenze, von einer KI angelegt), bleibt der Knopf: Er öffnet Claude mit fertigem Text,
  // Fabian muss nur senden. In der Adresse steht nur fester Text und die Kennung, nie der Auftragstext.
  const claudeLaeuft = (x) => x.an === "claude" && (x.s || "offen") === "offen" && !!x.cs && x.cs >= (x.te || 0) && Date.now() - x.cs < 20 * 6e4; // meldet sich Claude 20 Minuten nicht, erscheint der Knopf wieder
  const wartetClaude = (x) => (x.s || "offen") === "offen" && x.an === "claude" && !claudeLaeuft(x) && Date.now() - Math.max(x.t || 0, x.te || 0) > 9e4;
  const sitzung = (x) => x.an === "claude" && /^https:\/\/claude\.ai\/code\/session_[A-Za-z0-9]+$/.test(x.cl || "") ? el("a", "In Claude zusehen", "claude-sitzung", { href: x.cl, target: "_blank", rel: "noopener" }) : null;
  const claudeStart = (id) => { const t = "Arbeite " + (id ? "den Auftrag " + id : "meine offenen Aufträge") + " aus der KI-Zentrale ab: auftraege_lesen (fuer: claude), mit auftrag_melden übernehmen und am Ende mit Ergebnis und Beleg erledigt melden.";
    return el("a", "In Claude starten", "claude-start", { href: "https://claude.ai/new?q=" + encodeURIComponent(t), target: "_blank", rel: "noopener" }); };
  // Animation von Nia: als Bild (data-Adresse), darin läuft nie ein Skript
  const animation = (x) => { const u = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x.svg); return [el("img", "", "anim", { src: u, alt: erste(ohneVerlauf(x.x)) }), el("a", "Als Datei speichern", "claude-sitzung", { href: u, download: "animation.svg" })]; };
  const oeffneAuftrag = (id) => { const x = D.auf.find((a) => a.id === id); if (!x) return;
    const b = blatt({ titel: "Auftrag", mehr: () => aktionen(x)().filter((a) => a.t !== "Öffnen").map((a) => ({ ...a, f: () => { b.schliesse(); a.f(); } })) }), k = b.koerper;
    k.append(el("p", [STAND[x.s || "offen"], (erledigtVon(x) ? "für " : "") + person(zustaendig(x)).name + (zuarbeit(x) ? " " + zuarbeit(x) : ""), x.p ? projektName(x.p) : "", x.rh ? "wiederholt" : "", zeit(x.t)].filter(Boolean).join(", "), "leise"), el("p", ohneVerlauf(x.x), "voll"));
    if (erledigtVon(x)) k.append(el("p", geschlossen(x), "kurz"));
    if (verlauf(x.x)) { const d = el("details", "", "verlauf"); d.append(el("summary", "Bisheriger Verlauf"), el("p", verlauf(x.x), "voll")); k.append(d); }
    if (x.z) k.append(el("p", "Kurz: " + x.z, "kurz"));
    if (x.bs) k.append(el("h5", "Protokoll"), protokollTeile(x));
    else if (x.e) k.append(el("h5", x.s === "frage" ? "Frage" : "Ergebnis"), el("p", x.e, "voll"));
    if (x.s === "erledigt" && pruefText(x)) k.append(el("p", pruefText(x), x.gm ? "warn" : "kurz"));
    if (x.svg) k.append(...animation(x));
    if (x.ab && x.s !== "erledigt") k.append(el("p", "Erinnert dich " + wannText(x.ab) + " hier auf dem Start.", "leise"));
    if (x.s === "erledigt") k.append(el("p", x.b ? "Beleg: " + x.b : "ohne Beleg", "leise"));
    if (x.s === "erledigt" && x.e) { const z = el("div", "", "wahlen"); if (zuPruefen(x)) z.append(knopf("Passt so", () => { b.schliesse(); annehmen(x); }, "ak")); z.append(knopf("Nachbessern", () => { b.schliesse(); nachbessern(x); }), knopf("Weitergeben", () => { b.schliesse(); weitergeben(x); })); k.append(z); }
    for (const t of [x.r, x.v && x.s === "offen" ? "Vorarbeit liegt bereit" : "", x.f ? "Versuche: " + x.f : "", (x.s || "offen") === "offen" && x.an === "codex" ? "Wartet: Sag in einem Chat mit Codex „Aufträge abarbeiten“." : ""]) if (t) k.append(el("p", t, "leise"));
    if (x.an === "claude" && (x.s || "offen") === "offen" && (claudeLaeuft(x) || x.ch)) k.append(el("p", claudeLaeuft(x) && !x.ch ? "Claude ist gestartet und meldet sich gleich." : x.ch, "leise"));
    if (sitzung(x)) k.append(sitzung(x));
    if (wartetClaude(x)) k.append(claudeStart(x.id), el("p", "Claude öffnet sich mit fertigem Text. Dort nur noch senden.", "leise"));
    if (x.s === "frage") k.append(antwortFeld(x, b.schliesse));
  };
  const pruefText = (x) => { const p = x.gp && person(x.gp); return !p ? "" : x.gm ? p.name + " hat noch etwas gefunden: " + x.gm : x.gb ? p.name + " hat gegengelesen, danach wurde nachgebessert." : p.name + " hat gegengelesen."; };
  const geschlossen = (x) => { const w = erledigtVon(x); return !w ? "" : w === "Fabian" ? "Von dir abgehakt" : "Erledigt von " + w + ", nicht von " + person(zustaendig(x)).name; };
  const auftragZeile = (x) => { const li = el("li", "", "eintrag st-" + (x.s || "offen")), t = el("button", "", "eintrag-text"); t.type = "button"; t.onclick = () => oeffneAuftrag(x.id);
    t.append(el("span", erste(x.z && x.s === "erledigt" ? x.z : x.x), "eintrag-titel"), el("span", [person(zustaendig(x)).name, x.ab && x.s !== "erledigt" ? "am " + wannText(x.ab) : x.s === "frage" ? "Frage an dich" : x.s === "arbeit" ? "in Arbeit" : zuPruefen(x) ? "Ergebnis ansehen" : "", erledigtVon(x) === "Fabian" ? "von dir abgehakt" : erledigtVon(x) ? "erledigt von " + erledigtVon(x) : "", x.p ? projektName(x.p) : "", vor(x.te || x.t)].filter(Boolean).join(", "), "eintrag-meta"));
    li.append(gesicht(person(zustaendig(x)), 32), t, mehrKnopf("Auftrag", aktionen(x))); return halten(li, "Auftrag", aktionen(x)); };

  /* ---- Start: Rückfragen, neuer Auftrag, KIs, was gerade läuft ---- */
  const ein = el("textarea", "", "", { placeholder: "Was soll erledigt werden?", "aria-label": "Neuer Auftrag", rows: "3" });
  const wahl = { ma: "", p: "", rh: "" };
  const wahlText = () => [wahl.ma ? "An " + person(wahl.ma).name : "Automatisch", wahl.p ? projektName(wahl.p) : "", wahl.rh === "taeglich" ? "täglich" : wahl.rh === "woechentlich" ? "wöchentlich" : ""].filter(Boolean).join(", ");
  const zeigeWahl = () => { wahlKnopf.textContent = wahlText(); wahlKnopf.setAttribute("aria-label", "Optionen: " + wahlText()); };
  const wahlKnopf = knopf("", () => {
    const b = blatt({ titel: "Optionen" });
    const sel = (label, key, opt) => { const s = el("select", "", "", { "aria-label": label }); for (const [w, n] of opt) s.append(new Option(n, w)); s.value = wahl[key]; s.onchange = () => { wahl[key] = s.value; zeigeWahl(); }; const l = el("label", "", "ed-feld"); l.append(el("span", label, "leise"), s); b.koerper.append(l); };
    sel("Wer macht es", "ma", [["", "Automatisch"], ...TEAM.map((m) => [m.id, m.name + ", " + m.rolle])]);
    sel("Projekt", "p", [["", "Kein Projekt"], ...PROJEKTE.map((p) => [p.id, p.name])]);
    sel("Wiederholen", "rh", [["", "Einmalig"], ["taeglich", "Täglich"], ["woechentlich", "Wöchentlich"]]);
  }, "pille");
  zeigeWahl();
  const setzeEingabe = (text, ma, p) => { ein.value = text; wahl.ma = person(ma) ? ma : ""; wahl.p = p || ""; wahl.rh = ""; zeigeWahl(); ein.focus(); ein.setSelectionRange(text.length, text.length); };
  const vorlagen = knopf("+", (e) => { e.preventDefault(); menue({ titel: "Vorlagen", anker: vorlagen, aktionen: VORL.map(([n, tx, ma, pj]) => ({ t: n + " (" + person(ma).name + ")", f: () => setzeEingabe(tx, ma, pj) })) }); }, "rund", { "aria-label": "Vorlagen" });
  const meldung = el("p", "", "leise meldung", { role: "status" });
  const los = knopf("Senden", () => senden(), "ak");
  const senden = async () => { const x = ein.value.trim(); if (!x) { ein.focus(); return; } los.disabled = true; const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    try { await fs.setDoc(ref("auftraege"), { eintraege: { [id]: { x: x.slice(0, 7800), an: !wahl.ma ? "auto" : person(wahl.ma).wer === "frei" ? "gemini" : person(wahl.ma).wer, ...(wahl.ma ? { ma: wahl.ma } : {}), s: "offen", t: Date.now(), ...(wahl.p ? { p: wahl.p } : {}), ...(wahl.rh ? { rh: wahl.rh } : {}) } } }, { merge: true }); ein.value = ""; meldung.textContent = wahl.ma && person(wahl.ma).wer === "codex" ? "Gesendet. Codex musst du selbst starten." : wahl.ma === "claude" ? "Gesendet. Claude wird gestartet …" : "Gesendet. Das dauert meist unter einer Minute."; wahl.ma = ""; zeigeWahl();
      sofort().then((j) => { if (j && j.meldung && /Fehler|Zugang/.test(j.meldung)) meldung.textContent = j.meldung; else if (j && j.claude) meldung.textContent = "Gesendet. " + j.claude; }); }
    catch (e) { meldung.textContent = "Nicht gespeichert: " + e.code; } los.disabled = false; };
  ein.onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) senden(); };
  const eingabe = el("div", "", "eingabe"), leiste = el("div", "", "eingabe-leiste"); leiste.append(vorlagen, wahlKnopf, los); for (const k of leiste.children) k.onmousedown = (e) => e.preventDefault(); eingabe.append(ein, leiste);
  const duBox = el("div", "", "b-du"), neuBox = el("div", "", "b-neu karte"), tagBox = el("div", "", "b-tag"), teamBox = el("div", "", "b-team"), kiBox = el("div", "", "b-kis"), netzBox = el("div", "", "b-netz"), aktBox = el("div", "", "b-akt karte");
  neuBox.append(el("h2", "Neuer Auftrag"), eingabe, meldung); sekt.start.append(duBox, neuBox, tagBox, teamBox);
  const kiStand = (w) => { const mein = D.log.find((e) => e.wer === w), u = D.nutzung[w]; return { t: mein ? mein.t : 0, p: u && typeof u.p === "number" ? Math.round(u.p) : null }; };
  const kiBlatt = (w, n) => { const b = blatt({ titel: n }), s = kiStand(w), woche = Date.now() - WOCHE;
    b.koerper.append(el("p", "Zuletzt: " + (s.t ? vor(s.t) : "nie gesehen")), ...(s.p != null ? [el("p", "Gemeldete Nutzung: " + s.p + " %")] : []));
    const frei = D.auf.filter((x) => x.s === "erledigt" && (x.te || x.t || 0) > woche && /^(Gemini|Server)$/.test(x.wer || "")).length, wartet = D.auf.filter((x) => (x.s || "offen") === "offen" && x.an === w).length;
    b.koerper.append(el("p", "Offene Aufträge für " + n + ": " + wartet, "leise"), el("p", "Diese Woche kostenlos erledigt: " + frei + " Aufträge, " + D.log.filter((e) => e.t > woche && e.m).length + " Aufrufe an kostenlose Modelle", "leise")); };
  /* Eine Karte je Sache, die auf Fabian wartet: Frage (Knöpfe oder Text) oder Ergebnis (Passt so, Nachbessern) */
  const duKarte = (x) => { const p = person(zustaendig(x)), k = el("article", "", "du-karte g-" + p.abt), kopf = el("div", "", "du-kopf"), frage = x.s === "frage";
    kopf.append(gesicht(p, 44), el("h2", frage ? p.name + " fragt" : erledigtVon(x) ? erledigtVon(x) + " hat es erledigt" : p.name + " ist fertig"), mehrKnopf("Auftrag", aktionen(x)));
    if (frage) k.append(kopf, el("p", String(x.e || x.x || "").slice(0, 400)), el("p", "Zu: " + erste(ohneVerlauf(x.x)), "leise du-zu"), antwortFeld(x));
    else { const t = knopf("", () => oeffneAuftrag(x.id), "du-text"), z = el("div", "", "wahlen"); t.append(el("span", (zuarbeit(x) ? "Zusammen " + zuarbeit(x) + ": " : "") + erste(ohneVerlauf(x.x)), "leise du-zu"), el("span", klartext(x.z || x.e), "du-erg"), el("span", "Ganz lesen", "du-mehr")); z.append(knopf("Passt so", () => annehmen(x), "ak"), knopf("Nachbessern", () => nachbessern(x))); k.append(kopf, ...(x.svg ? [animation(x)[0]] : []), t, ...(pruefText(x) ? [el("p", pruefText(x), "leise")] : []), z); }
    return halten(k, "Auftrag", aktionen(x)); };
  const klartext = (t) => String(t || "").replace(/^#+\s*/gm, "").replace(/\*\*|__|`/g, "").replace(/^\s*[*-]\s+/gm, "• ").trim();
  const warten = (alle) => alle.filter((x) => spalte(x) === "du").sort((a, b) => (a.s === "frage" ? 0 : 1) - (b.s === "frage" ? 0 : 1) || (b.te || b.t || 0) - (a.te || a.t || 0));
  // Was jemand gerade wirklich tut, nur aus den Aufträgen abgeleitet
  const lageVon = (p) => { const l = D.auf.filter((x) => zustaendig(x) === p.id), zahl = (s) => l.filter((x) => spalte(x) === s).length, fr = l.filter((x) => x.s === "frage").length, du = zahl("du"), offen = l.filter((x) => spalte(x) === "offen" && !x.ab).length, merkt = l.filter((x) => x.ab && x.s !== "erledigt").length, woche = l.filter((x) => x.s === "erledigt" && (x.te || x.t || 0) > Date.now() - WOCHE).length;
    return fr ? ["frage", "hat eine Frage"] : zahl("arbeit") ? ["arbeit", "arbeitet gerade"] : du ? ["du", du === 1 ? "Ergebnis für dich" : du + " Ergebnisse für dich"] : offen ? ["offen", p.wer === "frei" ? offen + " in der Schlange" : "wartet auf deinen Start"] : merkt ? ["ruhe", merkt === 1 ? "1 Erinnerung gemerkt" : merkt + " Erinnerungen gemerkt"] : woche ? ["ruhe", woche + " erledigt diese Woche"] : ["ruhe", "frei"]; };
  const kopfKnopf = (p) => { const [art, t] = lageVon(p), b = knopf("", () => oeffnePerson(p.id), "kopf l-" + art), bild = el("span", "", "kopf-bild"); bild.append(gesicht(p, 60)); if (art === "frage" || art === "du") bild.append(el("span", art === "frage" ? "?" : "✓", "blase", { "aria-hidden": "true" })); else if (art === "arbeit") bild.append(el("span", "", "blase tut"));
    b.append(bild, el("b", p.name), el("span", p.rolle, "kopf-rolle"), el("span", t, "nur-vor")); return b; };
  ansichten.start = () => {
    const h = new Date().getHours(), w = warten(D.auf), cl = D.auf.filter(wartetClaude), n = w.length;
    gruss.textContent = (h < 5 ? "Gute Nacht" : h < 11 ? "Guten Morgen" : h < 18 ? "Guten Tag" : "Guten Abend") + ", Fabian";
    lage.textContent = n ? (n === 1 ? "Eine Sache wartet" : n + " Sachen warten") + " auf dich." : "Nichts wartet auf dich.";
    duBox.replaceChildren(...w.slice(0, 3).map(duKarte)); if (n > 3) duBox.append(knopf("Alle " + n + " ansehen", () => { BF.stand = "du"; wechsle("auf"); }, "breit"));
    if (cl.length) { const k = el("article", "", "du-karte wartet-karte g-apps"), kopf = el("div", "", "du-kopf"); kopf.append(gesicht(person("claude"), 44), el("h2", "Claude wartet auf deinen Start")); k.append(kopf, el("p", cl.length === 1 ? erste(ohneVerlauf(cl[0].x)) : cl.length + " Aufträge"), ...(cl.length === 1 && cl[0].ch ? [el("p", cl[0].ch, "leise")] : []), claudeStart(cl.length === 1 ? cl[0].id : "")); duBox.append(k); }
    // Das Briefing der Planung von heute (legt der Server ab 5 Uhr an): die ersten drei Punkte
    const jetzt = new Date(), mb = D.auf.find((x) => x.id === "mb" + jetzt.getFullYear() + String(jetzt.getMonth() + 1).padStart(2, "0") + String(jetzt.getDate()).padStart(2, "0") && x.e), punkte = mb ? klartext(mb.e.split("— Rohdaten —")[0]).split("\n").map((z) => z.trim()).filter((z) => /^•/.test(z)).slice(0, 3).map((z) => z.replace(/^•\s*/, "")) : [];
    tagBox.hidden = !mb; if (mb) { const kopf = el("div", "", "du-kopf"), ul = el("ul"); kopf.append(gesicht(person("victor"), 44), el("h2", "Heute wichtig")); ul.append(...punkte.map((z) => el("li", z))); tagBox.replaceChildren(kopf, punkte.length ? ul : el("p", klartext(mb.e).slice(0, 220)), knopf("Ganzes Briefing", () => oeffneAuftrag(mb.id), "breit")); }
    const reihe = el("div", "", "koepfe"); reihe.append(...TEAM.map((p) => kopfKnopf(p))); teamBox.replaceChildren(el("h2", "Dein Team"), reihe);
  };

  /* ---- Büro (28.12.2026, Fabian: wie in einem echten Unternehmen): Räume je Abteilung, je Person ein Schreibtisch, Besprechung und Tagesverlauf.
     Alles stammt aus echten Aufträgen; auf dem Bildschirm steht nie etwas Erfundenes. ---- */
  const probe = (x) => /^nur eine probe/i.test(x.e || "");
  const erledigtSeit = (t) => D.auf.filter((x) => x.s === "erledigt" && !probe(x) && !/^(mb|wp|gw|gv)\d/.test(x.id) && (x.te || x.t || 0) > t);
  const besteDerWoche = () => { const n = new Map(); for (const x of erledigtSeit(Date.now() - WOCHE)) { const id = zustaendig(x); if (person(id) && id !== "claude" && id !== "codex") n.set(id, (n.get(id) || 0) + 1); }
    const [a, b] = [...n].sort((x, y) => y[1] - x[1]); return a && a[1] >= 3 && (!b || b[1] < a[1]) ? a[0] : ""; };
  // Was gerade auf dem Bildschirm steht: laufende Arbeit, sonst Frage, Wartendes, zuletzt Erledigtes
  const schirm = (p) => { const l = D.auf.filter((x) => zustaendig(x) === p.id && !probe(x)), kurz = (x) => erste(ohneVerlauf(x.x)), neu = (a, b) => (b.te || b.t || 0) - (a.te || a.t || 0);
    const arbeit = l.find((x) => x.s === "arbeit"), frage = l.find((x) => x.s === "frage"), offen = l.filter((x) => spalte(x) === "offen" && !x.ab).sort(neu)[0], fertig = l.filter((x) => x.s === "erledigt").sort(neu)[0];
    if (arbeit) return ["an", kurz(arbeit)]; if (frage) return ["frage", String(frage.e || kurz(frage))]; if (offen) return ["wartet", kurz(offen)];
    if (fertig) return ["aus", "Zuletzt: " + kurz(fertig)];
    const t = p.wer === "frei" ? 0 : kiStand(p.wer).t; return ["aus", t ? "Zuletzt hier " + vor(t) : "Noch nichts zu tun"]; };
  const tisch = (p, beste) => { const [art, t] = lageVon(p), [an, was] = schirm(p), b = knopf("", () => oeffnePerson(p.id), "kopf l-" + art), schirmEl = el("span", "", "schirm s-" + an), bild = el("span", "", "kopf-bild");
    schirmEl.append(el("span", was, "schirm-text")); bild.append(gesicht(p, 56)); if (art === "frage" || art === "du") bild.append(el("span", art === "frage" ? "?" : "✓", "blase", { "aria-hidden": "true" })); else if (art === "arbeit") bild.append(el("span", "", "blase tut"));
    b.append(schirmEl, bild, el("b", p.name), el("span", p.rolle, "kopf-rolle"), el("span", t, "kopf-lage"), ...(beste ? [el("span", "Mitarbeiter der Woche", "beste")] : [])); return b; };
  // Protokoll einer Besprechung: wer was gesagt hat, darunter die Beschlüsse zum Losschicken
  const schonGegeben = (t) => D.auf.some((x) => ohneVerlauf(x.x) === t);
  const gibBeschluss = async (b, k) => { const p = person(b.ma); if (!p) return; k.disabled = true; const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
    try { await fs.setDoc(ref("auftraege"), { eintraege: { [id]: { x: b.x, an: p.wer === "frei" ? "gemini" : p.wer, ma: p.id, s: "offen", t: Date.now() } } }, { merge: true }); k.textContent = "Ist unterwegs"; if (p.wer !== "codex") sofort(); }
    catch (e) { k.disabled = false; sage("Nicht gespeichert: " + (e.code || e.message)); } };
  const protokollTeile = (x) => { const box = el("div", "", "protokoll"), bs = x.bs || {}, zeileVon = (id, t, extra) => { const p = person(id); if (!p) return null; const z = el("div", "", "wort g-" + p.abt), w = el("div", "", "wort-text"); w.append(el("b", p.name), el("p", t), ...(extra || [])); z.append(gesicht(p, 36), w); return z; };
    box.append(...(bs.b || []).map((b) => zeileVon(b.ma, b.x)).filter(Boolean));
    if (bs.f) { const z = zeileVon("klara", bs.f); if (z) { z.classList.add("fazit"); box.append(z); } }
    for (const b of bs.k || []) { const da = schonGegeben(b.x), k = knopf(da ? "Ist unterwegs" : "Als Auftrag geben", () => gibBeschluss(b, k), "bar-knopf"); k.disabled = da; const p = person(b.ma); if (p) { const z = el("div", "", "beschluss"); z.append(el("p", p.name + ": " + b.x), k); box.append(z); } }
    return box; };
  const besprich = async (k) => { k.disabled = true; const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
    try { await fs.setDoc(ref("auftraege"), { eintraege: { [id]: { x: "Teambesprechung", an: "gemini", ma: "klara", s: "offen", t: Date.now() } } }, { merge: true }); sage("Die Manager kommen zusammen. Das dauert etwa eine halbe Minute."); sofort(); }
    catch (e) { k.disabled = false; sage("Nicht gespeichert: " + (e.code || e.message)); } };
  let sitzungOffen = false;
  const raumBesprechung = () => { const r = el("section", "", "abt g-manager besprechung"), alle = D.auf.filter((x) => BESPRECHUNG.test(x.x || "")), laeuft = alle.find((x) => (x.s || "offen") === "offen" || x.s === "arbeit"), letzte = alle.filter((x) => x.s === "erledigt" && x.bs).sort((a, b) => (b.te || 0) - (a.te || 0))[0];
    r.append(el("h2", "Besprechung"));
    if (laeuft) { const reihe = el("div", "", "runde"); reihe.append(...TEAM.filter((p) => p.proj || p.id === "klara").map((p) => gesicht(p, 40))); r.append(reihe, el("p", "Läuft gerade. Die Manager tragen vor.", "kopf-lage")); return r; }
    if (letzte) { const d = el("details", "", "verlauf"), sm = el("summary", "Protokoll, " + vor(letzte.te)); d.open = sitzungOffen; d.ontoggle = () => { sitzungOffen = d.open; }; d.append(sm, protokollTeile(letzte)); r.append(el("p", letzte.bs.f || "Die Berichte liegen im Protokoll.", "fazit-satz"), d); }
    else r.append(el("p", "Jeder Manager sagt, wo sein Projekt steht. " + (person("klara") || {}).name + " zieht das Fazit."));
    const k = knopf("Besprechung ansetzen", () => besprich(k), "ak"); r.append(k); return r; };
  const tagesverlauf = () => { const t0 = new Date().setHours(0, 0, 0, 0), l = erledigtSeit(t0).filter((x) => person(zustaendig(x))).sort((a, b) => (b.te || 0) - (a.te || 0)).slice(0, 6); if (!l.length) return [];
    const s = el("section", "", "karte heute"), ul = el("ul", "", "liste");
    ul.append(...l.map((x) => { const li = el("li", "", "eintrag"), b = knopf("", () => oeffneAuftrag(x.id), "eintrag-text"), g = x.gp && person(x.gp); b.append(el("span", erste(x.z || ohneVerlauf(x.x)), "eintrag-titel"), el("span", [person(zustaendig(x)).name + (zuarbeit(x) ? " " + zuarbeit(x) : ""), g ? "gegengelesen von " + g.name : "", vor(x.te || x.t)].filter(Boolean).join(", "), "eintrag-meta")); li.append(gesicht(person(zustaendig(x)), 32), b); return li; }));
    s.append(el("h2", "Heute erledigt"), ul); return [s]; };
  const tafel = () => { const t = el("div", "", "tafel"), feld = (n, was, stand) => { const b = knopf("", () => { if (!stand) return; BF.stand = stand; BF.ma = ""; wechsle("auf"); }, "tafel-feld"); b.append(el("b", String(n)), el("span", was)); return b; };
    t.append(feld(erledigtSeit(new Date().setHours(0, 0, 0, 0)).length, "heute erledigt", "erledigt"), feld(D.auf.filter((x) => x.s !== "erledigt" && spalte(x) !== "du" && !x.ab).length, "in Arbeit", "offen"), feld(D.auf.filter((x) => spalte(x) === "du").length, "bei dir", "du")); return t; };
  ansichten.team = (c) => {
    const beste = besteDerWoche();
    c.replaceChildren(tafel(), ...ABTEILUNGEN.map(([id, name]) => { const a = el("section", "", "abt g-" + id), r = el("div", "", "koepfe"); r.append(...TEAM.filter((p) => p.abt === id).map((p) => tisch(p, p.id === beste))); a.style.setProperty("--n", String(Math.min(6, r.childElementCount))); a.append(el("h2", name), r); return a; }),
      raumBesprechung(), ...tagesverlauf(), knopf("+ Jemanden einstellen", () => einstellen(), "breit neu-stelle"), ...chefTeile(),
      el("p", "Die gezeichneten Menschen sind Rollen, die kostenlose KIs auf dem Server übernehmen, auch wenn dein PC aus ist. Sie lesen, schreiben und antworten im Chat, verschicken nichts und irren sich manchmal. Claude und Codex laufen über deine Abos.", "leise"));
    // Die Besprechung steht direkt unter der Chefetage: Dort passiert etwas
    const sitzung = c.querySelector(".besprechung"), chef = c.querySelector(".g-leitung"); if (sitzung && chef) chef.after(sitzung);
  };
  // Was der Chef (Claude) getan hat und warum, dazu das Archiv: nichts geht verloren
  const chefTeile = () => { const teile = [], log = Array.isArray(D.chef) ? D.chef.slice(0, 5) : [], weg = entlassene(D.team);
    if (log.length) { const s = el("section", "", "karte chef-log"), ul = el("ul"); for (const x of log) { const li = el("li"); li.append(el("b", String(x.was || "")), el("span", String(x.warum || "") + " · " + new Date(x.t || 0).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }))); ul.append(li); } s.append(el("h2", "Vom Chef"), ul); teile.push(s); }
    if (weg.length) { const s = el("section", "", "karte chef-log"), ul = el("ul"); for (const e of weg) { const li = el("li"); li.append(el("b", e.name + ", " + e.rolle), knopf("Zurückholen", async () => { await teamSetze(e.id, "weg", false); merke(e.name + " ist wieder da", () => teamSetze(e.id, "weg", true)); })); ul.append(li); } s.append(el("h2", "Archiv"), ul); teile.push(s); }
    return teile; };
  const oeffnePerson = (id) => { const k = el("div", "", "seite-inhalt s-person"), p = person(id); if (!p) return; zeigeSeite(p.name, k, p.wer === "frei" ? [mehrKnopf(p.name, () => personMenue(person(id)))] : undefined); personBox = k; personId = id; seitenArt = { art: "person", id }; bau("person"); };
  const personMenue = (p) => [{ t: "Name und Aussehen", f: () => aussehenBlatt(p) }, { t: "Anweisung ändern", f: () => anweisungBlatt(p) }, ...((D.chat[p.id] || []).length ? [{ t: "Gespräch leeren", f: async () => { const alt = D.chat[p.id]; await chatSetze(p.id, []); merke("Gespräch geleert", () => chatSetze(p.id, alt)); } }] : []),
    ...(p.wer === "frei" && kuendbar(p.id) ? [{ t: "Entlassen", warn: true, sicher: "Wirklich entlassen?", f: async () => { schliesseSeite(); await teamSetze(p.id, "weg", true); merke(p.name + " entlassen", () => teamSetze(p.id, "weg", false)); } }] : [])];
  // Name und Aussehen (Fabian, 27.12.2026): gezeichnet aus Haut, Haar, Frisur, Oberteil und Brille, Vorschau ändert sich sofort
  const aussehenFelder = (g, zeichne) => { const w = el("div", "", "aussehen"), gruppe = (name, werte, feld, inhalt) => { const z = el("div", "", "farben", { role: "group", "aria-label": name }); for (const v of werte) { const wert = Array.isArray(v) ? v[0] : v, b = knopf(inhalt === "text" ? v[1] : "", () => { g[feld] = wert; for (const a of z.children) a.setAttribute("aria-pressed", String(a === b)); zeichne(); }, inhalt === "text" ? "chip" : "farbe", { "aria-pressed": String(g[feld] === wert), ...(inhalt === "text" ? {} : { "aria-label": name + " " + (werte.indexOf(v) + 1) }) }); if (inhalt !== "text") b.style.background = wert; z.append(b); } w.append(el("span", name, "leise"), z); };
    gruppe("Frisur", FRISUREN, "frisur", "text"); gruppe("Haare", HAAR, "haar"); gruppe("Haut", HAUT, "haut"); gruppe("Oberteil", OBEN, "oben"); gruppe("Brille", [[false, "Ohne"], [true, "Mit"]], "brille", "text"); return w; };
  const aussehenBlatt = (p) => { const b = blatt({ titel: "Name und Aussehen" }), g = { haut: p.haut, haar: p.haar, oben: p.oben, frisur: p.frisur, brille: !!p.brille }, bild = el("div", "", "aussehen-bild g-" + p.abt), n = el("input", "", "", { "aria-label": "Name", maxlength: "14", autocomplete: "off" }), m = el("p", "", "leise", { role: "status" }), z = el("div", "", "wahlen"), zeichne = () => bild.replaceChildren(gesicht({ ...p, ...g }, 104)); n.value = p.name; zeichne();
    z.append(knopf("Speichern", async () => { const name = nameSauber(n.value); if (!name) { m.textContent = "Der Name braucht mindestens zwei Buchstaben."; return; } if (!nameFrei(name, p.id)) { m.textContent = name + " gibt es schon im Team."; return; }
      const alt = D.team[p.id] || {}; try { await teamSetze(p.id, "g", g); await teamSetze(p.id, "n", name); b.schliesse(); merke("Gespeichert", async () => { await teamSetze(p.id, "g", alt.g || null); await teamSetze(p.id, "n", alt.n || ""); }); } catch (e) { m.textContent = "Nicht gespeichert: " + (e.code || e.message); } }, "ak"));
    b.koerper.append(bild, n, aussehenFelder(g, zeichne), z, m); };

  /* ---- Reden (28.12.2026): Gespräch mit einem Mitarbeiter und Bewerbungsgespräch. Verlauf in daten/gespraeche, Antworten über /api/gespraech ---- */
  const CHAT_MAX = 40, chatSetze = (id, l) => fs.setDoc(ref("gespraeche"), { m: { [id]: l.slice(-CHAT_MAX) } }, { mergeFields: [new fs.FieldPath("m", id)] });
  const frageServer = async (d) => { const r = await fetch("/api/gespraech", { method: "POST", headers: { authorization: "Bearer " + await idToken(), "content-type": "application/json" }, body: JSON.stringify(d) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.meldung || "Keine Antwort (" + r.status + ")"); return j; };
  // Video vom Gerät (z. B. Bildschirmaufnahme eines Reels) in Stücken zu Gemini laden; gibt files/… zurück
  const videoLaden = async (f, zeig) => { const kopf = async () => ({ authorization: "Bearer " + await idToken() }), s = await (await fetch("/api/video/start", { method: "POST", headers: { ...(await kopf()), "content-type": "application/json" }, body: JSON.stringify({ name: f.name, typ: f.type || "video/mp4", groesse: f.size }) })).json(); if (!s.ziel) throw new Error(s.meldung || "Upload abgelehnt"); const teil = 4 * 1024 * 1024;
    for (let o = 0; ; o += teil) { const letzte = o + teil >= f.size, j = await (await fetch("/api/video/chunk?offset=" + o + (letzte ? "&ende=1" : "") + "&ziel=" + encodeURIComponent(s.ziel), { method: "POST", headers: await kopf(), body: f.slice(o, o + teil) })).json(); if (letzte) { if (!j.datei) throw new Error(j.meldung || "Upload fehlgeschlagen"); return j.datei; } if (!j.ok) throw new Error(j.meldung || "Upload fehlgeschlagen"); zeig(Math.round((o + teil) / f.size * 100)); } };
  // Gerüst für beide: Nachrichten oben, Eingabe unten. sende(text, datei) liefert { text, … }; l ist der Verlauf [{ r: "f" | "k", x, t }]
  const chatFeld = ({ p, l, leer, vorschlaege, frage, danach, mitVideo }) => {
    const seiteEl = el("div", "", "chat g-" + p.abt), liste = el("div", "", "chat-liste", { role: "log", "aria-live": "polite" }), t = el("textarea", "", "", { rows: "1", placeholder: "Nachricht an " + p.name, "aria-label": "Nachricht an " + p.name }), ab = knopf("↑", () => sende(), "ak chat-ab", { "aria-label": "Senden" }), unten = el("div", "", "chat-unten"), datei = el("input", "", "", { type: "file", accept: "video/*", hidden: "", "aria-label": "Video wählen" });
    let laeuft = false, video = "";
    const blase = (v) => { const z = el("div", "", "chat-z " + (v.r === "k" ? "von-ihm" : "von-mir")), b = el("div", v.r === "k" ? klartext(v.x) : v.x, "chat-b"); z.append(...(v.r === "k" ? [gesicht(p, 28)] : []), b); return z; };
    const zeige = () => { liste.replaceChildren(...(l.length ? l.map(blase) : [el("p", leer, "leer")])); if (!l.length && vorschlaege) { const c = el("div", "", "chips"); c.append(...vorschlaege.map((x) => knopf(x, () => sende(x), "chip"))); liste.append(c); }
      if (laeuft) { const z = blase({ r: "k", x: "…" }); z.classList.add("tippt"); liste.append(z); } else if (l.length && danach) { const d = danach(l[l.length - 1]); if (d) liste.append(d); } liste.scrollTop = liste.scrollHeight; };
    const hoehe = () => { t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, 140) + "px"; };
    const sende = async (fest) => { const x = (fest || t.value).trim(); if (laeuft || (!x && !video)) { t.focus(); return; } l.push({ r: "f", x: (x || "Schau dir das Video an.").slice(0, 3000), t: Date.now() }); if (!fest) t.value = ""; hoehe(); laeuft = true; ab.disabled = true; zeige(); const v = video; video = ""; anhang.textContent = ""; anhang.hidden = true;
      try { const j = await frage(l, v); l.push({ r: "k", x: j.text, t: Date.now(), ...(j.auftrag ? { a: j.auftrag } : {}), ...(j.merken ? { m: j.merken } : {}) }); } catch (e) { const f = l.pop(); if (!fest) { t.value = f.x; hoehe(); } video = v; anhang.hidden = false; anhang.textContent = String(e.message || e); }
      laeuft = false; ab.disabled = false; zeige(); };
    const anhang = el("p", "", "leise chat-anhang", { role: "status" }); anhang.hidden = true;
    datei.onchange = async () => { const f = datei.files[0]; datei.value = ""; if (!f) return; anhang.hidden = false; ab.disabled = true; anhang.textContent = "Video lädt …"; try { video = await videoLaden(f, (n) => { anhang.textContent = "Video lädt … " + n + " %"; }); anhang.textContent = "Video ist da. Was möchtest du wissen?"; } catch (e) { anhang.textContent = "Video nicht geladen: " + (e.message || e); } ab.disabled = false; };
    t.oninput = hoehe; t.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !handy.matches) { e.preventDefault(); sende(); } };
    ab.onmousedown = (e) => e.preventDefault(); const reihe = el("div", "", "chat-ein"); if (mitVideo) reihe.append(datei, knopf("＋", () => datei.click(), "rund", { "aria-label": "Video anhängen" })); reihe.append(t, ab); unten.append(anhang, reihe); seiteEl.append(liste, unten); zeige(); requestAnimationFrame(() => { liste.scrollTop = liste.scrollHeight; });
    // iPhone: Die Tastatur legt sich über feste Seiten. Die Seite wird darum auf den sichtbaren Teil verkleinert.
    const vv = window.visualViewport, passe = () => { const s = seiteEl.parentElement; if (!s) { vv.removeEventListener("resize", passe); vv.removeEventListener("scroll", passe); return; } const zu = window.innerHeight - vv.height > 80; s.style.height = zu ? vv.height + "px" : ""; s.style.top = zu ? vv.offsetTop + "px" : ""; s.style.bottom = zu ? "auto" : ""; s.classList.toggle("tastatur", zu); liste.scrollTop = liste.scrollHeight; };
    if (vv) setTimeout(() => { vv.addEventListener("resize", passe); vv.addEventListener("scroll", passe); }, 0);
    return { el: seiteEl, zeige, sende, l, t }; };
  const reden = (id) => { const p = person(id), l = (D.chat[id] || []).slice(), letzte = D.auf.filter((x) => zustaendig(x) === id && !/^(mb|fw|wp|gw|gv|bs)\d/.test(x.id)).slice(0, 4).map((x) => "- " + erste(ohneVerlauf(x.x)) + " (" + (STAND[x.s || "offen"]) + ")" + (x.e ? ": " + klartext(x.z || x.e).replace(/\s+/g, " ").slice(0, 200) : "")).join("\n");
    const c = chatFeld({ p, l, mitVideo: p.web, leer: p.name + (p.spruch ? ": " + p.spruch : " ist da. Schreib einfach los."), vorschlaege: [p.frage || "Erzähl mal was von dir", "Was kannst du mir gerade abnehmen?"],
      frage: async (v, datei) => { const j = await frageServer({ art: "chat", ma: id, datei, stand: letzte, verlauf: v.map((n) => ({ r: n.r, x: n.x })) }); setTimeout(() => chatSetze(id, l).catch(() => {}), 0); return j; },
      danach: (n) => { if (n.r !== "k" || n.ok || !(n.a || n.m)) return null; const k = el("div", "", "chat-tat"), fertig = (wort) => { n.ok = wort; chatSetze(id, l).catch(() => {}); c.zeige(); };
        if (n.a) k.append(el("p", n.a), knopf("Als Auftrag geben", async (e) => { e.target.disabled = true; await neuerAuftrag(n.a, id); fertig("auftrag"); sage("Auftrag an " + p.name + " gegeben"); }, "ak"));
        else k.append(el("p", "Künftig immer: " + n.m), knopf("Merken", async (e) => { e.target.disabled = true; await lerne(id, n.m); fertig("regel"); sage(p.name + " merkt sich das"); }, "ak")); return k; } });
    zeigeSeite(p.name, c.el, undefined, () => oeffnePerson(id)); seitenArt = { art: "reden", id, feld: c.t }; return c; };
  const neuerAuftrag = async (x, ma) => { const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); await fs.setDoc(ref("auftraege"), { eintraege: { [id]: { x: x.slice(0, 7800), an: "gemini", ma, s: "offen", t: Date.now() } } }, { merge: true }); sofort(); return id; };
  // Bewerbungsgespräch: Fabian sagt, wen er sucht; jemand stellt sich vor; aus dem Gespräch schreibt der Server Rolle und Arbeitsanweisung
  const NAMEN = ["Lena", "Tom", "Nora", "Ben", "Aylin", "Finn", "Sofia", "Karim", "Ida", "Luis", "Mara", "Theo", "Jana", "Emre", "Ella", "Noah"], wuerfel = (l) => l[Math.floor(Math.random() * l.length)];
  const einstellen = () => { if (TEAM.filter((m) => m.eigen).length >= EIGENE_MAX) { sage("Dein Team ist voll: höchstens " + EIGENE_MAX + " Eigene"); return; }
    const weg = new Set(TEAM.map((m) => m.name)); let c = null;
    const neuer = (erste) => { const name = wuerfel(NAMEN.filter((n) => !weg.has(n)).length ? NAMEN.filter((n) => !weg.has(n)) : NAMEN); weg.add(name); const p = { id: "neu", name, abt: "alltag", haut: wuerfel(HAUT), haar: wuerfel(HAAR), oben: wuerfel(OBEN), frisur: /^(Lena|Nora|Aylin|Sofia|Ida|Mara|Jana|Ella)$/.test(name) ? wuerfel(["dutt", "bob", "lang", "locken"]) : wuerfel(["kurz", "seite", "wuschel", "locken"]), brille: Math.random() < .25 }, l = [];
      c = chatFeld({ p, l, leer: name + " sitzt dir gegenüber. Wen suchst du, und was soll die Person für dich tun?", vorschlaege: erste ? null : ["Jemand für schnelle Rezepte mit viel Protein", "Jemand, der mir beim Unterricht planen hilft", "Jemand für Geschenkideen"],
        frage: (v) => frageServer({ art: "bewerbung", name, verlauf: v.map((n) => ({ r: n.r, x: n.x })) }),
        danach: (n) => { if (n.r !== "k") return null; const k = el("div", "", "wahlen chat-wahl"); k.append(knopf("Einstellen", (e) => stelle(p, l, e.target), "ak"), knopf("Nächste Person", () => neuer(l[0].x))); return k; } });
      zeigeSeite("Bewerbungsgespräch", c.el); seitenArt = { art: "bewerbung" }; if (erste) c.sende(erste); };
    neuer(""); };
  const stelle = async (p, l, kn) => { kn.disabled = true; kn.textContent = "Schreibt Vertrag …"; let s; try { s = (await frageServer({ art: "stelle", name: p.name, verlauf: [...l.map((n) => ({ r: n.r, x: n.x })), { r: "f", x: "Du bist eingestellt." }] })).stelle; } catch (e) { kn.disabled = false; kn.textContent = "Einstellen"; sage(String(e.message || e)); return; }
    kn.disabled = false; kn.textContent = "Einstellen";
    const b = blatt({ titel: p.name + " einstellen" }), g = { haut: p.haut, haar: p.haar, oben: p.oben, frisur: p.frisur, brille: p.brille }, bild = el("div", "", "aussehen-bild g-" + s.abt), feld = (n, wert, zeilen) => { const f = el(zeilen ? "textarea" : "input", "", "", zeilen ? { rows: String(zeilen) } : { autocomplete: "off" }), w = el("label", "", "ed-feld"); f.value = wert; w.append(el("span", n, "leise"), f); b.koerper.append(w); return f; }, m = el("p", "", "leise", { role: "status" }), z = el("div", "", "wahlen");
    bild.append(gesicht({ ...p, ...g, abt: s.abt }, 104)); b.koerper.append(bild); const n = feld("Name", p.name), r = feld("Aufgabe", s.rolle), a = feld("Arbeitsanweisung", s.anweisung, 8);
    z.append(knopf("Willkommen im Team", async (e) => { const name = nameSauber(n.value); if (!name || !r.value.trim() || !a.value.trim()) { m.textContent = "Name, Aufgabe und Anweisung brauchen einen Text."; return; } if (!nameFrei(name, "")) { m.textContent = name + " gibt es schon im Team."; return; } e.target.disabled = true; const id = "n" + Date.now().toString(36);
      try { await teamSetze(id, "s", { ...s, ...g, name, rolle: r.value.trim().slice(0, 30), anweisung: a.value.trim().slice(0, 2000), t: Date.now() }); await chatSetze(id, l); b.schliesse(); D.team = { ...D.team, [id]: D.team[id] || { s: { ...s, ...g, name, rolle: r.value.trim(), anweisung: a.value.trim() } } }; uebernehme(D.team); wechsle("team"); oeffnePerson(id); merke(name + " gehört jetzt zum Team", () => teamSetze(id, "weg", true)); } catch (x) { m.textContent = "Nicht gespeichert: " + (x.code || x.message); e.target.disabled = false; } }, "ak"));
    b.koerper.append(z, m); };
  const anweisungBlatt = (p) => { const g = D.team[p.id] || {}, b = blatt({ titel: "Anweisung für " + p.name }), t = el("textarea", "", "", { rows: "9", "aria-label": "Anweisung" }), m = el("p", "", "leise", { role: "status" }), z = el("div", "", "wahlen"); t.value = g.a || p.anweisung;
    const setze = async (v) => { const alt = g.a || ""; try { await teamSetze(p.id, "a", v); b.schliesse(); merke("Anweisung geändert", () => teamSetze(p.id, "a", alt)); } catch (e) { m.textContent = "Nicht gespeichert: " + (e.code || e.message); } };
    z.append(knopf("Speichern", () => setze(t.value.trim().slice(0, 2000) === p.anweisung ? "" : t.value.trim().slice(0, 2000)), "ak"), ...(g.a ? [knopf("Zurück zum Original", () => setze(""))] : [])); b.koerper.append(t, z, m); };
  ansichten.person = (c) => { const p = person(personId); if (!p) { schliesseSeite(); return; } const g = D.team[p.id] || {}, [, t] = lageVon(p), alle = D.auf.filter((x) => zustaendig(x) === p.id), oben = el("div", "", "p-kopf g-" + p.abt), wer = el("div"), brett = el("div", "", "brett");
    wer.append(el("h2", p.name), el("p", p.rolle + ", " + t, "p-lage"), ...(p.spruch ? [el("p", p.spruch, "p-spruch")] : []), el("p", p.kann), ...(p.geld ? [el("p", "Gehalt: " + p.geld.toLocaleString("de-DE") + " € Spielgeld" + (p.geld >= 3000 ? ", hat Vorrang" : ""), "leise")] : [])); oben.append(gesicht(p, 104), wer);
    const neuKnopf = el("div", "", "wahlen p-taten"), bsp = el("div", "", "chips"); bsp.append(...p.beispiele.map((b) => knopf(b.replace(/(https:\/\/|:)?\s*$/, "").trim() + (/[:/]\s*$/.test(b) || /Thema $/.test(b) ? " …" : ""), () => { wechsle("start"); setzeEingabe(b, p.id, ""); }, "chip")));
    neuKnopf.append(...(p.wer === "frei" ? [knopf("Reden", () => reden(p.id), "ak")] : []), knopf("Auftrag geben", () => { wechsle("start"); setzeEingabe("", p.id, ""); }, p.wer === "frei" ? "" : "ak"));
    for (const [sp, name] of SPALTEN) { const l = (sp === "du" ? warten(alle) : alle.filter((x) => spalte(x) === sp).sort((a, b) => (b.te || b.t || 0) - (a.te || a.t || 0))), s = el("section", "", "spalte sp-" + sp + (l.length ? "" : " leer-sp"), { "aria-label": name }), h = el("h3", name); h.append(el("span", String(l.length))); s.append(h);
      for (const x of l.slice(0, sp === "fertig" ? 5 : 12)) { const k = knopf("", () => oeffneAuftrag(x.id), "zettel"); k.append(el("span", x.s === "frage" ? String(x.e || "").slice(0, 140) : erste(ohneVerlauf(x.x)), "eintrag-titel"), el("span", vor(x.te || x.t), "leise")); s.append(halten(k, "Auftrag", aktionen(x))); }
      if (!l.length) s.append(el("p", "leer", "leise")); brett.append(s); }
    if (p.wer === "claude" && alle.some(wartetClaude)) brett.querySelector(".sp-offen").append(claudeStart(""));
    const an = el("section", "", "p-an karte"), ul = el("ul", "", "p-regeln"), rl = regeln(p.id);
    an.append(el("h3", "Arbeitsanweisung"), el("p", g.a || p.anweisung || p.name + " folgt den Regeln in deinen Repos (CLAUDE.md). Was du hier beibringst, kommt dazu."), ...(p.wer === "frei" ? [knopf("Anweisung ändern", () => anweisungBlatt(p), "ghost")] : []), el("h3", "Von dir gelernt"));
    for (const [i, x] of rl.entries()) { const li = el("li"); li.append(el("span", x.x), knopf("✕", async () => { await teamSetze(p.id, "r", rl.filter((_, j) => j !== i)); merke("Regel entfernt", () => teamSetze(p.id, "r", rl)); }, "ui-mehr", { "aria-label": "Regel entfernen: " + x.x })); ul.append(li); }
    const f = el("input", "", "", { placeholder: "Neue Regel, z. B. immer in Stichpunkten", "aria-label": "Neue Regel", maxlength: "300" }), z = el("div", "", "antwort"), dazu = async () => { const v = f.value.trim(); if (!v) { f.focus(); return; } f.value = ""; f.blur(); await lerne(p.id, v); }; f.onkeydown = (e) => { if (e.key === "Enter") dazu(); }; z.append(f, knopf("Beibringen", dazu));
    an.append(rl.length ? ul : el("p", "Noch nichts. Wähle bei einem Ergebnis „Nachbessern“ und dann „Ab jetzt immer so“.", "leise"), z, ...(rl.length >= REGELN_MAX ? [el("p", "Mehr als " + REGELN_MAX + " Regeln merkt sich niemand gut: Die älteste fällt weg.", "leise")] : []));
    c.replaceChildren(oben, neuKnopf, bsp, brett, an); };

  /* ---- Aktivität, oberer Teil: die KIs und die letzten 24 Stunden ---- */
  const aktOben = () => {
    kiBox.replaceChildren(...KIS.map(([w, n]) => { const s = kiStand(w), alt = s.t ? Date.now() - s.t : 1e12, b = knopf("", () => kiBlatt(w, n), "ki"), bk = el("span", "", "ki-balken"), f = el("span"); f.style.width = (s.p || 0) + "%"; bk.append(f);
      b.append(el("span", "", "punkt ki-" + w), el("b", n), bk, el("span", s.p != null ? s.p + " %" : "", "ki-zahl"), el("span", "zuletzt " + (s.t ? vor(s.t) : "nie"), "nur-vor"), el("span", alt < 6e5 ? "arbeitet" : alt < 864e5 ? "bereit" : "ruht", "ki-stand" + (alt < 6e5 ? " an" : ""))); return b; }));
    // Aktivität: heutige Aufrufe, Fehler und eine kleine Kurve der letzten 24 Stunden
    const t0 = new Date().setHours(0, 0, 0, 0), heute = D.log.filter((e) => e.t >= t0), fehlerN = heute.filter((e) => e.ok === false).length, jetzt = Date.now(), eimer = Array(12).fill(0);
    for (const e of D.log) { const i = 11 - Math.floor((jetzt - e.t) / 72e5); if (i >= 0 && i < 12) eimer[i]++; }
    const max = Math.max(1, ...eimer), pkt = eimer.map((n, i) => (i * 100 / 11).toFixed(1) + "," + (36 - n / max * 32).toFixed(1)).join(" "), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), linie = document.createElementNS(NS, "polyline");
    svg.setAttribute("viewBox", "0 0 100 40"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true"); linie.setAttribute("points", pkt); svg.append(linie);
    const zahlen = el("div", "", "akt-zahlen"), eins = el("p"), zwei = el("p", "", fehlerN || (D.tage[tagKennung(t0)] || {}).f ? "schlecht" : ""); const alt = D.tage[tagKennung(t0)] || {}; eins.append(el("b", String(heute.length + (alt.n || 0))), el("span", "Aufrufe")); zwei.append(el("b", String(fehlerN + (alt.f || 0))), el("span", "Fehler")); zahlen.append(eins, zwei);
    aktBox.replaceChildren(el("h2", "Aktivität heute"), zahlen, svg);
  };

  /* ---- Aufträge ---- */
  const BF = { q: "", ma: "", stand: "offen" };
  const passt = (x) => (!BF.ma || zustaendig(x) === BF.ma) && (!BF.q || (String(x.x || "") + " " + String(x.e || "") + " " + (x.p || "")).toLowerCase().includes(BF.q));
  const sq = el("input", "", "", { placeholder: "Aufträge suchen", type: "search", "aria-label": "Aufträge suchen" }), reiterAuf = el("div", "", "segment"), filterKnopf = knopf("Alle", () => menue({ titel: "Nach Mitarbeiter filtern", anker: filterKnopf, aktionen: [["", "Alle"], ...TEAM.map((m) => [m.id, m.name])].map(([w, n]) => ({ t: n, f: () => { BF.ma = w; filterKnopf.textContent = n; bau("auf"); } })) }), "pille"), aufListe = el("div");
  sq.oninput = () => { BF.q = sq.value.trim().toLowerCase(); bau("auf"); };
  { const z = el("div", "", "suchzeile"); z.append(sq, filterKnopf); sekt.auf.append(reiterAuf, z, aufListe, knopf("+", () => { wechsle("start"); ein.focus(); }, "schwebe", { "aria-label": "Neuer Auftrag" })); }
  ansichten.auf = () => {
    if (BF.q !== sq.value.trim().toLowerCase()) sq.value = BF.q;
    reiterAuf.replaceChildren(...[["Du bist dran", "du"], ["Offen", "offen"], ["Erledigt", "erledigt"]].map(([n, f]) => knopf(n, () => { BF.stand = f; bau("auf"); }, f === BF.stand ? "an" : "", { "aria-pressed": String(f === BF.stand) })));
    const l = (BF.stand === "du" ? warten(D.auf) : D.auf.filter((x) => (BF.stand === "erledigt" ? x.s === "erledigt" : x.s !== "erledigt")).sort((a, b) => (b.te || b.t || 0) - (a.te || a.t || 0))).filter(passt).slice(0, 40);
    const ul = el("ul", "", "liste"); ul.append(...l.map(auftragZeile));
    aufListe.replaceChildren(l.length ? ul : el("p", BF.q || BF.ma ? "Nichts gefunden." : BF.stand === "erledigt" ? "Noch nichts erledigt." : BF.stand === "du" ? "Nichts wartet auf dich." : "Nichts offen.", "leer"));
  };

  /* ---- Gedächtnis: Netz oder Liste, darunter Vorschläge zum Aufräumen ---- */
  let pflegeOffen = false, sicher = "";
  const vorschlaege = () => { const N = D.netz || {}, kn = N.knoten || {}, ka = Array.isArray(N.kanten) ? N.kanten : [], norm = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9äöüß]/g, ""), gr = new Map(), grad = (id) => ka.filter((e) => e.von === id || e.zu === id).length, out = [];
    for (const [id, k] of Object.entries(kn)) { const z = norm(k.n); if (z) gr.set(z, [...(gr.get(z) || []), id]); }
    for (const ids of gr.values()) if (ids.length > 1) { ids.sort((a, b) => grad(b) - grad(a)); out.push({ art: "merge", key: "m" + ids.join("+"), behalte: ids[0], weg: ids.slice(1), text: "Doppelt: " + ids.map((i) => kn[i].n).join(" = ") + " → zusammenführen" }); }
    for (const [id, k] of Object.entries(kn)) if (id !== "fabian" && k.typ !== "projekt" && !grad(id)) out.push({ art: "lose", key: "l" + id, id, text: "Ohne Verbindung: " + k.n + " → entfernen" });
    return out.slice(0, 8); };
  const wende = async (v) => { const vor = D.netz; await wendeAn(v);
    const d = netzUnterschied({ knoten: {}, kanten: [], ...vor }, { knoten: {}, kanten: [], ...D.netz });
    if (d.knoten.length) merke(v.art === "lose" ? "Lose Notiz entfernt" : "Zusammengeführt", async () => { await fs.setDoc(ref("ki-gedaechtnis"), netzZurueck(D.netz, d).netz); }); };
  const wendeAn = async (v) => { const N = D.netz || {}, kn = N.knoten || {}, ka = Array.isArray(N.kanten) ? N.kanten : [];
    if (v.art === "lose") { await fs.updateDoc(ref("ki-gedaechtnis"), new fs.FieldPath("knoten", v.id), fs.deleteField()); return; }
    const bn = { ...kn[v.behalte] }; for (const w of v.weg) { bn.f = [...new Set([...(bn.f || []), ...(kn[w].f || [])])]; bn.frueher = [...(bn.frueher || []), ...(kn[w].frueher || [])].slice(-20); bn.a = [...new Set([...(bn.a || []), kn[w].n, ...(kn[w].a || [])])].filter((x) => x !== bn.n).slice(0, 8); }
    if (bn.f.length > 12) { const tag = new Date().toISOString().slice(0, 10); bn.frueher = [...bn.frueher, ...bn.f.slice(0, bn.f.length - 12).map((f) => "bis " + tag + ": " + f)].slice(-20); bn.f = bn.f.slice(-12); }
    if (!bn.frueher.length) delete bn.frueher;
    const gesehen = new Set(), neuK = ka.map((e) => ({ ...e, von: v.weg.includes(e.von) ? v.behalte : e.von, zu: v.weg.includes(e.zu) ? v.behalte : e.zu })).filter((e) => e.von !== e.zu && !gesehen.has(e.von + "|" + e.zu + "|" + e.rel) && gesehen.add(e.von + "|" + e.zu + "|" + e.rel));
    await fs.updateDoc(ref("ki-gedaechtnis"), new fs.FieldPath("knoten", v.behalte), bn, ...v.weg.flatMap((w) => [new fs.FieldPath("knoten", w), fs.deleteField()]), "kanten", neuK); };
  /* ---- Fähigkeiten (14.12.2026): Werkzeugliste des Servers, gruppiert ---- */
  const gedBox = el("section", "", "panel ged-box"), pflegeBox = el("div");
  const gedWahl = el("div", "", "segment ged-wahl");
  sekt.netz.append(gedWahl, gedBox, pflegeBox);
  let gedZeig = "netz";
  const zeigeGed = (was) => { gedZeig = was; if (aktiv === "netz") { bau("netz"); window.scrollTo(0, 0); window.dispatchEvent(new Event("resize")); } else wechsle("netz"); };
  sekt.netz.insertBefore(netzBox, gedBox);
  const zumNetz = () => zeigeGed("netz");
  ansichten.netz = () => { sekt.netz.dataset.zeig = gedZeig;
    gedWahl.replaceChildren(...[["Netz", "netz"], ["Liste", "liste"]].map(([n, w]) => knopf(n, () => zeigeGed(w), w === gedZeig ? "an" : "", { "aria-pressed": String(w === gedZeig) })));
    if (!gedAb && aktiv === "netz") gedAb = zeigeGedaechtnis(gedBox, { fs, db, uid }); const box = pflegeBox; box.replaceChildren();
    { const vs = vorschlaege(); if (vs.length) { const d = el("details", "", "pflege"); d.open = pflegeOffen; d.ontoggle = () => { pflegeOffen = d.open; }; const sm = el("summary", "Gedächtnis aufräumen: " + vs.length + (vs.length === 1 ? " Vorschlag" : " Vorschläge")); d.append(sm);
      for (const v of vs) { const z = el("div", "", "zeile"), b = el("button", sicher === v.key ? "Wirklich?" : (v.art === "merge" ? "Zusammenführen" : "Entfernen"), "bar-knopf"); b.type = "button";
        b.onclick = async () => { if (sicher !== v.key) { sicher = v.key; neu(); return; } b.disabled = true; sicher = ""; try { await wende(v); } catch (e) { z.append(el("span", " Nicht möglich: " + (e && e.code ? e.code : e), "leise")); } };
        z.append(el("span", v.text, "leise"), b); d.append(z); }
      d.append(el("p", "Geändert wird erst nach dem zweiten Klick. Das Gedächtnis sichert montags automatisch (Sicherung laden).", "leise")); box.append(d); } }
  };

  /* ---- Aktivität ---- */
  const F = { wer: "", p: "", q: "" };
  const su = el("input", "", "", { type: "search", placeholder: "Aufrufe suchen, z. B. fehler", "aria-label": "Protokoll durchsuchen" }), feed = el("div");
  const passend = () => { const q = F.q.trim().toLowerCase(); return D.log.filter((e) => (!F.wer || e.wer === F.wer) && (!F.p || e.p === F.p) && (!q || [e.w, aktName(e.w), e.wer, e.p, e.q, e.ok === false ? "fehler" : ""].join(" ").toLowerCase().includes(q))); };
  const aufrufBlatt = (e) => { const b = blatt({ titel: aktName(e.w) }); b.koerper.append(el("p", [kiName(e.wer), e.p ? projektName(e.p) : "", zeit(e.t), e.w].filter(Boolean).join(", "), "leise"), ...(e.q ? [el("p", e.q, "voll")] : []), ...(e.f ? [el("p", e.f, "warn")] : []), el("p", (e.ok === false ? "Fehlgeschlagen" : "Geklappt") + (e.ms != null ? ", " + e.ms + " ms" : "") + (e.n != null ? ", " + e.n + " Zeichen" : "") + (e.m ? ", " + e.m : ""), e.ok === false ? "warn" : "leise")); };
  const zeile = (e) => { const li = el("li", "", e.ok === false ? "fehler" : ""), b = knopf("", () => aufrufBlatt(e), "eintrag-text"); b.append(el("span", aktName(e.w) + (e.ok === false ? " · Fehler" : ""), "eintrag-titel"), el("span", [kiName(e.wer), e.p ? projektName(e.p) : "", vor(e.t)].filter(Boolean).join(", "), "eintrag-meta")); li.append(b); return li; };
  const fuelle = () => { const l = passend(), ul = el("ul", "", "liste feed"); ul.append(...l.slice(0, 80).map(zeile)); feed.replaceChildren(l.length ? ul : el("p", D.log.length ? "Nichts aufgezeichnet." : "Noch keine Aufrufe aufgezeichnet.", "leer")); };
  su.oninput = () => { F.q = su.value; fuelle(); };
  const protokollFilter = knopf("Filter", () => menue({ titel: "Filtern", anker: protokollFilter, aktionen: [{ t: "Alles zeigen", f: () => { F.wer = F.p = ""; filterText(); fuelle(); } }, ...[...KIS, ["ki", "Unbekannt"]].map(([w, n]) => ({ t: "Nur " + n, f: () => { F.wer = w; filterText(); fuelle(); } })), ...PROJEKTE.map((p) => ({ t: "Nur " + p.name, f: () => { F.p = p.id; filterText(); fuelle(); } }))] }), "pille");
  const filterText = () => { protokollFilter.textContent = [F.wer ? (KIS.find((k) => k[0] === F.wer) || [0, F.wer])[1] : "", F.p ? projektName(F.p) : ""].filter(Boolean).join(", ") || "Filter"; };
  { const z = el("div", "", "suchzeile"); z.append(su, protokollFilter); sekt.hintergrund.append(kiBox, aktBox, z, feed); }
  ansichten.hintergrund = () => { aktOben(); fuelle(); };

  /* ---- Fähigkeiten (14.12.2026): Werkzeugliste des Servers, gruppiert, Status bereit / braucht Schlüssel ---- */
  let FA = null, FAfehler = "";
  const faLaden = async () => { try { const r = await fetch("/api/faehigkeiten", { headers: { authorization: "Bearer " + await idToken() } }); const j = await r.json(); if (!r.ok) throw new Error(j.meldung || r.status); FA = j; FAfehler = ""; } catch (e) { FAfehler = e.message || String(e); } bau("faehig"); bau("skills"); };
  /* ---- Skills: Anleitungen, die Claude selbst lädt ---- */
  ansichten.skills = (c) => { const p = el("div", "", "fa");
    if (!FA) p.append(el("p", FAfehler ? "Nicht ladbar: " + FAfehler : "Lädt …", "leise"));
    else { const ul = el("ul", "", "liste skill-liste"); for (const s of FA.skills || []) { const li = el("li"); li.append(el("b", s.name), el("p", s.satz)); ul.append(li); }
      p.append(el("p", (FA.skills || []).length + " Skills. Claude lädt den passenden von selbst.", "leise"), ul); }
    c.replaceChildren(p); };
  ansichten.faehig = (inhalt) => { inhalt.replaceChildren();
    const p = el("div", "", "panel fa");
    p.append(el("h4", (FA ? FA.summe + " Werkzeuge" : "Werkzeuge")));
    if (!FA) { p.append(el("p", FAfehler ? "Nicht ladbar: " + FAfehler : "Lädt …", "leise")); inhalt.append(p); return; }
    if (FA.wege) { const w = el("div", "", "fa-wege"); w.append(el("h5", "Arbeitswege")); for (const [n, t] of FA.wege) { const z = el("p"); z.append(el("b", n + ": "), document.createTextNode(t)); w.append(z); } p.append(w); }
    for (const g of FA.gruppen) {
      const k = el("details", "", "fa-gr"); k.open = false;
      const nb = g.werkzeuge.filter((w) => w.bereit).length, sm = el("summary"); sm.append(el("span", g.name), el("span", nb + "/" + g.werkzeuge.length, "fa-z" + (nb < g.werkzeuge.length ? " warn" : ""))); k.append(sm);
      for (const w of g.werkzeuge) { const z = el("div", "", "fa-w"), kopfz = el("div", "", "fa-k"); kopfz.append(el("span", w.name, "fa-n"), ...(w.aendert ? [el("span", w.hart ? "ändert" : "schreibt", "fa-s " + (w.hart ? "hart" : "schreib"))] : []), el("span", w.bereit ? "bereit" : "braucht Schlüssel", "fa-s " + (w.bereit ? "ok" : "warn"))); z.append(kopfz, el("p", w.satz)); if (w.info) z.append(el("p", w.info, "leise")); if (!w.bereit) z.append(el("p", "Fehlt in Netlify: " + w.schluessel, "leise")); const lz = (D.log || []).find((x) => x.w === w.name); if (lz) z.append(el("p", "Zuletzt: " + (lz.ok ? "geklappt" : "FEHLGESCHLAGEN") + ", " + new Date(lz.t).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), "leise" + (lz.ok ? "" : " warn"))); k.append(z); }
      p.append(k);
    }
    const st = el("button", "Selbsttest: alle lesenden Werkzeuge prüfen", "bar-knopf"), erg = el("div", "", "leise mono"); st.type = "button";
    st.onclick = async () => { st.disabled = true; const laeuft = el("p", "Läuft …"); erg.replaceChildren(laeuft); let bad = 0;
      try { const kopf = { authorization: "Bearer " + await idToken() }, l = await (await fetch("/api/selbsttest", { headers: kopf })).json();
        for (const w of l.werkzeuge) { let j; try { j = await (await fetch("/api/selbsttest?w=" + encodeURIComponent(w), { headers: kopf })).json(); } catch (e) { j = { ok: false, meldung: "keine Antwort" }; }
          if (!j.ok) bad++; erg.append(el("p", (j.ok ? "✓ " : "✗ ") + w + (j.ms != null ? ", " + j.ms + " ms" : "") + (j.n != null ? ", " + j.n + " Zeichen" : "") + (j.ok ? "" : ", " + (j.meldung || "")))); }
        laeuft.remove(); erg.append(el("p", bad ? bad + " Fehler. Fehlerzeilen kopieren und Claude zeigen." : "Alles in Ordnung (" + l.werkzeuge.length + " von " + l.summe + " Werkzeugen geprüft, schreibende nie).")); }
      catch (e) { laeuft.remove(); erg.append(el("p", "Selbsttest abgebrochen: " + (e && e.message ? e.message : e))); } st.disabled = false; };
    const sk = el("button", "Sicherung laden (Gedächtnis und Aufträge als Datei)", "bar-knopf"); sk.type = "button";
    sk.onclick = async () => { sk.disabled = true; try { const r = await fetch("/api/sicherung", { headers: { authorization: "Bearer " + await idToken() } }); if (!r.ok) throw new Error(r.status); const b = await r.blob(), a = el("a"); a.href = URL.createObjectURL(b); a.download = "ki-zentrale-sicherung-" + new Date().toISOString().slice(0, 10) + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } catch (e) { erg.replaceChildren(el("p", "Sicherung fehlgeschlagen: " + (e && e.message ? e.message : e))); } sk.disabled = false; };
    p.append(st, sk, el("a", "Hilfe: was kann was?", "", { href: "/konsole/hilfe", target: "_blank", rel: "noopener" }), erg);
    inhalt.append(p);
  };

  /* ---- Schnellsuche Strg+K (Idee aus Tide Commander, 18.12.2026): ein Feld über Aufträge, Gedächtnisknoten und Bereiche; Pfeile + Enter, Esc schließt ---- */
  let schnell = null;
  const schliesseSchnell = () => { if (schnell) schnell.remove(); schnell = null; };
  const schnellTreffer = (q) => {
    q = q.trim().toLowerCase(); const l = [];
    const hat = (t) => !q || String(t || "").toLowerCase().includes(q);
    for (const [id, n] of ANSICHTEN) if (hat(n)) l.push({ art: "Bereich", t: n, tu: () => wechsle(id) });
    for (const x of D.auf) if (q && hat((x.x || "") + " " + (x.e || "") + " " + (x.z || "") + " " + (x.p || ""))) l.push({ art: "Auftrag · " + (STAND[x.s || "offen"] || x.s), t: String(x.x || "").slice(0, 90), tu: () => { BF.q = q; BF.stand = x.s === "erledigt" ? "erledigt" : "offen"; wechsle("auf"); oeffneAuftrag(x.id); } });
    for (const [id, k] of Object.entries((D.netz && D.netz.knoten) || {})) if (q && k && hat((k.n || "") + " " + (k.p || "") + " " + (k.typ || ""))) l.push({ art: "Gedächtnis · " + (k.typ || "Knoten"), t: String(k.n || id).slice(0, 90), tu: () => { zumNetz(); netzBox.scrollIntoView({ block: "center" }); const g = netzBox.querySelector('input[placeholder^="Im Gedächtnis"]'); if (g) { g.value = k.n || id; g.dispatchEvent(new Event("input")); } } });
    return l.slice(0, 12);
  };
  const oeffneSchnell = () => {
    if (schnell) { schliesseSchnell(); return; }
    const box = el("div", "", "schnell", { role: "dialog", "aria-label": "Schnellsuche" }), inp = el("input", "", "", { type: "search", placeholder: "Suchen: Aufträge, Gedächtnis, Bereiche …", "aria-label": "Schnellsuche" }), liste = el("ul", "", "schnell-liste");
    let t = [], sel = 0;
    const zeige = () => { liste.replaceChildren(); t = schnellTreffer(inp.value); sel = Math.min(sel, Math.max(0, t.length - 1));
      t.forEach((x, i) => { const li = el("li", "", i === sel ? "an" : ""); li.append(el("span", x.art, "leise mono"), document.createTextNode(" " + x.t)); li.onclick = () => { schliesseSchnell(); x.tu(); }; liste.append(li); });
      if (!t.length) liste.append(el("li", "Nichts gefunden", "leise")); };
    inp.oninput = () => { sel = 0; zeige(); };
    inp.onkeydown = (e) => { if (e.key === "Escape") { e.preventDefault(); schliesseSchnell(); } else if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, t.length - 1); zeige(); } else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); zeige(); } else if (e.key === "Enter" && t[sel]) { e.preventDefault(); const x = t[sel]; schliesseSchnell(); x.tu(); } };
    box.onclick = (e) => { if (e.target === box) schliesseSchnell(); };
    const k = el("div", "", "schnell-kasten"); k.append(inp, liste); box.append(k); document.body.append(box); schnell = box; zeige(); inp.focus();
  };
  const strgK = (e) => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") { e.preventDefault(); oeffneSchnell(); } };
  document.addEventListener("keydown", strgK);
  /* ---- Tasten ---- */
  const taste = (e) => { const t = e.target, schreibt = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    if (e.key === "Escape") { if (schreibt) t.blur(); else schliesseSeite(); return; } if (schreibt || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".ui-decke")) return;
    if (e.key === "n") { e.preventDefault(); wechsle("start"); ein.focus(); } else if (e.key === "/") { e.preventDefault(); wechsle("auf"); sq.focus(); } else if (e.key === "s") { e.preventDefault(); zumNetz(); const g = netzBox.querySelector("input[type=search]"); if (g) g.focus(); } else if (/^[1-5]$/.test(e.key)) wechsle(ANSICHTEN[+e.key - 1][0]); };
  document.addEventListener("keydown", taste);
  /* ---- Daten live ---- */
  const fehler = (e) => { inhalt.prepend(el("p", "Nicht lesbar: " + e.code, "warn")); };
  const quellen = [
    ["protokoll", (d) => { const m = (d.exists() && d.data().e) || {}, ids = Object.keys(m).sort((a, b) => (m[b].t || 0) - (m[a].t || 0));
      D.log = ids.map((i) => ({ id: i, ...m[i] })); D.tage = (d.exists() && d.data().t) || {}; neu(); }, fehler],
    ["auftraege", (d) => { const m = (d.exists() && d.data().eintraege) || {}; D.auf = Object.entries(m).filter(([, x]) => x && !x.weg).map(([id, x]) => ({ id, ...x })).sort((a, b) => (b.t || 0) - (a.t || 0)); neu(); }, fehler],
    ["team", (d) => { D.team = (d.exists() && d.data().m) || {}; D.chef = (d.exists() && d.data().chef) || []; uebernehme(D.team); neu(); }, () => {}],
    ["gespraeche", (d) => { D.chat = (d.exists() && d.data().m) || {}; }, () => {}],
    ["nutzung", (d) => { D.nutzung = (d.exists() && d.data().ki) || {}; neu(); }, () => {}],
    ["ki-gedaechtnis", (d) => { D.netz = d.exists() ? d.data() : { knoten: {} }; neu(); }, () => {}]], abos = quellen.map(([n, f, e]) => fs.onSnapshot(ref(n), f, e));
  /* ---- Aktualisieren (28.12.2026): Daten frisch vom Server; ist eine neue Fassung veröffentlicht, lädt die Seite neu und macht an derselben Stelle weiter ---- */
  const holeStand = () => fetch("/stand.json", { cache: "no-store" }).then((r) => r.json()).then((j) => j.commit || "").catch(() => "");
  let fassung = ""; holeStand().then((c) => { fassung = c; });
  // Felder, die nach dem Neuladen nicht von selbst wiederkommen: lieber nicht neu laden, als Text zu verlieren
  const ungesichert = () => (seitenArt && seitenArt.art === "bewerbung") || !!document.querySelector(".ui-decke") || [...wf.querySelectorAll("textarea,input:not([type=search]):not([type=file]):not([type=checkbox])")].some((f) => f !== ein && f !== (seitenArt || {}).feld && !f.closest(".antwort-box") && f.offsetParent && f.value && f.value !== f.defaultValue);
  const aktualisieren = async () => {
    const c = await holeStand();
    if (c && fassung && c !== fassung) {
      if (ungesichert()) { sage("Neue Fassung da. Erst hier fertig machen, dann noch einmal ziehen."); return; }
      const { feld, ...wo } = seitenArt || {}; merkeOrt();
      try { sessionStorage.setItem("konsole-weiter", JSON.stringify({ t: Date.now(), ein: ein.value, wahl, entwurf, wo, text: feld ? feld.value : "" })); } catch (e) { if (ein.value || (feld && feld.value)) { sage("Neue Fassung da. Schick erst deinen Text ab."); return; } }
      location.reload(); return new Promise(() => {}); }
    const art = (seitenArt || {}).art; if (art === "skills" || art === "werkzeuge") faLaden();
    if (art === "doku" && !doku.querySelector("textarea")) { const d = doku; schliesseSeite(); d.remove(); doku = null; oeffneDoku(); }
    const hole = fs.getDocFromServer || fs.getDoc;
    try { await Promise.race([Promise.all(quellen.map(async ([n, f]) => f(await hole(ref(n))))), new Promise((_, ab) => setTimeout(() => ab(new Error("zeit")), 8000))]); sage("Aktuell, Stand " + new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr"); }
    catch (e) { sage("Keine Verbindung. Angezeigt wird der letzte Stand."); } };
  const ziehenAb = ziehen(aktualisieren);
  let weiter = null; try { weiter = JSON.parse(sessionStorage.getItem("konsole-weiter")); sessionStorage.removeItem("konsole-weiter"); } catch (e) { /* egal */ }
  if (weiter && Date.now() - weiter.t < 60000) { ein.value = weiter.ein || ""; Object.assign(wahl, weiter.wahl); Object.assign(entwurf, weiter.entwurf); sage("Neue Fassung geladen");
    // Eigene Mitarbeiter kommen erst mit den Daten
    const { art, id } = weiter.wo || {}; let n = 0; const auf = () => { if ((art === "person" || art === "reden") && !person(id)) { if (++n < 20) setTimeout(auf, 250); return; } if (seite) return; if (art === "person") oeffnePerson(id); else if (art === "reden") { const c = reden(id); c.t.value = weiter.text || ""; } else if (art === "doku") oeffneDoku(); else if (art === "skills") oeffneSkills(); else if (art === "werkzeuge") oeffneWerkzeuge(); }; setTimeout(auf, 600); setTimeout(() => { try { zeigeWahl(); } catch (e) { wahl.ma = ""; zeigeWahl(); } }, 700); }
  // Ab 22.12.2026: /konsole?auftrag=Text füllt das Feld vor (iPhone-Kurzbefehl, Teilen-Menü). Gesendet wird erst mit dem Knopf, nie von selbst.
  const von = new URLSearchParams(location.search), geteilt = [von.get("titel"), von.get("auftrag"), von.get("link")].filter(Boolean).join("\n");
  const endeVerlauf = verlaufStart({ tiefe: () => (aktiv === "start" ? 0 : 1), start: () => wechsle("start") });
  let ort = null; try { ort = JSON.parse(sessionStorage.getItem("konsole-ort")); } catch (e) { /* egal */ }
  Object.assign(rolle, ort && ort.rolle);
  wechsle(!geteilt && ort && sekt[ort.sicht] ? ort.sicht : "start");
  // Nach einem Neuladen kommen die Listen erst mit den Daten: dann noch einmal an die Stelle, außer es wurde schon gescrollt
  const ziel = rolle[aktiv] || 0; if (ziel) { let n = 0; const nach = () => { if (window.scrollY > 0 && Math.abs(window.scrollY - ziel) > 2) return; window.scrollTo(0, ziel); if (Math.abs(window.scrollY - ziel) > 2 && ++n < 20) setTimeout(nach, 150); }; setTimeout(nach, 150); }
  window.addEventListener("pagehide", merkeOrt);
  if (geteilt) { ein.value = geteilt.slice(0, 8000); history.replaceState(null, "", location.pathname); setTimeout(() => ein.focus(), 300); }
  let weg = false; setTimeout(() => import("/konsole-netz.js").then((m) => { if (!weg) netzAb = m.zeigeNetz(netzBox, { fs, db, uid }); }).catch((e) => netzBox.append(el("p", "Netz nicht geladen: " + e.message, "leise"))), 0); netzWeg = () => { weg = true; };
  return () => { document.removeEventListener("keydown", taste); document.removeEventListener("keydown", strgK); alleZu(); schliesseSeite(); schliesseSchnell(); clearTimeout(neuZeit); window.removeEventListener("pagehide", merkeOrt); endeVerlauf(); ziehenAb(); abos.forEach((a) => a()); if (netzWeg) netzWeg(); if (netzAb) netzAb(); if (gedAb) gedAb(); };
}
