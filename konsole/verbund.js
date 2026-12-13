// Seite /verbund: Warteschlange des KI-Verbunds. Zeigt Aufträge, Schritte, Antworten, Status und Fehler live aus Firestore (nutzer/<uid>/daten/verbund),
// legt neue Aufträge an (mit Schutz vor Doppelten), bricht ab und stellt die Grenzen ein. Eigene Stile, damit sie die Konsole nicht berühren.
import * as V from "/verbund-kern.js";
const el = (t, x, k) => { const e = document.createElement(t); if (x != null && x !== "") e.textContent = x; if (k) e.className = k; return e; };
const KI = { claude: "Claude", codex: "Codex", gemini: "Gemini" }, ROLLE = { bearbeiten: "schreibt", pruefen: "prüft", ueberarbeiten: "überarbeitet", zusammen: "führt zusammen" };
const STAND = { offen: "wartet", laeuft: "läuft", erledigt: "erledigt", fehler: "Fehler", abbruch: "abgebrochen" }, SS = { wartet: "wartet", laeuft: "läuft", fertig: "fertig", fehler: "Fehler" };
const CSS = `.vb{color:#1d2433}.vb h1{font-size:1.4rem;margin:0}.vb h2{font-size:1.05rem;margin:18px 0 6px}.vb .leise{color:#5b6475;font-size:.9rem}.vb .k{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}
.vb .box{background:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 3px 0 #d9d2c3;margin:10px 0}.vb textarea,.vb select,.vb input{font:inherit;border:1px solid #d9d2c3;border-radius:10px;padding:8px;background:#fff;color:inherit;box-sizing:border-box}
.vb textarea{width:100%;min-height:90px}.vb button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:8px 14px;cursor:pointer;background:#0f8a84;color:#fff}.vb button.l{background:#e8e3d8;color:#1d2433}.vb button.r{background:#b3261e}
.vb label{display:flex;flex-direction:column;font-size:.85rem;gap:2px}.vb .s{font-size:.78rem;font-weight:700;border-radius:8px;padding:2px 8px;background:#e8e3d8}.vb .s.laeuft{background:#fde9b8}.vb .s.erledigt,.vb .s.fertig{background:#c8ecd0}.vb .s.fehler,.vb .s.abbruch{background:#f8c9c0}
.vb pre{white-space:pre-wrap;word-break:break-word;background:#f4f1ea;border-radius:10px;padding:8px;margin:6px 0;font:inherit;font-size:.92rem;max-height:340px;overflow:auto}.vb .ket{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.vb .ch{font-size:.8rem;border:1px solid #d9d2c3;border-radius:999px;padding:2px 10px}
.vb .ok{color:#1e9e4a}.vb .gelb{color:#d9a400}.vb .rot{color:#b3261e;font-weight:700}.vb .zu{background:none;color:#2f6fde;padding:0;font-weight:600}
@media(prefers-color-scheme:dark){.vb{color:#e8ebf2}.vb .box{background:#202632;box-shadow:none}.vb textarea,.vb select,.vb input{background:#202632;border-color:#2c3342}.vb pre{background:#151922}.vb .leise{color:#a9b1c2}.vb .s,.vb button.l{background:#2c3342;color:#e8ebf2}.vb .ch{border-color:#2c3342}}`;
const wann = (t) => (t ? new Date(t).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "–");

