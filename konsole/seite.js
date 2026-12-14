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
  const ref = (n) => fs.doc(db, "nutzer", uid, "daten", n), D = { log: [], auf: [], nutzung: {}, netz: { knoten: {} } }, ansichten = {};
  let netzAb = null, brettBox = null;
  const wf = el("div", "", "wf neo"), bar = el("div", "", "wf-bar"), inhalt0 = el("div", "", "wf-main"); let inhalt = inhalt0;
  wf.append(bar, inhalt0); box.replaceChildren(wf);
  const sekt = {}, mk = (id, cls) => (sekt[id] = el("div", "", "sek s-" + id + (cls ? " " + cls : "")));
  const uhr = el("span", "", "rechts uhr"), tick = () => { uhr.textContent = new Date().toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }); }; tick(); const uhrId = setInterval(tick, 1000);
  // Eigene Seiten eingebettet (ab 14.12.2026, Fabian): Knöpfe in der Kopfzeile öffnen die Seite als Fenster über der Konsole (Frame wird erst dann geladen und beim Schließen entfernt); Claude/ChatGPT/Gemini lassen sich nicht einbetten, ihre Knöpfe öffnen einen neuen Tab.
  const SEITEN = [["Klausurtrainer", "https://prufungstrainer.netlify.app"], ["Kraftbuch", "https://fabians-kraftbuch.netlify.app"]], START = [["Claude", "https://claude.ai"], ["ChatGPT", "https://chatgpt.com"], ["Gemini", "https://gemini.google.com"]];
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
    kopf.append(el("b", name), el("a", "In neuem Tab öffnen", "", { href: url, target: "_blank", rel: "noopener" }), x);
    fenster = el("div", "", "einbett"); fenster.append(kopf, fr); wf.append(fenster); kopfZeile();
  };
  const kopfZeile = () => { const kn = (n, f, an) => { const b = el("button", n, "bar-knopf" + (an ? " an" : "")); b.type = "button"; b.onclick = f; return b; };
    bar.replaceChildren(el("b", "KI-Zentrale"), ...SEITEN.map(([n, u]) => kn(n, () => oeffne(n, u), offen === n)), ...START.map(([n, u]) => kn(n + " ↗", () => popup(n, u))),
      el("span", KIS.filter(([w]) => D.nutzung[w] && typeof D.nutzung[w].p === "number").map(([w, n]) => n.split("/")[0] + " " + Math.round(D.nutzung[w].p) + " %").join(" · "), ""), el("span", email || "", "rechts"), uhr); };
  const bau = (id) => { const c = sekt[id]; if (!c) return; c.replaceChildren(); inhalt = c; try { ansichten[id](); } finally { inhalt = inhalt0; } };
  let neuZeit = 0; // Datenänderungen bündeln: höchstens alle 400 ms neu zeichnen
  const neuJetzt = () => { neuZeit = 0; kopfZeile(); bau("ki"); if (brettBox && brettBox.isConnected) brettBox.replaceChildren(el("h4", "Auftragsbrett"), brett(false)); bau("hintergrund"); };
  const neu = () => { if (!neuZeit) neuZeit = setTimeout(neuJetzt, 400); };

  /* ---- Überblick ---- */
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
  ansichten.ki = () => {
    const jetzt = Date.now();
    const kis = el("div", "", "panel"); kis.append(el("h4", "KIs"));
    for (const [w, n] of KIS) { const mein = D.log.find((e) => e.wer === w), u = D.nutzung[w], p = el("p"); p.append(el("span", "●", "punkt " + (mein && jetzt - mein.t < 36e5 ? "gruen" : mein && jetzt - mein.t < 864e5 ? "gelb" : "grau")), document.createTextNode(" " + n + ": zuletzt " + (mein ? vor(mein.t) : "nie gesehen") + (u && typeof u.p === "number" ? " · " + Math.round(u.p) + " % gemeldet" : ""))); kis.append(p); }
    inhalt.append(kis); ansichten.nutzung();
  };
  ansichten.nutzung = () => {
    // Ab 14.12.2026 (Fabian: echte Nutzung): oben nur Gezähltes (Aufrufe je KI und je kostenlosem Modell aus dem Protokoll), darunter Gemeldetes (von der KI selbst, nicht gemessen)
    const p = el("div", "", "panel"), d0 = new Date(new Date().toDateString()).getTime(), n7 = Date.now() - WOCHE;
    p.append(el("h4", "Nutzung · gezählt"));
    for (const [w, n] of KIS) { const heute = D.log.filter((e) => e.wer === w && e.t >= d0).length, woche = D.log.filter((e) => e.wer === w && e.t >= n7).length; p.append(el("p", n + ": " + heute + " Aufrufe heute · " + woche + " in 7 Tagen")); }
    const mod = {}; for (const e of D.log) if (e.m && e.t >= d0) for (const m of String(e.m).split(",")) mod[m] = (mod[m] || 0) + 1;
    const ml = Object.entries(mod).sort((a, b) => b[1] - a[1]);
    p.append(el("p", ml.length ? "Kostenlose Modelle heute: " + ml.map(([m, c]) => m + " ×" + c).join(" · ") : "Kostenlose Modelle heute: noch nichts gezählt (zählt ab jetzt mit).", "leise"));
    const gem = KIS.filter(([w]) => D.nutzung[w] && typeof D.nutzung[w].p === "number");
    if (gem.length) p.append(el("h4", "Gemeldet (von der KI selbst)"));
    for (const [w, n] of gem) { const u = D.nutzung[w], pr = Math.min(100, u.p), alt = Date.now() - u.t > 864e5, r = el("div"); r.append(el("p", n + ": " + Math.round(pr) + " % verbraucht" + (u.h ? " · " + u.h : "") + " · gemeldet " + vor(u.t) + (alt ? " (veraltet)" : ""))); const bar = el("div", "", "bar"), i = el("i"); i.style.width = pr + "%"; bar.append(i); r.append(bar); p.append(r); }
    p.append(el("p", "Claude-Abo und Codex haben keine öffentliche Abfrage: genau sehen nur claude.ai › Einstellungen › Nutzung und Codex /status." + (gem.length ? " Prozent oben = Meldungen der KI, keine Messung." : ""), "leise")); inhalt.append(p);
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
      el("p", "Pro Tag: " + Object.entries(tage).slice(0, 7).map(([d, c]) => d.slice(0, 6) + " ×" + c).join(" · "), "leise"));
    if (!D.log.length) { inhalt.append(el("p", "Noch keine Aufrufe aufgezeichnet.", "leise")); return; }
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
  inhalt0.append(mk("ki"), mk("netz", "netz-sek"), mk("auftraege"), mk("hintergrund"), mk("videos"));
  bau("ki"); bau("auftraege"); bau("hintergrund"); bau("videos"); netzAb = zeigeNetz(sekt.netz, { fs, db, uid });
  return () => { clearInterval(uhrId); clearTimeout(neuZeit); abos.forEach((a) => a()); if (netzAb) netzAb(); };
}
