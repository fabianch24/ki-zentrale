// Netlify-Funktion „verbund“ (ab 11.12.2026): (1) Seite /verbund = Warteschlange der KIs (Aufträge, Antworten, Status, Fehler, Grenzen),
// (2) /api/verbund/token: gibt dem Server-Arbeiter (mit Verbund-Geheimnis) einen kurzlebigen Firebase-Ausweis für Fabians Konto. Mehr tut Netlify hier nicht:
// die Arbeit läuft auf dem Server (server/), die Daten liegen in Firestore (nutzer/<uid>/daten/verbund).
// Der Ausweis kommt aus dem gemerkten Zugang der KI-Zentrale (Netlify-Speicher „ki-zentrale“, Schlüssel zugang; wird bei jedem Claude-Aufruf aufgefrischt).
import { createHash, timingSafeEqual } from "node:crypto";
import cloud from "../../../cloud.json" with { type: "json" };

const json = (status, o, kopf = {}) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...kopf } });
const gleich = (a, b) => { const x = createHash("sha256").update(String(a)).digest(), y = createHash("sha256").update(String(b)).digest(); return timingSafeEqual(x, y); };

export function erstelleVerbund({ env, holen = fetch, speicher, firebase = cloud }) {
  async function token(req) {
    const geheim = env("VERBUND_GEHEIM");
    if (!geheim || geheim.length < 24) return json(503, { fehler: "VERBUND_GEHEIM ist auf der Seite nicht (oder zu kurz) eingetragen" });
    const t = (/^Bearer\s+(.+)$/i.exec(req.headers.get("authorization") || "") || [])[1];
    if (!t || !gleich(t, geheim)) { await new Promise((r) => setTimeout(r, 400)); return json(401, { fehler: "nicht erlaubt" }); }
    const roh = speicher ? await speicher.lies("zugang") : null;
    if (!roh) return json(409, { fehler: "noch kein Zugang gemerkt: einmal ein Werkzeug der KI-Zentrale in Claude aufrufen" });
    const { rt, uid } = JSON.parse(roh);
    const r = await holen("https://securetoken.googleapis.com/v1/token?key=" + encodeURIComponent(firebase.apiKey), { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: rt }).toString(), signal: AbortSignal.timeout(8000) });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || !j.id_token) return json(502, { fehler: "Google-Anmeldung abgelaufen: Connector in Claude neu verbinden" });
    return json(200, { idToken: j.id_token, uid, projekt: firebase.projectId, sekunden: Number(j.expires_in) || 3600 });
  }
  function seite() {
    const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>KI-Verbund · KI-Zentrale</title></head>
<body style="margin:0;font:16px/1.5 system-ui,sans-serif"><main id="inhalt" style="max-width:960px;margin:0 auto;padding:16px"><p>Einen Moment …</p></main>
<script type="module">
const box = document.getElementById("inhalt"), el = (t, x) => { const e = document.createElement(t); if (x) e.textContent = x; return e; };
const V = "/firebase/12.19.0/", appM = await import(V + "firebase-app.js"), authM = await import(V + "firebase-auth.js"), fs = await import(V + "firebase-firestore.js");
const app = appM.initializeApp(${JSON.stringify(firebase).replace(/</g, "\\u003c")}), auth = authM.getAuth(app), db = fs.getFirestore(app);
let ab = null;
authM.onAuthStateChanged(auth, async (u) => {
  if (ab) { ab(); ab = null; } box.replaceChildren();
  if (!u) { box.append(el("h1", "KI-Verbund")); const b = el("button", "Mit Google anmelden"); b.onclick = () => authM.signInWithPopup(auth, new authM.GoogleAuthProvider()).catch((e) => box.append(el("p", "Anmeldung fehlgeschlagen: " + e.code))); box.append(b); return; }
  try { const m = await import("/konsole-verbund.js"); ab = m.starte(box, { fs, db, uid: u.uid, email: u.email }); } catch (e) { box.append(el("p", "Seite nicht ladbar: " + (e && e.message))); }
});
</script></body></html>`;
    return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "content-security-policy": "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'" } });
  }
  async function bearbeite(req) {
    const pfad = new URL(req.url).pathname.replace(/\/+$/, "") || "/";
    try {
      if (pfad === "/verbund" && req.method === "GET") return seite();
      if (pfad === "/api/verbund/token" && req.method === "POST") return await token(req);
      return json(404, { fehler: "nicht gefunden" });
    } catch (e) { console.log(JSON.stringify({ verbund: pfad, fehler: String((e && e.message) || e).slice(0, 120) })); return json(500, { fehler: "Serverfehler" }); }
  }
  return { bearbeite };
}

const env = (k) => (globalThis.Netlify && globalThis.Netlify.env ? globalThis.Netlify.env.get(k) : undefined) ?? process.env[k];
const speicher = { async lies(k) { const { getStore } = await import("@netlify/blobs"); return (await getStore("ki-zentrale").get(k)) || null; } };
const instanz = erstelleVerbund({ env, speicher });
export default (req) => instanz.bearbeite(req);
export const config = { path: ["/verbund", "/api/verbund/token"] };
