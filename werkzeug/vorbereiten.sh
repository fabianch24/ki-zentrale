#!/usr/bin/env bash
# Ein Befehl vor dem Veröffentlichen: bauen, alle Tests, Stand prüfen, Ordner füllen. Danach Netlify-Werkzeug deploy-site und den
# gelieferten npx-Befehl im genannten Ordner ausführen. Aufruf: bash werkzeug/vorbereiten.sh [Zielordner]
set -euo pipefail
cd "$(dirname "$0")/.."
ZIEL="${1:-/tmp/deploy}"
[ -d node_modules ] || npm ci --silent
python3 bauen.py >/dev/null
for t in tests/*_test.mjs; do node "$t" >/tmp/vorbereiten.log 2>&1 || { echo "FEHLER in $t"; grep -v -i warning /tmp/vorbereiten.log | tail -20; exit 1; }; done
python3 werkzeug/vor_deploy.py
rm -rf "$ZIEL" && mkdir -p "$ZIEL" && cp -r website netlify kern cloud.json package.json package-lock.json netlify.toml "$ZIEL/"
echo "Fertig: $ZIEL (Commit $(git rev-parse --short HEAD)). Jetzt deploy-site, Site-ID in UEBERGABE.md."