export function starte(box, { fs, db, uid, email }) {
  const ref = fs.doc(db, "nutzer", uid, "daten", "verbund"); let D = { eintraege: {}, einst: {}, arbeiter: {} }, offen = new Set(), meldung = "";
  const st = document.createElement("style"); st.textContent = CSS; const w = el("div", "", "vb"); box.replaceChildren(st, w);
  const speichere = (teil) => fs.setDoc(ref, teil, { merge: true });
  function zeichne() {
    const E = V.einstellungen(D.einst), jetzt = Date.now(), nutz = V.heutigeNutzung(D.eintraege, jetzt), kopf = el("div", "", "k"); kopf.style.cssText = "justify-content:space-between;align-items:baseline";
    kopf.append(el("h1", "KI-Verbund"), el("span", email + " · ", "leise")); const zur = el("a", "← Konsole"); zur.href = "/konsole"; kopf.lastChild.append(zur);
    const teile = [kopf];
    // Arbeiter und KIs
    const ab = el("div", "", "box"), ar = Object.entries(D.arbeiter || {});
    ab.append(el("b", "Server-Arbeiter"));
    if (!ar.length) ab.append(el("p", "Noch kein Arbeiter gemeldet. Aufträge bleiben gespeichert und starten, sobald der Server läuft (server/README.md).", "leise"));
    for (const [name, a] of ar) { const lebt = jetzt - a.t < 150000, z = el("p"); z.append(el("span", (lebt ? "● " : "○ ") + name, lebt ? "ok" : "rot"), document.createTextNode(lebt ? " läuft, zuletzt " + wann(a.t) : " meldet sich nicht (zuletzt " + wann(a.t) + ")"));
      for (const [ki, s] of Object.entries(a.kis || {})) { const t = el("span", " · " + KI[ki] + ": " + (s.z === "ok" ? "bereit" : s.z === "login" ? "Anmeldung abgelaufen" : s.z === "limit" ? "Kontingent leer bis " + wann(s.bis) : "Fehler") + (s.laeuft ? " (arbeitet)" : ""), s.z === "ok" ? "" : "rot"); z.append(t); } ab.append(z); }
    const pz = el("div", "", "k"), pause = el("button", E.pause ? "Verbund fortsetzen" : "Alles pausieren", E.pause ? "" : "l"); pause.onclick = () => speichere({ einst: { pause: !E.pause } }); pz.append(pause);
    for (const ki of V.KIS) { const l = el("label", KI[ki] + " pro Tag (heute " + nutz[ki] + ")"), i = el("input"); i.type = "number"; i.min = 0; i.max = 500; i.value = E.taeglich[ki]; i.style.width = "90px"; i.onchange = () => speichere({ einst: { taeglich: { [ki]: Math.max(0, Math.min(500, +i.value || 0)) } } }); l.append(i); pz.append(l); }
    ab.append(pz); if (E.pause) ab.append(el("p", "Pausiert: es startet nichts Neues.", "rot")); teile.push(ab);
    // Neuer Auftrag
    const nf = el("div", "", "box"), tx = el("textarea"), ti = el("input"), modus = el("select"), ki1 = el("select"), pr = el("select"), ru = el("input"), mi = el("input"), msg = el("p", meldung, "leise");
    tx.placeholder = "Auftrag, z. B. „Erkläre die Selbstwirksamkeitstheorie in 10 Sätzen für eine Hausarbeit“"; ti.placeholder = "Titel (optional)"; ti.style.width = "100%";
    for (const [v, n] of [["einzeln", "eine KI"], ["pruefen", "KI schreibt, andere prüft (Gegenprüfung)"], ["parallel", "mehrere KIs antworten, eine fasst zusammen"]]) { const o = el("option", n); o.value = v; modus.append(o); }
    for (const s of [ki1, pr]) for (const k of V.KIS) { const o = el("option", KI[k]); o.value = k; s.append(o); } pr.value = "codex"; ru.type = mi.type = "number"; ru.value = 2; ru.min = 0; ru.max = V.HART.runden; mi.value = 60; mi.min = 1; mi.max = V.HART.minuten; ru.style.width = mi.style.width = "80px";
    const kk = el("div", "", "k"); const l = (t, x) => { const e = el("label", t); e.append(x); return e; }; kk.append(l("Ablauf", modus), l("Schreibt (bei „mehrere“: alle ausgewählten)", ki1), l("Prüft", pr), l("Prüfrunden höchstens", ru), l("Zeitgrenze in Minuten", mi));
    const senden = el("button", "Abschicken"); senden.onclick = async () => {
      try { const m = modus.value, kis = m === "parallel" ? V.KIS : [ki1.value]; const j = V.neuerAuftrag({ x: tx.value, titel: ti.value, modus: m, kis, pruefer: pr.value, zusammen: ki1.value, runden: ru.value, minuten: mi.value }, Date.now());
        if (V.doppelt(D.eintraege, j)) { meldung = "Das gleiche steht schon in der Liste (Schutz vor Doppelten, 10 Minuten)."; return zeichne(); }
        await speichere({ eintraege: { [j.id]: j } }); tx.value = ti.value = ""; meldung = "Abgeschickt: " + j.id; } catch (e) { meldung = String(e.message || e); } zeichne(); };
    modus.onchange = () => { pr.disabled = modus.value !== "pruefen"; ru.disabled = modus.value !== "pruefen"; ki1.disabled = false; }; modus.onchange();
    nf.append(el("b", "Neuer Auftrag"), tx, ti, kk, senden, msg); teile.push(nf);
    // Liste
    teile.push(el("h2", "Aufträge"));
    const liste = Object.values(D.eintraege || {}).filter(Boolean).sort((a, b) => b.t - a.t);
    if (!liste.length) teile.push(el("p", "Noch keine Aufträge.", "leise"));
    for (const j of liste) {
      const c = el("div", "", "box"), kopfZ = el("div"); kopfZ.append(el("b", j.titel || j.id), document.createTextNode(" "), el("span", STAND[j.s] || j.s, "s " + j.s), el("span", " " + wann(j.t) + " · " + j.id, "leise"));
      const ket = el("div", "", "ket"); for (const s of j.sch || []) ket.append(el("span", KI[s.ki] + " " + (ROLLE[s.rolle] || s.rolle) + ": " + (SS[s.s] || s.s) + (s.v ? " (Versuch " + (s.v + 1) + ")" : "") + (s.s === "wartet" && s.nach > jetzt ? " ab " + wann(s.nach) : ""), "ch s " + s.s));
      c.append(kopfZ, ket);
      if (j.grund) c.append(el("p", j.grund, j.s === "fehler" ? "rot" : "leise"));
      for (const s of j.sch || []) if (s.f && s.s !== "fertig") c.append(el("p", "Hinweis " + KI[s.ki] + ": " + s.f, s.s === "fehler" ? "rot" : "gelb"));
      if (j.e) { c.append(el("b", "Ergebnis")); c.append(el("pre", j.e)); }
      const auf = offen.has(j.id), zu = el("button", auf ? "Schritte ausblenden" : "Schritte und Text ansehen", "zu"); zu.onclick = () => { auf ? offen.delete(j.id) : offen.add(j.id); zeichne(); }; c.append(zu);
      if (auf) { c.append(el("pre", "Auftrag:\n" + j.x)); for (const s of j.sch || []) c.append(el("pre", "#" + s.n + " " + KI[s.ki] + " " + (ROLLE[s.rolle] || s.rolle) + (s.t1 ? " · " + Math.round((s.t1 - s.t0) / 1000) + " s" : "") + "\n" + (s.aus || "(noch keine Antwort)"))); }
      if (!V.istEnde(j)) { const x = el("button", "Abbrechen", "r"); x.style.marginLeft = "10px"; x.onclick = () => speichere({ eintraege: { [j.id]: { abbruch: true } } }); c.append(x); }
      teile.push(c);
    }
    w.replaceChildren(...teile);
  }
  const ab = fs.onSnapshot(ref, (s) => { const d = s.exists() ? s.data() : {}; D = { eintraege: d.eintraege || {}, einst: d.einst || {}, arbeiter: d.arbeiter || {} }; if (!document.activeElement || !["TEXTAREA", "INPUT", "SELECT"].includes(document.activeElement.tagName)) zeichne(); }, (e) => { w.replaceChildren(el("p", "Nicht lesbar: " + e.code + " (Firestore-Regeln für nutzer/<uid>/daten/verbund prüfen)", "rot")); });
  zeichne(); const iv = setInterval(() => { if (!document.activeElement || !["TEXTAREA", "INPUT", "SELECT"].includes(document.activeElement.tagName)) zeichne(); }, 30000);
  return () => { ab(); clearInterval(iv); };
}
