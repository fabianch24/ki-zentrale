/* Konsole der KI-Zentrale (neu ab 11.12.2026): ein Ort für alle vier Projekte. Reiter: Überblick, Gedächtnis, Aufträge, Hintergrund.
   Daten (alle unter nutzer/<uid>/daten/, nur Fabians Konto): protokoll (jeder Werkzeug-Aufruf, schreibt der Server), auftraege, nutzung, ki-gedaechtnis.
   Quelle konsole/seite.js, bauen.py kopiert nach website/konsole-seite.js. Keine fremde Bibliothek außer dem Firebase-SDK der Seite. */
import { zeigeNetz } from "/konsole-netz.js";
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
  let netzAb = null;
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
  // Studium (15.12.2026): Fenster wie die eingebetteten Seiten, Inhalt aus /api/studium (Google-Kalender: Moodle-Abgaben, Termine, Klausuren)
  const BRUECKE = "https://script.google.com/macros/s/AKfycbw8qGL_2ooRcPt2hhEBnpM047w_ORZHtj9-3R-qmagGQlj9CbOYD6IGIU1biz3Vfeib/exec";
  const oeffneStudium = async () => {
    if (offen === "Studium") { schliesse(); return; }
    if (fenster) fenster.remove(); offen = "Studium";
    const kopf = el("div", "", "einbett-kopf"), x = el("button", "Schließen", "ghost"); x.type = "button"; x.onclick = schliesse;
    kopf.append(el("b", "Studium"), el("span", "Kalender: Abgaben, Termine, Klausuren (60 Tage)", "leise"), x);
    const kor = el("div", "", "wf-main"); kor.style.overflow = "auto"; kor.append(el("p", "Lädt …", "leise"));
    fenster = el("div", "", "einbett"); fenster.append(kopf, kor); wf.append(fenster); kopfZeile();
    const meine = fenster;
    try {
      // Moodle und OLAT ohne Passwort im Server: Das Google-Skript „Studium-Abruf“ (hat den Moodle-Zugang) antwortet auf den Firebase-Ausweis dieser Anmeldung, nur für Fabians Konto (wie „Mein Tag“ im Klausurtrainer).
      const token = await idToken(), brueckeP = fetch(BRUECKE, { method: "POST", body: JSON.stringify({ was: "tag", token }), signal: AbortSignal.timeout(45000) }).then((x) => x.json()).catch(() => null);
      const r = await fetch("/api/studium", { headers: { authorization: "Bearer " + token } }), j = await r.json(), B = await brueckeP;
      if (fenster !== meine) return;
      kor.replaceChildren();
      if (!r.ok || j.fehler) { kor.append(el("p", "Nicht ladbar: " + (j.fehler || j.meldung || r.status), "leise")); return; }
      const heute = new Date().toISOString().slice(0, 10), tage = {};
      for (const e of j.ereignisse) (tage[e.start.slice(0, 10)] = tage[e.start.slice(0, 10)] || []).push(e);
      const M = j.moodle || {}, BA = B && B.ok && B.abgaben && Array.isArray(B.abgaben.liste) ? B.abgaben : null;
      if (!B || !B.ok) kor.append(el("p", "Moodle/OLAT über das Google-Skript: " + (B ? (B.grund || B.fehler || "Fehler") : "nicht erreichbar") + ".", "leise"));
      if (BA) {
        const pb = el("div", "", "panel"); pb.append(el("h4", "Abgaben und Fristen (Moodle, Klausurtrainer)"));
        if (BA.hinweis) pb.append(el("p", BA.hinweis, "leise"));
        const offen = BA.liste.filter((x) => !x.erledigt && !x.unsicher);
        if (!offen.length) pb.append(el("p", "Nichts offen.", "leise"));
        for (const x of offen) { const t = String(x.faellig).slice(0, 10), d = Math.round((new Date(t) - new Date(heute)) / 864e5), z = el("p", "", "frist" + (d <= 3 ? " bald" : "")); z.append(el("span", t.slice(8, 10) + "." + t.slice(5, 7) + ".  ", "mono"), document.createTextNode((x.titel || "") + (x.fach ? " · " + x.fach : "") + " · " + (d < 0 ? "überfällig" : d === 0 ? "heute" : d === 1 ? "morgen" : "in " + d + " Tagen"))); pb.append(z); }
        kor.append(pb);
      }
      if (B && B.ok && Array.isArray(B.eingang) && B.eingang.length) {
        const pe = el("div", "", "panel"); pe.append(el("h4", "Neu in Moodle und OLAT (14 Tage)"));
        for (const x of B.eingang) { const z = el("p"); z.append(x.url ? el("a", x.name, "", { href: x.url, target: "_blank", rel: "noopener" }) : document.createTextNode(x.name), document.createTextNode((x.fach ? " · " + x.fach : "") + " · " + String(x.zeit || "").slice(0, 10))); pe.append(z); }
        kor.append(pe);
      }
      if (M.fehler && !M.aus) kor.append(el("p", "Moodle: " + M.fehler, "leise"));
      if (M.fristen) {
        const pm = el("div", "", "panel"); pm.append(el("h4", "Moodle: offene Abgaben und Fristen"));
        if (!M.fristen.length) pm.append(el("p", "Nichts offen.", "leise"));
        for (const e of M.fristen) { const d = Math.round((new Date(e.faellig.slice(0, 10)) - new Date(heute)) / 864e5), z = el("p", "", "frist" + (d <= 3 ? " bald" : "")); z.append(el("span", e.faellig.slice(8, 10) + "." + e.faellig.slice(5, 7) + ".  ", "mono")); const t = e.url ? el("a", e.titel, "", { href: e.url, target: "_blank", rel: "noopener" }) : document.createTextNode(e.titel); z.append(t, document.createTextNode((e.kurs ? " · " + e.kurs : "") + " · " + (d < 0 ? "überfällig" : d === 0 ? "heute" : d === 1 ? "morgen" : "in " + d + " Tagen"))); pm.append(z); }
        kor.append(pm);
        const pk = el("div", "", "panel"); pk.append(el("h4", "Moodle-Kurse"));
        for (const k of M.kurse || []) { const z = el("p"); z.append(el("a", k.name, "", { href: k.url, target: "_blank", rel: "noopener" })); pk.append(z); }
        kor.append(pk);
        if ((M.noten || []).length) { const pn = el("div", "", "panel"); pn.append(el("h4", "Noten")); for (const n of M.noten) pn.append(el("p", n.kurs + ": " + n.note, "mono")); kor.append(pn); }
      }
      const ab = M.fristen || BA ? [] : j.ereignisse.filter((e) => e.abgabe), pa = el("div", "", "panel"); pa.append(el("h4", "Abgaben und Fristen"));
      if (!ab.length && !M.fristen && !BA) pa.append(el("p", "Keine offenen Abgaben im Kalender.", "leise"));
      for (const e of ab) { const d = Math.round((new Date(e.start.slice(0, 10)) - new Date(heute)) / 864e5), z = el("p", "", "frist" + (d <= 3 ? " bald" : "")); z.append(el("span", e.start.slice(8, 10) + "." + e.start.slice(5, 7) + ".  ", "mono"), document.createTextNode(e.titel.replace(/^abgabe:?\s*/i, "") + " · " + (d <= 0 ? "heute" : d === 1 ? "morgen" : "in " + d + " Tagen"))); pa.append(z); }
      if (!M.fristen && !BA) kor.append(pa);
      const pt = el("div", "", "panel"); pt.append(el("h4", "Termine"));
      if (!Object.keys(tage).length) pt.append(el("p", "Keine Termine.", "leise"));
      for (const [tag, l] of Object.entries(tage)) { pt.append(el("h5", new Date(tag + "T12:00").toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" }) + (tag === heute ? " · heute" : ""))); for (const e of l) pt.append(el("p", (e.ganztag ? "ganztägig" : e.start.slice(11) + (e.ende.slice(11) !== e.start.slice(11) ? "–" + e.ende.slice(11) : "")) + "  " + e.titel + (e.ort ? " · " + e.ort : ""), "mono")); }
      kor.append(pt);
    } catch (e) { if (fenster === meine) { kor.replaceChildren(el("p", "Nicht ladbar: " + (e.message || e), "leise")); } }
  };
  const kopfZeile = () => { const kn = (n, f, an) => { const b = el("button", n, "bar-knopf" + (an ? " an" : "")); b.type = "button"; b.onclick = f; return b; };
    bar.replaceChildren(el("b", "KI-Zentrale"), ...SEITEN.map(([n, u]) => /uni-frankfurt/.test(u) ? kn(n + " ↗", () => window.open(u, "_blank", "noopener"), false) : kn(n, () => oeffne(n, u), offen === n)), kn("Studium", oeffneStudium, offen === "Studium"), ...START.map(([n, u]) => kn(n + " ↗", () => popup(n, u))),
      el("span", KIS.filter(([w]) => D.nutzung[w] && typeof D.nutzung[w].p === "number").map(([w, n]) => n.split("/")[0] + " " + Math.round(D.nutzung[w].p) + " %").join(" · "), ""), el("span", email || "", "rechts"), uhr); };
  const bau = (id) => { const c = sekt[id]; if (!c) return; c.replaceChildren(); inhalt = c; try { ansichten[id](); } finally { inhalt = inhalt0; } };
  let neuZeit = 0; // Datenänderungen bündeln: höchstens alle 400 ms neu zeichnen
  const neuJetzt = () => { neuZeit = 0; kopfZeile(); bau("ki"); bau("hintergrund"); };
  const neu = () => { if (!neuZeit) neuZeit = setTimeout(neuJetzt, 400); };

  /* ---- Überblick ---- */
  ansichten.ki = () => {
    const jetzt = Date.now();
    const kis = el("div", "", "panel"); kis.append(el("h4", "KIs"));
    for (const [w, n] of KIS) { const mein = D.log.find((e) => e.wer === w), u = D.nutzung[w], p = el("p"); p.append(el("span", "●", "punkt " + (mein && jetzt - mein.t < 36e5 ? "gruen" : mein && jetzt - mein.t < 864e5 ? "gelb" : "grau")), document.createTextNode(" " + n + ": zuletzt " + (mein ? vor(mein.t) : "nie gesehen") + (u && typeof u.p === "number" ? " · " + Math.round(u.p) + " % gemeldet" : ""))); kis.append(p); }
    inhalt.append(kis);
  };
  function zeile(e) { const li = el("li", "", e.ok === false ? "fehler" : ""); li.append(el("time", zeit(e.t)), document.createTextNode(e.wer + " · " + e.w + (e.p ? " · " + e.p : "") + (e.q ? " · „" + e.q + "“" : "") + (e.ok === false ? " · Fehler" : ""))); return li; }

  /* ---- Hintergrund ---- */
  const F = { wer: "", p: "" };
  /* ---- Fähigkeiten (14.12.2026): Werkzeugliste des Servers, gruppiert ---- */
    ansichten.hintergrund = () => {
    const sel = (name, opt) => { const s = el("select"); s.append(new Option(name + ": alle", "")); for (const [v, n] of opt) s.append(new Option(n, v)); s.value = F[name === "KI" ? "wer" : "p"]; s.onchange = () => { F[name === "KI" ? "wer" : "p"] = s.value; neu(); }; return s; };
    const fz = el("div", "", "zeile"); fz.append(sel("KI", [...KIS, ["ki", "unbekannt"]]), sel("Projekt", PROJEKTE.map((p) => [p.id, p.name])));
    const l = D.log.filter((e) => (!F.wer || e.wer === F.wer) && (!F.p || e.p === F.p));
    if (!D.log.length) { inhalt.append(el("p", "Noch keine Aufrufe aufgezeichnet.", "leise")); return; }
    const liste = el("div", "", "panel"), ul = el("ul", "", "feed"); liste.append(el("h4", "Aufrufe"), ul); ul.append(...(l.length ? l.slice(0, 150).map(zeile) : [el("li", "Nichts aufgezeichnet.")]));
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
      for (const w of g.werkzeuge) { const z = el("div", "", "fa-w"), kopfz = el("div", "", "fa-k"); kopfz.append(el("span", w.name, "fa-n"), ...(w.aendert ? [el("span", w.hart ? "ändert" : "schreibt", "fa-s " + (w.hart ? "hart" : "schreib"))] : []), el("span", w.bereit ? "bereit" : "braucht Schlüssel", "fa-s " + (w.bereit ? "ok" : "warn"))); z.append(kopfz, el("p", w.satz)); if (!w.bereit) z.append(el("p", "Fehlt in Netlify: " + w.schluessel, "leise")); k.append(z); }
      p.append(k);
    }
    inhalt.append(p);
  };

  /* ---- Daten live ---- */
  const fehler = (e) => { inhalt.prepend(el("p", "Nicht lesbar: " + e.code, "leise")); };
  const abos = [
    fs.onSnapshot(ref("protokoll"), (d) => { const m = (d.exists() && d.data().e) || {}, ids = Object.keys(m).sort((a, b) => (m[b].t || 0) - (m[a].t || 0));
      D.log = ids.map((i) => ({ id: i, ...m[i] })); if (ids.length > 300) fs.updateDoc(ref("protokoll"), ...ids.slice(300).flatMap((i) => [new fs.FieldPath("e", i), fs.deleteField()])).catch(() => {}); neu(); }, fehler),
    fs.onSnapshot(ref("nutzung"), (d) => { D.nutzung = (d.exists() && d.data().ki) || {}; neu(); }, () => {}),
    fs.onSnapshot(ref("ki-gedaechtnis"), (d) => { D.netz = d.exists() ? d.data() : { knoten: {} }; neu(); }, () => {})];
  inhalt0.append(mk("ki"), mk("netz", "netz-sek"), mk("hintergrund"), mk("faehig"));
  bau("ki"); bau("hintergrund"); bau("faehig"); faLaden(); netzAb = zeigeNetz(sekt.netz, { fs, db, uid });
  return () => { clearInterval(uhrId); clearTimeout(neuZeit); abos.forEach((a) => a()); if (netzAb) netzAb(); };
}
