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

export function starte(box, { fs, db, uid, email, idToken }) {
  const ref = (n) => fs.doc(db, "nutzer", uid, "daten", n), D = { log: [], auf: [], nutzung: {}, netz: { knoten: {} } }, ansichten = {};
  let aktiv = "ueberblick", netzAb = null, brettBox = null;
  const wf = el("div", "", "wf"), bar = el("div", "", "wf-bar"), koerper = el("div", "", "wf-body"), nav = el("nav", "", "wf-nav"), inhalt = el("div", "", "wf-main");
  koerper.append(nav, inhalt); wf.append(bar, koerper); box.replaceChildren(wf);
  const REITER = [["ueberblick", "Überblick"], ["auftraege", "Aufträge"], ["gedaechtnis", "Gedächtnis"], ["hintergrund", "Hintergrund"], ["videos", "Videos"], ["nutzung", "Nutzung"], ["fristen", "Studium"]];
  for (const [id, n] of REITER) { const b = el("button", n); b.type = "button"; b.dataset.r = id; b.onclick = () => zeige(id); nav.append(b); }
  const kopfZeile = () => { bar.replaceChildren(el("b", "KI-Zentrale"), document.createTextNode("/konsole"), el("span", KIS.map(([w, n]) => { const u = D.nutzung[w]; return n.split("/")[0] + " " + (u && typeof u.p === "number" ? Math.round(u.p) + " %" : "–"); }).join(" · "), ""), el("span", email || "", "rechts")); };
  function zeige(id) {
    aktiv = id; for (const b of nav.children) b.classList.toggle("an", b.dataset.r === id); kopfZeile();
    if (netzAb) { netzAb(); netzAb = null; }
    inhalt.replaceChildren(); if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
    if (id === "gedaechtnis") netzAb = zeigeNetz(inhalt, { fs, db, uid }); else ansichten[id]();
  }
  const neu = () => { kopfZeile(); if (aktiv === "auftraege" && brettBox && brettBox.isConnected) { brettBox.replaceChildren(el("h4", "Auftragsbrett"), brett(false)); return; } if (aktiv !== "gedaechtnis") { const y = scrollY; inhalt.replaceChildren(); ansichten[aktiv](); scrollTo(0, y); } };

  /* ---- Überblick ---- */
  function fristen() {
    const heute = new Date(new Date().toDateString()).getTime(), l = [];
    for (const k of Object.values(D.netz.knoten || {})) if (k.typ === "termin") for (const f of [k.n, ...(k.f || [])]) { const m = /(\d{4})-(\d{2})-(\d{2})/.exec(f || ""); if (m) { const t = new Date(+m[1], +m[2] - 1, +m[3]).getTime(); if (t >= heute) l.push({ t, id: Object.keys(D.netz.knoten).find((i) => D.netz.knoten[i] === k), n: k.n, tage: Math.round((t - heute) / 864e5) }); break; } }
    return l.sort((a, b) => a.t - b.t);
  }
  const SP = [["offen", "Offen"], ["arbeit", "In Arbeit"], ["frage", "Frage an dich"], ["erledigt", "Erledigt"]];
  function brett(klein) {
    const k = el("div", "", "cols");
    for (const [st, n] of SP) { const sp = el("div", "", "col"); sp.append(el("h5", n)); const l = D.auf.filter((x) => (x.s || "offen") === st).slice(0, klein ? 4 : 50);
      for (const x of l) { const c = el("div", "", "card"); if (!klein) { const w = el("button", "×", "x"); w.title = "Ausblenden"; w.onclick = () => fs.updateDoc(ref("auftraege"), new fs.FieldPath("eintraege", x.id, "weg"), true); c.append(w); }
        c.append(document.createTextNode((x.x || "").slice(0, klein ? 70 : 600)), el("span", " " + (x.an || "egal") + (x.p ? " · " + x.p : ""), "leise mono"));
        if (!klein) { if (x.e) c.append(el("p", (x.wer ? x.wer + ": " : "") + x.e, "leise")); if (st === "erledigt") c.append(el("p", x.b ? "Beleg: " + x.b : "ohne Beleg", "leise")); if (x.u) c.append(el("p", "Übergabe: " + x.u, "leise")); if (x.r) c.append(el("p", x.r, "leise")); } sp.append(c); }
      if (!l.length) sp.append(el("span", "–", "leise")); k.append(sp); }
    return k;
  }
  ansichten.ueberblick = () => {
    const jetzt = Date.now(), l = fristen(), offenAuf = D.auf.filter((x) => x.s !== "erledigt");
    const k = el("div", "", "tiles");
    for (const p of PROJEKTE) {
      const ev = D.log.filter((e) => e.p === p.id), woche = ev.filter((e) => jetzt - e.t < WOCHE), auf = offenAuf.filter((x) => x.p === p.id), t = el("div", "", "tile"), h = el("h4", p.name);
      const rot = D.auf.some((x) => x.p === p.id && x.s === "frage"); h.append(el("span", rot ? "Frage" : auf.length ? auf.length + " offen" : ev[0] && jetzt - ev[0].t < 864e5 ? "aktiv" : "ruhig", "pill" + (rot ? " w" : auf.length ? "" : " o")));
      t.append(h, el("span", p.text, "mono"), el("span", "Zuletzt: " + (ev[0] ? vor(ev[0].t) + " · " + ev[0].wer : "nichts aufgezeichnet"), "mono"), el("span", woche.length + " Aufrufe in 7 Tagen", "mono"));
      if (p.id === "studium") { const f = l[0]; if (f) t.append(el("span", (f.tage === 0 ? "heute" : "in " + f.tage + " Tagen") + ": " + f.n.replace(/\s*\d{4}-\d{2}-\d{2}\s*/, " ").trim(), "mono frist" + (f.tage <= 3 ? " bald" : ""))); }
      const z = el("span", "", "mono"); if (p.seite) z.append(el("a", "Seite", "", { href: p.seite, target: "_blank", rel: "noopener" }), document.createTextNode(" "));
      if (p.repo) z.append(el("a", "Code", "", { href: "https://github.com/" + p.repo, target: "_blank", rel: "noopener" })); t.append(z); k.append(t);
    }
    const zwei = el("div", "", "two"), feed = el("div", "", "panel"), br = el("div", "", "panel"), ul = el("ul", "", "feed");
    feed.append(el("h4", "Hintergrund (live)"), ul); for (const e of D.log.slice(0, 8)) { const li = el("li", "", e.ok === false ? "fehler" : ""); li.append(el("time", new Date(e.t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })), document.createTextNode(e.wer + " · " + e.w + (e.p ? " · " + e.p : ""))); ul.append(li); }
    if (!D.log.length) ul.append(el("li", "noch nichts aufgezeichnet"));
    br.append(el("h4", "Auftragsbrett"), brett(true)); zwei.append(feed, br);
    const kis = el("div", "", "panel"); kis.append(el("h4", "KIs"));
    for (const [w, n] of KIS) { const mein = D.log.find((e) => e.wer === w), u = D.nutzung[w], p = el("p"); p.append(el("span", "●", "punkt " + (mein && jetzt - mein.t < 36e5 ? "gruen" : mein && jetzt - mein.t < 864e5 ? "gelb" : "grau")), document.createTextNode(" " + n + ": zuletzt " + (mein ? vor(mein.t) : "nie gesehen") + (u && typeof u.p === "number" ? " · " + Math.round(u.p) + " % gemeldet" : ""))); kis.append(p); }
    const fr = el("div", "", "panel"); fr.append(el("h4", "Fristen"), ...(l.length ? l.slice(0, 5).map((x) => el("p", x.n + " · " + (x.tage === 0 ? "heute" : "in " + x.tage + " Tagen"), "frist" + (x.tage <= 3 ? " bald" : ""))) : [el("p", "Noch keine.", "leise")]));
    const zwei2 = el("div", "", "two"); zwei2.append(kis, fr);
    // Startseite (13.12.2026): oben Fristen mit Countdown und offene Punkte je Projekt (Gedächtnisknoten vom Typ frage/aufgabe), darunter wie bisher.
    const oben = el("div", "", "two"), fp = el("div", "", "panel"), op = el("div", "", "panel");
    fp.append(el("h4", "Nächste Fristen"), ...(l.length ? l.slice(0, 6).map((x) => { const r = el("p", "", "frist" + (x.tage <= 3 ? " bald" : "")); r.append(el("span", new Date(x.t).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }) + "  ", "mono"), document.createTextNode(x.n.replace(/\s*\d{4}-\d{2}-\d{2}\s*/, " ").trim() + " · " + (x.tage === 0 ? "heute" : x.tage === 1 ? "morgen" : "in " + x.tage + " Tagen"))); return r; }) : [el("p", "Keine Fristen im Gedächtnis (Knoten vom Typ termin mit Datum JJJJ-MM-TT).", "leise")]));
    op.append(el("h4", "Offene Punkte"));
    const punkte = Object.values(D.netz.knoten || {}).filter((x) => x.typ === "frage" || x.typ === "aufgabe");
    for (const pr of PROJEKTE) { const mine = punkte.filter((x) => x.p === pr.id).slice(0, 4); if (mine.length) { op.append(el("p", pr.name, "mono")); for (const x of mine) op.append(el("p", "• " + x.n, "")); } }
    const ohneP = punkte.filter((x) => !PROJEKTE.some((pr) => pr.id === x.p)).slice(0, 4); if (ohneP.length) { op.append(el("p", "Allgemein", "mono")); for (const x of ohneP) op.append(el("p", "• " + x.n, "")); }
    if (!punkte.length) op.append(el("p", "Nichts offen. Offene Punkte stehen im Gedächtnis als Knoten vom Typ frage oder aufgabe (Feld p = Projekt).", "leise"));
    oben.append(fp, op);
    // Abholen (14.12.2026): Stand des automatischen Abrufs (GitHub-Ablauf „Neue Vorlesungen“, Repo öffentlich, ohne Anmeldung lesbar)
    const ab = el("div", "", "panel"); ab.append(el("h4", "Abholen (OLAT, Moodle)")); const abz = el("p", "Lade …", "leise"); ab.append(abz);
    fetch("https://api.github.com/repos/fabianch24/klausurtrainer/actions/workflows/vorlesungen.yml/runs?per_page=5").then((r) => r.ok ? r.json() : Promise.reject(r.status)).then((j) => {
      const l = j.workflow_runs || [], fertig = l.find((x) => x.status === "completed"), laeuft = l.some((x) => x.status !== "completed");
      if (!fertig) { abz.textContent = "Noch kein Lauf."; return; }
      const min = Math.round((Date.now() - Date.parse(fertig.updated_at)) / 6e4), t = min < 90 ? "vor " + min + " Min." : min < 2880 ? "vor " + Math.round(min / 60) + " Std." : "vor " + Math.round(min / 1440) + " Tagen";
      abz.className = fertig.conclusion === "success" && min < 600 ? "" : "frist bald";
      abz.textContent = "Letzter Lauf " + t + (fertig.conclusion === "success" ? " (grün)" : " (" + (fertig.conclusion || "?") + ")") + (laeuft ? " · ein Lauf ist unterwegs" : "") + ". Die KI-Zentrale startet ihn selbst, wenn er über 3 Stunden fehlt.";
    }).catch(() => { abz.textContent = "Stand gerade nicht abrufbar."; });
    inhalt.append(oben, k, zwei, zwei2, ab);
  };
  // Studium (ab 13.12.2026): alle Fristen mit Countdown und Einzelheiten, Pflichten (Gedächtnisknoten typ pflicht) und die Planungszettel in der Ablage
  const ZETTEL = ["Fristen und Pflichten WiSe 2026-27.md", "Lernplan Klausuren Februar 2027.md", "Vorbereitung BW-A Sb1 Aufgabe 4.md", "Vorbereitung LitDid Selbsteinschaetzung 2.md"];
  ansichten.fristen = () => {
    const l = fristen(), p = el("div", "", "panel"), knoten = Object.values(D.netz.knoten || {});
    p.append(el("h4", "Fristen und Termine"));
    if (!l.length) p.append(el("p", "Keine Fristen im Gedächtnis (Knoten vom Typ termin mit Datum JJJJ-MM-TT).", "leise"));
    for (const x of l) {
      const k = knoten.find((y) => y.n === x.n), info = k && (k.f || []).find((f) => !/^\d{4}-\d{2}-\d{2}$/.test(String(f).trim())), r = el("p", "", "frist" + (x.tage <= 3 ? " bald" : ""));
      r.append(el("span", new Date(x.t).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "2-digit" }) + "  ", "mono"), document.createTextNode(x.n.replace(/\s*\d{4}-\d{2}-\d{2}\s*/, " ").trim() + " · " + (x.tage === 0 ? "heute" : x.tage === 1 ? "morgen" : "in " + x.tage + " Tagen")));
      if (x.id) { const ok = el("button", "erledigt", "ghost"); ok.type = "button"; ok.onclick = () => fs.updateDoc(ref("ki-gedaechtnis"), new fs.FieldPath("knoten", x.id, "typ"), "erledigt").catch(() => {}); r.append(document.createTextNode(" "), ok); } // ab 14.12.2026: Frist abhaken (Knoten bleibt, zählt nicht mehr als Frist)
      p.append(r); if (info) p.append(el("p", info, "leise"));
    }
    // ab 14.12.2026: Frist direkt eintragen (Gedächtnisknoten typ termin, p studium)
    const nf = el("form", "", "neu-frist"), fn = el("input", "", "", { placeholder: "Neue Frist, z. B. Sb1 Abgabe 5", maxlength: "60" }), fd = el("input", "", "", { type: "date" }), fk = el("button", "Eintragen"); fk.type = "submit";
    nf.onsubmit = async (ev) => { ev.preventDefault(); const nm = fn.value.trim(), d = fd.value; if (!nm || !d) return;
      const id = nm.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "frist";
      try { await fs.setDoc(ref("ki-gedaechtnis"), { knoten: { [id]: { n: nm + " " + d, typ: "termin", p: "studium", a: [], f: [d], z: 1, t: Date.now(), w: "fabian" } }, t: Date.now() }, { merge: true }); fn.value = ""; } catch (x) { fn.placeholder = "Nicht gespeichert: " + x.code; } };
    nf.append(fn, fd, fk); p.append(nf);
    const pf = el("div", "", "panel"); pf.append(el("h4", "Pflichten"));
    const pflichten = knoten.filter((k) => k.typ === "pflicht");
    for (const k of pflichten) { pf.append(el("p", k.n.replace(/^Pflicht\s*/, ""), "mono")); for (const f of (k.f || []).slice(0, 4)) pf.append(el("p", "• " + f)); }
    if (!pflichten.length) pf.append(el("p", "Noch keine Pflichten im Gedächtnis (Knoten vom Typ pflicht).", "leise"));
    const zt = el("div", "", "panel"); zt.append(el("h4", "Planungszettel"), el("p", "In Dokumente\\Claude\\Studium\\Claude\\Organisation (Drive › Mein Computer › Claude › Studium › Claude › Organisation):", "leise"));
    for (const z of ZETTEL) zt.append(el("p", "• " + z));
    zt.append(el("p", "Neue Aufgabenblätter in Drive › Studium ablegen, dann prüft Claude Frist, Gruppenpflicht und versteckte KI-Anweisungen.", "leise"));
    inhalt.append(p, pf, zt);
  };
  ansichten.nutzung = () => {
    const p = el("div", "", "panel"); p.append(el("h4", "Nutzung (gemeldet, nicht gemessen)"));
    for (const [w, n] of KIS) { const u = D.nutzung[w], pr = u && typeof u.p === "number" ? Math.min(100, u.p) : null, r = el("div"); r.append(el("p", n + ": " + (pr == null ? "unbekannt" : Math.round(pr) + " % verbraucht") + (u && u.h ? " · " + u.h : "") + (u ? " · gemeldet " + vor(u.t) : ""))); const bar = el("div", "", "bar"), i = el("i"); i.style.width = (pr || 0) + "%"; bar.append(i); r.append(bar); p.append(r); }
    const heute = D.log.filter((e) => Date.now() - e.t < 864e5).length; p.append(el("p", "Werkzeug-Aufrufe in 24 Stunden: " + heute + " (Gemini-Tageslimits zählt die KI-Zentrale noch nicht).", "leise"), el("p", "Abo-Kontingente von Claude und ChatGPT lassen sich von außen nicht abfragen; jede KI meldet mit nutzung_melden.", "leise")); inhalt.append(p);
  };
  function zeile(e) { const li = el("li", "", e.ok === false ? "fehler" : ""); li.append(el("time", zeit(e.t)), document.createTextNode(e.wer + " · " + e.w + (e.p ? " · " + e.p : "") + (e.q ? " · „" + e.q + "“" : "") + (e.ok === false ? " · Fehler" : ""))); return li; }

  /* ---- Hintergrund ---- */
  const F = { wer: "", p: "" };
  /* ---- Videos (ab 13.12.2026): MP4 an die Gemini-Dateischnittstelle geben, Claude sieht sie mit video_ansehen (datei) oder video_lernzettel ---- */
  const hochgeladen = [];
  ansichten.videos = () => {
    const p = el("div", "", "panel"), f = el("input", "", "", { type: "file", accept: "video/*,image/*,.mp4,.mov,.m4v,.webm" }), st = el("p", "", "leise"), bar = el("div", "", "bar"), balken = el("i"), liste = el("div");
    bar.append(balken); bar.style.display = "none";
    p.append(el("h4", "Video oder Bild hochladen"), el("p", "Für Videos und Bilder ohne öffentliche Adresse (bis 500 MB). Gemini behält die Datei 48 Stunden. Danach zu Claude sagen: „Sieh dir das Video (oder Bild) files/… an“ oder „Mach daraus einen Lernzettel“.", "leise"), f, bar, st);
    const zeigeListe = () => { liste.replaceChildren(); for (const v of hochgeladen) { const r = el("p"); r.append(el("span", v.name + " · ", "mono"), el("code", v.datei), document.createTextNode(" · gültig bis " + String(v.bis).slice(0, 16).replace("T", " ") + " UTC")); liste.append(r); } };
    f.onchange = async () => {
      const d = f.files && f.files[0]; if (!d) return;
      if (d.size > 500e6) { st.textContent = "Zu groß (höchstens 500 MB)."; return; }
      const kopf = async () => ({ authorization: "Bearer " + await idToken() });
      try {
        bar.style.display = ""; balken.style.width = "0%"; st.textContent = "Starte …";
        const s0 = await fetch("/api/video/start", { method: "POST", headers: { ...(await kopf()), "content-type": "application/json" }, body: JSON.stringify({ name: d.name, groesse: d.size, typ: d.type || (/\.(jpe?g|png|webp|gif|heic)$/i.test(d.name) ? "image/jpeg" : "video/mp4") }) });
        const j0 = await s0.json(); if (!s0.ok) throw new Error(j0.meldung || s0.status);
        const STUECK = 4 * 1024 * 1024; let off = 0, ergebnis = null;
        while (off < d.size) {
          const ende = Math.min(off + STUECK, d.size), letzte = ende >= d.size, blob = d.slice(off, ende);
          let r, versuch = 0;
          for (;;) { r = await fetch("/api/video/chunk?offset=" + off + "&ende=" + (letzte ? 1 : 0) + "&ziel=" + encodeURIComponent(j0.ziel), { method: "POST", headers: await kopf(), body: blob }); if (r.ok || ++versuch >= 3) break; await new Promise((ok) => setTimeout(ok, 1500 * versuch)); }
          const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.meldung || r.status);
          if (letzte) ergebnis = j; off = ende; balken.style.width = Math.round(off / d.size * 100) + "%"; st.textContent = Math.round(off / 1e6) + " von " + Math.round(d.size / 1e6) + " MB";
        }
        hochgeladen.unshift({ name: d.name, datei: ergebnis.datei, bis: ergebnis.bis || "" }); st.textContent = "Fertig: " + ergebnis.datei; zeigeListe();
      } catch (e) { st.textContent = "Fehlgeschlagen: " + (e && e.message ? e.message : e); }
      f.value = "";
    };
    inhalt.append(p, liste); zeigeListe();
  };
  ansichten.hintergrund = () => {
    const sel = (name, opt) => { const s = el("select"); s.append(new Option(name + ": alle", "")); for (const [v, n] of opt) s.append(new Option(n, v)); s.value = F[name === "KI" ? "wer" : "p"]; s.onchange = () => { F[name === "KI" ? "wer" : "p"] = s.value; neu(); }; return s; };
    const fz = el("div", "", "zeile"); fz.append(sel("KI", [...KIS, ["ki", "unbekannt"]]), sel("Projekt", PROJEKTE.map((p) => [p.id, p.name])));
    const l = D.log.filter((e) => (!F.wer || e.wer === F.wer) && (!F.p || e.p === F.p)), tage = {}; for (const e of D.log) { const d = new Date(e.t).toLocaleDateString("de-DE"); tage[d] = (tage[d] || 0) + 1; }
    const hoch = {}; for (const e of D.log) hoch[e.w] = (hoch[e.w] || 0) + 1;
    const st = el("div", "", "panel"); st.append(el("h4", D.log.length + " Aufrufe aufgezeichnet"), el("p", "Häufigste Werkzeuge: " + Object.entries(hoch).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, c]) => n + " ×" + c).join(" · "), "leise"),
      el("p", "Pro Tag: " + Object.entries(tage).slice(0, 7).map(([d, c]) => d.slice(0, 6) + " ×" + c).join(" · "), "leise"), el("p", "Aufgezeichnet werden nur Zeit, KI, Werkzeug, Projekt, Dauer und ein kurzer Anfangstext, keine Antworten. Es bleiben die letzten 300.", "leise"));
    const liste = el("div", "", "panel"), ul = el("ul", "", "feed"); liste.append(el("h4", "Aufrufe"), ul); ul.append(...(l.length ? l.slice(0, 150).map(zeile) : [el("li", "Nichts aufgezeichnet.")]));
    inhalt.append(st, fz, liste);
  };

  /* ---- Aufträge ---- */
  ansichten.auftraege = () => {
    const t = el("textarea"); t.placeholder = "Was soll erledigt werden? z. B. „Im Kraftbuch die Pausen-Uhr größer machen“";
    const an = el("select"), pr = el("select"); for (const [w, n] of [["egal", "Für: egal wer"], ["claude", "Für: Claude"], ["codex", "Für: Codex"], ["gemini", "Für: Gemini (kostenlos, ohne PC)"], ["auto", "Für: automatisch (Router)"]]) an.append(new Option(n, w));
    pr.append(new Option("Projekt: keins", "")); for (const p of PROJEKTE) pr.append(new Option("Projekt: " + p.name, p.id));
    const los = el("button", "Auftrag senden", "ak"), z = el("div", "", "zeile"); z.append(an, pr, los); const fehlerZ = el("p", "", "leise");
    los.onclick = async () => { const x = t.value.trim(); if (!x) return; los.disabled = true; const id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      try { await fs.setDoc(ref("auftraege"), { eintraege: { [id]: { x: x.slice(0, 8000), an: an.value, s: "offen", t: Date.now(), ...(pr.value ? { p: pr.value } : {}) } } }, { merge: true }); t.value = ""; }
      catch (e) { fehlerZ.textContent = "Nicht gespeichert: " + e.code; } los.disabled = false; };
    const p = el("div", "", "panel"); p.append(el("h4", "Neuer Auftrag"), t, z, fehlerZ); const b2 = el("div", "", "panel"); brettBox = b2; b2.append(el("h4", "Auftragsbrett"), brett(false));
    inhalt.append(p, b2);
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
