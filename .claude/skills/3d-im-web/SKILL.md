---
name: 3d-im-web
description: Nutzen für jede 3D-Szene, 3D-Animation oder 3D-Spiel im Browser (three.js), damit es gut aussieht, auf dem Handy flüssig läuft und geprüft ist.
kurz: Baut 3D-Szenen und Spiele im Browser. Startet, wenn etwas in 3D gebraucht wird.
---
# 3D im Web (three.js)

Ausführliche Anleitungen (MIT, 18 Stück, Stand three.js r188): github.com/CloudAI-X/threejs-skills. Nur die passende holen: `https://raw.githubusercontent.com/CloudAI-X/threejs-skills/HEAD/skills/threejs-<thema>/SKILL.md` (fundamentals, lighting, materials, animation, interaction, performance, shaders, postprocessing, loaders, asset-pipeline). Vor Code die aktuelle Version mit `npm view three version` prüfen.

## Vorgehen
- In Stufen bauen, nach jeder starten und Konsole prüfen: Szene und Kamera, dann Figuren, dann Bewegung, dann Bedienung, zuletzt Feinschliff.
- Referenzbild vom echten Ding besorgen (Halle, Netz, Körperhaltung) und daneben vergleichen.

## Aussehen (macht den Unterschied zum „Klötzchen“-Look)
- Echte Maße in Metern. Kanten runden (RoundedBoxGeometry), Figuren aus Kapseln oder fertige CC0-Modelle (GLB: Quaternius, Kenney, Poly Haven), Lizenz notieren.
- Licht: Hemisphere plus eine Richtungssonne mit weichem Schatten; `toneMapping = ACESFilmicToneMapping`; für Glanz eine Umgebung (RoomEnvironment).
- Kamera mit Absicht: 35 bis 50 Grad Sichtwinkel, feste schöne Blickwinkel als Knöpfe, sanfte Fahrten.
- Bewegung mit Beschleunigen und Abbremsen, Ausholen vor der Aktion; Flugbahnen als echte Parabel.
- „Sieht besser aus“ reicht nie als Auftrag: Effekte beim Namen nennen und einzeln einbauen, nach jedem ein Bild (HDRI-Himmel, PBR-Texturen, Normal-Mapping, weiche Schatten, planare Spiegelung, volumetrischer Nebel, HDR-Bloom, ACES-Tonemapping, instanziertes Gras, GPU-Partikel). Am Handy jeweils prüfen, ob die Bildrate es trägt.

## Handy
`setPixelRatio(Math.min(devicePixelRatio, 2))`, gleiche Dinge instanzieren, unbewegte Schatten einfrieren, `renderer.info.render.calls` beobachten, nur zeichnen, wenn sich etwas ändert. Ohne WebGL eine verständliche Meldung.

## Prüfschleife (nie ohne Bild „fertig“ sagen)
1. Im Code eine Funktion anbieten, die auf eine Zeit und Kamera springt: `window.zeige(t, ansicht)`; Zeichenschleife im Test anhalten.
2. Playwright (WebGL läuft im Container ohne Grafikkarte): 3 bis 4 Zeitpunkte aus 2 Blickwinkeln, Handybreite.
3. Bilder ansehen: Schwebt etwas? Durchdringungen? Proportionen? Ball und Hände am selben Punkt? Verbessern und wiederholen, mindestens zwei Runden.
4. Zusätzlich per Code messen: Füße auf Bodenhöhe, nichts außerhalb des Bildausschnitts, Ball trifft die Hand (Abstand in Metern).
5. Echte Bildrate nur auf einem echten Handy: als ungeprüft nennen.
