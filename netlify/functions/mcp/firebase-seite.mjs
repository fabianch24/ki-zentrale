// Einrichtungsseite /firebase-zugang: ein Befehl, einmal in der Google Cloud Shell ausgeführt (geht am iPhone mit der App „Google Cloud“).
// Die Seite enthält nichts Geheimes; alles läuft über /api/firebase-zugang mit Fabians Anmeldung.
import { randomBytes } from "node:crypto";
import { APPS } from "./firebase-verwaltung.mjs";

export function firebaseSeite(firebase, origin) {
  const nonce = randomBytes(16).toString("base64url"), roh = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#0b0907"><title>Firebase · KI-Zentrale</title><link rel="icon" href="/konsole-icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/konsole.css">
<style nonce="${nonce}">main{max-width:560px;margin:0 auto;padding:24px 16px calc(40px + var(--fuss))}main>p,main>h1,main>button{margin:0 0 16px}h1{font-size:var(--s4);line-height:1.15}h2{font-size:var(--s3);margin:0}
section{background:var(--flaeche);border-radius:var(--r2);padding:16px;margin:0 0 12px}section p{margin:12px 0 0}main,ul{font-family:var(--lese)}h1,h2,button,.knopf{font-family:var(--schrift)}
.knopf{display:flex;align-items:center;justify-content:center;min-height:48px;width:100%;border-radius:var(--r1);padding:10px 16px;text-decoration:none;font-size:var(--s2);font-weight:600;margin:12px 0 0}.haupt{background:var(--acc);color:var(--acc-ink)}.neben{background:var(--flaeche2);color:var(--ink)}
.befehl{display:block;overflow-wrap:anywhere;background:var(--flaeche2);border-radius:var(--r1);padding:10px 12px;margin:12px 0 0;user-select:all;-webkit-user-select:all}ul{list-style:none;padding:0;margin:0}li{padding:10px 0;display:flex;justify-content:space-between;gap:12px}li+li{border-top:1px solid var(--line)}li .ja{color:var(--ok)}li .nein{color:var(--mute)}
.meldung{border-radius:var(--r1);padding:12px 16px;background:var(--acc-soft);margin:0 0 12px}.meldung.gut{color:var(--ok)}</style></head>
<body><main id="inhalt"><p>Einen Moment …</p></main>
<script type="module" nonce="${nonce}">
const box = document.getElementById("inhalt"), BEFEHL = ${roh("curl " + origin + "/f | bash")}, APPS = ${roh(Object.entries(APPS).map(([id, a]) => ({ id, titel: a.titel })))};
const el = (tag, txt, cls, mehr) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; Object.assign(e, mehr || {}); return e; };
const appM = await import("/firebase/12.19.0/firebase-app.js"), authM = await import("/firebase/12.19.0/firebase-auth.js");
const auth = authM.getAuth(appM.initializeApp(${roh(firebase)}));
let nutzer = null, laeuft = false;
async function ruf(d) {
  const r = await fetch("/api/firebase-zugang", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + await nutzer.getIdToken() }, body: JSON.stringify(d) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.meldung || "Das hat nicht geklappt."); return j;
}
const tun = (knopf, f) => { knopf.onclick = async () => { if (laeuft) return; laeuft = true; const alt = knopf.textContent; knopf.textContent = "Einen Moment …";
  try { await f(); } catch (e) { melde(e.message || "Keine Verbindung.", false); } finally { laeuft = false; knopf.textContent = alt; } }; return knopf; };
