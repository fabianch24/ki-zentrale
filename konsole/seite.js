/* Konsole der KI-Zentrale (neu ab 11.12.2026): ein Ort für alle vier Projekte. Reiter: Überblick, Gedächtnis, Aufträge, Hintergrund.
   Daten (alle unter nutzer/<uid>/daten/, nur Fabians Konto): protokoll (jeder Werkzeug-Aufruf, schreibt der Server), auftraege, nutzung, ki-gedaechtnis.
   Quelle konsole/seite.js, bauen.py kopiert nach website/konsole-seite.js. Keine fremde Bibliothek außer dem Firebase-SDK der Seite. */
import { zeigeAuftraege, zeigeGedaechtnis, merke, netzUnterschied, netzZurueck } from "/konsole-edit.js";
import { zeigeDoku } from "/konsole-doku.js";
const el = (tag, txt, cls, attr) => { const e = document.createElement(tag); if (txt != null && txt !== "") e.textContent = txt; if (cls) e.className = cls; if (attr) for (const k in attr) e.setAttribute(k, attr[k]); return e; };
const PROJEKTE = [{ id: "klausurtrainer", name: "Klausurtrainer" }, { id: "kraftbuch", name: "Kraftbuch" }, { id: "ki-zentrale", name: "KI-Zentrale" }, { id: "studium", name: "Studium" }];
const KIS = [["claude", "Claude"], ["codex", "ChatGPT/Codex"], ["gemini", "Gemini"]];
const STAND = { offen: "offen", arbeit: "in Arbeit", frage: "Rückfrage", erledigt: "erledigt" };
const WOCHE = 7 * 864e5;
const zeit = (t) => new Date(t || 0).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const vor = (t) => { const m = Math.round((Date.now() - t) / 60000); return !t ? "nie" : m < 1 ? "gerade eben" : m < 60 ? "vor " + m + " Min." : m < 1440 ? "vor " + Math.round(m / 60) + " Std." : "vor " + Math.round(m / 1440) + " Tagen"; };

