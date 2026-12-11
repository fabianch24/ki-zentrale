/* Konsole der KI-Zentrale (neu ab 11.12.2026): ein Ort für alle vier Projekte. Reiter: Überblick, Gedächtnis, Aufträge, Hintergrund.
   Daten (alle unter nutzer/<uid>/daten/, nur Fabians Konto): protokoll (jeder Werkzeug-Aufruf, schreibt der Server), auftraege, nutzung, ki-gedaechtnis.
   Quelle konsole/seite.js, bauen.py kopiert nach website/konsole-seite.js. Keine fremde Bibliothek außer dem Firebase-SDK der Seite. */
import { zeigeNetz } from "/konsole-netz.js";
const el = (tag, txt, cls, attr) => { const e = document.createElement(tag); if (txt != null && txt !== "") e.textContent = txt; if (cls) e.className = cls; if (attr) for (const k in attr) e.setAttribute(k, attr[k]); return e; };
const PROJEKTE = [
  { id: "klausurtrainer", name: "Klausurtrainer", seite: "https://prufungstrainer.netlify.app", repo: "fabianch24/klausurtrainer", text: "Lern-App fürs Lehramtsstudium" },
  { id: "kraftbuch", name: "Kraftbuch", seite: "https://fabians-kraftbuch.netlify.app", repo: "fabianch24/kraftbuch", text: "Gym-App fürs iPhone" },
  { id: "ki-zentrale", name: "KI-Zentrale", seite: "/", repo: "fabianch24/ki-zentrale", text: "Connector, Konsole, Gedächtnis" },
  { id: "studium", name: "Studium", seite: "", repo: "", text: "Lehramt Grundschule, Goethe-Uni" }];
const KIS = [["claude", "Claude"], ["codex", "ChatGPT/Codex"], ["gemini", "Gemini"]];
const STAND = { offen: "offen", arbeit: "in Arbeit", frage: "Rückfrage", erledigt: "erledigt" };
const WOCHE = 7 * 864e5;
const zeit = (t) => new Date(t || 0).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const vor = (t) => { const m = Math.round((Date.now() - t) / 60000); return !t ? "nie" : m < 1 ? "gerade eben" : m < 60 ? "vor " + m + " Min." : m < 1440 ? "vor " + Math.round(m / 60) + " Std." : "vor " + Math.round(m / 1440) + " Tagen"; };

