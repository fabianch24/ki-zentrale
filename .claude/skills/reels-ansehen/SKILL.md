---
name: reels-ansehen
description: Nutzen, wenn Fabian einen Instagram-Reel-Link schickt und der Inhalt gebraucht wird. Sieht das Video wirklich an, statt aus der Bildunterschrift zu raten.
kurz: Sieht Instagram-Reels wirklich an, im Browser am PC.
---
# Reels ansehen
1. Zuerst `video_ansehen` mit dem Link. Liefert es eine Antwort mit Video, fertig. „Instagram-Video nicht abrufbar“ heißt: weiter mit 2. Nie den Inhalt aus der Bildunterschrift raten.
2. PC an: eingebauter Browser der Claude-App (`mcp__remote-devices__Claude_Browser__*`) oder Claude in Chrome. Link öffnen, optionale Cookies ablehnen. Ohne Anmeldung möglich. Nichts liken, kommentieren, folgen oder anmelden.
3. Mit javascript_tool Standbilder nebeneinander legen und dann einen Screenshot machen (4 Zeitpunkte je Bild, Dauer vorher mit `document.querySelector('video').duration`):
```js
window.__bogen=async(zeiten)=>{const v=document.querySelector('video');v.pause();v.muted=true;let c=document.getElementById('__b');if(!c){c=document.createElement('canvas');c.id='__b';c.style.cssText='position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:2147483647;background:#000';document.body.append(c);}c.width=innerWidth;c.height=innerHeight;const g=c.getContext('2d'),w=c.width/zeiten.length,h=Math.min(c.height,w*v.videoHeight/v.videoWidth);let i=0;for(const t of zeiten){await new Promise(r=>{v.addEventListener('seeked',r,{once:true});v.currentTime=t;setTimeout(r,3000)});await new Promise(r=>setTimeout(r,250));g.drawImage(v,i*w,0,w-4,h);g.fillStyle='#ff0';g.font='16px sans-serif';g.fillText(t+'s',i*w+4,h+18);i++}};
await __bogen([1,4,7,10])
```
4. Ton hört man so nicht. Kommt es auf Gesprochenes an, sag das.
5. PC aus: Fabian sagen, dass es bis dahin wartet, oder um eine Bildschirmaufnahme bitten (Konsole › Videos).
