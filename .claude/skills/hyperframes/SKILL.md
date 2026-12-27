---
name: hyperframes
description: Nutzen, um Videos oder Animationen aus Code zu bauen (HTML zu MP4), etwa Erklärfilm, App-Vorstellung, Store-Video oder Titel.
kurz: Macht Videos aus Code. Startet für Erklärfilme, App-Vorstellungen oder Store-Videos.
---
# HyperFrames
Videos aus HTML von heygen-com/hyperframes (Apache-2.0). Geprüft am 27.12.2026 mit Version 0.10.78: 2-Sekunden-Video in 6 s gerendert.

## Einrichten (außerhalb der App-Repos)
    export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_SKIP_SKILLS=1
    export HYPERFRAMES_BROWSER_PATH=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome | head -1)
    npx hyperframes@0.10.78 init film --skip-skills --non-interactive
    cd film && npm i gsap@3.15.0 && mkdir -p assets && cp node_modules/gsap/dist/gsap.min.js assets/

In index.html das GSAP-Skript von cdn.jsdelivr.net auf `assets/gsap.min.js` ändern (die Cloud sperrt das CDN).

## Arbeiten
- Jedes Element mit Zeit: `class="clip"`, `data-start`, `data-duration` (Sekunden). Länge des Videos = `data-duration` an der Wurzel.
- Eine angehaltene GSAP-Zeitleiste je Komposition: `window.__timelines["main"] = tl`. Kein Date.now(), Math.random(), Timer oder Netzabruf.
- Prüfen: `npx hyperframes@0.10.78 check --json`, Standbilder ansehen, dann `npx hyperframes@0.10.78 render --output film.mp4` (Entwurf: `--quality draft`).
- Mehr (Vorlagen, Bewegung, Untertitel) nur bei Bedarf, im geklonten Repo unter skills/hyperframes/ lesen: `git clone --depth 1 https://github.com/heygen-com/hyperframes`.

## Regeln
- Keine Nutzungsmeldung senden (`events`), nicht bei HeyGen anmelden, keine bezahlten Funktionen (media-use mit HeyGen) ohne Fabians Ja.
- `init` ohne `--skip-skills` installiert fremde Skills: nicht machen.
