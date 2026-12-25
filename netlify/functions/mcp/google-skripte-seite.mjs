// Einrichtungsseite /google-skripte: führt Fabian Schritt für Schritt durch die einmalige Freigabe (für das iPhone gebaut).
// Die Seite selbst enthält nichts Geheimes; alles läuft über /api/google-skripte mit Fabians Anmeldung.
import { randomBytes } from "node:crypto";
import { RUECKWEG, SKRIPTE } from "./google-skripte.mjs";

export function skripteSeite(firebase, origin) {
  const nonce = randomBytes(16).toString("base64url"), roh = (x) => JSON.stringify(x).replace(/</g, "\\u003c");
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#0b0907"><title>Google-Skripte · KI-Zentrale</title><link rel="icon" href="/konsole-icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/konsole.css">
<style nonce="${nonce}">main{max-width:560px;margin:0 auto;padding:24px 16px calc(40px + var(--fuss))}main>p,main>h1,main>button{margin:0 0 16px}h1{font-size:var(--s4);line-height:1.15}h2{font-size:var(--s3);margin:0}
section{background:var(--flaeche);border-radius:var(--r2);padding:16px;margin:0 0 12px}section.zu{padding:12px 16px;background:none;border:1px solid var(--line)}section.zu h2{color:var(--mute);font-weight:500}section.fertig h2{color:var(--ok)}
main,ol,label,input{font-family:var(--lese)}h1,h2,button,.knopf{font-family:var(--schrift)}ol{padding-left:22px;margin:12px 0}li{margin:0 0 12px}
.knopf{display:flex;align-items:center;justify-content:center;min-height:48px;width:100%;border-radius:var(--r1);padding:10px 16px;text-decoration:none;font-size:var(--s2);font-weight:600;margin:12px 0 0}.haupt{background:var(--acc);color:var(--acc-ink)}.neben{background:var(--flaeche2);color:var(--ink)}
label{display:block;margin:12px 0 0;color:var(--mute);font-size:var(--s1)}input{display:block;width:100%;min-height:48px;margin-top:4px}.adresse{display:block;overflow-wrap:anywhere;background:var(--flaeche2);border-radius:var(--r1);padding:10px 12px;margin:6px 0}
.meldung{border-radius:var(--r1);padding:12px 16px;background:var(--acc-soft);margin:0 0 12px}.meldung.gut{color:var(--ok)}</style></head>
<body><main id="inhalt"><p>Einen Moment …</p></main>
<script type="module" nonce="${nonce}">
const box = document.getElementById("inhalt"), RUECK = ${roh(origin + RUECKWEG)}, SKRIPTE = ${roh(Object.entries(SKRIPTE).map(([id, s]) => ({ id, titel: s.titel })))};
const el = (tag, txt, cls, mehr) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; Object.assign(e, mehr || {}); return e; };
const neuerTab = (txt, href, cls) => el("a", txt, "knopf " + (cls || "neben"), { href, target: "_blank", rel: "noopener" });
const q = new URLSearchParams(location.search); history.replaceState(null, "", location.pathname);
const FEHLER = { neu: "Die Anfrage war abgelaufen. Bitte noch einmal auf „Mit Google verbinden“ tippen.", abbruch: "Du hast bei Google abgebrochen.", schluessel: "Google kennt den Clientschlüssel nicht. Bitte neu kopieren.", google: "Google hat die Freigabe nicht abgeschlossen. Bitte noch einmal versuchen.", haken: "Bei Google müssen beide Haken gesetzt sein. Bitte noch einmal verbinden." };
let hinweis = q.get("ok") ? ["Mit Google verbunden.", true] : q.get("f") ? [FEHLER[q.get("f")] || FEHLER.google, false] : null;
const appM = await import("/firebase/12.19.0/firebase-app.js"), authM = await import("/firebase/12.19.0/firebase-auth.js");
const auth = authM.getAuth(appM.initializeApp(${roh(firebase)}));
let nutzer = null, laeuft = false;
async function ruf(d) {
  const r = await fetch("/api/google-skripte", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + await nutzer.getIdToken() }, body: JSON.stringify(d) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.meldung || "Das hat nicht geklappt."); return j;
}
const tun = (knopf, f) => { knopf.onclick = async () => { if (laeuft) return; laeuft = true; const alt = knopf.textContent; knopf.textContent = "Einen Moment …";
  try { await f(); } catch (e) { melde(e.message || "Keine Verbindung.", false); } finally { laeuft = false; knopf.textContent = alt; } }; return knopf; };