export function starte(box, { fs, db, uid, email, idToken }) {
  if (location.hash) history.replaceState(null, "", location.pathname + location.search); // Adresse ohne #-Anhang (Fabian, 15.12.)
  const ref = (n) => fs.doc(db, "nutzer", uid, "daten", n), D = { log: [], auf: [], nutzung: {}, netz: { knoten: {} } }, ansichten = {};
  let netzAb = null, netzWeg = null, brettBox = null, infosAb = null;
  const wf = el("div", "", "wf neo"), bar = el("div", "", "wf-bar"), inhalt0 = el("div", "", "wf-main"); let inhalt = inhalt0;
  wf.append(bar, inhalt0); box.replaceChildren(wf);
  const sekt = {}, mk = (id, cls) => (sekt[id] = el("div", "", "sek s-" + id + (cls ? " " + cls : "")));
  const uhr = el("span", "", "rechts uhr"), tick = () => { uhr.textContent = new Date().toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }); }; tick(); const uhrId = setInterval(tick, 1000);
  // Eigene Seiten eingebettet (ab 14.12.2026, Fabian): Knöpfe in der Kopfzeile öffnen die Seite als Fenster über der Konsole (Frame wird erst dann geladen und beim Schließen entfernt); Claude/ChatGPT/Gemini lassen sich nicht einbetten, ihre Knöpfe öffnen einen neuen Tab.
  const SEITEN = [["Klausurtrainer", "https://prufungstrainer.netlify.app"], ["Kraftbuch", "https://fabians-kraftbuch.netlify.app"], ["Moodle", "https://moodle.studiumdigitale.uni-frankfurt.de/moodle/my/courses.php"], ["OLAT", "https://olat-ce.server.uni-frankfurt.de/olat/"]], START = [["Claude", "https://claude.ai"], ["ChatGPT", "https://chatgpt.com"], ["Gemini", "https://gemini.google.com"]];
  // Claude/ChatGPT/Gemini lassen sich nicht einbetten: eigenes schmales Fenster rechts neben der Konsole, wird für alle drei wiederverwendet
  let pop = null;
  const popup = (name, url) => {
    if (pop && !pop.closed) { try { pop.location.href = url; pop.focus(); return; } catch (e) { /* neu öffnen */ } }
    const sc = window.screen, w = Math.min(560, Math.round(sc.availWidth * 0.32)), h = sc.availHeight, l = (sc.availLeft || 0) + sc.availWidth - w, t = sc.availTop || 0;
    pop = window.open(url, "ki-zentrale-popup", "popup=yes,width=" + w + ",height=" + h + ",left=" + l + ",top=" + t + ",resizable=yes,scrollbars=yes");
    if (pop) { try { pop.opener = null; } catch (e) { /* egal */ } } else window.open(url, "_blank");
  };
  let fenster = null, offen = "";
  const schliesse = () => { if (fenster) fenster.remove(); fenster = null; offen = ""; kopfZeile(); };
  const oeffne = (name, url) => {
    if (offen === name) { schliesse(); return; }
    if (fenster) fenster.remove(); offen = name;
    const fr = el("iframe", "", "", { src: url, title: name, allow: "clipboard-write; fullscreen; microphone", referrerpolicy: "strict-origin-when-cross-origin", sandbox: "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals" });
    const kopf = el("div", "", "einbett-kopf"), x = el("button", "Schließen", "ghost"); x.type = "button"; x.onclick = schliesse;
    kopf.append(el("b", name), el("a", "In neuem Tab öffnen", "", { href: url, target: "_blank", rel: "noopener" }), ...(/uni-frankfurt/.test(url) ? [el("span", "Bleibt es leer, blockiert die Uni das Einbetten: dann „In neuem Tab öffnen“.", "leise")] : []), x);
    fenster = el("div", "", "einbett"); fenster.append(kopf, fr); wf.append(fenster); kopfZeile();
  };
  const statistik = () => {
    if (offen === "Statistik") { schliesse(); return; }
    if (fenster) fenster.remove(); offen = "Statistik";
    const kopf = el("div", "", "einbett-kopf"), x = el("button", "Schließen", "ghost"); x.type = "button"; x.onclick = schliesse;
    kopf.append(el("b", "Statistik"), el("span", "Grundlage: die letzten " + D.log.length + " Protokolleinträge", "leise"), x);
    const f = el("div", "", "statistik"), tage = [], t0 = new Date(); t0.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i--) { const a = t0.getTime() - i * 864e5; tage.push({ a, frei: 0, claude: 0, sonst: 0 }); }
    let frei = 0, gesamt = 0, zeichen = 0;
    for (const e of D.log) { const d = tage.find((t) => e.t >= t.a && e.t < t.a + 864e5); if (!d) continue; gesamt++; if (e.m) { d.frei++; frei++; } else if (e.wer === "claude") d.claude++; else d.sonst++; if (e.m && typeof e.n === "number") zeichen += e.n; }
    const max = Math.max(1, ...tage.map((t) => t.frei + t.claude + t.sonst));
    const bal = el("div", "", "st-bal");
    for (const t of tage) { const sp = el("div", "", "st-spalte", { title: new Date(t.a).toLocaleDateString("de-DE") + ": " + (t.frei + t.claude + t.sonst) + " Aufrufe" }); const teil = (n, k) => { const b = el("div", "", "st-teil " + k); b.style.height = (n / max * 100) + "%"; return b; }; sp.append(teil(t.sonst, "sonst"), teil(t.claude, "claude"), teil(t.frei, "frei"), el("span", new Date(t.a).toLocaleDateString("de-DE", { weekday: "short" }) + " " + (t.frei + t.claude + t.sonst), "st-tag")); bal.append(sp); }
    const gespart = Math.round(zeichen / 3.5 * 2);
    f.append(el("p", "Werkzeugaufrufe je Tag (7 Tage): grün = kostenloses Modell, blau = Claude, grau = übrige.", "leise"), bal,
      el("p", "Diese Woche: " + gesamt + " Aufrufe, davon " + frei + " an kostenlose Modelle (" + (gesamt ? Math.round(frei / gesamt * 100) : 0) + " %)."),
      el("p", "Grob geschätzt gespart: etwa " + gespart.toLocaleString("de-DE") + " Tokens (Antwortlänge der kostenlosen Modelle ÷ 3,5, mal 2 für das Lesen, das Claude sonst selbst hätte). Das ist eine Faustformel, keine Messung.", "leise"));
    fenster = el("div", "", "einbett"); fenster.append(kopf, f); wf.append(fenster); kopfZeile();
  };
  // Vollbild-Bereiche unter der Kopfzeile: Dokumente und Aufträge bearbeiten (immer nur einer offen)
  let doku = null;
  const ueber = (id) => { const an = !wf.classList.contains(id + "-an"); wf.classList.remove("doku-an", "infos-an"); if (an) wf.classList.add(id + "-an"); if (fenster) schliesse(); kopfZeile(); sekt[id].style.top = bar.offsetTop + bar.offsetHeight + "px"; /* am iPhone ist die Kopfzeile mehrzeilig: nicht verdecken */
    if (an && id === "doku" && !doku) doku = zeigeDoku(sekt.doku, { idToken }); };
  const kopfZeile = () => { const kn = (n, f, an) => { const b = el("button", n, "bar-knopf" + (an ? " an" : "")); b.type = "button"; b.onclick = f; return b; };
    bar.replaceChildren(el("b", "KI-Zentrale"), ...SEITEN.map(([n, u]) => /uni-frankfurt/.test(u) ? kn(n + " ↗", () => window.open(u, "_blank", "noopener"), false) : kn(n, () => oeffne(n, u), offen === n)), ...START.map(([n, u]) => kn(n + " ↗", () => popup(n, u))), kn("Statistik", statistik, offen === "Statistik"), kn("Dokumente", () => ueber("doku"), wf.classList.contains("doku-an")), kn("Aufträge bearbeiten", () => ueber("infos"), wf.classList.contains("infos-an")),
      el("span", KIS.filter(([w]) => D.nutzung[w] && typeof D.nutzung[w].p === "number").map(([w, n]) => n.split("/")[0] + " " + Math.round(D.nutzung[w].p) + " %").join(" · "), ""), el("span", email || "", "rechts"), uhr); };
  const bau = (id) => { const c = sekt[id]; if (!c) return; c.replaceChildren(); inhalt = c; try { ansichten[id](); } finally { inhalt = inhalt0; } };
  let neuZeit = 0; // Datenänderungen bündeln: höchstens alle 400 ms neu zeichnen
  // Während jemand in einem Bereich tippt, wird er nicht neu gezeichnet (jeder Werkzeugaufruf der KIs löst sonst ein Neuzeichnen aus und das Feld ist weg)
  const tippt = (box) => { const a = document.activeElement; return !!(a && box && box.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "checkbox"); };
  const entwurf = {}; // angefangene Antworten auf Rückfragen
  const neuJetzt = () => { neuZeit = 0; kopfZeile(); bau("ki"); let spaeter = false;
    if (brettBox && brettBox.isConnected) { if (tippt(brettBox)) spaeter = true; else brettBox.replaceChildren(brett()); }
    if (tippt(sekt.hintergrund)) spaeter = true; else bau("hintergrund");
    if (spaeter) neuZeit = setTimeout(neuJetzt, 1500); };
  const neu = () => { if (!neuZeit) neuZeit = setTimeout(neuJetzt, 400); };

  /* ---- Überblick ---- */
  /* ---- Aufträge (wieder da ab 16.12.2026): schreiben, automatisch abholen lassen, Stand sehen ---- */
  const SP = [["offen", "Offen"], ["arbeit", "In Arbeit"], ["frage", "Frage an dich"], ["erledigt", "Erledigt"]];
  const feld = {};
  const taste = (e) => { const t = e.target, tippt = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    if (e.key === "Escape" && tippt) { t.blur(); return; } if (tippt || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "n" && feld.neu) { e.preventDefault(); feld.neu.focus(); } else if (e.key === "/" && feld.suche) { e.preventDefault(); feld.suche.focus(); } else if (e.key === "s") { const g = document.querySelector('input[placeholder^="Im Gedächtnis"]'); if (g) { e.preventDefault(); g.focus(); } } };
  document.addEventListener("keydown", taste);
  /* ---- Schnellsuche Strg+K (Idee aus Tide Commander, 18.12.2026): ein Feld über Aufträge, Gedächtnisknoten und Bereiche; Pfeile + Enter, Esc schließt ---- */
  let schnell = null;
  const schliesseSchnell = () => { if (schnell) schnell.remove(); schnell = null; };
  const schnellTreffer = (q) => {
    q = q.trim().toLowerCase(); const l = [];
    const hat = (t) => !q || String(t || "").toLowerCase().includes(q);
    for (const [id, n] of [["ki", "KIs"], ["auf", "Aufträge"], ["hintergrund", "Hintergrund"], ["netz", "Gedächtnisnetz"]]) if (sekt[id] && hat(n)) l.push({ art: "Bereich", t: n, tu: () => sekt[id].scrollIntoView({ block: "start" }) });
    for (const x of D.auf) if (q && hat((x.x || "") + " " + (x.e || "") + " " + (x.z || "") + " " + (x.p || ""))) l.push({ art: "Auftrag · " + (STAND[x.s || "offen"] || x.s), t: String(x.x || "").slice(0, 90), tu: () => { if (feld.suche) { feld.suche.value = q; BF.q = q; feld.suche.dispatchEvent(new Event("input")); feld.suche.scrollIntoView({ block: "center" }); } } });
    for (const [id, k] of Object.entries((D.netz && D.netz.knoten) || {})) if (q && k && hat((k.n || "") + " " + (k.p || "") + " " + (k.typ || ""))) l.push({ art: "Gedächtnis · " + (k.typ || "Knoten"), t: String(k.n || id).slice(0, 90), tu: () => { const g = document.querySelector('input[placeholder^="Im Gedächtnis"]'); if (g) { g.value = k.n || id; g.dispatchEvent(new Event("input")); g.scrollIntoView({ block: "center" }); } } });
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
  const BF = { q: "", an: "" };
  const passt = (x) => (!BF.an || (x.an || "egal") === BF.an) && (!BF.q || (String(x.x || "") + " " + String(x.e || "") + " " + (x.p || "")).toLowerCase().includes(BF.q));
  function brett() {
    const k = el("div", "", "cols");
    for (const [st, n] of SP) { const sp = el("div", "", "col"); sp.append(el("h5", n)); const l = D.auf.filter((x) => (x.s || "offen") === st && passt(x)).slice(0, st === "erledigt" && !BF.q ? 6 : 20);
      for (const x of l) { const c = el("div", "", "card"), w = el("button", "×", "x"); w.title = "Ausblenden"; w.setAttribute("aria-label", "Auftrag ausblenden"); w.onclick = async () => { const pfad = () => new fs.FieldPath("eintraege", x.id, "weg"); await fs.updateDoc(ref("auftraege"), pfad(), true); merke("Auftrag ausgeblendet", () => fs.updateDoc(ref("auftraege"), pfad(), false)); }; c.append(w);
        c.append(document.createTextNode((x.x || "").slice(0, 300)), el("span", " " + (x.an || "egal") + (x.p ? " · " + x.p : "") + (x.rh ? " · wiederholt" : ""), "leise mono"));
        if (x.z && st === "erledigt") c.append(el("p", "Kurz: " + x.z, "kurz"));
        if (x.e) c.append(el("p", (x.wer ? x.wer + ": " : "") + x.e.slice(0, st === "erledigt" ? 700 : 300), "leise")); if (st === "erledigt" && !x.b) c.append(el("p", "ohne Beleg", "leise")); if (x.r) c.append(el("p", x.r, "leise"));
        if (st === "frage") { const ant = el("input", "", "", { placeholder: "Antwort …" }), senden = el("button", "Antworten", "bar-knopf"); senden.type = "button"; ant.value = entwurf[x.id] || ""; ant.oninput = () => { entwurf[x.id] = ant.value; };
          senden.onclick = () => { const v = ant.value.trim(); if (!v) return; senden.disabled = true; delete entwurf[x.id]; ant.blur(); fs.updateDoc(ref("auftraege"), new fs.FieldPath("eintraege", x.id, "x"), String(x.x || "").slice(0, 6000) + "\n\nRückfrage: " + String(x.e || "").slice(0, 600) + "\nAntwort von Fabian: " + v.slice(0, 1200), new fs.FieldPath("eintraege", x.id, "s"), "offen", new fs.FieldPath("eintraege", x.id, "e"), "").then(() => idToken()).then((k) => fetch("/api/sofort", { method: "POST", headers: { authorization: "Bearer " + k } })).catch(() => {}); };
          c.append(ant, senden); } if (x.v && st === "offen") c.append(el("p", "Vorarbeit liegt bereit", "leise")); if (x.f) c.append(el("p", "Versuche: " + x.f + (x.s === "offen" && x.e ? " · letzter Fehler: " + String(x.e).slice(0, 160) : ""), "leise")); sp.append(c); }
      if (!l.length) sp.append(el("span", "–", "leise")); k.append(sp); }
    return k;
  }
  ansichten.auf = () => {
    const t = el("textarea"); t.placeholder = "Was soll erledigt werden? Wird automatisch abgeholt.";
    const an = el("select"), pr = el("select"), rh = el("select"); for (const [w, n] of [["", "Einmalig"], ["taeglich", "Täglich"], ["woechentlich", "Wöchentlich"]]) rh.append(new Option(n, w));
    for (const [w, n] of [["auto", "Für: Auto"], ["claude", "Für: Claude"], ["codex", "Für: Codex"], ["gemini", "Für: Gemini"], ["egal", "Für: egal"]]) an.append(new Option(n, w));
    pr.append(new Option("Projekt", "")); for (const p of PROJEKTE) pr.append(new Option("Projekt: " + p.name, p.id));
    const los = el("button", "Auftrag senden", "ak"), z = el("div", "", "zeile"); z.append(an, pr, rh, los); const fehlerZ = el("p", "", "leise");
    const senden = async () => { const x = t.value.trim(); if (!x) return; los.disabled = true; const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      try { await fs.setDoc(ref("auftraege"), { eintraege: { [id]: { x: x.slice(0, 8000), an: an.value, s: "offen", t: Date.now(), ...(pr.value ? { p: pr.value } : {}), ...(rh.value ? { rh: rh.value } : {}) } } }, { merge: true }); t.value = ""; fehlerZ.textContent = "Gesendet. Kostenlose Aufträge werden sofort bearbeitet, die anderen holt die KI beim nächsten Start ab.";
        if (an.value === "auto" || an.value === "gemini" || an.value === "claude" || an.value === "codex") idToken().then((k) => fetch("/api/sofort", { method: "POST", headers: { authorization: "Bearer " + k } })).then((r) => r.json()).then((j) => { if (j && j.meldung && /Fehler|Zugang/.test(j.meldung)) fehlerZ.textContent = j.meldung; }).catch(() => {}); }
      catch (e) { fehlerZ.textContent = "Nicht gespeichert: " + e.code; } los.disabled = false; };
    los.onclick = senden; t.onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) senden(); };
    const sq = el("input", "", "", { placeholder: matchMedia("(pointer: coarse)").matches ? "Aufträge suchen" : "Suchen ( / ) · neu ( n ) · Gedächtnis ( s )", type: "search" }), fa = el("select"); for (const [w, n] of [["", "alle KIs"], ["claude", "Claude"], ["codex", "Codex"], ["gemini", "Gemini"], ["auto", "automatisch"], ["egal", "egal"]]) fa.append(new Option(n, w));
    const filt = () => { BF.q = sq.value.trim().toLowerCase(); BF.an = fa.value; if (brettBox && brettBox.isConnected) brettBox.replaceChildren(brett()); }; sq.oninput = filt; fa.onchange = filt; feld.neu = t; feld.suche = sq;
    const fz2 = el("div", "", "zeile"); fz2.append(sq, fa);
    // Ab 22.12.2026: /konsole?auftrag=Text füllt das Feld vor (iPhone-Kurzbefehl, Teilen-Menü). Gesendet wird erst mit dem Knopf, nie von selbst.
    const von = new URLSearchParams(location.search), geteilt = [von.get("titel"), von.get("auftrag"), von.get("link")].filter(Boolean).join("\n");
    if (geteilt) { t.value = geteilt.slice(0, 8000); history.replaceState(null, "", location.pathname); setTimeout(() => { t.scrollIntoView({ block: "center" }); t.focus(); }, 300); }
    t.setAttribute("aria-label", "Neuer Auftrag"); an.setAttribute("aria-label", "Für welche KI"); pr.setAttribute("aria-label", "Projekt"); rh.setAttribute("aria-label", "Wiederholung"); sq.setAttribute("aria-label", "Aufträge suchen"); fa.setAttribute("aria-label", "Nach KI filtern");
    const VORL = [["Wochenplan", "Wochenplan für die nächsten 7 Tage", "gemini", ""], ["Lernzettel aus Video", "Lernzettel aus diesem Video: https://", "claude", "studium"], ["Abgabe prüfen", "Prüfe meine Abgabe gegen Aufgabenblatt und Abgabe-Hinweise (Fach und Aufgabe: ): fehlt etwas, stimmt die Form?", "claude", "studium"], ["Mails zusammenfassen", "Fasse meine neuen Uni-Mails der letzten 3 Tage zusammen und nenne Fristen.", "gemini", "studium"], ["Frist vorbereiten", "Bereite diese Frist vor (Checkliste und passende Unterlagen): ", "gemini", "studium"], ["Code ändern", "Ändere im Repo (klausurtrainer, kraftbuch oder ki-zentrale): ", "claude", ""]];
    const vz = el("div", "", "zeile"); vz.setAttribute("role", "group"); vz.setAttribute("aria-label", "Vorlagen");
    for (const [n, tx, w, pj] of VORL) { const b = el("button", n, "bar-knopf"); b.type = "button"; b.onclick = () => { t.value = tx; an.value = w; pr.value = pj; t.focus(); t.setSelectionRange(tx.length, tx.length); }; vz.append(b); }
    const p = el("div", "", "panel"); brettBox = el("div"); brettBox.append(brett()); p.append(el("h4", "Aufträge"), vz, t, z, fehlerZ, fz2, brettBox); inhalt.append(p);
  };

  ansichten.ki = () => {
    const jetzt = Date.now();
    const kis = el("div", "", "panel"); kis.append(el("h4", "KIs"));
    const wartet = D.auf.filter((x) => x.s === "frage").length;
    if (wartet) { const w = el("button", wartet === 1 ? "1 Rückfrage wartet auf dich ↓" : wartet + " Rückfragen warten auf dich ↓", "wartet"); w.type = "button"; w.onclick = () => { const k = brettBox && brettBox.querySelector(".card input"); if (k) { k.scrollIntoView({ block: "center" }); k.focus(); } }; kis.append(w); }
    for (const [w, n] of KIS) { const mein = D.log.find((e) => e.wer === w), u = D.nutzung[w], p = el("p"); p.append(el("span", "●", "punkt " + (mein && jetzt - mein.t < 36e5 ? "gruen" : mein && jetzt - mein.t < 864e5 ? "gelb" : "grau")), document.createTextNode(" " + n + ": zuletzt " + (mein ? vor(mein.t) : "nie gesehen") + (u && typeof u.p === "number" ? " · " + Math.round(u.p) + " % gemeldet" : ""))); kis.append(p); }
    const woche = Date.now() - 7 * 864e5, frei = D.auf.filter((x) => x.s === "erledigt" && (x.te || x.t || 0) > woche && /^(Gemini|Server)$/.test(x.wer || "")).length, claudeOffen = D.auf.filter((x) => (x.s || "offen") === "offen" && (x.an === "claude" || x.an === "codex")).length;
    const modellAufrufe = D.log.filter((e) => e.t > woche && e.m).length;
    kis.append(el("p", "Kostenlose Modelle (im Protokoll): " + modellAufrufe + " Aufrufe, Arbeit die Claude nicht selbst lesen musste", "leise"));
    kis.append(el("p", "Diese Woche kostenlos erledigt: " + frei + (claudeOffen ? " · wartet auf Claude/Codex: " + claudeOffen : ""), "leise"));
    inhalt.append(kis);
  };
  function zeile(e) { const li = el("li", "", e.ok === false ? "fehler" : ""); li.append(el("time", zeit(e.t)), document.createTextNode(e.wer + " · " + e.w + (e.p ? " · " + e.p : "") + (e.q ? " · „" + e.q + "“" : "") + (e.ok === false ? " · Fehler" : ""))); return li; }

  /* ---- Hintergrund ---- */
  const F = { wer: "", p: "", q: "" };
  /* ---- Gedächtnis aufräumen (ab 17.12.2026): Vorschläge aus dem Netz, geändert wird nur nach zwei Klicks (Klick, dann „Wirklich?“) ---- */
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
    ansichten.hintergrund = () => {
    const sel = (name, opt) => { const s = el("select"); s.setAttribute("aria-label", name === "KI" ? "Protokoll nach KI filtern" : "Protokoll nach Projekt filtern"); s.append(new Option(name + ": alle", "")); for (const [v, n] of opt) s.append(new Option(n, v)); s.value = F[name === "KI" ? "wer" : "p"]; s.onchange = () => { F[name === "KI" ? "wer" : "p"] = s.value; neu(); }; return s; };
    { const je = new Map(); for (const e of D.log) if (e.ok !== false && typeof e.n === "number") { const r = je.get(e.w) || { s: 0, c: 0 }; r.s += e.n; r.c++; je.set(e.w, r); }
      const top = [...je].map(([w, r]) => [w, Math.round(r.s / r.c), r.c]).sort((x, y) => y[1] - x[1]).slice(0, 5);
      if (top.length) inhalt.append(el("p", "Längste Antworten im Mittel (Zeichen): " + top.map(([w, m, c]) => w + " " + m + " (" + c + "×)").join(" · "), "leise mono")); }
    { const vs = vorschlaege(); if (vs.length) { const d = el("details", "", "pflege"); d.open = pflegeOffen; d.ontoggle = () => { pflegeOffen = d.open; }; const sm = el("summary", "Gedächtnis aufräumen: " + vs.length + (vs.length === 1 ? " Vorschlag" : " Vorschläge")); d.append(sm);
      for (const v of vs) { const z = el("div", "", "zeile"), b = el("button", sicher === v.key ? "Wirklich?" : (v.art === "merge" ? "Zusammenführen" : "Entfernen"), "bar-knopf"); b.type = "button";
        b.onclick = async () => { if (sicher !== v.key) { sicher = v.key; neu(); return; } b.disabled = true; sicher = ""; try { await wende(v); } catch (e) { z.append(el("span", " Nicht möglich: " + (e && e.code ? e.code : e), "leise")); } };
        z.append(el("span", v.text, "leise"), b); d.append(z); }
      d.append(el("p", "Geändert wird erst nach dem zweiten Klick. Das Gedächtnis sichert montags automatisch (Sicherung laden).", "leise")); inhalt.append(d); } }
    const fz = el("div", "", "zeile"); fz.append(sel("KI", [...KIS, ["ki", "unbekannt"]]), sel("Projekt", PROJEKTE.map((p) => [p.id, p.name])));
    const passend = () => { const q = F.q.trim().toLowerCase(); return D.log.filter((e) => (!F.wer || e.wer === F.wer) && (!F.p || e.p === F.p) && (!q || [e.w, e.wer, e.p, e.q, e.ok === false ? "fehler" : ""].join(" ").toLowerCase().includes(q))); };
    if (!D.log.length) { inhalt.append(el("p", "Noch keine Aufrufe aufgezeichnet.", "leise")); return; }
    const liste = el("div", "", "panel"), ul = el("ul", "", "feed"); liste.append(el("h4", "Aufrufe"), ul); const fuelle = () => { const l = passend(); ul.replaceChildren(...(l.length ? l.slice(0, 150).map(zeile) : [el("li", "Nichts aufgezeichnet.")])); }; fuelle();
    const su = el("input", "", "", { type: "search", placeholder: "Aufrufe suchen, z. B. fehler" }); su.setAttribute("aria-label", "Protokoll durchsuchen"); su.value = F.q; su.oninput = () => { F.q = su.value; fuelle(); }; fz.append(su);
    inhalt.append(fz, liste);
  };

  /* ---- Fähigkeiten (14.12.2026): Werkzeugliste des Servers, gruppiert, Status bereit / braucht Schlüssel ---- */
  let FA = null, FAfehler = "";
  const faLaden = async () => { try { const r = await fetch("/api/faehigkeiten", { headers: { authorization: "Bearer " + await idToken() } }); const j = await r.json(); if (!r.ok) throw new Error(j.meldung || r.status); FA = j; FAfehler = ""; } catch (e) { FAfehler = e.message || String(e); } bau("faehig"); };
  ansichten.faehig = () => {
    const p = el("div", "", "panel fa");
    p.append(el("h4", "Was die KIs können" + (FA ? " · " + FA.summe + " Werkzeuge" : "")));
    if (!FA) { p.append(el("p", FAfehler ? "Nicht ladbar: " + FAfehler : "Lädt …", "leise")); inhalt.append(p); return; }
    if (FA.wege) { const w = el("div", "", "fa-wege"); w.append(el("h5", "Arbeitswege")); for (const [n, t] of FA.wege) { const z = el("p"); z.append(el("b", n + ": "), document.createTextNode(t)); w.append(z); } p.append(w); }
    for (const g of FA.gruppen) {
      const k = el("details", "", "fa-gr"); k.open = g.werkzeuge.length <= 6 || g.name === "Videos & Web";
      const nb = g.werkzeuge.filter((w) => w.bereit).length, sm = el("summary"); sm.append(el("span", g.name), el("span", nb + "/" + g.werkzeuge.length, "fa-z" + (nb < g.werkzeuge.length ? " warn" : ""))); k.append(sm);
      for (const w of g.werkzeuge) { const z = el("div", "", "fa-w"), kopfz = el("div", "", "fa-k"); kopfz.append(el("span", w.name, "fa-n"), ...(w.aendert ? [el("span", w.hart ? "ändert" : "schreibt", "fa-s " + (w.hart ? "hart" : "schreib"))] : []), el("span", w.bereit ? "bereit" : "braucht Schlüssel", "fa-s " + (w.bereit ? "ok" : "warn"))); z.append(kopfz, el("p", w.satz)); if (w.info) z.append(el("p", w.info, "leise")); if (!w.bereit) z.append(el("p", "Fehlt in Netlify: " + w.schluessel, "leise")); const lz = (D.log || []).find((x) => x.w === w.name); if (lz) z.append(el("p", "Zuletzt: " + (lz.ok ? "geklappt" : "FEHLGESCHLAGEN") + ", " + new Date(lz.t).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), "leise" + (lz.ok ? "" : " warn"))); k.append(z); }
      p.append(k);
    }
    const st = el("button", "Selbsttest: alle lesenden Werkzeuge prüfen", "bar-knopf"), erg = el("div", "", "leise mono"); st.type = "button";
    st.onclick = async () => { st.disabled = true; erg.replaceChildren(el("p", "Läuft …")); let bad = 0;
      try { const kopf = { authorization: "Bearer " + await idToken() }, l = await (await fetch("/api/selbsttest", { headers: kopf })).json();
        for (const w of l.werkzeuge) { let j; try { j = await (await fetch("/api/selbsttest?w=" + encodeURIComponent(w), { headers: kopf })).json(); } catch (e) { j = { ok: false, meldung: "keine Antwort" }; }
          if (!j.ok) bad++; erg.append(el("p", (j.ok ? "✓ " : "✗ ") + w + (j.ms != null ? " · " + j.ms + " ms" : "") + (j.n != null ? " · " + j.n + " Zeichen" : "") + (j.ok ? "" : " · " + (j.meldung || "")))); }
        erg.append(el("p", bad ? bad + " Fehler. Fehlerzeilen kopieren und Claude zeigen." : "Alles in Ordnung (" + l.werkzeuge.length + " von " + l.summe + " Werkzeugen geprüft, schreibende nie).")); }
      catch (e) { erg.append(el("p", "Selbsttest abgebrochen: " + (e && e.message ? e.message : e))); } st.disabled = false; };
    const sk = el("button", "Sicherung laden (Gedächtnis und Aufträge als Datei)", "bar-knopf"); sk.type = "button";
    sk.onclick = async () => { sk.disabled = true; try { const r = await fetch("/api/sicherung", { headers: { authorization: "Bearer " + await idToken() } }); if (!r.ok) throw new Error(r.status); const b = await r.blob(), a = el("a"); a.href = URL.createObjectURL(b); a.download = "ki-zentrale-sicherung-" + new Date().toISOString().slice(0, 10) + ".json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } catch (e) { erg.replaceChildren(el("p", "Sicherung fehlgeschlagen: " + (e && e.message ? e.message : e))); } sk.disabled = false; };
    p.append(st, sk, el("a", "Hilfe: was kann was?", "", { href: "/konsole/hilfe", target: "_blank", rel: "noopener" }), erg);
    inhalt.append(p);
  };

  /* ---- Daten live ---- */
  const fehler = (e) => { inhalt.prepend(el("p", "Nicht lesbar: " + e.code, "leise")); };
  const abos = [
    fs.onSnapshot(ref("protokoll"), (d) => { const m = (d.exists() && d.data().e) || {}, ids = Object.keys(m).sort((a, b) => (m[b].t || 0) - (m[a].t || 0));
      D.log = ids.map((i) => ({ id: i, ...m[i] })); if (ids.length > 300) fs.updateDoc(ref("protokoll"), ...ids.slice(300).flatMap((i) => [new fs.FieldPath("e", i), fs.deleteField()])).catch(() => {}); neu(); }, fehler),
    fs.onSnapshot(ref("auftraege"), (d) => { const m = (d.exists() && d.data().eintraege) || {}; D.auf = Object.entries(m).filter(([, x]) => x && !x.weg).map(([id, x]) => ({ id, ...x })).sort((a, b) => (b.t || 0) - (a.t || 0)); neu(); }, fehler),
    fs.onSnapshot(ref("nutzung"), (d) => { D.nutzung = (d.exists() && d.data().ki) || {}; neu(); }, () => {}),
    fs.onSnapshot(ref("ki-gedaechtnis"), (d) => { D.netz = d.exists() ? d.data() : { knoten: {} }; neu(); }, () => {})];
  inhalt0.append(mk("ki"), mk("auf"), mk("netz", "netz-sek"), mk("hintergrund"), mk("faehig"), mk("infos"), mk("doku"));
  const netzBox = el("div", "", "netz-box"), gedBox = el("section", "", "panel ged-box"), reiter = el("div", "", "chips ged-reiter"); let gedAb = null;
  const zeigeSpalte = (liste) => { netzBox.hidden = liste; gedBox.hidden = !liste; if (liste && !gedAb) gedAb = zeigeGedaechtnis(gedBox, { fs, db, uid }); if (!liste) window.dispatchEvent(new Event("resize"));
    reiter.replaceChildren(...[["Netz", false], ["Einträge bearbeiten", true]].map(([n, l]) => { const b = el("button", n, "chip" + (l === liste ? " an" : ""), { "aria-pressed": String(l === liste) }); b.type = "button"; b.onclick = () => { try { localStorage.setItem("ged-liste", l ? "1" : ""); } catch (e) { /* egal */ } zeigeSpalte(l); }; return b; })); };
  sekt.netz.append(reiter, netzBox, gedBox); zeigeSpalte((() => { try { return !!localStorage.getItem("ged-liste"); } catch (e) { return false; } })());
  bau("ki"); bau("auf"); bau("hintergrund"); bau("faehig"); faLaden(); let weg = false; setTimeout(() => import("/konsole-netz.js").then((m) => { if (!weg) netzAb = m.zeigeNetz(netzBox, { fs, db, uid }); }).catch((e) => netzBox.append(el("p", "Netz nicht geladen: " + e.message, "leise"))), 0); netzWeg = () => { weg = true; };
  infosAb = zeigeAuftraege(sekt.infos, { fs, db, uid });
  return () => { document.removeEventListener("keydown", taste); document.removeEventListener("keydown", strgK); schliesseSchnell(); clearInterval(uhrId); clearTimeout(neuZeit); abos.forEach((a) => a()); if (netzWeg) netzWeg(); if (netzAb) netzAb(); if (infosAb) infosAb(); if (gedAb) gedAb(); };
}
