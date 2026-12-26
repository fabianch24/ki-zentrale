// Firestore-Regeln und Suchindizes ohne PC (ab 26.12.2026, Fabian: „gerne mehr so davon“). Werkzeug firebase_regeln, Einrichtung unter /firebase-zugang.
// Weg: ein eigenes Dienstkonto („regeln-bote“ im Firebase-Projekt der KI-Zentrale) mit einer eigenen, sehr kleinen Rolle in jedem App-Projekt.
// Warum nicht Fabians Google-Freigabe wie bei den Skripten: Das Recht für Indizes (auth/datastore) könnte dort auch alle Nutzerdaten lesen und ändern.
// Schutz:
// - Die Rolle (ROLLE) erlaubt nur Regeln lesen, prüfen, anlegen, umschalten und Indizes einstellen. Keine Nutzerdaten, nichts löschen, keine Kosten.
// - Der private Schlüssel entsteht hier und verlässt den Server nie (verschlüsselt im Netlify-Speicher). Zu Google geht nur das öffentliche Zertifikat.
// - Regeln und Index-Ausnahmen kommen immer von main im Repo, nie aus dem Aufruf.
// - Ohne den „stand“ aus dem Vergleich wird nichts geändert; alte Regeln bleiben als Version bei Google.
// - Google prüft die neuen Regeln vorher. Darf jemand ohne Anmeldung plötzlich mehr als bisher, wird nicht veröffentlicht.
import { createHash, createSign, generateKeyPairSync, randomBytes, sign as signiere } from "node:crypto";
import { zeilenVergleich } from "./google-skripte.mjs";

export const APPS = {
  kraftbuch: { titel: "Kraftbuch", projekt: "fabians-kraftbuch", regeln: "firestore.rules" },
  volleyball: { titel: "Sideout", projekt: "fabians-volleyball", regeln: "firestore.rules" },
  klausurtrainer: { titel: "Klausurtrainer", projekt: "prufungstrainer", regeln: "src/firestore.rules" },
  "ki-zentrale": { titel: "KI-Zentrale", projekt: "ki-zentrale-e6dc0", regeln: "firestore.rules" },
};
export const HEIMAT = "ki-zentrale-e6dc0", KONTO = "regeln-bote", BOTE = KONTO + "@" + HEIMAT + ".iam.gserviceaccount.com", ROLLEN_ID = "regelnBote";
export const ROLLE = ["firebaserules.releases.get", "firebaserules.releases.update", "firebaserules.rulesets.create", "firebaserules.rulesets.get", "firebaserules.rulesets.list", "firebaserules.rulesets.test",
  "datastore.indexes.get", "datastore.indexes.list", "datastore.indexes.update"];
const PLATZ = "firebase-zugang", JAHRE = 5, REGELN = "https://firebaserules.googleapis.com/v1/", FIRESTORE = "https://firestore.googleapis.com/v1/";
const RECHTE = "https://www.googleapis.com/auth/firebase https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/cloud-platform.read-only";

const glatt = (s) => String(s ?? "").replace(/\r\n?/g, "\n").replace(/\s+$/, "") + "\n";
export const kurzHash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12);

/* --- Zertifikat (X.509, selbst unterschrieben): So verlangt Google den öffentlichen Schlüssel --- */
const der = (art, ...teile) => {
  const b = Buffer.concat(teile), n = b.length, kopf = n < 128 ? [n] : n < 256 ? [0x81, n] : [0x82, n >> 8, n & 255];
  return Buffer.concat([Buffer.from([art, ...kopf]), b]);
};
export function neuesPaar(jetzt) {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const zeit = (ms) => der(0x17, Buffer.from(new Date(ms).toISOString().replace(/^\d\d|[-:T]|\.\d+/g, ""))); // UTCTime JJMMTTHHMMSSZ, gilt bis 2049
  const verfahren = der(0x30, Buffer.from("06092a864886f70d01010b0500", "hex")); // sha256WithRSAEncryption
  const name = der(0x30, der(0x31, der(0x30, Buffer.from("0603550403", "hex"), der(0x0c, Buffer.from("unused")))));
  const nummer = randomBytes(12); nummer[0] = (nummer[0] & 0x7f) | 1;
  const bis = new Date(jetzt); bis.setUTCFullYear(bis.getUTCFullYear() + JAHRE);
  const innen = der(0x30, Buffer.from("a003020102", "hex"), der(0x02, nummer), verfahren, name, der(0x30, zeit(jetzt - 3600e3), zeit(+bis)), name, publicKey.export({ type: "spki", format: "der" }));
  const fertig = der(0x30, innen, verfahren, der(0x03, Buffer.from([0]), signiere("sha256", innen, privateKey)));
  return { pk: privateKey.export({ type: "pkcs8", format: "pem" }), zert: "-----BEGIN CERTIFICATE-----\n" + fertig.toString("base64").match(/.{1,64}/g).join("\n") + "\n-----END CERTIFICATE-----\n", bis: +bis };
}

