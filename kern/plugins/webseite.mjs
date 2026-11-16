// Erweiterung „Webseite lesen“: holt eine öffentliche Seite und gibt ihren Text zurück (ohne Skripte, gekürzt).
// Nur http(s) und keine Adressen im eigenen Netz (localhost, private Bereiche), damit die Funktion nichts Internes abruft.
const PRIVAT = /^(localhost|.*\.local|.*\.internal|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?|\[?f[cd][0-9a-f]{2}:)/i;
export function seiteErlaubt(adresse) {
  let u; try { u = new URL(adresse); } catch (e) { return false; }
  return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password && !PRIVAT.test(u.hostname) && !/^\d+$/.test(u.hostname);
}
export function textAusHtml(html) {
  return String(html).replace(/<(script|style|noscript|svg|head)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
}
export default {
  id: "webseite", name: "Webseite lesen", fuer: "besitzer",
  beschreibung: "Lädt eine öffentliche Webseite (http/https) und gibt den Text zurück. Nutze es, wenn Fabian einen Link schickt oder eine bestimmte Seite gelesen werden soll.",
  parameter: { type: "object", properties: { adresse: { type: "string", description: "vollständige Adresse mit https://" } }, required: ["adresse"] },
  async ausfuehren({ adresse }, k) {
    if (!seiteErlaubt(adresse)) throw new Error("Diese Adresse ist nicht erlaubt");
    const r = await k.holen(adresse, { redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (Klausurtrainer-KI)", accept: "text/html,text/plain;q=0.9,*/*;q=0.5" }, signal: AbortSignal.timeout(7000) });
    if (r.url && !seiteErlaubt(r.url)) throw new Error("Weiterleitung auf eine nicht erlaubte Adresse");
    if (!r.ok) throw new Error("Die Seite antwortet mit " + r.status);
    const typ = r.headers.get("content-type") || "";
    if (!/text|html|json|xml/.test(typ)) throw new Error("Kein Text (" + typ.split(";")[0] + ")");
    const roh = (await r.text()).slice(0, 400000), titel = (/<title[^>]*>([^<]{0,200})/i.exec(roh) || [])[1];
    const text = /html/.test(typ) ? textAusHtml(roh) : roh;
    return { adresse: r.url || adresse, titel: titel ? titel.trim() : undefined, text: text.slice(0, 7000), gekuerzt: text.length > 7000 };
  },
};
