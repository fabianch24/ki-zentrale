/* Bearbeiten in der Konsole (ab 21.12.2026, Fabian: alle Infos von der Website aus bearbeitbar).
   Drei Teile, alle nur für Fabians Konto: (1) Gedächtnisknoten anlegen/ändern/löschen (Regeln, Fristen, Entscheidungen, Offenes …),
   (2) Aufträge anlegen/ändern/löschen, (3) Projektstand: UEBERGABE.md, CLAUDE.md, LIESMICH.md, konzept.md der Repos lesen und speichern (Server /api/repodatei).
   Leitlinie bleibt: nur Infos über KIs und Projekte, keine Lerninhalte der Apps. Quelle konsole/edit.js, bauen.py kopiert nach website/konsole-edit.js. */
export const TYPEN = { regel: "Regel", termin: "Frist / Termin", frage: "Offener Punkt (Frage)", aufgabe: "Offener Punkt (Aufgabe)", entscheidung: "Entscheidung", vorliebe: "Vorliebe", idee: "Idee", fakt: "Fakt", lektion: "Lektion", fehler: "Fehler", ziel: "Ziel", projekt: "Projekt", person: "Person", ort: "Ort", organisation: "Organisation", fach: "Fach", vorlesung: "Vorlesung", literatur: "Literatur", konzept: "Begriff", werkzeug: "Werkzeug", quelle: "Quelle", ordner: "Ordner", datei: "Datei", ding: "Sonstiges" };
export const PROJEKTE = { "": "(kein Projekt)", klausurtrainer: "Klausurtrainer", kraftbuch: "Kraftbuch", "ki-zentrale": "KI-Zentrale", studium: "Studium", volleyball: "Volleyball", privat: "Privat", allgemein: "Allgemein" };
// Der Server erlaubt nur diese Projekte im Netz (kern.mjs NETZ_PROJEKTE); Volleyball steht darum nur bei Dateien und Aufträgen.
const NETZ_P = ["", "klausurtrainer", "kraftbuch", "ki-zentrale", "studium", "privat", "allgemein"];
const GRUPPEN = [["regel", "Regeln", ["regel", "vorliebe"]], ["termin", "Fristen & Termine", ["termin"]], ["offen", "Offene Punkte", ["frage", "aufgabe"]], ["entsch", "Entscheidungen & Lektionen", ["entscheidung", "lektion", "fehler", "idee", "ziel"]], ["fakt", "Fakten", ["fakt", "projekt", "person", "ort", "organisation", "werkzeug", "quelle", "konzept", "ding"]]];
export const slug = (x) => String(x || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
export const el = (tag, txt, cls, attr) => { const e = document.createElement(tag); if (txt != null && txt !== "") e.textContent = txt; if (cls) e.className = cls; if (attr) for (const k in attr) e.setAttribute(k, attr[k]); return e; };
const knopf = (t, f, cls) => { const b = el("button", t, cls || "ghost"); b.type = "button"; b.onclick = f; return b; };
const feld = (label, c) => { const l = el("label", "", "ed-feld"); l.append(el("span", label, "leise"), c); return l; };
const auswahl = (opt, wert) => { const s = el("select"); for (const [v, n] of opt) s.append(new Option(n, v)); s.value = wert; return s; };

/* ---- Knoten ändern (reine Funktionen, getestet in tests/edit_test.mjs) ---- */
const zeilen = (t) => String(t || "").split("\n").map((x) => x.replace(/\s+/g, " ").trim().slice(0, 200)).filter(Boolean).slice(0, 12);
const kommas = (t) => String(t || "").split(",").map((x) => x.replace(/\s+/g, " ").trim().slice(0, 60)).filter(Boolean).slice(0, 8);
// werte = { n, typ, p, a: "x, y", f: "Zeile\nZeile" }; id = null: neu. Gibt { netz } oder { fehler }.
export function knotenSpeichern(N, id, werte, wer = "Fabian") {
  const n = String(werte.n || "").replace(/\s+/g, " ").trim().slice(0, 60);
  if (!n) return { fehler: "Der Name fehlt." };
  const neuId = slug(n); if (!neuId) return { fehler: "Der Name braucht Buchstaben oder Zahlen." };
  if (neuId !== id && N.knoten[neuId]) return { fehler: "„" + N.knoten[neuId].n + "“ gibt es schon." };
  if (id === "fabian" && neuId !== "fabian") return { fehler: "Der Knoten „fabian“ bleibt." };
  const t = Date.now(), alt = id ? N.knoten[id] : null, p = NETZ_P.includes(werte.p) ? werte.p : "";
  const k = { ...(alt || { z: 0 }), n, typ: TYPEN[werte.typ] ? werte.typ : "ding", a: kommas(werte.a).filter((x) => slug(x) !== neuId), f: zeilen(werte.f), t, w: alt ? alt.w || wer : wer };
  if (p) k.p = p; else delete k.p;
  const knoten = { ...N.knoten }; if (id && id !== neuId) delete knoten[id]; knoten[neuId] = k;
  const kanten = (N.kanten || []).map((e) => (id && id !== neuId ? { ...e, von: e.von === id ? neuId : e.von, zu: e.zu === id ? neuId : e.zu } : e));
  const hatKante = kanten.some((e) => e.von === neuId || e.zu === neuId);
  if (!hatKante && neuId !== "fabian" && knoten.fabian) { // keine losen Knoten: an den Projektknoten, sonst an Fabian
    const hub = p && knoten[p] ? p : "fabian"; kanten.push({ von: neuId, zu: hub, rel: "gehört zu", k: "EXTRACTED", t, z: 1, w: wer });
  }
  return { netz: { ...N, knoten, kanten, t }, id: neuId };
}
export function knotenLoeschen(N, id) {
  if (id === "fabian" || !N.knoten[id]) return null;
  const knoten = { ...N.knoten }; delete knoten[id];
  return { ...N, knoten, kanten: (N.kanten || []).filter((e) => e.von !== id && e.zu !== id), t: Date.now() };
}
export function kanteAnlegen(N, von, zu, rel, wer = "Fabian") {
  const r = String(rel || "").replace(/\s+/g, " ").trim().slice(0, 40) || "hängt zusammen mit";
  if (!N.knoten[von] || !N.knoten[zu] || von === zu) return null;
  if ((N.kanten || []).some((e) => e.von === von && e.zu === zu && e.rel === r)) return N;
  return { ...N, kanten: [...(N.kanten || []), { von, zu, rel: r, k: "EXTRACTED", t: Date.now(), z: 1, w: wer }], t: Date.now() };
}
export function kanteLoeschen(N, von, zu, rel) {
  return { ...N, kanten: (N.kanten || []).filter((e) => !(e.von === von && e.zu === zu && e.rel === rel)), t: Date.now() };
}
export const findeKnoten = (N, text) => { const s = slug(text); if (N.knoten[s]) return s; const t = String(text || "").toLowerCase().trim(); return Object.keys(N.knoten).find((i) => N.knoten[i].n.toLowerCase() === t) || null; };

/* Formular für einen Knoten (neu oder ändern). fertig(werte) wird beim Speichern gerufen und liefert Text bei Fehler. */
export function knotenFormular(k, { fertig, abbruch, loeschen, vorbelegt }) {
  const f = el("form", "", "ed-form"), n = el("input", "", "", { type: "text", maxlength: "60", placeholder: "Name, z. B. Prüfungsanmeldung" }), typ = auswahl(Object.entries(TYPEN), (k && k.typ) || (vorbelegt && vorbelegt.typ) || "fakt"),
    p = auswahl(NETZ_P.map((v) => [v, PROJEKTE[v]]), (k && k.p) || (vorbelegt && vorbelegt.p) || ""), a = el("input", "", "", { type: "text", placeholder: "Auch bekannt als (mit Komma getrennt)" }), fa = el("textarea", "", "", { rows: "5", placeholder: "Eine Info pro Zeile. Bei Fristen mit Datum JJJJ-MM-TT, z. B. „Abgabe 2027-01-13“." });
  n.value = (k && k.n) || ""; a.value = ((k && k.a) || []).join(", "); fa.value = ((k && k.f) || []).join("\n");
  const meld = el("p", "", "leise"), sp = el("button", "Speichern", "ak"); sp.type = "submit";
  f.append(feld("Name", n), feld("Art", typ), feld("Projekt", p), feld("Auch", a), feld("Infos", fa), meld, el("div"));
  f.lastChild.append(sp, knopf("Abbrechen", abbruch), ...(loeschen ? [knopf("Vergessen", loeschen, "ghost warn")] : []));
  f.onsubmit = async (e) => { e.preventDefault(); sp.disabled = true; meld.textContent = "Speichert …"; const r = await fertig({ n: n.value, typ: typ.value, p: p.value, a: a.value, f: fa.value }); sp.disabled = false; meld.textContent = r || ""; };
  return f;
}

/* ---- Die Panels ---- */
export function zeigeInfos(box, { fs, db, uid, idToken }) {
  const ref = (n) => fs.doc(db, "nutzer", uid, "daten", n), D = { N: { knoten: {}, kanten: [] }, auf: {} }, S = { gruppe: "regel", p: "", suche: "", offen: null };
  const wurzel = el("div", "", "ed-wurzel"); box.append(wurzel);
  const gedP = el("section", "", "panel"), aufP = el("section", "", "panel"), dateiP = el("section", "", "panel"); wurzel.append(gedP, aufP, dateiP);
  const speichereNetz = async (n) => { await fs.setDoc(ref("ki-gedaechtnis"), n); };
  /* (1) Gedächtnis */
  function zeichneGed() {
    const N = D.N, gr = GRUPPEN.find((g) => g[0] === S.gruppe) || GRUPPEN[0], q = slug(S.suche);
    gedP.replaceChildren(el("h4", "Gedächtnis bearbeiten"), el("p", "Regeln, Fristen, offene Punkte und Entscheidungen für alle KIs. Änderungen sind sofort für Claude, Codex und Gemini sichtbar.", "leise"));
    const kopf = el("div", "", "chips"); for (const g of GRUPPEN) kopf.append(knopf(g[1], () => { S.gruppe = g[0]; S.offen = null; zeichneGed(); }, "chip" + (g[0] === S.gruppe ? " an" : "")));
    const sp = auswahl(NETZ_P.map((v) => [v, v ? PROJEKTE[v] : "alle Projekte"]), S.p), su = el("input", "", "", { type: "search", placeholder: "Filtern …" }); su.value = S.suche;
    sp.onchange = () => { S.p = sp.value; zeichneGed(); }; su.onchange = () => { S.suche = su.value; zeichneGed(); };
    const neu = knopf("+ Neu", () => { S.offen = "+"; zeichneGed(); }, "ak"); const z = el("div", "", "zeile"); z.append(sp, su, neu); gedP.append(kopf, z);
    const abbruch = () => { S.offen = null; zeichneGed(); };
    if (S.offen === "+") gedP.append(knotenFormular(null, { vorbelegt: { typ: gr[2][0], p: S.p }, abbruch, fertig: async (w) => { const r = knotenSpeichern(D.N, null, w); if (r.fehler) return r.fehler; try { await speichereNetz(r.netz); S.offen = null; } catch (x) { return "Nicht gespeichert: " + (x.code || x.message); } } }));
    let ids = Object.keys(N.knoten).filter((id) => gr[2].includes(N.knoten[id].typ) && (!S.p || N.knoten[id].p === S.p) && (!q || slug([N.knoten[id].n, ...(N.knoten[id].f || [])].join(" ")).includes(q)));
    ids.sort((a, b) => (S.gruppe === "termin" ? datumVon(N.knoten[a]) - datumVon(N.knoten[b]) : (N.knoten[b].t || 0) - (N.knoten[a].t || 0)));
    gedP.append(el("p", ids.length + " Einträge", "leise"));
    const ul = el("ul", "", "ed-liste");
    for (const id of ids.slice(0, 80)) {
      const k = N.knoten[id], li = el("li"); ul.append(li);
      if (S.offen === id) { li.append(knotenFormular(k, { abbruch,
        fertig: async (w) => { const r = knotenSpeichern(D.N, id, w); if (r.fehler) return r.fehler; try { await speichereNetz(r.netz); S.offen = null; } catch (x) { return "Nicht gespeichert: " + (x.code || x.message); } },
        loeschen: id === "fabian" ? null : async () => { if (!confirm("„" + k.n + "“ aus dem Gedächtnis löschen?")) return; const n = knotenLoeschen(D.N, id); if (n) try { await speichereNetz(n); S.offen = null; } catch (x) { alert("Nicht gelöscht: " + (x.code || x.message)); } } })); continue; }
      const kopfz = el("div", "", "ed-kopf"); kopfz.append(el("b", k.n), el("span", " " + (TYPEN[k.typ] || k.typ) + (k.p ? " · " + (PROJEKTE[k.p] || k.p) : "") + (k.w ? " · von " + k.w : ""), "leise"), knopf("Bearbeiten", () => { S.offen = id; zeichneGed(); }));
      li.append(kopfz); if ((k.f || []).length) { const u = el("ul"); for (const f of k.f) u.append(el("li", f)); li.append(u); }
    }
    gedP.append(ul); if (ids.length > 80) gedP.append(el("p", "Nur die ersten 80 gezeigt: oben filtern.", "leise"));
  }
  const datumVon = (k) => { for (const f of [k.n, ...(k.f || [])]) { const m = /(\d{4})-(\d{2})-(\d{2})/.exec(f || ""); if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]); } return 9e15; };
  /* (2) Aufträge */
  const STAND = { offen: "offen", arbeit: "in Arbeit", frage: "Rückfrage", erledigt: "erledigt" }, AN = { egal: "egal", claude: "Claude", codex: "Codex", gemini: "Gemini" };
  let aufOffen = null, zeigeErledigt = false;
  function zeichneAuf() {
    aufP.replaceChildren(el("h4", "Aufträge bearbeiten"), el("p", "Claude, Codex und Gemini holen offene Aufträge ab (auftraege_lesen).", "leise"));
    const z = el("div", "", "zeile"), ch = el("input", "", "", { type: "checkbox" }); ch.checked = zeigeErledigt; ch.onchange = () => { zeigeErledigt = ch.checked; zeichneAuf(); };
    const lb = el("label", "", "leise"); lb.append(ch, document.createTextNode(" auch erledigte zeigen")); z.append(knopf("+ Neuer Auftrag", () => { aufOffen = "+"; zeichneAuf(); }, "ak"), lb); aufP.append(z);
    const form = (id, a) => {
      const f = el("form", "", "ed-form"), x = el("textarea", "", "", { rows: "4", placeholder: "Was soll gemacht werden?" }), an = auswahl(Object.entries(AN), a.an || "egal"), pr = auswahl(Object.entries(PROJEKTE), a.p || ""), s = auswahl(Object.entries(STAND), a.s || "offen"), e = el("textarea", "", "", { rows: "2", placeholder: "Ergebnis (optional)" }), m = el("p", "", "leise"), sp = el("button", "Speichern", "ak");
      x.value = a.x || ""; e.value = a.e || ""; sp.type = "submit"; f.append(feld("Auftrag", x), feld("Für", an), feld("Projekt", pr), feld("Stand", s), feld("Ergebnis", e), m, el("div")); f.lastChild.append(sp, knopf("Abbrechen", () => { aufOffen = null; zeichneAuf(); }), ...(id ? [knopf("Löschen", async () => { if (!confirm("Auftrag löschen?")) return; try { await fs.updateDoc(ref("auftraege"), new fs.FieldPath("eintraege", id, "weg"), true); aufOffen = null; } catch (er) { m.textContent = "Nicht gelöscht: " + (er.code || er.message); } }, "ghost warn")] : []));
      f.onsubmit = async (ev) => { ev.preventDefault(); const t = x.value.trim().slice(0, 4000); if (!t) { m.textContent = "Der Auftragstext fehlt."; return; }
        const nid = id || "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), o = { ...a, x: t, an: an.value, s: s.value, t: a.t || Date.now(), te: Date.now() }; if (pr.value) o.p = pr.value; else delete o.p; if (e.value.trim()) o.e = e.value.trim().slice(0, 4000); else delete o.e; delete o.weg;
        try { await fs.setDoc(ref("auftraege"), { eintraege: { [nid]: o } }, { merge: true }); aufOffen = null; } catch (er) { m.textContent = "Nicht gespeichert: " + (er.code || er.message); } };
      return f;
    };
    if (aufOffen === "+") aufP.append(form(null, {}));
    const liste = Object.entries(D.auf).filter(([, a]) => a && !a.weg && (zeigeErledigt || a.s !== "erledigt")).sort((a, b) => (b[1].t || 0) - (a[1].t || 0)), ul = el("ul", "", "ed-liste");
    for (const [id, a] of liste.slice(0, 40)) { const li = el("li"); ul.append(li); if (aufOffen === id) { li.append(form(id, a)); continue; }
      const k = el("div", "", "ed-kopf"); k.append(el("b", (STAND[a.s] || "offen") + " · für " + (AN[a.an] || "egal") + (a.p ? " · " + (PROJEKTE[a.p] || a.p) : "")), el("span", " " + new Date(a.t || 0).toLocaleDateString("de-DE"), "leise"), knopf("Bearbeiten", () => { aufOffen = id; zeichneAuf(); })); li.append(k, el("p", String(a.x || "").slice(0, 400)), ...(a.e ? [el("p", "Ergebnis: " + String(a.e).slice(0, 300), "leise")] : [])); }
    aufP.append(ul, ...(liste.length ? [] : [el("p", "Keine Aufträge.", "leise")]));
  }
  /* (3) Projektstand: Dateien im Repo */
  const REPOS = [["klausurtrainer", "Klausurtrainer"], ["kraftbuch", "Kraftbuch"], ["ki-zentrale", "KI-Zentrale"], ["volleyball", "Volleyball"]], DATEIEN = ["UEBERGABE.md", "CLAUDE.md", "LIESMICH.md", "konzept.md"];
  function zeichneDatei() {
    const rs = auswahl(REPOS, "klausurtrainer"), ds = auswahl(DATEIEN.map((d) => [d, d]), "UEBERGABE.md"), ta = el("textarea", "", "ed-datei", { rows: "18", spellcheck: "false" }), m = el("p", "", "leise"), sp = knopf("Speichern (Commit auf main)", null, "ak"); let geladen = "";
    const api = async (opt, q) => { const r = await fetch("/api/repodatei" + (q || ""), { ...opt, headers: { authorization: "Bearer " + await idToken(), "content-type": "application/json" } }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.meldung || "Fehler " + r.status); return j; };
    const laden = async () => { m.textContent = "Lädt …"; sp.disabled = true; try { const j = await api({}, "?repo=" + rs.value + "&pfad=" + encodeURIComponent(ds.value)); ta.value = geladen = j.text; m.textContent = j.text.length + " Zeichen geladen."; sp.disabled = false; } catch (e) { ta.value = ""; m.textContent = "Nicht geladen: " + e.message; } };
    rs.onchange = ds.onchange = laden;
    sp.onclick = async () => { if (ta.value === geladen) { m.textContent = "Nichts geändert."; return; } if (!confirm(rs.value + "/" + ds.value + " speichern? Das ist ein Commit auf main (Markdown startet keinen GitHub-Lauf).")) return; sp.disabled = true; m.textContent = "Speichert …";
      try { await api({ method: "POST", body: JSON.stringify({ repo: rs.value, pfad: ds.value, text: ta.value }) }); geladen = ta.value; m.textContent = "Gespeichert."; } catch (e) { m.textContent = "Nicht gespeichert: " + e.message; } sp.disabled = false; };
    const z = el("div", "", "zeile"); z.append(rs, ds, knopf("Neu laden", laden), sp);
    dateiP.replaceChildren(el("h4", "Projektstand & Übergaben (Dateien im Repo)"), el("p", "Die Übergabe-Dokumente, die jede Claude-Sitzung zuerst liest. Nur diese vier Dateien je Repo.", "leise"), z, ta, m);
    laden();
  }
  const abos = [fs.onSnapshot(ref("ki-gedaechtnis"), (d) => { D.N = d.exists() ? { kanten: [], ...d.data() } : { knoten: {}, kanten: [] }; if (!sichtbarFormular(gedP)) zeichneGed(); }, () => {}),
    fs.onSnapshot(ref("auftraege"), (d) => { D.auf = (d.exists() && d.data().eintraege) || {}; if (!sichtbarFormular(aufP)) zeichneAuf(); else if (aufOffen === null) zeichneAuf(); }, () => {})];
  // Während jemand tippt, nicht neu zeichnen (sonst gehen Eingaben verloren)
  function sichtbarFormular(p) { const a = document.activeElement; return !!p.querySelector("form") && p.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); }
  zeichneGed(); zeichneAuf(); zeichneDatei();
  return () => abos.forEach((a) => a());
}