/* --- Regeln verstehen: alle match-Pfade mit eingesetzten Beispielwerten --- */
export function pfadeAus(regeln) {
  const s = String(regeln).replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, " "), stapel = [], aus = new Set();
  for (const m of s.matchAll(/\bmatch\s+((?:\/(?:\{[^}]*\}|[^\s{}/])+)+)\s*\{|\{|\}/g)) {
    if (m[0] === "}") { stapel.pop(); continue; }
    stapel.push(m[1] || "");
    if (!m[1]) continue;
    const p = stapel.join("").replace("{database}", "(default)").replace(/\{[^}]*=\*\*\}/g, "probe/probe").replace(/\{[^}]*\}/g, "probe");
    if (/\/documents\/./.test(p)) aus.add(p);
  }
  return [...aus].slice(0, 40);
}
const METHODEN = ["get", "list", "create", "update", "delete"];
export const testFaelle = (pfade, auth) => pfade.flatMap((path) => METHODEN.map((method) => ({ expectation: "DENY", request: { auth, path, method, resource: { data: {} } }, resource: { data: {} } })));

/* --- Index-Ausnahmen: übliches Firebase-Format firestore.indexes.json, hier nur ganz abgeschaltete Felder --- */
export function ausnahmenAus(text) {
  let j; try { j = JSON.parse(text); } catch (e) { throw new Error("firestore.indexes.json ist kein gültiges JSON."); }
  const liste = j && Array.isArray(j.fieldOverrides) ? j.fieldOverrides : [];
  if (liste.length > 50) throw new Error("firestore.indexes.json nennt mehr als 50 Felder.");
  return liste.map((x) => {
    const sammlung = String((x && x.collectionGroup) || ""), feld = String((x && x.fieldPath) || "");
    if (!/^[A-Za-z][\w-]{0,99}$/.test(sammlung) || !/^[A-Za-z]\w*(\.[A-Za-z]\w*)*$/.test(feld)) throw new Error("firestore.indexes.json: „" + (sammlung + "/" + feld).slice(0, 80) + "“ geht hier nicht. Erlaubt sind einzelne Felder, nie alle (*).");
    if (!Array.isArray(x.indexes) || x.indexes.length || x.ttl) throw new Error("firestore.indexes.json: " + sammlung + "/" + feld + " braucht genau \"indexes\": []. Andere Einstellungen kann dieses Werkzeug nicht.");
    return sammlung + "/" + feld;
  }).sort();
}

