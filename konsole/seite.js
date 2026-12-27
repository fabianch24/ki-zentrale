/* Konsole der KI-Zentrale (neu ab 11.12.2026, als App aufgebaut ab 22.12.2026): Start ist die „Kommandobrücke“ (Geminis Entwurf 2): Netz als Bühne, das Wichtigste klein am Rand.
   Unterseiten: Aufträge, Gedächtnis (Liste zum Bearbeiten), Aktivität. Alles Seltene steckt im Menü ⋯ oben rechts, Aktionen zu einem Eintrag hinter seinen ⋯ oder langem Drücken (PC: Rechtsklick).
   Daten (alle unter nutzer/<uid>/daten/, nur Fabians Konto): protokoll (jeder Werkzeug-Aufruf, schreibt der Server), auftraege, nutzung, ki-gedaechtnis.
   Quelle konsole/seite.js, bauen.py kopiert nach website/konsole-seite.js. Aussehen: konsole/stil.css. Keine fremde Bibliothek außer dem Firebase-SDK der Seite. */
import { zeigeGedaechtnis, merke, netzUnterschied, netzZurueck, auftragSchreiber, auftragFormular } from "/konsole-edit.js";
import { zeigeDoku } from "/konsole-doku.js";
import { zeigeKurs, ausLink } from "/konsole-kurs.js";
import { menue, blatt, mehrKnopf, halten, alleZu, ebene, abgleich, verlaufStart } from "/konsole-ui.js";
const el = (tag, txt, cls, attr) => { const e = document.createElement(tag); if (txt != null && txt !== "") e.textContent = txt; if (cls) e.className = cls; if (attr) for (const k in attr) e.setAttribute(k, attr[k]); return e; };
const PROJEKTE = [{ id: "klausurtrainer", name: "Klausurtrainer" }, { id: "kraftbuch", name: "Kraftbuch" }, { id: "ki-zentrale", name: "KI-Zentrale" }, { id: "volleyball", name: "Sideout" }, { id: "studium", name: "Studium" }];
const KIS = [["claude", "Claude"], ["codex", "Codex"], ["gemini", "Gemini"]];
const STAND = { offen: "offen", arbeit: "in Arbeit", frage: "Rückfrage", erledigt: "erledigt" };
const WOCHE = 7 * 864e5;
const zeit = (t) => new Date(t || 0).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const vor = (t) => { const m = Math.round((Date.now() - t) / 60000); return !t ? "nie" : m < 1 ? "gerade eben" : m < 60 ? "vor " + m + " Min." : m < 1440 ? "vor " + Math.round(m / 60) + " Std." : "vor " + Math.round(m / 1440) + " Tagen"; };

const ANSICHTEN = [["start", "Start"], ["auf", "Aufträge"], ["netz", "Gedächtnis"], ["hintergrund", "Aktivität"]];
const AN = { auto: "Automatisch", claude: "Claude", codex: "Codex", gemini: "Gemini", egal: "Egal" };
const VORL = [["Wochenplan", "Wochenplan für die nächsten 7 Tage", "gemini", ""], ["Lernzettel aus Video", "Lernzettel aus diesem Video: https://", "claude", "studium"], ["Abgabe prüfen", "Prüfe meine Abgabe gegen Aufgabenblatt und Abgabe-Hinweise (Fach und Aufgabe: ): fehlt etwas, stimmt die Form?", "claude", "studium"], ["Mails zusammenfassen", "Fasse meine neuen Uni-Mails der letzten 3 Tage zusammen und nenne Fristen.", "gemini", "studium"], ["Frist vorbereiten", "Bereite diese Frist vor (Checkliste und passende Unterlagen): ", "gemini", "studium"], ["Code ändern", "Ändere im Repo (klausurtrainer, kraftbuch oder ki-zentrale): ", "claude", ""]];
const projektName = (id) => (PROJEKTE.find((p) => p.id === id) || {}).name || id;
const kiName = (w) => (KIS.find((k) => k[0] === w) || [0, w === "ki" ? "Unbekannt" : w])[1];
const erste = (t) => String(t || "").split("\n")[0].slice(0, 140);

