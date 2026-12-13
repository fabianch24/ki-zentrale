// Zugriff des Server-Arbeiters auf die Warteschlange (Firestore nutzer/<uid>/daten/verbund) über die REST-Schnittstelle.
// Anmeldung: Der Arbeiter holt sich bei der KI-Zentrale (Netlify) mit dem Verbund-Geheimnis einen Firebase-Ausweis für Fabians Konto (gilt etwa 1 Stunde).
// Schreiben mit Vorbedingung (updateTime): Wer zu spät kommt, bekommt „false“ und liest neu. So nehmen zwei Arbeiter nie denselben Schritt.
import { vonFs, zuFs } from "../kern/verbund.mjs";

export function erstelleSpeicher({ seite, geheim, holen = fetch, jetzt = () => Date.now() }) {
  let ausweis = null;
  async function token() {
    if (ausweis && jetzt() < ausweis.bis - 300000) return ausweis;
    const r = await holen(seite.replace(/\/$/, "") + "/api/verbund/token", { method: "POST", headers: { authorization: "Bearer " + geheim }, signal: AbortSignal.timeout(15000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.idToken) throw Object.assign(new Error("Ausweis von der KI-Zentrale nicht erhalten (" + r.status + " " + (j.fehler || "") + ")"), { art: "ausweis" });
    ausweis = { idToken: j.idToken, uid: j.uid, projekt: j.projekt, bis: jetzt() + (j.sekunden || 3600) * 1000 };
    return ausweis;
  }
  const url = (a, mask = "", pre = "") => "https://firestore.googleapis.com/v1/projects/" + a.projekt + "/databases/(default)/documents/nutzer/" + encodeURIComponent(a.uid) + "/daten/verbund" + (mask || pre ? "?" + [mask, pre].filter(Boolean).join("&") : "");
  const kopf = (a) => ({ authorization: "Bearer " + a.idToken, "content-type": "application/json" });
  async function lies() {
    const a = await token(), r = await holen(url(a), { headers: kopf(a), signal: AbortSignal.timeout(15000) });
    if (r.status === 404) return { doc: { eintraege: {}, einst: {}, arbeiter: {} }, zeit: null };
    if (!r.ok) throw new Error("Warteschlange nicht lesbar (Firestore " + r.status + ")");
    const j = await r.json(), d = vonFs({ mapValue: { fields: j.fields || {} } }) || {};
    return { doc: { eintraege: d.eintraege || {}, einst: d.einst || {}, arbeiter: d.arbeiter || {} }, zeit: j.updateTime };
  }
  // Felder setzen: pfade = { "eintraege.<id>": Wert, "arbeiter.<name>": Wert }. zeit gesetzt = nur wenn das Dokument unverändert ist.
  async function setze(pfade, zeit = null) {
    const a = await token(), fields = {};
    for (const [p, w] of Object.entries(pfade)) { const teile = p.split("."); let f = fields; for (let i = 0; i < teile.length - 1; i++) { f[teile[i]] = f[teile[i]] || { mapValue: { fields: {} } }; f = f[teile[i]].mapValue.fields; } if (w !== undefined) f[teile[teile.length - 1]] = zuFs(w); }
    const mask = Object.keys(pfade).map((p) => "updateMask.fieldPaths=" + encodeURIComponent(p)).join("&"), pre = zeit ? "currentDocument.updateTime=" + encodeURIComponent(zeit) : "";
    const r = await holen(url(a, mask, pre), { method: "PATCH", headers: kopf(a), body: JSON.stringify({ fields }), signal: AbortSignal.timeout(15000) });
    if (r.ok) return true;
    if (zeit && (r.status === 409 || r.status === 412 || r.status === 400)) return false;
    throw new Error("Warteschlange nicht gespeichert (Firestore " + r.status + ")");
  }
  // Lesen–ändern–schreiben mit Wiederholung bei Konflikt. aendere(doc) gibt { pfade } zurück oder null (nichts zu tun).
  async function aendere(aendere, versuche = 5) {
    for (let i = 0; i < versuche; i++) {
      const { doc, zeit } = await lies(), p = aendere(doc);
      if (!p) return { doc, getan: false };
      if (await setze(p, zeit)) return { doc, getan: true, pfade: p };
      await new Promise((r) => setTimeout(r, 150 + Math.random() * 350));
    }
    return { doc: null, getan: false, konflikt: true };
  }
  return { token, lies, setze, aendere };
}