/* --- Befehl für die Google Cloud Shell. Enthält nichts Geheimes: Das Zertifikat ist der öffentliche Teil. --- */
export function einrichtungsSkript(zert) {
  if (!zert) return "echo 'Bitte zuerst die Seite /firebase-zugang in der KI-Zentrale öffnen.'\n";
  return `#!/usr/bin/env bash
# KI-Zentrale: legt den „Regeln-Boten“ an. Er darf nur Firestore-Regeln und Suchindizes einstellen, keine Daten lesen. Kostenlos.
# Mehrfach ausführen ist erlaubt.
rolle() { # Projekt, Rechte: eigene kleine Rolle anlegen oder auffrischen (Google nennt die Index-Rechte neuerdings auch datastore.schemas)
  if gcloud iam roles describe ${ROLLEN_ID} --project="$1" >/dev/null 2>&1; then gcloud iam roles update ${ROLLEN_ID} --project="$1" --permissions="$2" --stage=GA >/dev/null
  else gcloud iam roles create ${ROLLEN_ID} --project="$1" --title="KI-Zentrale: Regeln-Bote" --permissions="$2" --stage=GA >/dev/null; fi
}
haupt() {
  local heimat=${HEIMAT} bote=${BOTE} zert fehler=0 alt p k
  zert=$(mktemp)
  cat > "$zert" <<'ZERTIFIKAT'
${zert.trim()}
ZERTIFIKAT
  export CLOUDSDK_CORE_DISABLE_PROMPTS=1
  echo "1 von 3: Bote anlegen (dauert etwa eine Minute) ..."
  gcloud services enable iam.googleapis.com cloudresourcemanager.googleapis.com firebaserules.googleapis.com firestore.googleapis.com --project="$heimat" || { echo "ABBRUCH: Kein Zugriff auf $heimat. Bist du mit dem richtigen Google-Konto angemeldet?"; return 1; }
  gcloud iam service-accounts describe "$bote" --project="$heimat" >/dev/null 2>&1 || gcloud iam service-accounts create ${KONTO} --project="$heimat" --display-name="KI-Zentrale: Regeln-Bote" || return 1
  echo "2 von 3: Schluessel hinterlegen ..."
  alt=$(gcloud iam service-accounts keys list --iam-account="$bote" --project="$heimat" --managed-by=user --format="value(name.basename())")
  for k in 1 2 3 4 5 6; do
    gcloud iam service-accounts keys upload "$zert" --iam-account="$bote" --project="$heimat" >/dev/null && break
    [ "$k" = 6 ] && { echo "ABBRUCH: Der Schluessel liess sich nicht hinterlegen."; return 1; }
    sleep 5
  done
  for k in $alt; do gcloud iam service-accounts keys delete "$k" --iam-account="$bote" --project="$heimat" >/dev/null 2>&1; done
  echo "3 von 3: Rechte in den vier Apps geben ..."
  for p in ${Object.values(APPS).map((a) => a.projekt).join(" ")}; do
    gcloud services enable iam.googleapis.com cloudresourcemanager.googleapis.com --project="$p" >/dev/null 2>&1
    if rolle "$p" ${ROLLE.join(",")} 2>/dev/null || rolle "$p" ${ROLLE.join(",").replaceAll("datastore.indexes.", "datastore.schemas.")}; then
      if gcloud projects add-iam-policy-binding "$p" --member="serviceAccount:$bote" --role="projects/$p/roles/${ROLLEN_ID}" --condition=None >/dev/null; then echo "  ok: $p"; continue; fi
    fi
    echo "  FEHLER: $p"; fehler=1
  done
  rm -f "$zert"
  echo
  if [ "$fehler" = 0 ]; then echo "FERTIG. Jetzt zurueck zur KI-Zentrale und auf Pruefen tippen."; else echo "Nicht alles hat geklappt. Bitte ein Bildschirmfoto an Claude schicken."; fi
}
haupt
`;
}