function melde(t, gut) { const alt = box.querySelector(".meldung"), m = el("p", t, "meldung" + (gut ? " gut" : "")); m.setAttribute("role", "status"); if (alt) alt.replaceWith(m); else box.querySelector("h1").after(m); m.scrollIntoView({ block: "center" }); }
const schritt = (nr, titel, art) => { const s = el("section", "", art); s.append(el("h2", (art === "fertig zu" ? "✓ " : nr + ". ") + titel)); return s; };
const liste = (...punkte) => { const o = el("ol"); for (const p of punkte) { const li = el("li"); li.append(...[].concat(p)); o.append(li); } return o; };
function zeige(z) {
  const skript = SKRIPTE.find((s) => !(z.skripte || {})[s.id]), an = z.verbunden, api = an && z.api !== false, schalter = api && z.schalter !== false, alles = schalter && !skript;
  box.replaceChildren(el("h1", alles ? "Alles eingerichtet" : "Google-Skripte ohne PC"));
  if (hinweis) { melde(...hinweis); hinweis = null; }
  box.append(el("p", alles ? "Claude kann deine Google-Skripte jetzt selbst veröffentlichen. Sag im Chat einfach Bescheid, dass du fertig bist." : "Einmal einrichten, danach kann Claude deine Skripte selbst aktualisieren. Es kostet nichts."));
  if (z.meldung) box.append(el("p", z.meldung, "leise"));
  const s1 = schritt(1, "Zugang bei Google anlegen", an ? "fertig zu" : "");
  if (!an) {
    const kopie = el("button", "Adresse kopieren", "knopf neben", { type: "button" }); kopie.onclick = async () => { try { await navigator.clipboard.writeText(RUECK); kopie.textContent = "Kopiert"; } catch (e) { kopie.textContent = "Bitte von Hand markieren"; } };
    const f = el("form"), a = el("input", "", "", { name: "id", autocomplete: "off", autocapitalize: "off", spellcheck: false, placeholder: "….apps.googleusercontent.com" }), b = el("input", "", "", { name: "schluessel", type: "password", autocomplete: "off", placeholder: "GOCSPX-…" });
    const la = el("label", "Client-ID"), lb = el("label", "Clientschlüssel"); la.append(a); lb.append(b);
    const los = tun(el("button", "Mit Google verbinden", "knopf haupt", { type: "button" }), async () => { const j = await ruf({ aktion: "start", id: a.value, schluessel: b.value }); location.href = j.weiter; });
    f.onsubmit = (e) => { e.preventDefault(); los.click(); }; f.append(la, lb, los);
    s1.append(liste([el("span", "Diese Adresse kopieren:"), el("code", RUECK, "adresse"), kopie],
      [el("span", "Google öffnen. Als Typ „Webanwendung“ lassen, die Adresse bei „Autorisierte Weiterleitungs-URIs“ einsetzen, Bedingungen annehmen, „Weiter“."), neuerTab("Google öffnen", "https://console.cloud.google.com/auth/overview/personal?apis=script.googleapis.com&clientType=web&isAgent=true")],
      [el("span", "Google zeigt Client-ID und Clientschlüssel nur einmal. Beide hier einsetzen:"), f]));
  }
  box.append(s1);
  if (an && !api) { const s = schritt(2, "Schnittstelle einschalten"); s.append(el("p", "Auf der Google-Seite auf „Aktivieren“ tippen, eine Minute warten, dann hier prüfen."), neuerTab("Seite öffnen", "https://console.cloud.google.com/apis/library/script.googleapis.com?project=" + encodeURIComponent(z.projekt || "")), nochmal()); box.append(s); return ende(z); }
  const s2 = schritt(2, "Schalter in den Skript-Einstellungen", !an ? "zu" : schalter && z.schalter ? "fertig zu" : "");
  if (an && !z.schalter) s2.append(el("p", "„Google Apps Script API“ antippen und einschalten."), neuerTab("Einstellungen öffnen", "https://script.google.com/home/usersettings"), nochmal());
  box.append(s2);
  const wartet = !an || z.schalter === false, s3 = schritt(3, "Skript auswählen", !skript ? "fertig zu" : wartet ? "zu" : "");
  if (!wartet && skript) {
    const l = el("label", "Link zum Skript"), i = el("input", "", "", { type: "url", autocomplete: "off", placeholder: "https://script.google.com/home/projects/…" }); l.append(i);
    s3.append(liste([el("span", "Skript-Übersicht öffnen und „" + skript.titel + "“ antippen."), neuerTab("Übersicht öffnen", "https://script.google.com/home")], el("span", "Oben die Adresse der Seite kopieren und hier einsetzen:")), l,
      tun(el("button", "Speichern", "knopf haupt", { type: "button" }), async () => { zeige(await ruf({ aktion: "skript", skript: skript.id, link: i.value })); }));
  }
  box.append(s3); ende(z);
}
const nochmal = () => tun(el("button", "Noch einmal prüfen", "knopf haupt", { type: "button" }), async () => zeige(await ruf({ aktion: "stand" })));
function ende(z) { if (!z.verbunden) return; let sicher = false; const b = el("button", "Zugang trennen", "ghost", { type: "button" });
  b.onclick = async () => { if (!sicher) { sicher = true; b.textContent = "Wirklich trennen? Noch einmal tippen"; return; } try { hinweis = ["Der Zugang ist getrennt.", true]; zeige(await ruf({ aktion: "trennen" })); } catch (e) { melde(e.message, false); } }; box.append(b); }
authM.onAuthStateChanged(auth, async (u) => {
  nutzer = u; box.replaceChildren(el("h1", "Google-Skripte ohne PC"));
  if (!u) { const b = el("button", "Mit Google anmelden", "knopf haupt", { type: "button" }); b.onclick = () => authM.signInWithPopup(auth, new authM.GoogleAuthProvider()).catch((e) => melde("Anmeldung fehlgeschlagen: " + e.code, false)); box.append(b); return; }
  box.append(el("p", "Einen Moment …")); try { zeige(await ruf({ aktion: "stand" })); } catch (e) { box.lastChild.remove(); melde(e.message || "Keine Verbindung.", false); }
});
</script></body></html>`;
  return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer",
    "content-security-policy": "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'" } });
}
