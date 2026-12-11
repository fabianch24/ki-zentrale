# Baut die KI-Zentrale zum Veröffentlichen:
#   1. Wissensspeicher (kern/material.mjs) und Projektwissen (kern/projekt.mjs) aus dem Repo klausurtrainer
#      (Folien, Zusammenfassungen, Drive-Wissen, Bauplan). Pfad: Umgebungsvariable KLAUSURTRAINER, sonst ../klausurtrainer.
#      Beide Dateien bleiben in der Funktion (Server) und kommen nie nach website/, dort wären sie öffentlich.
#   2. website/: kleine Startseite und das Firebase-SDK für die Anmeldeseite (/oauth/authorize).
# Aufruf: python3 bauen.py   (ohne Klausurtrainer-Kopie: python3 bauen.py --ohne-material, nur für Tests der Website)
import os, shutil, subprocess, sys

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
        "<h1>KI-Zentrale</h1><p>Fabians Connector für Claude. Adresse für Claude: <code id=\"a\"></code></p>"
        "<script>document.getElementById('a').textContent = location.origin + '/mcp'</script></body></html>\n")
    open(os.path.join(ZIEL, "_headers"), "w", encoding="utf-8").write("/*\n  X-Robots-Tag: noindex\n/firebase/*\n  Cache-Control: public, max-age=31536000, immutable\n")
    print("Website gebaut: index.html, _headers, firebase/" + FIREBASE_VERSION)


if __name__ == "__main__":
    if "--ohne-material" not in sys.argv:
        material()
    website()