export function erstelleFirebaseVerwaltung({ holen, speicher, verpacke, entpacke, repoDatei, siehtGeheimAus, jetzt = () => Date.now() }) {
  const fehler = (m, mehr = {}) => Object.assign(new Error(m), mehr);
  async function zugang() {
    const roh = speicher ? await speicher.lies(PLATZ, true) : null;
    return roh ? await entpacke(roh, "fbzugang") : null;
  }
  const grenze = (ende) => AbortSignal.timeout(Math.max(1500, Math.min(12000, ende - jetzt())));
  async function google(z, ende) {
    if (!z) throw fehler("Der Firebase-Zugang ist noch nicht eingerichtet: Fabian öffnet einmal fabians-ki-zentrale.netlify.app/firebase-zugang (geht am iPhone).", { grund: "neu" });
    const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url"), t = Math.floor(jetzt() / 1000);
    const kern = b64({ alg: "RS256", typ: "JWT" }) + "." + b64({ iss: BOTE, scope: RECHTE, aud: "https://oauth2.googleapis.com/token", iat: t - 10, exp: t + 600 });
    const r = await holen("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: kern + "." + createSign("RSA-SHA256").update(kern).sign(z.pk).toString("base64url") }).toString(), signal: grenze(ende) });
    const j = await r.json().catch(() => null) || {};
    if (!r.ok || !j.access_token) throw fehler(j.error === "invalid_grant" ? "Google kennt den Regeln-Boten (noch) nicht. Fabian führt den Befehl auf /firebase-zugang aus; danach dauert es bis zu einer Minute." : "Google lehnt die Anmeldung ab (" + String(j.error || r.status).slice(0, 60) + ").", { grund: "bote" });
    const einmal = async (url, opt) => {
      const a = await holen(url, { method: opt.method || "GET", headers: { authorization: "Bearer " + j.access_token, ...(opt.body ? { "content-type": "application/json" } : {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined, signal: grenze(opt.ende || ende) });
      const k = await a.json().catch(() => null) || {};
      if (a.ok) return k;
      const m = String((k.error || {}).message || "");
      if (a.status === 403 && !/has not been used|is disabled/i.test(m)) throw fehler("Dem Regeln-Boten fehlt hier ein Recht. Nach dem Einrichten dauert es ein paar Minuten, sonst den Befehl auf /firebase-zugang noch einmal ausführen. (" + m.slice(0, 160) + ")", { status: 403 });
      throw fehler("Google antwortet mit HTTP " + a.status + (m ? ": " + m.slice(0, 220) : "") + ".", { status: a.status });
    };
    // Google meldet zwischendurch kurz 502 oder 503 (bei den Google-Skripten am 26.12.2026 gesehen): bis zu zweimal wiederholen
    return async (url, opt = {}) => {
      for (let i = 0; ; i++) {
        try { return await einmal(url, opt); }
        catch (e) { if (i >= 2 || ![502, 503].includes(e.status) || (opt.ende || ende) - jetzt() < 3000) throw e; await new Promise((ok) => setTimeout(ok, 500 * (i + 1))); }
      }
    };
  }

  /* --- Regeln --- */
  const quelle = (text) => ({ files: [{ name: "firestore.rules", content: text }] });
  const release = (app) => "projects/" + app.projekt + "/releases/cloud.firestore";
  const kennung = (name) => String(name || "").split("/").pop();
  async function regelnVon(g, name) {
    const dateien = (((await g(REGELN + name)).source || {}).files) || [];
    if (dateien.length !== 1) throw fehler("Die Regeln bei Firebase bestehen aus " + dateien.length + " Dateien, das kann dieses Werkzeug nicht.");
    return String(dateien[0].content || "");
  }
  async function live(g, app) { const r = await g(REGELN + release(app)); return { name: r.rulesetName, seit: r.updateTime || r.createTime || "", text: await regelnVon(g, r.rulesetName) }; }
  const umschalten = (g, app, name, mehr) => g(REGELN + release(app), { method: "PATCH", body: { release: { name: release(app), rulesetName: name }, updateMask: "rulesetName" }, ...mehr });
  const repoText = async (repo, app, pfad, ende) => { try { return glatt(await repoDatei(repo, pfad, ende)); } catch (e) { if (e.status === 404) return null; throw e; } };
  // Lässt Google die Regeln prüfen: Schreibfehler, und was ohne Anmeldung oder als fremdes Konto erlaubt wäre
  async function erlaubt(g, app, text, pfade) {
    const wer = [["ohne", null], ["fremd", { uid: "fremdes-konto", token: { firebase: { sign_in_provider: "google.com" } } }]], aus = { fehler: [], ohne: new Set(), fremd: new Set() };
    const faelle = wer.flatMap(([w, auth]) => testFaelle(pfade, auth).map((f) => ({ w, f })));
    const r = await g(REGELN + "projects/" + app.projekt + ":test", { method: "POST", body: { source: quelle(text), testSuite: { testCases: faelle.map((x) => x.f) } } });
    aus.fehler = (r.issues || []).filter((i) => i.severity === "ERROR").map((i) => "Zeile " + ((i.sourcePosition || {}).line || "?") + ": " + String(i.description || "").slice(0, 160));
    if (aus.fehler.length) return aus;
    const e = r.testResults || [];
    if (e.length !== faelle.length) throw fehler("Die Prüfung der Regeln bei Google war unvollständig.");
    e.forEach((x, i) => { if (x.state !== "SUCCESS") aus[faelle[i].w].add(faelle[i].f.request.method + " " + faelle[i].f.request.path.replace(/^.*?\/documents/, "")); });
    return aus;
  }
  async function pruefeRegeln(g, app, alt, neu) {
    const pfade = [...new Set([...pfadeAus(alt), ...pfadeAus(neu), "/databases/(default)/documents/probe/probe"])], [a, n] = await Promise.all([erlaubt(g, app, alt, pfade), erlaubt(g, app, neu, pfade)]);
    if (n.fehler.length) return { sperre: "Die neuen Regeln haben Schreibfehler. " + n.fehler.slice(0, 5).join("; "), text: "" };
    const neuOhne = [...n.ohne].filter((x) => !a.ohne.has(x)), neuFremd = [...n.fremd].filter((x) => !a.fremd.has(x));
    return { sperre: neuOhne.length ? "Ohne Anmeldung wäre neu erlaubt: " + neuOhne.slice(0, 8).join(", ") + ". Das veröffentlicht das Werkzeug nicht." : "",
      text: "Probe bei Google (" + pfade.length + " Orte): keine Schreibfehler. Ohne Anmeldung erlaubt: " + ([...n.ohne].slice(0, 8).join(", ") || "nichts") + ". Für fremde Konten neu erlaubt: " + (neuFremd.slice(0, 8).join(", ") || "nichts") + " (einfache Probe, ersetzt keine Tests im Emulator)." };
  }
  const zeilen = (z) => { const aus = z.map(([v, t, nr]) => v + String(nr).padStart(5) + "│" + (siehtGeheimAus(t) ? "[Zeile mit möglichem Schlüssel ausgeblendet]" : t.slice(0, 260))); return aus.length > 120 ? aus.slice(0, 120).join("\n") + "\n[… " + (aus.length - 120) + " weitere Zeilen]" : aus.join("\n"); };

  /* --- Suchindizes --- */
  const gruppen = (app) => FIRESTORE + "projects/" + app.projekt + "/databases/(default)/collectionGroups/";
  async function ausnahmenLive(g, app) {
    const aus = []; let seite = "";
    for (let i = 0; i < 5; i++) {
      // ohne pageSize: Google lehnt hier jede Seitengröße ab („Only 0 is supported“, 26.12.2026)
      const j = await g(gruppen(app) + "-/fields?filter=" + encodeURIComponent("indexConfig.usesAncestorConfig:false") + (seite ? "&pageToken=" + encodeURIComponent(seite) : ""));
      for (const f of j.fields || []) { const m = /collectionGroups\/([^/]+)\/fields\/(.+)$/.exec(f.name || ""), c = f.indexConfig || {}; if (m && m[1] !== "__default__" && !c.reverting) aus.push({ feld: m[1] + "/" + m[2], aus: !(c.indexes || []).length }); }
      if (!(seite = j.nextPageToken)) break;
    }
    return aus.sort((a, b) => (a.feld < b.feld ? -1 : 1));
  }
  const indexStand = (liste, soll) => kurzHash(JSON.stringify(liste)) + "." + kurzHash(JSON.stringify(soll));
  const feldAdresse = (app, feld) => { const [s, f] = feld.split("/"); return gruppen(app) + encodeURIComponent(s) + "/fields/" + encodeURIComponent(f); };
  const feldName = (app, feld) => feldAdresse(app, feld).slice(FIRESTORE.length);

  async function werkzeug(arg, ende) {
    const repo = arg.repo, app = Object.hasOwn(APPS, String(repo)) ? APPS[repo] : null, aktion = arg.aktion || "vergleich";
    if (!app) throw fehler("repo muss " + Object.keys(APPS).join(", ") + " sein.");
    if (!["vergleich", "veroeffentlichen", "zurueck", "index_aus", "index_an"].includes(aktion)) throw fehler("aktion muss vergleich, veroeffentlichen, zurueck, index_aus oder index_an sein.");
    const veraltet = () => fehler("stand fehlt oder ist veraltet (bei Firebase oder im Repo hat sich etwas geändert). Erst aktion vergleich ansehen.");
    const g = await google(await zugang(), ende - 4000), indexPfad = app.regeln.replace(/[^/]+$/, "firestore.indexes.json");

    if (aktion === "index_aus" || aktion === "index_an") {
      const liste = await ausnahmenLive(g, app);
      if (aktion === "index_an") {
        const feld = String(arg.feld || "");
        if (!liste.some((x) => x.feld === feld)) throw fehler("feld muss eine bestehende Ausnahme sein: " + (liste.map((x) => x.feld).join(", ") || "es gibt keine") + ".");
        await g(feldAdresse(app, feld) + "?updateMask=indexConfig", { method: "PATCH", body: { name: feldName(app, feld) } });
        return app.titel + ": " + feld + " bekommt wieder die normalen Suchindizes. Google baut sie im Hintergrund auf. Steht das Feld noch in " + indexPfad + ", dort streichen.";
      }
      const text = await repoText(repo, app, indexPfad, ende); if (text == null) throw fehler("Im Repo fehlt " + indexPfad + ".");
      const soll = ausnahmenAus(text);
      if (String(arg.stand || "") !== indexStand(liste, soll)) throw veraltet();
      const offen = soll.filter((f) => !liste.some((x) => x.feld === f && x.aus)), fertig = [];
      if (!offen.length) return app.titel + ": Alle " + soll.length + " Ausnahmen sind schon gesetzt, nichts geändert.";
      for (const f of offen) {
        try { await g(feldAdresse(app, f) + "?updateMask=indexConfig", { method: "PATCH", body: { name: feldName(app, f), indexConfig: { indexes: [] } } }); fertig.push(f); }
        catch (e) { throw fehler("Bei " + f + " gescheitert: " + e.message + " Schon abgeschaltet: " + (fertig.join(", ") || "nichts") + ". Der Rest geht mit vergleich und index_aus noch einmal."); }
      }
      return app.titel + ": Google hat das Abschalten der Suchindizes angenommen für " + fertig.join(", ") + ". Daten ändern sich nicht. Der Umbau läuft im Hintergrund, Nachweis mit aktion vergleich. Zurück je Feld mit index_an.";
    }

    const l = await live(g, app), standLive = kurzHash(glatt(l.text));
    if (aktion === "vergleich") {
      const [neu, indexText, liste, fr] = await Promise.all([repoText(repo, app, app.regeln, ende), repoText(repo, app, indexPfad, ende), ausnahmenLive(g, app).catch((e) => e), g(REGELN + "projects/" + app.projekt + "/rulesets?pageSize=5").catch(() => ({}))]);
      const aus = [app.titel + " (Firebase " + app.projekt + ") · Regeln live: Version " + kennung(l.name) + " vom " + String(l.seit).slice(0, 16).replace("T", " ") + " UTC"];
      if (neu == null) aus.push("Im Repo fehlt " + app.regeln + ". Zuerst den Live-Text unverändert dort ablegen:", "", l.text);
      else {
        const z = zeilenVergleich(glatt(l.text), neu);
        if (!z.length) aus.push("Regeln: gleich mit " + app.regeln + " auf main.");
        else {
          const p = await pruefeRegeln(g, app, l.text, neu);
          aus.push("Regeln: ANDERS als " + app.regeln + " auf main (- live, + Repo)", zeilen(z), p.sperre ? "Sperre: " + p.sperre : p.text);
          if (!p.sperre) aus.push("Gibt es wegfallende Zeilen (-) nur live, zuerst ins Repo übernehmen. Dann aktion veroeffentlichen mit stand " + standLive + "." + kurzHash(neu));
        }
      }
      const frueher = (fr.rulesets || []).filter((x) => x.name !== l.name).map((x) => kennung(x.name) + " (" + String(x.createTime || "").slice(0, 16).replace("T", " ") + ")");
      if (frueher.length) aus.push("Frühere Versionen für zurueck (mit stand " + standLive + "): " + frueher.join(", "));
      if (liste instanceof Error) aus.push("Suchindizes: nicht lesbar. " + liste.message);
      else {
        aus.push("Suchindizes, Ausnahmen live: " + (liste.map((x) => x.feld + (x.aus ? " aus" : " eigene Einstellung")).join(", ") || "keine"));
        if (indexText != null) {
          const soll = ausnahmenAus(indexText), offen = soll.filter((f) => !liste.some((x) => x.feld === f && x.aus)), extra = liste.filter((x) => !soll.includes(x.feld)).map((x) => x.feld);
          aus.push(offen.length ? "Laut Repo noch abzuschalten: " + offen.join(", ") + ". Vorher prüfen, dass die App nie nach diesen Feldern sucht oder sortiert. Dann aktion index_aus mit stand " + indexStand(liste, soll) : "Alle Ausnahmen aus dem Repo sind gesetzt.");
          if (extra.length) aus.push("Nur live, nicht im Repo (bleibt unverändert): " + extra.join(", "));
        }
      }
      return aus.join("\n");
    }

    const [a, b] = String(arg.stand || "").split(".");
    if (a !== standLive) throw veraltet();
    let ziel, name = "";
    if (aktion === "veroeffentlichen") {
      ziel = await repoText(repo, app, app.regeln, ende);
      if (ziel == null) throw fehler("Im Repo fehlt " + app.regeln + ".");
      if (b !== kurzHash(ziel)) throw veraltet();
      if (glatt(l.text) === ziel) return app.titel + ": Die Regeln sind schon aktuell, nichts geändert.";
    } else {
      name = String(arg.version || ""); if (!/^[A-Za-z0-9-]{8,80}$/.test(name)) throw fehler("version fehlt (Kennung einer früheren Version aus vergleich).");
      name = "projects/" + app.projekt + "/rulesets/" + name; ziel = await regelnVon(g, name);
    }
    const p = await pruefeRegeln(g, app, l.text, ziel); if (p.sperre) throw fehler(p.sperre);
    if (!name) name = (await g(REGELN + "projects/" + app.projekt + "/rulesets", { method: "POST", body: { source: quelle(ziel) } })).name;
    // Umschalten und nachlesen. Geht dabei etwas schief, zeigt die Datenbank danach wieder auf die alten Regeln.
    try {
      await umschalten(g, app, name);
      let n; const passt = () => n.name === name && glatt(n.text) === glatt(ziel);
      for (let i = 0; i < 4; i++) { if (i) await new Promise((ok) => setTimeout(ok, 700)); n = await live(g, app); if (passt()) break; } // Google zeigt kurz nach dem Umschalten manchmal noch den alten Stand
      if (!passt()) throw fehler("Nach dem Umschalten stimmt der Stand nicht.");
    } catch (e) {
      try { await umschalten(g, app, l.name, { ende: ende + 3000 }); } catch (x) { throw fehler("Veröffentlichen gescheitert: " + e.message + " ACHTUNG, Zurückstellen ging nicht (" + x.message + "). Alte Regeln: Version " + kennung(l.name) + "."); }
      throw fehler("Veröffentlichen gescheitert: " + e.message + " Es gelten wieder die alten Regeln (Version " + kennung(l.name) + ").");
    }
    return app.titel + ": Die Regeln sind live und nachgelesen (Version " + kennung(name) + (aktion === "zurueck" ? ", frühere Version" : ", Stand von main") + "). " + p.text + "\nBis sie überall gelten, kann es etwa eine Minute dauern, bei offenen Apps bis zu zehn.\nVorher galt Version " + kennung(l.name) + ". Zurück mit aktion zurueck, version " + kennung(l.name) + ", stand " + kurzHash(glatt(ziel)) + ".";
  }

  /* --- Einrichtung (nur Fabian, Seite /firebase-zugang) --- */
  async function einrichten(d) {
    const ende = jetzt() + 20000;
    if (d.aktion === "trennen") { await speicher.schreib(PLATZ, "-"); return { getrennt: true, apps: {} }; }
    let z = await zugang();
    if (!z || z.bis < jetzt()) { z = { t: "fbzugang", ...neuesPaar(jetzt()) }; await speicher.schreib(PLATZ, await verpacke(z)); return { bote: false, apps: {} }; }
    const aus = { bote: false, apps: {}, bis: z.bis };
    let g; try { g = await google(z, ende); aus.bote = true; } catch (e) { if (e.grund !== "bote") aus.meldung = e.message; return aus; }
    await Promise.all(Object.entries(APPS).map(async ([id, app]) => {
      // Lesen allein beweist die Schreibrechte nicht, darum Google auch nach jedem einzelnen Recht fragen
      try {
        const [r] = await Promise.all([g("https://cloudresourcemanager.googleapis.com/v1/projects/" + app.projekt + ":testIamPermissions", { method: "POST", body: { permissions: ROLLE } }), g(REGELN + release(app)), ausnahmenLive(g, app)]);
        const da = (r.permissions || []).map((x) => x.replace("datastore.schemas.", "datastore.indexes.")); aus.apps[id] = ROLLE.every((x) => da.includes(x));
      } catch (e) { aus.apps[id] = false; if (e.status !== 403) aus.meldung = app.titel + ": " + e.message; }
    }));
    return aus;
  }
  const skript = async () => { const z = await zugang(); return einrichtungsSkript(z && z.zert); };
  return { werkzeug, einrichten, skript };
}
