# Baut die KI-Zentrale zum Veröffentlichen:
#   1. Wissensspeicher (kern/material.mjs) und Projektwissen (kern/projekt.mjs) aus dem Repo klausurtrainer
#      (Folien, Zusammenfassungen, Drive-Wissen, Bauplan). Pfad: Umgebungsvariable KLAUSURTRAINER, sonst ../klausurtrainer.
#      Beide Dateien bleiben in der Funktion (Server) und kommen nie nach website/, dort wären sie öffentlich.
#   2. website/: kleine Startseite und das Firebase-SDK für die Anmeldeseite (/oauth/authorize).
# Aufruf: python3 bauen.py   (ohne Klausurtrainer-Kopie: python3 bauen.py --ohne-material, nur für Tests der Website)
import json, os, shutil, subprocess, sys

HIER = os.path.dirname(os.path.abspath(__file__))
ZIEL = os.path.join(HIER, "website")
FIREBASE_VERSION = "12.19.0"  # muss zur Anmeldeseite in netlify/functions/mcp/anschluss.mjs passen
FIREBASE_CDN = f'from"https://www.gstatic.com/firebasejs/{FIREBASE_VERSION}/firebase-app.js"'
FIREBASE_LIZENZ = f"/* Firebase JavaScript SDK {FIREBASE_VERSION}, Copyright Google LLC, Apache License 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Unverändert bis auf den Importpfad. */\n"


def material():
    kt = os.path.abspath(os.environ.get("KLAUSURTRAINER") or os.path.join(HIER, "..", "klausurtrainer"))
    if not os.path.isfile(os.path.join(kt, "src", "ki_material.py")):
        sys.exit(f"Klausurtrainer nicht gefunden unter {kt} (KLAUSURTRAINER setzen)")
    subprocess.run([sys.executable, "src/bauen.py", "alles"], cwd=kt, check=True, stdout=subprocess.DEVNULL)
    subprocess.run([sys.executable, "src/ki_material.py"], cwd=kt, check=True)
    for f in ("material.mjs", "projekt.mjs"):
        shutil.copy(os.path.join(kt, "netlify", "functions", "ki", f), os.path.join(HIER, "kern", f))
    stand = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=kt, capture_output=True, text=True).stdout.strip()
    print(f"Wissen aus klausurtrainer {stand or '?'} übernommen")
    doku(kt)


# Ab 11.12.2026 (Fabian: „Tokens sparen“): projekt_suchen findet auch Übergaben, LIESMICH und Änderungsprotokolle
# aller drei Repos. So muss eine Claude-Sitzung ohne Klon keine ganzen Dateien lesen. Kraftbuch: ../kraftbuch oder KRAFTBUCH.
DOKU = [("klausurtrainer", "Klausurtrainer", ["UEBERGABE.md"]),
        ("kraftbuch", "Kraftbuch", ["UEBERGABE.md", "LIESMICH.md", "doku/aenderungen.md"]),
        ("ki-zentrale", "KI-Zentrale", ["UEBERGABE.md", "LIESMICH.md"])]