function melde(t, gut) { const alt = box.querySelector(".meldung"), m = el("p", t, "meldung" + (gut ? " gut" : "")); m.setAttribute("role", "status"); if (alt) alt.replaceWith(m); else box.querySelector("h1").after(m); m.scrollIntoView({ block: "center" }); }
const schritt = (titel, ...teile) => { const s = el("section"); s.append(el("h2", titel), ...teile); return s; };
const link = (txt, href, cls) => el("a", txt, "knopf " + cls, { href, target: "_blank", rel: "noopener" });
function zeige(z, geprueft) {
  const alles = APPS.every((a) => (z.apps || {})[a.id]);
  box.replaceChildren(el("h1", alles ? "Alles eingerichtet" : "Firebase ohne PC"));
  box.append(el("p", alles ? "Claude kann Firestore-Regeln und Suchindizes jetzt selbst einstellen. Sag im Chat einfach Bescheid, dass du fertig bist." : "Einmal einrichten, danach kann Claude die Firestore-Regeln deiner Apps selbst veröffentlichen. Es kostet nichts, und Claude kann damit keine Daten lesen."));
  if (z.meldung) box.append(el("p", z.meldung, "leise"));
  if (!alles) {
    const kopie = el("button", "Befehl kopieren", "knopf haupt", { type: "button" });
    kopie.onclick = async () => { try { await navigator.clipboard.writeText(BEFEHL); kopie.textContent = "Kopiert"; } catch (e) { kopie.textContent = "Bitte von Hand markieren"; } };
    box.append(schritt("1. Befehl kopieren", el("code", BEFEHL, "befehl"), kopie),
      schritt("2. In der Cloud Shell einfügen", el("p", "Am iPhone in der App „Google Cloud“: Cloud Shell öffnen, Befehl einfügen, Eingabetaste. Lässt sich nichts einfügen, den Befehl abtippen; der senkrechte Strich steht auf der Tastatur unter 123, dann #+=. Fragt Google, ob die Cloud Shell zugreifen darf, bestätigen. Nach ein bis drei Minuten steht dort FERTIG."),
        link("App „Google Cloud“ laden", "https://apps.apple.com/de/app/google-cloud/id1005120814", "neben"), link("Cloud Shell im Browser öffnen", "https://shell.cloud.google.com/?show=terminal", "neben")),
      schritt("3. Prüfen", tun(el("button", "Prüfen", "knopf haupt", { type: "button" }), async () => zeige(await ruf({ aktion: "stand" }), true))));
  }
  if (z.bote || alles) { const u = el("ul"); for (const a of APPS) { const li = el("li"), da = (z.apps || {})[a.id]; li.append(el("span", a.titel), el("span", da ? "✓ bereit" : "fehlt noch", da ? "ja" : "nein")); u.append(li); } box.append(schritt("Apps", u)); }
  if (geprueft && !alles) melde(z.bote ? "Fast fertig. Google braucht nach dem Befehl manchmal ein paar Minuten. Gleich noch einmal prüfen." : "Google kennt den Zugang noch nicht. Steht in der Cloud Shell schon FERTIG? Dann in einer Minute noch einmal prüfen.", false);
  if (z.bote) { let sicher = false; const b = el("button", "Zugang trennen", "ghost", { type: "button" });
    b.onclick = async () => { if (!sicher) { sicher = true; b.textContent = "Wirklich trennen? Noch einmal tippen"; return; } try { await ruf({ aktion: "trennen" }); box.replaceChildren(el("h1", "Firebase ohne PC")); melde("Der Zugang ist getrennt, der Schlüssel gelöscht. Zum Neueinrichten die Seite neu laden.", true); } catch (e) { melde(e.message, false); } }; box.append(b); }
}
authM.onAuthStateChanged(auth, async (u) => {
  nutzer = u; box.replaceChildren(el("h1", "Firebase ohne PC"));
  if (!u) { const b = el("button", "Mit Google anmelden", "knopf haupt", { type: "button" }); b.onclick = () => authM.signInWithPopup(auth, new authM.GoogleAuthProvider()).catch((e) => melde("Anmeldung fehlgeschlagen: " + e.code, false)); box.append(b); return; }
  box.append(el("p", "Einen Moment …")); try { zeige(await ruf({ aktion: "stand" })); } catch (e) { box.lastChild.remove(); melde(e.message || "Keine Verbindung.", false); }
});
</script></body></html>`;
  return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer",
    "content-security-policy": "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'" } });
}
