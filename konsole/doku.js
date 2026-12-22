/* Dokumente in der Konsole (ab 22.12.2026, Fabian: alle Dokumente, die Claude hat und pflegt, auf der Website sehen und ändern).
   Zwei Quellen: alle .md-Dateien der vier Repos (/api/repodatei) und der Claude-Ordner in Drive (/api/drive). Links die Liste, rechts lesen oder bearbeiten.
   Quelle konsole/doku.js, bauen.py kopiert nach website/konsole-doku.js. Keine fremde Bibliothek. */
import { el, merke } from "/konsole-edit.js";
const REPOS = [["klausurtrainer", "Klausurtrainer"], ["kraftbuch", "Kraftbuch"], ["ki-zentrale", "KI-Zentrale"], ["volleyball", "Volleyball"]];
const ZUERST = ["UEBERGABE.md", "CLAUDE.md", "LIESMICH.md", "konzept.md"]; // das liest jede Sitzung zuerst
const knopf = (t, f, cls) => { const b = el("button", t, cls || "ghost"); b.type = "button"; b.onclick = f; return b; };

// Markdown lesbar machen (Überschriften, Listen, fett, Code). Baut nur Textknoten, nie HTML aus dem Dokument.
function zeile(ziel, text) {
  for (const t of String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
    if (!t) continue;
    if (t.length > 4 && t.startsWith("**") && t.endsWith("**")) ziel.append(el("b", t.slice(2, -2)));
    else if (t.length > 2 && t.startsWith("`") && t.endsWith("`")) ziel.append(el("code", t.slice(1, -1)));
    else ziel.append(document.createTextNode(t.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")));
  }
  return ziel;
}
export function markdown(text) {
  const aus = el("div", "", "dk-text"); let liste = null, code = null, absatz = null;
  for (const z of String(text).split(/\r?\n/)) {
    if (/^\s*```/.test(z)) { if (code) code = null; else { code = el("pre"); aus.append(code); } liste = absatz = null; continue; }
    if (code) { code.append(z + "\n"); continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(z), li = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(z);
    if (h) { aus.append(zeile(el("h" + Math.min(3, h[1].length)), h[2])); liste = absatz = null; }
    else if (li) { if (!liste) { liste = el(/\d/.test(li[2]) ? "ol" : "ul"); aus.append(liste); } const x = zeile(el("li"), li[3]); if (li[1].length > 1) x.style.marginLeft = "18px"; liste.append(x); absatz = null; }
    else if (!z.trim()) { liste = absatz = null; }
    else { if (!absatz) { absatz = el("p"); aus.append(absatz); liste = null; } else absatz.append(el("br")); zeile(absatz, z); }
  }
  return aus;
}

export function zeigeDoku(box, { idToken }) {
  const wurzel = el("div", "", "dk"), links = el("section", "", "panel dk-liste"), rechts = el("section", "", "panel dk-inhalt"); wurzel.append(links, rechts); box.append(wurzel);
  const api = async (adresse, koerper) => {
    const r = await fetch(adresse, { ...(koerper ? { method: "POST", body: JSON.stringify(koerper) } : {}), headers: { authorization: "Bearer " + await idToken(), "content-type": "application/json" } }), j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.meldung || "Fehler " + r.status); return j;
  };
  let offen = null, anfrage = 0, an = null; // offen = {name, geladen, ta, bearbeiten}
  const dirty = () => !!(offen && offen.ta && offen.ta.value !== offen.geladen);
  const darfWeg = () => !dirty() || confirm("Ungespeicherte Änderungen an " + offen.name + " verwerfen?");
  // q = { name, lade(): {text|null, absaetze, stand}, speichere(text, alt, stand): stand|undefined, hinweis }
  async function oeffne(q, knopfEl) {
    if (!darfWeg()) return;
    const nr = ++anfrage; offen = null; if (an) an.classList.remove("an"); an = knopfEl || null; if (an) an.classList.add("an");
    rechts.replaceChildren(el("b", q.name), el("p", "Lädt …", "leise"));
    let d; try { d = await q.lade(); } catch (e) { if (nr === anfrage) rechts.replaceChildren(el("b", q.name), el("p", "Nicht geladen: " + e.message, "leise"), knopf("Neu versuchen", () => oeffne(q, knopfEl), "ak")); return; }
    if (nr !== anfrage) return;
    const kann = typeof d.text === "string" && !!q.speichere, me = (offen = { name: q.name, geladen: d.text || "", ta: null, stand: d.stand });
    const m = el("p", "", "leise"), koerper = el("div", "", "dk-inhalt"), kopf = el("div", "", "dk-kopf"); koerper.style.flex = "1";
    const lesen = () => koerper.replaceChildren(typeof d.text === "string" ? markdown(me.ta ? me.ta.value : me.geladen) : d.absaetze ? markdown(d.absaetze.join("\n\n")) : el("p", "Diese Datei lässt sich nicht als Text zeigen.", "leise"));
    const um = knopf("Bearbeiten", () => {
      if (um.textContent === "Ansehen") { um.textContent = "Bearbeiten"; lesen(); return; }
      um.textContent = "Ansehen";
      if (!me.ta) { me.ta = el("textarea", "", "", { spellcheck: "false", "aria-label": q.name }); me.ta.value = me.geladen; }
      koerper.replaceChildren(me.ta); me.ta.focus(); me.ta.setSelectionRange(0, 0);
    }, "ak");
    const sp = knopf("Speichern", async () => {
      if (!me.ta || me.ta.value === me.geladen) { m.textContent = "Nichts geändert."; return; }
      const neu = me.ta.value, vorher = me.geladen; if (!confirm(q.name + " speichern?" + (q.hinweis ? " " + q.hinweis : ""))) return; sp.disabled = true; m.textContent = "Speichert …";
      try { me.stand = await q.speichere(neu, vorher, me.stand); me.geladen = neu; m.textContent = "Gespeichert.";
        merke("Gespeichert: " + q.name, async () => { const s = await q.speichere(vorher, neu, me.stand); me.stand = s; me.geladen = vorher; if (me.ta && me.ta.value === neu) me.ta.value = vorher; if (offen === me && um.textContent === "Bearbeiten") lesen(); }); }
      catch (e) { m.textContent = "Nicht gespeichert: " + e.message; } sp.disabled = false;
    }, "ak");
    kopf.append(el("b", q.name), ...(kann ? [um, sp] : []), knopf("Neu laden", () => oeffne(q, knopfEl)));
    rechts.replaceChildren(kopf, m, koerper); lesen(); rechts.scrollTop = 0;
    if (window.innerWidth <= 800) rechts.scrollIntoView({ block: "start" });
  }
  const eintrag = (text, f, voll) => { const b = knopf(text, () => f(b), "dk-datei"); b.title = voll || text; return b; };
  const gruppe = (titel, offenAnfangs) => { const d = el("details"), inhalt = el("div"); d.open = offenAnfangs; d.append(el("summary", titel), inhalt); return [d, inhalt]; };

  /* Repos */
  const repoQuelle = (repo, pfad) => ({ name: repo + "/" + pfad, hinweis: "Das ist ein Commit auf main.",
    lade: () => api("/api/repodatei?repo=" + repo + "&pfad=" + encodeURIComponent(pfad)),
    speichere: async (text, alt) => { await api("/api/repodatei", { repo, pfad, text, alt }); } });
  const rang = (p) => { const i = ZUERST.indexOf(p); return i < 0 ? ZUERST.length : i; };
  async function ladeRepo(repo, inhalt) {
    inhalt.replaceChildren(el("p", "Lädt …", "leise"));
    try { const j = await api("/api/repodatei?liste=1&repo=" + repo);
      const l = j.dateien.map((x) => x.pfad).sort((a, b) => rang(a) - rang(b) || a.localeCompare(b));
      inhalt.replaceChildren(...l.map((p) => eintrag(p, (b) => oeffne(repoQuelle(repo, p), b), repo + "/" + p))); if (!l.length) inhalt.append(el("p", "Keine Dokumente.", "leise")); filtern();
    } catch (e) { inhalt.replaceChildren(el("p", "Nicht geladen: " + e.message, "leise"), knopf("Neu versuchen", () => ladeRepo(repo, inhalt))); }
  }
  /* Drive: Ordner werden erst beim Aufklappen geholt */
  const driveQuelle = (pfad) => ({ name: "Drive/" + pfad,
    lade: () => api("/api/drive?datei=1&pfad=" + encodeURIComponent(pfad)),
    speichere: async (text, alt, stand) => (await api("/api/drive", { pfad, text, stand })).stand });
  async function ladeOrdner(pfad, inhalt) {
    inhalt.replaceChildren(el("p", "Lädt …", "leise"));
    try { const j = await api("/api/drive?pfad=" + encodeURIComponent(pfad));
      inhalt.replaceChildren(...j.eintraege.map((x) => {
        const voll = pfad ? pfad + "/" + x.name : x.name;
        if (!x.ordner) return eintrag(x.name, (b) => oeffne(driveQuelle(voll), b), voll);
        const [d, unten] = gruppe(x.name, false); d.style.paddingLeft = "10px"; let da = false; d.ontoggle = () => { if (d.open && !da) { da = true; ladeOrdner(voll, unten); } }; return d;
      })); if (!j.eintraege.length) inhalt.append(el("p", "Leer.", "leise")); filtern();
    } catch (e) { inhalt.replaceChildren(el("p", "Nicht geladen: " + e.message, "leise"), knopf("Neu versuchen", () => ladeOrdner(pfad, inhalt))); }
  }
  const such = el("input", "", "", { type: "search", placeholder: "Dateiname filtern …", "aria-label": "Dateien filtern" });
  const filtern = () => { const q = such.value.trim().toLowerCase(); for (const b of links.querySelectorAll(".dk-datei")) b.hidden = !!q && !b.title.toLowerCase().includes(q); };
  such.oninput = filtern;
  links.append(el("h4", "Dokumente"), such);
  for (const [repo, name] of REPOS) { const [d, inhalt] = gruppe(name, true); links.append(d); ladeRepo(repo, inhalt); }
  const [dd, drive] = gruppe("Drive: Claude-Ordner", false); let geladen = false; dd.ontoggle = () => { if (dd.open && !geladen) { geladen = true; ladeOrdner("", drive); } }; links.append(dd);
  rechts.append(el("p", "Links eine Datei wählen. Hier steht alles, was die KIs zuerst lesen und pflegen.", "leise"));
  addEventListener("beforeunload", (e) => { if (dirty()) e.preventDefault(); });
  return true;
}