def doku(kt):
    sys.path.insert(0, os.path.join(kt, "src"))
    from ki_material import bauplan_abschnitte, stuecke_teilen
    ziel = os.path.join(HIER, "kern", "projekt.mjs")
    kopf, rest = open(ziel, encoding="utf-8").read().split("export default ", 1)
    daten = json.loads(rest.strip().rstrip(";"))
    wurzeln = {"klausurtrainer": kt, "ki-zentrale": HIER,
               "kraftbuch": os.path.abspath(os.environ.get("KRAFTBUCH") or os.path.join(HIER, "..", "kraftbuch"))}
    neu = 0
    for repo, name, dateien in DOKU:
        for datei in dateien:
            pfad = os.path.join(wurzeln[repo], datei)
            if not os.path.isfile(pfad):
                print(f"Doku fehlt (übersprungen): {repo}/{datei}")
                continue
            for n, (titel, text) in enumerate(bauplan_abschnitte(open(pfad, encoding="utf-8").read()), 1):
                for k, teil in enumerate(stuecke_teilen(text), 1):
                    daten["stuecke"].append({"i": f"doku-{repo}-{datei}-{n}-{k}".lower().replace("/", "-").replace(".", "-"), "m": "projekt", "v": 0, "a": "b",
                                             "q": f"{name} · {datei}", "u": titel + (f" (Teil {k})" if k > 1 else ""), "t": teil})
                    neu += 1
    with open(ziel, "w", encoding="utf-8") as fh:
        fh.write(kopf + "export default ")
        json.dump(daten, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")
    print(f"Doku aus allen Repos: {neu} Stücke ergänzt")


STUDIUM_SEITE = """<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Studium · KI-Zentrale</title>
<style>:root{--bg:#04060c;--card:rgba(9,18,32,.78);--ink:#dff6ff;--mute:#7f98b0;--line:rgba(70,200,255,.22);--acc:#27e0ff;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;color:var(--ink);font:16px/1.5 "IBM Plex Sans",system-ui,sans-serif;display:flex;flex-direction:column;height:100dvh;background:radial-gradient(1200px 600px at 80% -10%,rgba(39,224,255,.10),transparent 60%),radial-gradient(900px 500px at 0% 100%,rgba(140,90,255,.12),transparent 60%),#04060c}
header{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:8px 14px;border-bottom:1px solid var(--line);background:linear-gradient(90deg,rgba(39,224,255,.22),rgba(140,90,255,.10) 60%,transparent);letter-spacing:.06em;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.85rem}header b{margin-right:8px;color:var(--acc);text-shadow:0 0 10px var(--acc)}
button,a.b{font:inherit;font-weight:600;border:1px solid var(--line);background:rgba(255,255,255,.04);color:inherit;border-radius:8px;padding:6px 12px;cursor:pointer;text-decoration:none}button.an{color:#02131a;background:var(--acc);border-color:var(--acc);box-shadow:0 0 14px rgba(39,224,255,.5)}
main{flex:1;min-height:0;display:flex;flex-direction:column}.hinweis{padding:8px 14px;font-size:.88rem;color:var(--mute);display:flex;gap:10px;flex-wrap:wrap;align-items:center}iframe{flex:1;border:0;width:100%;background:#fff}
.karten{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;padding:12px}.karten a{display:block;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;color:inherit;text-decoration:none;box-shadow:inset 0 0 22px rgba(39,224,255,.05),0 0 12px rgba(39,224,255,.04)}.karten b{color:var(--acc)}.karten small{color:var(--mute)}</style>

<header><b>Studium</b><span id="t"></span><a class="b" href="/konsole" style="margin-left:auto">Konsole</a></header>
<main><div class="hinweis" id="h"></div><div id="k" class="karten"></div><iframe id="f" hidden referrerpolicy="no-referrer" title="Uni-Seite"></iframe></main>
<script>
const SEITEN=[
 ["Moodle","https://moodle.studiumdigitale.uni-frankfurt.de/moodle/my/courses.php","Kurse BW-A, Literaturdidaktik"],
 ["OLAT","https://olat-ce.server.uni-frankfurt.de/olat/","Kurse Sprachwissenschaft, Arithmetik"],
 ["Uni-Mail","https://mail.uni-frankfurt.de/","Webmail (HRZ-Kennung)"],
 ["Drive Studium","https://drive.google.com/drive/search?q=Studium","Unterlagen, Abgaben"]];
const t=document.getElementById("t"),h=document.getElementById("h"),f=document.getElementById("f"),k=document.getElementById("k");
const zeige=(i)=>{[...t.children].forEach((b,j)=>b.classList.toggle("an",j===i));const [n,u]=SEITEN[i];k.hidden=true;f.hidden=false;f.src=u;
 h.replaceChildren(document.createTextNode("Bleibt das Fenster leer, verbietet "+n+" das Einbetten (Schutz der Uni). Dann hilft nur der neue Tab: "));const a=document.createElement("a");a.className="b";a.href=u;a.target="_blank";a.rel="noopener";a.textContent=n+" in neuem Tab";h.append(a)};
SEITEN.forEach(([n],i)=>{const b=document.createElement("button");b.textContent=n;b.onclick=()=>zeige(i);t.append(b)});
h.textContent="Schnellzugriff:";SEITEN.forEach(([n,u,x])=>{const a=document.createElement("a");a.href=u;a.target="_blank";a.rel="noopener";a.append(Object.assign(document.createElement("b"),{textContent:n}),document.createElement("br"),Object.assign(document.createElement("small"),{textContent:x}));k.append(a)});
</script>
"""


def website():
    shutil.rmtree(ZIEL, ignore_errors=True)
    os.makedirs(os.path.join(ZIEL, "firebase", FIREBASE_VERSION))
    for f in ("firebase-app.js", "firebase-auth.js", "firebase-firestore.js"):
        s = open(os.path.join(HIER, "firebase", f), encoding="utf-8").read()
        if f != "firebase-app.js":
            assert s.count(FIREBASE_CDN) == 1, f"{f}: Import von firebase-app.js nicht gefunden"
            s = FIREBASE_LIZENZ + s.replace(FIREBASE_CDN, 'from"./firebase-app.js"')
        open(os.path.join(ZIEL, "firebase", FIREBASE_VERSION, f), "w", encoding="utf-8").write(s)
    open(os.path.join(ZIEL, "index.html"), "w", encoding="utf-8").write(
        "<!doctype html><html lang=\"de\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
        "<meta name=\"robots\" content=\"noindex\"><title>KI-Zentrale</title>"
        "<body style=\"font:16px/1.5 system-ui,sans-serif;max-width:36rem;margin:3rem auto;padding:0 1rem\">"
        "<h1>KI-Zentrale</h1><p><a href=\"/konsole\" style=\"display:inline-block;padding:12px 20px;border-radius:10px;background:#0b6e6e;color:#fff;font-weight:600;text-decoration:none\">Zur Konsole</a></p><p>Fabians Connector für Claude. Adresse für Claude: <code id=\"a\"></code></p>"
        "<script>document.getElementById('a').textContent = location.origin + '/mcp'; if (location.pathname === '/' && !location.search) location.replace('/konsole')</script></body></html>\n")
    open(os.path.join(ZIEL, "studium.html"), "w", encoding="utf-8").write(STUDIUM_SEITE)
    for q, z in (("netz.js", "konsole-netz.js"), ("seite.js", "konsole-seite.js")):  # Konsole: Seite und Gedächtnisnetz
        shutil.copy(os.path.join(HIER, "konsole", q), os.path.join(ZIEL, z))
    # Als App am PC installierbar (Chrome/Edge: Adressleiste › Installieren): eigenes Fenster ohne Browserleiste
    open(os.path.join(ZIEL, "konsole.webmanifest"), "w", encoding="utf-8").write('{"name":"KI-Zentrale Konsole","short_name":"Konsole","start_url":"/konsole","scope":"/","display":"standalone","display_override":["window-controls-overlay","standalone"],"background_color":"#04060c","theme_color":"#04060c","icons":[{"src":"/konsole-icon.svg","sizes":"any","type":"image/svg+xml","purpose":"any"}]}\n')
    open(os.path.join(ZIEL, "konsole-icon.svg"), "w", encoding="utf-8").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#04060c"/><g stroke="#27e0ff" stroke-width="3" fill="none" opacity=".8"><path d="M64 28 32 84M64 28l34 52M32 84h66M64 28v30M64 58 32 84M64 58l34 22"/></g><g fill="#27e0ff"><circle cx="64" cy="28" r="9"/><circle cx="32" cy="84" r="9"/><circle cx="98" cy="80" r="9"/><circle cx="64" cy="58" r="7" fill="#8c5aff"/></g></svg>\n')
    open(os.path.join(ZIEL, "_headers"), "w", encoding="utf-8").write("/*\n  X-Robots-Tag: noindex\n/konsole-*.js\n  Cache-Control: no-cache\n/studium\n  Cache-Control: no-cache\n/firebase/*\n  Cache-Control: public, max-age=31536000, immutable\n")
    print("Website gebaut: index.html, _headers, firebase/" + FIREBASE_VERSION)


if __name__ == "__main__":
    if "--ohne-material" not in sys.argv:
        material()
    website()
