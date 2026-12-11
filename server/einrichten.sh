#!/usr/bin/env bash
# Richtet einen frischen Ubuntu-24.04-Server (z. B. Hetzner CX23) für den KI-Verbund ein. Als root ausführen, Ablauf in Stufen, jederzeit wiederholbar:
#   curl/scp dieses Skript auf den Server, dann:  bash einrichten.sh
# Schritte: Updates, Firewall (nur SSH), fail2ban, automatische Sicherheitsupdates, Benutzer „verbund“, Node 22, Claude Code und Codex, Zugangsschlüssel für das
# private Repo (nur Lesen), Dienst (systemd). Danach Anmeldungen per Hand (siehe Ausgabe am Ende). Es werden KEINE API-Schlüssel gebraucht oder angelegt.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Bitte als root ausführen (sudo bash einrichten.sh)"; exit 1; }
REPO="${REPO:-git@github.com:fabianch24/ki-zentrale.git}"; APP=/opt/ki-zentrale; U=verbund

echo "== 1/7 Updates und Schutz"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y && apt-get upgrade -y
apt-get install -y ufw fail2ban unattended-upgrades git curl ca-certificates unzip
ufw default deny incoming; ufw default allow outgoing; ufw allow OpenSSH; ufw --force enable   # der Arbeiter holt nur ab, nach innen braucht nichts offen zu sein
systemctl enable --now fail2ban; dpkg-reconfigure -f noninteractive unattended-upgrades

echo "== 2/7 Benutzer $U (ohne Passwort-Anmeldung, ohne Rechte)"
id "$U" >/dev/null 2>&1 || adduser --disabled-password --gecos "" "$U"
install -d -o "$U" -g "$U" -m 700 /home/$U/arbeit /home/$U/.ssh

echo "== 3/7 Node 22"
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs
fi
node -v

echo "== 4/7 Offizielle KI-Programme (Anmeldung später mit Fabians Abos)"
npm install -g @anthropic-ai/claude-code @openai/codex
claude --version; codex --version

echo "== 5/7 Zugang zum privaten Repo (Deploy-Schlüssel, nur Lesen)"
KEY=/home/$U/.ssh/id_ed25519
[ -f $KEY ] || sudo -u $U ssh-keygen -t ed25519 -N "" -C "ki-verbund-server" -f $KEY
sudo -u $U sh -c "ssh-keyscan -t ed25519 github.com >> /home/$U/.ssh/known_hosts 2>/dev/null; sort -u -o /home/$U/.ssh/known_hosts /home/$U/.ssh/known_hosts"
if [ ! -d $APP/.git ]; then
  until sudo -u $U git ls-remote "$REPO" >/dev/null 2>&1; do
    echo; echo ">>> Diesen öffentlichen Schlüssel auf GitHub eintragen: Repo ki-zentrale > Settings > Deploy keys > Add deploy key (Haken bei Write NICHT setzen):"; cat $KEY.pub
    read -r -p "Eingetragen? Enter zum Prüfen (Strg+C bricht ab) "
  done
  install -d -o "$U" -g "$U" $APP; sudo -u $U git clone "$REPO" $APP
else sudo -u $U git -C $APP pull --ff-only; fi

echo "== 6/7 Einstellungen"
CONF=$APP/server/konfig.json; [ -f $CONF ] || sudo -u $U cp $APP/server/konfig.beispiel.json $CONF
ENVF=/etc/ki-verbund.env
if [ ! -f $ENVF ]; then
  read -r -s -p "Verbund-Geheimnis (mindestens 24 Zeichen, dasselbe wie in Netlify VERBUND_GEHEIM; leer = neu erzeugen): " G; echo
  [ -n "$G" ] || { G=$(openssl rand -hex 24); echo "Neu erzeugt (jetzt in Netlify unter Site configuration > Environment variables als VERBUND_GEHEIM eintragen): $G"; }
  umask 077; printf 'VERBUND_GEHEIM=%s\nKI_SEITE=https://fabians-ki-zentrale.netlify.app\n' "$G" > $ENVF
fi

echo "== 7/7 Dienst"
cp $APP/server/verbund.service /etc/systemd/system/ki-verbund.service
systemctl daemon-reload; systemctl enable ki-verbund.service
cat <<'T'

FERTIG mit der Einrichtung. Jetzt noch einmalig anmelden (als Benutzer verbund; Abo-Konten, keine API-Schlüssel):
  su - verbund
  claude auth login          # öffnet keinen Browser: Link in den Browser am PC/Handy kopieren, Code zurück einfügen
  codex login --device-auth  # zeigt Link und Code: im Browser am PC/Handy eingeben
  (Gemini/Antigravity: siehe server/README.md, Abschnitt Gemini)
Dann testen:  node /opt/ki-zentrale/server/pruefen.mjs
Dann starten (als root):  systemctl start ki-verbund && journalctl -u ki-verbund -f
Aktualisieren später:  sudo -u verbund git -C /opt/ki-zentrale pull && systemctl restart ki-verbund
T
