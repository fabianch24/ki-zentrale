# Baut die KI-Zentrale zum Veröffentlichen:
#   1. Wissensspeicher (kern/material.mjs) und Projektwissen (kern/projekt.mjs) aus dem Repo klausurtrainer
#      (Folien, Zusammenfassungen, Drive-Wissen, Bauplan). Pfad: Umgebungsvariable KLAUSURTRAINER, sonst ../klausurtrainer.
#      Beide Dateien bleiben in der Funktion (Server) und kommen nie nach website/, dort wären sie öffentlich.
#   2. website/: kleine Startseite und das Firebase-SDK für die Anmeldeseite (/oauth/authorize).
# Aufruf: python3 bauen.py   (ohne Klausurtrainer-Kopie: python3 bauen.py --ohne-material, nur für Tests der Website)
import hashlib, json, os, shutil, subprocess, sys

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
        ("ki-zentrale", "KI-Zentrale", ["UEBERGABE.md", "LIESMICH.md"]),
        ("volleyball", "Sideout (Volleyball)", ["UEBERGABE.md", "konzept.md"])]


def doku(kt):
    sys.path.insert(0, os.path.join(kt, "src"))
    from ki_material import bauplan_abschnitte, stuecke_teilen
    ziel = os.path.join(HIER, "kern", "projekt.mjs")
    kopf, rest = open(ziel, encoding="utf-8").read().split("export default ", 1)
    daten = json.loads(rest.strip().rstrip(";"))
    wurzeln = {"klausurtrainer": kt, "ki-zentrale": HIER,
               "kraftbuch": os.path.abspath(os.environ.get("KRAFTBUCH") or os.path.join(HIER, "..", "kraftbuch")),
               "volleyball": os.path.abspath(os.environ.get("VOLLEYBALL") or os.path.join(HIER, "..", "volleyball"))}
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



def skills():
    """Eigene Skills (.claude/skills) als Modul für den Connector (skills-mcp.mjs): je Datei Adresse, Prüfsumme, Größe, Text."""
    wurzel, liste = os.path.join(HIER, ".claude", "skills"), []
    for name in sorted(os.listdir(wurzel)):
        ordner, dateien = os.path.join(wurzel, name), []
        for pfad, _, namen in sorted(os.walk(ordner)):
            for n in sorted(namen):
                if n.startswith("."):
                    continue
                roh = open(os.path.join(pfad, n), "rb").read()
                rel = os.path.relpath(os.path.join(pfad, n), ordner).replace(os.sep, "/")
                dateien.append({"uri": f"skill://{name}/{rel}", "digest": "sha256:" + hashlib.sha256(roh).hexdigest(), "size": len(roh),
                                "mimeType": "text/markdown" if n.endswith(".md") else "text/plain", "text": roh.decode("utf-8")})
        kopf = open(os.path.join(ordner, "SKILL.md"), encoding="utf-8").read().split("---\n")[1]
        front = dict(z.split(": ", 1) for z in kopf.strip().splitlines())
        # Nur einfache Zeilen "schlüssel: wert", damit YAML bei Claude dasselbe liest wie hier
        assert front["name"] == name, f"{name}: name im Kopf passt nicht zum Ordner"
        assert all(": " not in w and " #" not in w and w[0] not in "\"'[{&*!|>%@`" for w in front.values()), f"{name}: Wert im Kopf in YAML mehrdeutig"
        liste.append({"uri": f"skill://{name}/SKILL.md", "frontmatter": front, "dateien": dateien})
    os.makedirs(os.path.join(HIER, "kern"), exist_ok=True)
    with open(os.path.join(HIER, "kern", "skills.mjs"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("export default " + json.dumps(liste, ensure_ascii=False) + ";\n")
    print(f"Skills für den Connector: {len(liste)}")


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
    for q, z in (("netz.js", "konsole-netz.js"), ("seite.js", "konsole-seite.js"), ("edit.js", "konsole-edit.js"), ("doku.js", "konsole-doku.js"), ("kurs.js", "konsole-kurs.js"), ("konsole-ui.js", "konsole-ui.js"), ("gesicht.js", "konsole-gesicht.js"), ("stil.css", "konsole.css")):  # Konsole: Seite und Gedächtnisnetz
        shutil.copy(os.path.join(HIER, "konsole", q), os.path.join(ZIEL, z))
    shutil.copy(os.path.join(HIER, "kern", "team.mjs"), os.path.join(ZIEL, "konsole-team.js"))  # Team: eine Quelle für Server und Konsole
    shutil.copytree(os.path.join(HIER, "konsole", "schrift"), os.path.join(ZIEL, "schrift"), dirs_exist_ok=True)
    for n in (180, 192, 512):  # App-Zeichen für den Home-Bildschirm (iPhone liest kein SVG), aus konsole-icon.svg ohne runde Ecken
        shutil.copy(os.path.join(HIER, "konsole", "icons", f"konsole-{n}.png"), os.path.join(ZIEL, f"konsole-{n}.png"))
    # Als App am PC installierbar (Chrome/Edge: Adressleiste › Installieren): eigenes Fenster ohne Browserleiste
    open(os.path.join(ZIEL, "konsole.webmanifest"), "w", encoding="utf-8").write('{"name":"KI-Zentrale Konsole","short_name":"Konsole","start_url":"/konsole","scope":"/","share_target":{"action":"/konsole","method":"GET","params":{"title":"titel","text":"auftrag","url":"link"}},"display":"standalone","display_override":["window-controls-overlay","standalone"],"background_color":"#f3f4f6","theme_color":"#f3f4f6","id":"/konsole","icons":[{"src":"/konsole-icon.svg","sizes":"any","type":"image/svg+xml","purpose":"any"},{"src":"/konsole-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"/konsole-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"/konsole-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}\n')
    open(os.path.join(ZIEL, "konsole-icon.svg"), "w", encoding="utf-8").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#0b0907"/><g stroke="#ffba5c" stroke-width="3" fill="none" opacity=".8"><path d="M64 28 32 84M64 28l34 52M32 84h66M64 28v30M64 58 32 84M64 58l34 22"/></g><g fill="#ffba5c"><circle cx="64" cy="28" r="9"/><circle cx="32" cy="84" r="9"/><circle cx="98" cy="80" r="9"/><circle cx="64" cy="58" r="7" fill="#d9f95c"/></g></svg>\n')
    # Stand für werkzeug/vor_deploy.py: welcher Commit ist live?
    g = lambda *a: subprocess.run(["git", *a], cwd=HIER, capture_output=True, text=True).stdout.strip()
    with open(os.path.join(ZIEL, "stand.json"), "w", encoding="utf-8") as fh:
        json.dump({"commit": g("rev-parse", "HEAD"), "zweig": g("rev-parse", "--abbrev-ref", "HEAD")}, fh)
    open(os.path.join(ZIEL, "_headers"), "w", encoding="utf-8").write("/*\n  X-Robots-Tag: noindex\n/konsole.webmanifest\n  Content-Type: application/manifest+json\n/konsole-*.js\n  Cache-Control: no-cache\n/konsole.css\n  Cache-Control: no-cache\n/schrift/*\n  Cache-Control: public, max-age=31536000, immutable\n/firebase/*\n  Cache-Control: public, max-age=31536000, immutable\n")
    print("Website gebaut: index.html, _headers, firebase/" + FIREBASE_VERSION)


if __name__ == "__main__":
    if "--ohne-material" not in sys.argv:
        material()
    skills()
    website()
