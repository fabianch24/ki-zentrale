/* Konsole der KI-Zentrale (neu ab 11.12.2026): ein Ort für alle vier Projekte. Reiter: Überblick, Gedächtnis, Aufträge, Hintergrund.
   Daten (alle unter nutzer/<uid>/daten/, nur Fabians Konto): protokoll (jeder Werkzeug-Aufruf, schreibt der Server), auftraege, nutzung, ki-gedaechtnis.
   Quelle konsole/seite.js, bauen.py kopiert nach website/konsole-seite.js. Keine fremde Bibliothek außer dem Firebase-SDK der Seite. */
import { zeigeNetz } from "/konsole-netz.js";
import { zeigeInfos } from "/konsole-edit.js";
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
  let netzAb = null, infosAb = null;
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
  // Einmaliger Umzug (21.12.2026): kopiert die Daten der KI-Zentrale aus dem alten Firebase-Projekt prufungstrainer ins eigene Projekt. Nichts im alten wird gelöscht oder geändert (bleibt als Sicherung).
  const ALT = {"apiKey": "AIzaSyA2RDFBhYB7TRuGvPVbT-yW67BZLd4Prj8", "authDomain": "prufungstrainer.firebaseapp.com", "projectId": "prufungstrainer", "appId": "1:464367447614:web:25a9c87901c0015eaaeb6f"}, UMZUG_DOKS = ["ki-gedaechtnis", "auftraege", "meldungen", "nutzung", "protokoll"];
  const umzug = async (b) => {
    const alt = (t) => { b.textContent = t; };
    try {
      alt("Anmelden beim alten Projekt …");
      const V = "/firebase/12.19.0/", am = await import(V + "firebase-app.js"), au = await import(V + "firebase-auth.js"), fa = await import(V + "firebase-firestore.js");
      const app = am.initializeApp(ALT, "alt"), auth = au.getAuth(app), r = await au.signInWithPopup(auth, new au.GoogleAuthProvider());
      const adb = fa.getFirestore(app), bericht = [];
      for (const n of UMZUG_DOKS) {
        alt("Kopiere " + n + " …");
        const q = await fa.getDoc(fa.doc(adb, "nutzer", r.user.uid, "daten", n));
        if (!q.exists()) { bericht.push(n + ": leer"); continue; }
        await fs.setDoc(ref(n), q.data());
        const kontrolle = await fs.getDoc(ref(n));
        bericht.push(n + (kontrolle.exists() && JSON.stringify(kontrolle.data()).length === JSON.stringify(q.data()).length ? ": ok" : ": PRÜFEN"));
      }
      localStorage.setItem("umzug-fertig", "1"); alt("Umzug fertig: " + bericht.join(", ")); console.log("Umzug", bericht);
    } catch (e) { alt("Umzug fehlgeschlagen: " + (e && e.code || e)); }
  };
  const kopfZeile = () => { const kn = (n, f, an) => { const b = el("button", n, "bar-knopf" + (an ? " an" : "")); b.type = "button"; b.onclick = f; return b; };
    bar.replaceChildren(el("b", "KI-Zentrale"), ...SEITEN.map(([n, u]) => /uni-frankfurt/.test(u) ? kn(n + " ↗", () => window.open(u, "_blank", "noopener"), false) : kn(n, () => oeffne(n, u), offen === n)), ...START.map(([n, u]) => kn(n + " ↗", () => popup(n, u))), kn("Infos bearbeiten", () => { wf.classList.toggle("infos-an"); kopfZeile(); }, wf.classList.contains("infos-an")), ...(localStorage.getItem("umzug-fertig") ? [] : [(() => { const b = kn("Daten übernehmen", () => umzug(b), false); return b; })()]),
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
      for (const w of g.werkzeuge) { const z = el("div", "", "fa-w"), kopfz = el("div", "", "fa-k"); kopfz.append(el("span", w.name, "fa-n"), ...(w.aendert ? [el("span", w.hart ? "ändert" : "schreibt", "fa-s " + (w.hart ? "hart" : "schreib"))] : []), el("span", w.bereit ? "bereit" : "braucht Schlüssel", "fa-s " + (w.bereit ? "ok" : "warn"))); z.append(kopfz, el("p", w.satz)); if (w.info) z.append(el("p", w.info, "leise")); if (!w.bereit) z.append(el("p", "Fehlt in Netlify: " + w.schluessel, "leise")); const lz = (D.log || []).find((x) => x.w === w.name); if (lz) z.append(el("p", "Zuletzt: " + (lz.ok ? "geklappt" : "FEHLGESCHLAGEN") + ", " + new Date(lz.t).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), "leise" + (lz.ok ? "" : " warn"))); k.append(z); }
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
  inhalt0.append(mk("ki"), mk("netz", "netz-sek"), mk("hintergrund"), mk("faehig"), mk("infos"));
  bau("ki"); bau("hintergrund"); bau("faehig"); faLaden(); netzAb = zeigeNetz(sekt.netz, { fs, db, uid }); infosAb = zeigeInfos(sekt.infos, { fs, db, uid, idToken });
  return () => { clearInterval(uhrId); clearTimeout(neuZeit); abos.forEach((a) => a()); if (netzAb) netzAb(); if (infosAb) infosAb(); };
}