export function starte(box, { fs, db, uid, email }) {
  const ref = (n) => fs.doc(db, "nutzer", uid, "daten", n), D = { log: [], auf: [], nutzung: {}, netz: { knoten: {} } }, ansichten = {};
  let aktiv = "ueberblick", netzAb = null;
  const kopf = el("div", "", "kopf"), nav = el("nav"), inhalt = el("div");
  box.replaceChildren(kopf, nav, inhalt);
  kopf.append(el("h1", "Konsole"), el("span", email || "", "leise"));
  const REITER = [["ueberblick", "Überblick"], ["gedaechtnis", "Gedächtnis"], ["auftraege", "Aufträge"], ["hintergrund", "Hintergrund"]];
  for (const [id, n] of REITER) { const b = el("button", n, "reiter"); b.type = "button"; b.dataset.r = id; b.onclick = () => zeige(id); nav.append(b); }
  function zeige(id) {
    aktiv = id; for (const b of nav.children) b.classList.toggle("an", b.dataset.r === id);
    if (netzAb) { netzAb(); netzAb = null; }
    inhalt.replaceChildren(); if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
    if (id === "gedaechtnis") netzAb = zeigeNetz(inhalt, { fs, db, uid }); else ansichten[id]();
  }
  const neu = () => { if (aktiv !== "gedaechtnis") { const y = scrollY; inhalt.replaceChildren(); ansichten[aktiv](); scrollTo(0, y); } };

  /* ---- Überblick ---- */
  function fristen() {
    const heute = new Date(new Date().toDateString()).getTime(), l = [];
    for (const k of Object.values(D.netz.knoten || {})) if (k.typ === "termin") for (const f of [k.n, ...(k.f || [])]) { const m = /(\d{4})-(\d{2})-(\d{2})/.exec(f || ""); if (m) { const t = new Date(+m[1], +m[2] - 1, +m[3]).getTime(); if (t >= heute) l.push({ t, n: k.n, tage: Math.round((t - heute) / 864e5) }); break; } }
    return l.sort((a, b) => a.t - b.t);
  }
  ansichten.ueberblick = () => {
    const jetzt = Date.now(), l = fristen(), offenAuf = D.auf.filter((x) => x.s !== "erledigt");
    const k = el("div", "", "kacheln");
    for (const p of PROJEKTE) {
      const ev = D.log.filter((e) => e.p === p.id), woche = ev.filter((e) => jetzt - e.t < WOCHE), auf = offenAuf.filter((x) => x.p === p.id), t = el("div", "", "a");
      t.append(el("b", p.name), el("p", p.text, "leise"));
      t.append(el("p", "Letzte Aktivität: " + (ev[0] ? vor(ev[0].t) + " (" + ev[0].wer + ", " + ev[0].w + ")" : "keine aufgezeichnet")), el("p", woche.length + " Aufrufe in 7 Tagen · " + auf.length + " offene Aufträge"));
      if (p.id === "studium") { const f = l.slice(0, 3); t.append(...(f.length ? f.map((x) => el("p", (x.tage === 0 ? "heute" : "in " + x.tage + " Tagen") + ": " + x.n.replace(/\s*\d{4}-\d{2}-\d{2}\s*/, " "), "frist" + (x.tage <= 3 ? " bald" : ""))) : [el("p", "Keine Fristen im Gedächtnis (Knoten vom Typ termin mit Datum JJJJ-MM-TT).", "leise")])); }
      const z = el("p", "", "links"); if (p.seite) { const a = el("a", "Seite", "", { href: p.seite, target: "_blank", rel: "noopener" }); z.append(a); }
      if (p.repo) z.append(el("a", "Code", "", { href: "https://github.com/" + p.repo, target: "_blank", rel: "noopener" })); t.append(z); k.append(t);
    }
    const kis = el("div", "", "a"); kis.append(el("b", "KIs"));
    for (const [w, n] of KIS) { const mein = D.log.find((e) => e.wer === w), u = D.nutzung[w], p = el("p"); p.append(el("span", "●", "punkt " + (mein && jetzt - mein.t < 36e5 ? "gruen" : mein && jetzt - mein.t < 864e5 ? "gelb" : "grau")), document.createTextNode(" " + n + ": zuletzt " + (mein ? vor(mein.t) : "nie gesehen") + (u && typeof u.p === "number" ? " · " + Math.round(u.p) + " % Kontingent gemeldet" : "")));
      kis.append(p); }
    kis.append(el("p", "Kontingente melden die KIs selbst (nutzung_melden); Abo-Stände lassen sich von außen nicht abfragen.", "leise"));
    const bald = el("div", "", "a"); bald.append(el("b", "Fristen"), ...(l.length ? l.slice(0, 8).map((x) => el("p", x.n + " · " + (x.tage === 0 ? "heute" : "in " + x.tage + " Tagen"), "frist" + (x.tage <= 3 ? " bald" : ""))) : [el("p", "Noch keine.", "leise")]));
    const letzte = el("div", "", "a"); letzte.append(el("b", "Zuletzt im Hintergrund"), ...D.log.slice(0, 6).map(zeile), (() => { const m = el("button", "Alles ansehen", "ghost"); m.type = "button"; m.onclick = () => zeige("hintergrund"); return m; })());
    inhalt.append(k, kis, bald, letzte);
  };
  function zeile(e) { const z = el("p", "", "log" + (e.ok === false ? " fehler" : "")); z.append(el("span", zeit(e.t), "leise"), document.createTextNode(" " + e.wer + " · " + e.w + (e.p ? " · " + e.p : "") + (e.q ? " · „" + e.q + "“" : "") + (e.ok === false ? " · Fehler" : ""))); return z; }

  /* ---- Hintergrund ---- */
  const F = { wer: "", p: "" };
  ansichten.hintergrund = () => {
    const sel = (name, opt) => { const s = el("select"); s.append(new Option(name + ": alle", "")); for (const [v, n] of opt) s.append(new Option(n, v)); s.value = F[name === "KI" ? "wer" : "p"]; s.onchange = () => { F[name === "KI" ? "wer" : "p"] = s.value; neu(); }; return s; };
    const fz = el("div", "", "zeile"); fz.append(sel("KI", [...KIS, ["ki", "unbekannt"]]), sel("Projekt", PROJEKTE.map((p) => [p.id, p.name])));
    const l = D.log.filter((e) => (!F.wer || e.wer === F.wer) && (!F.p || e.p === F.p)), tage = {}; for (const e of D.log) { const d = new Date(e.t).toLocaleDateString("de-DE"); tage[d] = (tage[d] || 0) + 1; }
    const hoch = {}; for (const e of D.log) hoch[e.w] = (hoch[e.w] || 0) + 1;
    const st = el("div", "", "a"); st.append(el("b", D.log.length + " Aufrufe aufgezeichnet"), el("p", "Häufigste Werkzeuge: " + Object.entries(hoch).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, c]) => n + " ×" + c).join(" · "), "leise"),
      el("p", "Pro Tag: " + Object.entries(tage).slice(0, 7).map(([d, c]) => d.slice(0, 6) + " ×" + c).join(" · "), "leise"), el("p", "Aufgezeichnet werden nur Zeit, KI, Werkzeug, Projekt, Dauer und ein kurzer Anfangstext, keine Antworten. Es bleiben die letzten 300.", "leise"));
    const liste = el("div", "", "a"); liste.append(...(l.length ? l.slice(0, 150).map(zeile) : [el("p", "Nichts aufgezeichnet.", "leise")]));
    inhalt.append(st, fz, liste);
  };

  /* ---- Aufträge ---- */
  ansichten.auftraege = () => {
    const t = el("textarea"); t.placeholder = "Was soll erledigt werden? z. B. „Im Kraftbuch die Pausen-Uhr größer machen“";
    const an = el("select"), pr = el("select"); for (const [w, n] of [["egal", "Für: egal wer"], ["claude", "Für: Claude"], ["codex", "Für: Codex"], ["gemini", "Für: Gemini"]]) an.append(new Option(n, w));
    pr.append(new Option("Projekt: keins", "")); for (const p of PROJEKTE) pr.append(new Option("Projekt: " + p.name, p.id));
    const los = el("button", "Auftrag senden"), z = el("div", "", "zeile"); z.append(an, pr, los); const liste = el("div");
    los.onclick = async () => { const x = t.value.trim(); if (!x) return; los.disabled = true; const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      try { await fs.setDoc(ref("auftraege"), { eintraege: { [id]: { x: x.slice(0, 8000), an: an.value, s: "offen", t: Date.now(), ...(pr.value ? { p: pr.value } : {}) } } }, { merge: true }); t.value = ""; }
      catch (e) { liste.prepend(el("p", "Nicht gespeichert: " + e.code, "leise")); } los.disabled = false; };
    liste.append(...(D.auf.length ? [] : [el("p", "Noch keine Aufträge.", "leise")]));
    for (const x of D.auf) { const k = el("div", "", "a"), weg = el("button", "×", "x"); weg.title = "Ausblenden"; weg.onclick = () => fs.updateDoc(ref("auftraege"), new fs.FieldPath("eintraege", x.id, "weg"), true);
      k.append(weg, el("span", STAND[x.s] || "offen", "s s-" + (x.s || "offen")), el("span", "  für " + (x.an || "egal") + (x.p ? " · " + x.p : "") + " · " + zeit(x.t), "leise"), el("p", x.x || "")); if (x.e) k.append(el("p", (x.wer ? x.wer + ": " : "") + x.e, "leise")); liste.append(k); }
    inhalt.append(t, z, liste);
  };

  /* ---- Daten live ---- */
  const fehler = (e) => { inhalt.prepend(el("p", "Nicht lesbar: " + e.code, "leise")); };
  const abos = [
    fs.onSnapshot(ref("protokoll"), (d) => { const m = (d.exists() && d.data().e) || {}, ids = Object.keys(m).sort((a, b) => (m[b].t || 0) - (m[a].t || 0));
      D.log = ids.map((i) => ({ id: i, ...m[i] })); if (ids.length > 300) fs.updateDoc(ref("protokoll"), ...ids.slice(300).flatMap((i) => [new fs.FieldPath("e", i), fs.deleteField()])).catch(() => {}); neu(); }, fehler),
    fs.onSnapshot(ref("auftraege"), (d) => { const m = (d.exists() && d.data().eintraege) || {}; D.auf = Object.entries(m).filter(([, x]) => x && !x.weg).map(([id, x]) => ({ id, ...x })).sort((a, b) => (b.t || 0) - (a.t || 0)); neu(); }, fehler),
    fs.onSnapshot(ref("nutzung"), (d) => { D.nutzung = (d.exists() && d.data().ki) || {}; neu(); }, () => {}),
    fs.onSnapshot(ref("ki-gedaechtnis"), (d) => { D.netz = d.exists() ? d.data() : { knoten: {} }; neu(); }, () => {})];
  zeige((location.hash || "").slice(1) in ansichten || location.hash === "#gedaechtnis" ? location.hash.slice(1) : "ueberblick");
  return () => { abos.forEach((a) => a()); if (netzAb) netzAb(); };
}
