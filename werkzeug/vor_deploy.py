#!/usr/bin/env python3
# Vor jedem Veröffentlichen ausführen (ab 22.12.2026): verhindert, dass ein Deploy Funktionen zurücknimmt, die schon live sind.
# Anlass: Am 21.12. wurde aus einem Stand ohne die Arbeit vom 16.–18.12. veröffentlicht, sie verschwand live.
#   1. Der live veröffentlichte Commit (website/stand.json) muss in HEAD enthalten sein, sonst Abbruch.
#   2. Zweige mit Commits, die in HEAD fehlen, werden genannt (nur Hinweis).
# Aufruf: python3 werkzeug/vor_deploy.py   (Ende 0 = veröffentlichen erlaubt)
import json, os, subprocess, sys, urllib.request

LIVE = os.environ.get("KI_LIVE") or "https://fabians-ki-zentrale.netlify.app/stand.json"
HIER = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def git(*a):
    return subprocess.run(["git", *a], cwd=HIER, capture_output=True, text=True)


def pruefe(live=None, holen=True):
    fehler, hinweise = [], []
    if holen and git("fetch", "-q", "origin", "+refs/heads/*:refs/remotes/origin/*").returncode:
        hinweise.append("git fetch ging nicht: Zweigliste kann veraltet sein.")
    if git("status", "--porcelain", "--untracked-files=no").stdout.strip():
        fehler.append("Es gibt ungesicherte Änderungen: erst committen, dann bauen und veröffentlichen.")
    if live is None:
        try:
            with urllib.request.urlopen(LIVE, timeout=20) as r:
                live = json.load(r)
        except Exception as e:
            hinweise.append(f"Live-Stand nicht lesbar ({e}): Vergleich entfällt.")
    commit = str((live or {}).get("commit") or "")
    if commit:
        if git("cat-file", "-e", commit + "^{commit}").returncode:
            fehler.append(f"Live läuft Commit {commit[:8]}, den es hier nicht gibt (nicht gepusht?). Erst diesen Stand holen.")
        elif git("merge-base", "--is-ancestor", commit, "HEAD").returncode:
            fehler.append(f"Live läuft Commit {commit[:8]} (Zweig {live.get('zweig', '?')}), der in diesem Stand fehlt. Erst zusammenführen.")
    for z in git("for-each-ref", "--format=%(refname:short)", "refs/remotes/origin").stdout.split():
        if z in ("origin", "origin/HEAD"):
            continue
        fehlt = [l for l in git("cherry", "HEAD", z).stdout.splitlines() if l.startswith("+")]
        if fehlt:
            hinweise.append(f"Zweig {z}: {len(fehlt)} Commit(s) fehlen hier (prüfen, ob sie dazugehören).")
    return fehler, hinweise


if __name__ == "__main__":
    fehler, hinweise = pruefe()
    for h in hinweise:
        print("Hinweis:", h)
    for f in fehler:
        print("STOPP:", f)
    print("Veröffentlichen nicht erlaubt." if fehler else "Veröffentlichen erlaubt.")
    sys.exit(1 if fehler else 0)
