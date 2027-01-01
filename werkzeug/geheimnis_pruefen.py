#!/usr/bin/env python3
"""Sucht in der ganzen Git-Geschichte der Repos nach Schlüsseln (gitleaks, MIT).

Aufruf:  python3 -I werkzeug/geheimnis_pruefen.py [repo ...]
Meldet nur NEUE Funde, nie den Schlüssel selbst. Ende 1 = ansehen, 2 = Lauf fehlgeschlagen.
Nach Prüfung harmlos (Testwert, öffentlicher Firebase-Web-Schlüssel):
den ausgegebenen Fingerabdruck unten in HARMLOS eintragen.
"""
import hashlib, json, os, subprocess, sys, tempfile

VERSION = "v8.30.1"
REPOS = ["klausurtrainer", "ki-zentrale", "kraftbuch", "volleyball"]
# Geprüft am 01.01.2027: Firebase-Web-Schlüssel, Testwerte, Cache-Namen, Buchtext.
HARMLOS = {
    "4d8a56cc03c13075",  # klausurtrainer: gym/cloud.json
    "4b65d3527bd91ba3",  # klausurtrainer: gym/cloud.json
    "3eb1bd439947eb76",  # klausurtrainer: tests/olat_abruf_test.mjs
    "39934c75812a5c4f",  # klausurtrainer: .github/workflows/gym.yml
    "07f8c0d8f8c9fa66",  # klausurtrainer: wissen/garritzmann-2023-kapitalismus-kapitel-3-1w9xi6kk7jS62Xi3.txt
    "c5075cb2acf21053",  # klausurtrainer: tests/ki_kern_test.mjs
    "0714690c03ae3e1e",  # klausurtrainer: tests/ki_kern_test.mjs
    "e018f9fb04e367fa",  # ki-zentrale: tests/arbeiter_test.mjs
    "bf1a08658c2f10e4",  # ki-zentrale: cloud.json
    "658b27732864bd2c",  # volleyball: index.html
}


def lauf(*befehl, **mehr):
    return subprocess.run(befehl, check=True, capture_output=True, text=True, **mehr)


def main():
    neu = 0
    with tempfile.TemporaryDirectory() as ordner:
        lauf("go", "install", f"github.com/zricethezav/gitleaks/v8@{VERSION}",
             env={**os.environ, "GOBIN": ordner}, cwd=ordner)
        for repo in sys.argv[1:] or REPOS:
            ziel, bericht = f"{ordner}/{repo}.git", f"{ordner}/{repo}.json"
            lauf("git", "clone", "--quiet", "--mirror",
                 f"https://github.com/fabianch24/{repo}", ziel)
            lauf(f"{ordner}/gitleaks", "git", ziel, "--log-opts=--all", "--no-banner",
                 "--exit-code=0", "-f", "json", "-r", bericht)
            with open(bericht) as datei:
                funde = json.load(datei)
            gemeldet = set()
            for f in funde:
                abdruck = hashlib.sha256(f["Secret"].encode()).hexdigest()[:16]
                if abdruck in HARMLOS or abdruck in gemeldet:
                    continue
                gemeldet.add(abdruck)
                print(f"NEU {repo}: {f['RuleID']} in {f['File']}:{f['StartLine']} "
                      f"(Commit {f['Commit'][:8]}) Fingerabdruck {abdruck}")
            neu += len(gemeldet)
            print(f"{repo}: {len(funde)} Treffer, davon neu: {len(gemeldet)}")
    return 1 if neu else 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except subprocess.CalledProcessError as fehler:
        print("Lauf fehlgeschlagen:", " ".join(fehler.cmd[:4]), (fehler.stderr or "")[-500:])
        sys.exit(2)