export function starte(box, { fs, db, uid, email, idToken }) {
  const etfWerte = ausLink(location.hash); // vor dem Aufräumen der Adresse lesen
  if (location.hash) history.replaceState(null, "", location.pathname + location.search); // Adresse ohne #-Anhang (Fabian, 15.12.)
  const ref = (n) => fs.doc(db, "nutzer", uid, "daten", n), D = { log: [], tage: {}, auf: [], nutzung: {}, netz: { knoten: {} } }, ansichten = {};
  let netzAb = null, netzWeg = null, gedAb = null;
  const wf = el("div", "", "app"), bar = el("header", "", "app-kopf"), inhalt = el("div", "", "app-inhalt");
  // Am Handy (ab 27.12.2026): Leiste unten statt Menüpunkte, Netz und Liste im Reiter „Gedächtnis“, Start zeigt nur das Wichtigste
  const tabs = el("nav", "", "tabs", { "aria-label": "Ansichten" }), handy = window.matchMedia("(max-width:699px)");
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
    kopfZeile(); bau(id); window.scrollTo(0, rolle[id] || 0); merkeOrt(); if (id === "start" || id === "netz") window.dispatchEvent(new Event("resize")); };
  // Claude/ChatGPT/Gemini lassen sich nicht einbetten: eigenes schmales Fenster rechts neben der Konsole, wird für alle drei wiederverwendet
  let pop = null;
  const popup = (name, url) => {
    if (pop && !pop.closed) { try { pop.location.href = url; pop.focus(); return; } catch (e) { /* neu öffnen */ } }
    const sc = window.screen, w = Math.min(560, Math.round(sc.availWidth * 0.32)), h = sc.availHeight, l = (sc.availLeft || 0) + sc.availWidth - w, t = sc.availTop || 0;
    pop = window.open(url, "ki-zentrale-popup", "popup=yes,width=" + w + ",height=" + h + ",left=" + l + ",top=" + t + ",resizable=yes,scrollbars=yes");
    if (pop) { try { pop.opener = null; } catch (e) { /* egal */ } } else window.open(url, "_blank");
  };
  // Seiten über der Konsole (Dokumente, Werkzeuge, Statistik, eingebettete Apps): eine zur Zeit, „Zurück“ schließt
  let seite = null, doku = null, werkzeugBox = null, skillBox = null;
  let seiteAb = null, dokuRolle = [], kursAus = null;
  const rollend = () => [doku, ...doku.querySelectorAll(".seite-inhalt, .panel")];
  const schliesseSeite = () => { if (!seite) return; if (seite === doku) { dokuRolle = rollend().map((e) => e.scrollTop); seite.hidden = true; } else seite.remove(); if (kursAus) { kursAus(); kursAus = null; } seite = null; werkzeugBox = null; skillBox = null; seiteAb(); };
  const alsEbene = (s) => { seite = s; seiteAb = ebene(schliesseSeite); };
  const zeigeSeite = (titel, inhaltEl, extra) => { schliesseSeite();
    const s = el("div", "", "seite", { role: "dialog", "aria-label": titel }), kopf = el("div", "", "seite-kopf"), x = knopf("‹ Zurück", schliesseSeite, "seite-zurueck");
    kopf.append(x, el("b", titel), ...(extra || [el("span")])); s.append(kopf, inhaltEl); s.dataset.art = titel; wf.append(s); alsEbene(s); x.focus({ preventScroll: true }); return s; };
  const oeffneDoku = () => { if (doku) { schliesseSeite(); doku.hidden = false; alsEbene(doku); rollend().forEach((e, i) => { e.scrollTop = dokuRolle[i] || 0; }); return; } const k = el("div", "", "seite-inhalt s-doku"); doku = zeigeSeite("Dokumente", k); zeigeDoku(k, { idToken }); };
  const oeffneSkills = () => { const k = el("div", "", "seite-inhalt"); zeigeSeite("Skills", k); skillBox = k; bau("skills"); if (!FA) faLaden(); };
  const oeffneWerkzeuge = () => { const k = el("div", "", "seite-inhalt"); zeigeSeite("Werkzeuge", k); werkzeugBox = k; bau("faehig"); if (!FA) faLaden(); };
  const oeffneKurs = (werte) => { const k = el("div", "", "seite-inhalt s-kurs"); zeigeSeite("ETF-Kurs", k); kursAus = zeigeKurs(k, { idToken, werte }); };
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
      if (top.length) f.append(el("p", "Längste Antworten im Mittel (Zeichen): " + top.map(([w, m, c]) => w + " " + m + " (" + c + "×)").join(" · "), "leise")); }
    zeigeSeite("Statistik", f);
  };
  // Am Handy öffnen die Apps selbst: eingebettet wäre kaum Platz und die Anmeldung darin klappt am iPhone nicht
  const app = (name, url) => (handy.matches ? window.open(url, "_blank", "noopener") : einbetten(name, url));
  const appsMenue = () => menue({ titel: "Öffnen", x: window.innerWidth, y: 60, aktionen: [
    { t: "Klausurtrainer", f: () => app("Klausurtrainer", "https://prufungstrainer.netlify.app") }, { t: "Kraftbuch", f: () => app("Kraftbuch", "https://fabians-kraftbuch.netlify.app") },
    { t: "Moodle ↗", f: () => window.open("https://moodle.studiumdigitale.uni-frankfurt.de/moodle/my/courses.php", "_blank", "noopener") }, { t: "OLAT ↗", f: () => window.open("https://olat-ce.server.uni-frankfurt.de/olat/", "_blank", "noopener") },
    { t: "Claude ↗", f: () => popup("Claude", "https://claude.ai") }, { t: "ChatGPT ↗", f: () => popup("ChatGPT", "https://chatgpt.com") }, { t: "Gemini ↗", f: () => popup("Gemini", "https://gemini.google.com") }] });
  const hauptMenue = () => [...(handy.matches ? [] : [{ t: "Aufträge", f: () => wechsle("auf") }]), { t: "Gedächtnis bearbeiten", f: () => zeigeGed("liste") }, ...(handy.matches ? [] : [{ t: "Aktivität", f: () => wechsle("hintergrund") }]), { t: "Dokumente", f: oeffneDoku }, { t: "Apps öffnen …", f: appsMenue }, { t: "Skills", f: () => oeffneSkills() }, { t: "Werkzeuge", f: oeffneWerkzeuge }, { t: "Statistik", f: statistik }, { t: "ETF-Kurs", f: () => oeffneKurs() }];
  const marke = el("div", "", "marke"), stunde = el("span");
  const uhr = () => { stunde.textContent = "Kommandobrücke · " + new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }; uhr(); const uhrId = setInterval(uhr, 20000);
  { const o = el("p", "", "augenbraue"), h = el("h1", "KI-Zentrale "); o.append(el("i"), stunde); h.append(el("em", "Netz")); marke.append(o, h); }
  const kopfZeile = () => { const links = aktiv === "start" ? [marke] : [knopf("‹ Start", () => wechsle("start"), "zurueck"), el("h1", ANSICHTEN.find((a) => a[0] === aktiv)[1], "unter")];
    bar.replaceChildren(...links, knopf("⌕", () => oeffneSchnell(), "ui-mehr such", { "aria-label": "Suchen (Strg+K)" }), mehrKnopf("Menü", hauptMenue));
    for (const b of tabs.children) { if (b.dataset.ziel === aktiv) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); } };
  // Zeichen der Leiste: Haus, Liste, Netz, Puls
  const ZEICHEN = { start: "M4 11 12 4l8 7M6 10v10h12V10", auf: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01", netz: "M12 5 5 18h14L12 5Zm0 0v8m0 0-7 5m7-5 7 5", hintergrund: "M3 12h4l3-7 4 14 3-7h4" };
  for (const [id, name] of ANSICHTEN) { const b = knopf("", () => (aktiv === id ? window.scrollTo({ top: 0, behavior: "smooth" }) : wechsle(id)), "tab"), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), pf = document.createElementNS(NS, "path");
    b.dataset.ziel = id; svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); pf.setAttribute("d", ZEICHEN[id]); svg.append(pf); b.append(svg, el("span", name)); tabs.append(b); }
  const bau = (id) => { const c = id === "faehig" ? werkzeugBox : id === "skills" ? skillBox : sekt[id]; if (!c || !ansichten[id]) return; ansichten[id](c); };
  let neuZeit = 0; // Datenänderungen bündeln: höchstens alle 400 ms neu zeichnen
  // Während jemand in einem Bereich tippt, wird er nicht neu gezeichnet (jeder Werkzeugaufruf der KIs löst sonst ein Neuzeichnen aus und das Feld ist weg)
  const tippt = (b) => { const a = document.activeElement; return !!(a && b && b.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "checkbox"); };
  const entwurf = {}; // angefangene Antworten auf Rückfragen
  const neuJetzt = () => { neuZeit = 0; kopfZeile(); let spaeter = false;
    for (const id of ["start", "auf", "hintergrund"]) if (tippt(sekt[id])) spaeter = true; else bau(id);
    bau("netz");
    if (aktiv !== "netz") uhr();
    if (spaeter) neuZeit = setTimeout(neuJetzt, 1500); };
  const neu = () => { if (!neuZeit) neuZeit = setTimeout(neuJetzt, 400); };

  /* ---- Aufträge: Aktionen und Zeilen ---- */
  const schreibe = auftragSchreiber(fs, ref("auftraege"), () => Object.fromEntries(D.auf.map((x) => [x.id, x])));
  const ohneId = (x) => { const { id, ...rest } = x; return rest; };
  const sofort = () => idToken().then((k) => fetch("/api/sofort", { method: "POST", headers: { authorization: "Bearer " + k } })).then((r) => r.json()).catch(() => null);
  const ausblenden = async (x) => { const pfad = () => new fs.FieldPath("eintraege", x.id, "weg"); await fs.updateDoc(ref("auftraege"), pfad(), true); merke("Auftrag gelöscht", () => fs.updateDoc(ref("auftraege"), pfad(), false)); };
  const bearbeite = (x) => { const b = blatt({ titel: "Auftrag bearbeiten" }); b.koerper.append(auftragFormular(x.id, ohneId(x), { holeAlle: () => Object.fromEntries(D.auf.map((a) => [a.id, ohneId(a)])), schreibe, fertig: b.schliesse, abbruch: b.schliesse })); };
  const aktionen = (x) => () => [{ t: "Öffnen", f: () => oeffneAuftrag(x.id) }, { t: "Bearbeiten", f: () => bearbeite(x) },
    x.s === "erledigt" ? { t: "Wieder öffnen", f: () => schreibe(x.id, { ...ohneId(x), s: "offen", te: Date.now() }, "Wieder geöffnet") } : { t: "Als erledigt markieren", f: () => schreibe(x.id, { ...ohneId(x), s: "erledigt", te: Date.now() }, "Als erledigt markiert") },
    { t: "Als neuen Auftrag kopieren", f: () => { wechsle("start"); setzeEingabe(x.x || "", x.an || "auto", x.p || ""); } },
    { t: "Text kopieren", f: () => navigator.clipboard && navigator.clipboard.writeText((x.x || "") + (x.e ? "\n\n" + x.e : "")).catch(() => {}) },
    { t: "Löschen", warn: true, f: () => ausblenden(x) }];
  const antwortFeld = (x, danach) => { const w = el("div", "", "antwort"), ant = el("input", "", "", { placeholder: "Antwort …", "aria-label": "Antwort" }), senden = knopf("Antworten", () => {}, "ak"); ant.value = entwurf[x.id] || ""; ant.oninput = () => { entwurf[x.id] = ant.value; };
    senden.onclick = () => { const v = ant.value.trim(); if (!v) return; senden.disabled = true; delete entwurf[x.id]; ant.blur(); fs.updateDoc(ref("auftraege"), new fs.FieldPath("eintraege", x.id, "x"), String(x.x || "").slice(0, 6000) + "\n\nRückfrage: " + String(x.e || "").slice(0, 600) + "\nAntwort von Fabian: " + v.slice(0, 1200), new fs.FieldPath("eintraege", x.id, "s"), "offen", new fs.FieldPath("eintraege", x.id, "e"), "").then(() => { if (danach) danach(); return sofort(); }).catch(() => { senden.disabled = false; }); };
    ant.onkeydown = (e) => { if (e.key === "Enter") senden.onclick(); };
    w.append(ant, senden); return w; };
  // Aufträge „für Claude“ holt niemand von selbst ab (ein Abholer würde laufend Nutzung kosten). Der Link öffnet Claude mit fertigem Text,
  // Fabian muss nur senden. In der Adresse steht nur fester Text und die Kennung, nie der Auftragstext.
  const wartetClaude = (x) => (x.s || "offen") === "offen" && x.an === "claude";
  const claudeStart = (id) => { const t = "Arbeite " + (id ? "den Auftrag " + id : "meine offenen Aufträge") + " aus der KI-Zentrale ab: auftraege_lesen (fuer: claude), mit auftrag_melden übernehmen und am Ende mit Ergebnis und Beleg erledigt melden.";
    return el("a", "In Claude starten", "claude-start", { href: "https://claude.ai/new?q=" + encodeURIComponent(t), target: "_blank", rel: "noopener" }); };
  const oeffneAuftrag = (id) => { const x = D.auf.find((a) => a.id === id); if (!x) return;
    const b = blatt({ titel: "Auftrag", mehr: () => aktionen(x)().filter((a) => a.t !== "Öffnen").map((a) => ({ ...a, f: () => { b.schliesse(); a.f(); } })) }), k = b.koerper;
    k.append(el("p", [STAND[x.s || "offen"], AN[x.an] || x.an || "Egal", x.p ? projektName(x.p) : "", x.rh ? "wiederholt" : "", zeit(x.t)].filter(Boolean).join(" · "), "leise"), el("p", x.x || "", "voll"));
    if (x.z) k.append(el("p", "Kurz: " + x.z, "kurz"));
    if (x.e) k.append(el("h5", x.wer || "Ergebnis"), el("p", x.e, "voll"));
    if (x.s === "erledigt" && !x.b) k.append(el("p", "ohne Beleg", "leise"));
    for (const t of [x.r, x.v && x.s === "offen" ? "Vorarbeit liegt bereit" : "", x.f ? "Versuche: " + x.f : "", (x.s || "offen") === "offen" && x.an === "codex" ? "Wartet: Sag in einem Chat mit Codex „Aufträge abarbeiten“." : ""]) if (t) k.append(el("p", t, "leise"));
    if (wartetClaude(x)) k.append(claudeStart(x.id), el("p", "Claude öffnet sich mit fertigem Text. Dort nur noch senden.", "leise"));
    if (x.s === "frage") k.append(antwortFeld(x, b.schliesse));
  };
  const auftragZeile = (x) => { const li = el("li", "", "eintrag st-" + (x.s || "offen")), t = el("button", "", "eintrag-text"); t.type = "button"; t.onclick = () => oeffneAuftrag(x.id);
    t.append(el("span", erste(x.z && x.s === "erledigt" ? x.z : x.x), "eintrag-titel"), el("span", [x.s === "frage" ? "Frage an dich" : x.s === "arbeit" ? "in Arbeit" : "", AN[x.an] || "", x.p ? projektName(x.p) : "", vor(x.te || x.t)].filter(Boolean).join(" · "), "eintrag-meta"));
    li.append(el("span", "", "stand-punkt", { "aria-hidden": "true" }), t, mehrKnopf("Auftrag", aktionen(x))); return halten(li, "Auftrag", aktionen(x)); };

  /* ---- Start: Rückfragen, neuer Auftrag, KIs, was gerade läuft ---- */
  const ein = el("textarea", "", "", { placeholder: "Was soll erledigt werden?", "aria-label": "Neuer Auftrag", rows: "3" });
  const wahl = { an: "auto", p: "", rh: "" };
  const wahlText = () => [AN[wahl.an], wahl.p ? projektName(wahl.p) : "", wahl.rh === "taeglich" ? "täglich" : wahl.rh === "woechentlich" ? "wöchentlich" : ""].filter(Boolean).join(" · ");
  const wahlKnopf = knopf("", () => {
    const b = blatt({ titel: "Optionen" });
    const sel = (label, key, opt) => { const s = el("select", "", "", { "aria-label": label }); for (const [w, n] of opt) s.append(new Option(n, w)); s.value = wahl[key]; s.onchange = () => { wahl[key] = s.value; wahlKnopf.textContent = wahlText(); }; const l = el("label", "", "ed-feld"); l.append(el("span", label, "leise"), s); b.koerper.append(l); };
    sel("Für welche KI", "an", [["auto", "Automatisch"], ["claude", "Claude"], ["codex", "Codex"], ["gemini", "Gemini"], ["egal", "Egal"]]);
    sel("Projekt", "p", [["", "Kein Projekt"], ...PROJEKTE.map((p) => [p.id, p.name])]);
    sel("Wiederholen", "rh", [["", "Einmalig"], ["taeglich", "Täglich"], ["woechentlich", "Wöchentlich"]]);
  }, "pille", { "aria-label": "Optionen: KI, Projekt, Wiederholung" });
  wahlKnopf.textContent = wahlText();
  const setzeEingabe = (text, an, p) => { ein.value = text; wahl.an = AN[an] ? an : "auto"; wahl.p = p || ""; wahl.rh = ""; wahlKnopf.textContent = wahlText(); ein.focus(); ein.setSelectionRange(text.length, text.length); };
  const vorlagen = knopf("+", (e) => { e.preventDefault(); menue({ titel: "Vorlagen", anker: vorlagen, aktionen: VORL.map(([n, tx, an, pj]) => ({ t: n, f: () => setzeEingabe(tx, an, pj) })) }); }, "rund", { "aria-label": "Vorlagen" });
  const meldung = el("p", "", "leise meldung", { role: "status" });
  const los = knopf("Senden", () => senden(), "ak");
  const senden = async () => { const x = ein.value.trim(); if (!x) { ein.focus(); return; } los.disabled = true; const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    try { await fs.setDoc(ref("auftraege"), { eintraege: { [id]: { x: x.slice(0, 8000), an: wahl.an, s: "offen", t: Date.now(), ...(wahl.p ? { p: wahl.p } : {}), ...(wahl.rh ? { rh: wahl.rh } : {}) } } }, { merge: true }); ein.value = ""; meldung.textContent = "Gesendet.";
      if (wahl.an !== "egal") sofort().then((j) => { if (j && j.meldung && /Fehler|Zugang/.test(j.meldung)) meldung.textContent = j.meldung; }); }
    catch (e) { meldung.textContent = "Nicht gespeichert: " + e.code; } los.disabled = false; };
  ein.onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) senden(); };
  const eingabe = el("div", "", "eingabe"), leiste = el("div", "", "eingabe-leiste"); leiste.append(vorlagen, wahlKnopf, los); eingabe.append(ein, leiste);
  const fragenBox = el("div", "", "b-fragen"), neuBox = el("div", "", "b-neu karte"), kiBox = el("div", "", "b-kis"), netzBox = el("div", "", "b-netz"), laeuftBox = el("div", "", "b-auf karte"), aktBox = el("div", "", "b-akt karte");
  neuBox.append(el("h2", "Neuer Auftrag"), eingabe, meldung); sekt.start.append(fragenBox, neuBox, kiBox, netzBox, laeuftBox, aktBox);
  const kiStand = (w) => { const mein = D.log.find((e) => e.wer === w), u = D.nutzung[w]; return { t: mein ? mein.t : 0, p: u && typeof u.p === "number" ? Math.round(u.p) : null }; };
  const kiBlatt = (w, n) => { const b = blatt({ titel: n }), s = kiStand(w), woche = Date.now() - WOCHE;
    b.koerper.append(el("p", "Zuletzt: " + (s.t ? vor(s.t) : "nie gesehen")), ...(s.p != null ? [el("p", "Gemeldete Nutzung: " + s.p + " %")] : []));
    const frei = D.auf.filter((x) => x.s === "erledigt" && (x.te || x.t || 0) > woche && /^(Gemini|Server)$/.test(x.wer || "")).length, wartet = D.auf.filter((x) => (x.s || "offen") === "offen" && x.an === w).length;
    b.koerper.append(el("p", "Offene Aufträge für " + n + ": " + wartet, "leise"), el("p", "Diese Woche kostenlos erledigt: " + frei + " Aufträge, " + D.log.filter((e) => e.t > woche && e.m).length + " Aufrufe an kostenlose Modelle", "leise")); };
  ansichten.start = () => {
    fragenBox.replaceChildren(...D.auf.filter((x) => x.s === "frage").map((x) => { const k = el("div", "", "frage-karte"); k.append(el("h2", "Frage an dich"), el("p", String(x.e || x.x || "").slice(0, 300)), antwortFeld(x)); return halten(k, "Auftrag", aktionen(x)); }));
    { const w = D.auf.filter(wartetClaude); if (w.length) { const k = el("div", "", "karte wartet-karte"); k.append(el("h2", "Wartet auf Claude"), el("p", w.length === 1 ? erste(w[0].x) : w.length + " Aufträge"), claudeStart(w.length === 1 ? w[0].id : "")); fragenBox.append(k); } }
    kiBox.replaceChildren(...KIS.map(([w, n]) => { const s = kiStand(w), alt = s.t ? Date.now() - s.t : 1e12, b = knopf("", () => kiBlatt(w, n), "ki", { "aria-label": n + ", zuletzt " + (s.t ? vor(s.t) : "nie") + (s.p != null ? ", " + s.p + " % genutzt" : "") }), bk = el("span", "", "ki-balken"), f = el("span"); f.style.width = (s.p || 0) + "%"; bk.append(f);
      b.append(el("span", "", "punkt ki-" + w), el("b", n), bk, el("span", s.p != null ? s.p + " %" : "", "ki-zahl"), el("span", alt < 6e5 ? "arbeitet" : alt < 864e5 ? "bereit" : "ruht", "ki-stand" + (alt < 6e5 ? " an" : ""))); return b; }));
    const rang = { frage: 0, arbeit: 1, offen: 2, erledigt: 3 }, l = D.auf.filter((x) => x.s !== "frage").sort((a, b) => (rang[a.s || "offen"] - rang[b.s || "offen"]) || ((b.te || b.t || 0) - (a.te || a.t || 0))), ul = el("ul", "", "liste"); ul.append(...l.slice(0, 3).map(auftragZeile));
    laeuftBox.replaceChildren(el("h2", "Aufträge"), l.length ? ul : el("p", "Nichts offen.", "leise"), knopf("Alle ansehen", () => wechsle("auf"), "breit"));
    // Aktivität: heutige Aufrufe, Fehler und eine kleine Kurve der letzten 24 Stunden
    const t0 = new Date().setHours(0, 0, 0, 0), heute = D.log.filter((e) => e.t >= t0), fehlerN = heute.filter((e) => e.ok === false).length, jetzt = Date.now(), eimer = Array(12).fill(0);
    for (const e of D.log) { const i = 11 - Math.floor((jetzt - e.t) / 72e5); if (i >= 0 && i < 12) eimer[i]++; }
    const max = Math.max(1, ...eimer), pkt = eimer.map((n, i) => (i * 100 / 11).toFixed(1) + "," + (36 - n / max * 32).toFixed(1)).join(" "), NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), linie = document.createElementNS(NS, "polyline");
    svg.setAttribute("viewBox", "0 0 100 40"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true"); linie.setAttribute("points", pkt); svg.append(linie);
    const zahlen = el("div", "", "akt-zahlen"), eins = el("p"), zwei = el("p", "", fehlerN || (D.tage[tagKennung(t0)] || {}).f ? "schlecht" : ""); const alt = D.tage[tagKennung(t0)] || {}; eins.append(el("b", String(heute.length + (alt.n || 0))), el("span", "Aufrufe")); zwei.append(el("b", String(fehlerN + (alt.f || 0))), el("span", "Fehler")); zahlen.append(eins, zwei);
    aktBox.replaceChildren(el("h2", "Aktivität heute"), zahlen, svg, knopf("Protokoll ansehen", () => wechsle("hintergrund"), "breit"));
  };

  /* ---- Aufträge ---- */
  const BF = { q: "", an: "", fertig: false };
  const passt = (x) => (!BF.an || (x.an || "egal") === BF.an) && (!BF.q || (String(x.x || "") + " " + String(x.e || "") + " " + (x.p || "")).toLowerCase().includes(BF.q));
  const sq = el("input", "", "", { placeholder: "Aufträge suchen", type: "search", "aria-label": "Aufträge suchen" }), reiterAuf = el("div", "", "segment"), filterKnopf = knopf("Alle KIs", () => menue({ titel: "Nach KI filtern", anker: filterKnopf, aktionen: [["", "Alle KIs"], ["claude", "Claude"], ["codex", "Codex"], ["gemini", "Gemini"], ["auto", "Automatisch"]].map(([w, n]) => ({ t: n, f: () => { BF.an = w; filterKnopf.textContent = n; bau("auf"); } })) }), "pille"), aufListe = el("div");
  sq.oninput = () => { BF.q = sq.value.trim().toLowerCase(); bau("auf"); };
  { const z = el("div", "", "suchzeile"); z.append(sq, filterKnopf); sekt.auf.append(reiterAuf, z, aufListe, knopf("+", () => { wechsle("start"); ein.focus(); }, "schwebe", { "aria-label": "Neuer Auftrag" })); }
  ansichten.auf = () => {
    if (BF.q !== sq.value.trim().toLowerCase()) sq.value = BF.q;
    reiterAuf.replaceChildren(...[["Offen", false], ["Erledigt", true]].map(([n, f]) => knopf(n, () => { BF.fertig = f; bau("auf"); }, f === BF.fertig ? "an" : "", { "aria-pressed": String(f === BF.fertig) })));
    const rang = { frage: 0, arbeit: 1, offen: 2 }, l = D.auf.filter((x) => (x.s === "erledigt") === BF.fertig && passt(x)).sort((a, b) => (BF.fertig ? (b.te || b.t || 0) - (a.te || a.t || 0) : (rang[a.s || "offen"] - rang[b.s || "offen"]) || (b.t || 0) - (a.t || 0))).slice(0, 40);
    const ul = el("ul", "", "liste"); ul.append(...l.map(auftragZeile));
    aufListe.replaceChildren(l.length ? ul : el("p", BF.q || BF.an ? "Nichts gefunden." : BF.fertig ? "Noch nichts erledigt." : "Nichts offen.", "leer"));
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
  // Das Netz liegt am PC und Tablet auf dem Start, am Handy im Reiter „Gedächtnis“
  const netzOrt = () => { if (handy.matches) sekt.netz.insertBefore(netzBox, gedBox); else sekt.start.insertBefore(netzBox, laeuftBox); window.dispatchEvent(new Event("resize")); };
  netzOrt(); handy.addEventListener("change", netzOrt);
  const zumNetz = () => { if (handy.matches) zeigeGed("netz"); else wechsle("start"); };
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
  const passend = () => { const q = F.q.trim().toLowerCase(); return D.log.filter((e) => (!F.wer || e.wer === F.wer) && (!F.p || e.p === F.p) && (!q || [e.w, e.wer, e.p, e.q, e.ok === false ? "fehler" : ""].join(" ").toLowerCase().includes(q))); };
  const aufrufBlatt = (e) => { const b = blatt({ titel: e.w }); b.koerper.append(el("p", [kiName(e.wer), e.p ? projektName(e.p) : "", zeit(e.t)].filter(Boolean).join(" · "), "leise"), ...(e.q ? [el("p", e.q, "voll")] : []), ...(e.f ? [el("p", e.f, "warn")] : []), el("p", (e.ok === false ? "Fehlgeschlagen" : "Geklappt") + (e.ms != null ? " · " + e.ms + " ms" : "") + (e.n != null ? " · " + e.n + " Zeichen" : "") + (e.m ? " · " + e.m : ""), e.ok === false ? "warn" : "leise")); };
  const zeile = (e) => { const li = el("li", "", e.ok === false ? "fehler" : ""), b = knopf("", () => aufrufBlatt(e), "eintrag-text"); b.append(el("span", e.w + (e.ok === false ? " · Fehler" : ""), "eintrag-titel"), el("span", [kiName(e.wer), e.p ? projektName(e.p) : "", vor(e.t)].filter(Boolean).join(" · "), "eintrag-meta")); li.append(b); return li; };
  const fuelle = () => { const l = passend(), ul = el("ul", "", "liste feed"); ul.append(...l.slice(0, 80).map(zeile)); feed.replaceChildren(l.length ? ul : el("p", D.log.length ? "Nichts aufgezeichnet." : "Noch keine Aufrufe aufgezeichnet.", "leer")); };
  su.oninput = () => { F.q = su.value; fuelle(); };
  const protokollFilter = knopf("Filter", () => menue({ titel: "Filtern", anker: protokollFilter, aktionen: [{ t: "Alles zeigen", f: () => { F.wer = F.p = ""; filterText(); fuelle(); } }, ...[...KIS, ["ki", "Unbekannt"]].map(([w, n]) => ({ t: "Nur " + n, f: () => { F.wer = w; filterText(); fuelle(); } })), ...PROJEKTE.map((p) => ({ t: "Nur " + p.name, f: () => { F.p = p.id; filterText(); fuelle(); } }))] }), "pille");
  const filterText = () => { protokollFilter.textContent = [F.wer ? (KIS.find((k) => k[0] === F.wer) || [0, F.wer])[1] : "", F.p ? projektName(F.p) : ""].filter(Boolean).join(" · ") || "Filter"; };
  { const z = el("div", "", "suchzeile"); z.append(su, protokollFilter); sekt.hintergrund.append(z, feed); }
  ansichten.hintergrund = () => fuelle();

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
          if (!j.ok) bad++; erg.append(el("p", (j.ok ? "✓ " : "✗ ") + w + (j.ms != null ? " · " + j.ms + " ms" : "") + (j.n != null ? " · " + j.n + " Zeichen" : "") + (j.ok ? "" : " · " + (j.meldung || "")))); }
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
    for (const x of D.auf) if (q && hat((x.x || "") + " " + (x.e || "") + " " + (x.z || "") + " " + (x.p || ""))) l.push({ art: "Auftrag · " + (STAND[x.s || "offen"] || x.s), t: String(x.x || "").slice(0, 90), tu: () => { BF.q = q; BF.fertig = x.s === "erledigt"; wechsle("auf"); oeffneAuftrag(x.id); } });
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
    if (e.key === "n") { e.preventDefault(); wechsle("start"); ein.focus(); } else if (e.key === "/") { e.preventDefault(); wechsle("auf"); sq.focus(); } else if (e.key === "s") { e.preventDefault(); zumNetz(); const g = netzBox.querySelector("input[type=search]"); if (g) g.focus(); } else if (/^[1-4]$/.test(e.key)) wechsle(ANSICHTEN[+e.key - 1][0]); };
  document.addEventListener("keydown", taste);
  /* ---- Daten live ---- */
  const fehler = (e) => { inhalt.prepend(el("p", "Nicht lesbar: " + e.code, "warn")); };
  const abos = [
    fs.onSnapshot(ref("protokoll"), (d) => { const m = (d.exists() && d.data().e) || {}, ids = Object.keys(m).sort((a, b) => (m[b].t || 0) - (m[a].t || 0));
      D.log = ids.map((i) => ({ id: i, ...m[i] })); D.tage = (d.exists() && d.data().t) || {}; neu(); }, fehler),
    fs.onSnapshot(ref("auftraege"), (d) => { const m = (d.exists() && d.data().eintraege) || {}; D.auf = Object.entries(m).filter(([, x]) => x && !x.weg).map(([id, x]) => ({ id, ...x })).sort((a, b) => (b.t || 0) - (a.t || 0)); neu(); }, fehler),
    fs.onSnapshot(ref("nutzung"), (d) => { D.nutzung = (d.exists() && d.data().ki) || {}; neu(); }, () => {}),
    fs.onSnapshot(ref("ki-gedaechtnis"), (d) => { D.netz = d.exists() ? d.data() : { knoten: {} }; neu(); }, () => {})];
  // Ab 22.12.2026: /konsole?auftrag=Text füllt das Feld vor (iPhone-Kurzbefehl, Teilen-Menü). Gesendet wird erst mit dem Knopf, nie von selbst.
  const von = new URLSearchParams(location.search), geteilt = [von.get("titel"), von.get("auftrag"), von.get("link")].filter(Boolean).join("\n");
  const endeVerlauf = verlaufStart({ tiefe: () => (aktiv === "start" ? 0 : 1), start: () => wechsle("start") });
  let ort = null; try { ort = JSON.parse(sessionStorage.getItem("konsole-ort")); } catch (e) { /* egal */ }
  Object.assign(rolle, ort && ort.rolle);
  wechsle(!geteilt && ort && sekt[ort.sicht] ? ort.sicht : "start");
  // Nach einem Neuladen kommen die Listen erst mit den Daten: dann noch einmal an die Stelle, außer es wurde schon gescrollt
  const ziel = rolle[aktiv] || 0; if (ziel) { let n = 0; const nach = () => { if (window.scrollY > 0 && Math.abs(window.scrollY - ziel) > 2) return; window.scrollTo(0, ziel); if (Math.abs(window.scrollY - ziel) > 2 && ++n < 20) setTimeout(nach, 150); }; setTimeout(nach, 150); }
  window.addEventListener("pagehide", merkeOrt);
  if (etfWerte) oeffneKurs(etfWerte);
  if (geteilt) { ein.value = geteilt.slice(0, 8000); history.replaceState(null, "", location.pathname); setTimeout(() => ein.focus(), 300); }
  let weg = false; setTimeout(() => import("/konsole-netz.js").then((m) => { if (!weg) netzAb = m.zeigeNetz(netzBox, { fs, db, uid }); }).catch((e) => netzBox.append(el("p", "Netz nicht geladen: " + e.message, "leise"))), 0); netzWeg = () => { weg = true; };
  return () => { document.removeEventListener("keydown", taste); document.removeEventListener("keydown", strgK); alleZu(); schliesseSeite(); schliesseSchnell(); clearTimeout(neuZeit); clearInterval(uhrId); window.removeEventListener("pagehide", merkeOrt); endeVerlauf(); handy.removeEventListener("change", netzOrt); abos.forEach((a) => a()); if (netzWeg) netzWeg(); if (netzAb) netzAb(); if (gedAb) gedAb(); };
}
