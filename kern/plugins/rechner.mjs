// Erweiterung „Rechner“: rechnet Ausdrücke genau aus, ohne eval. Erlaubt: Zahlen (Komma oder Punkt), + − * / ^ % ( ),
// Funktionen sqrt/wurzel, abs, round/rund (mit Stellen), ln, log (Basis 10), sin, cos, tan (Grad), Konstanten pi und e.
const FN = { sqrt: Math.sqrt, wurzel: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10, sin: (x) => Math.sin((x * Math.PI) / 180), cos: (x) => Math.cos((x * Math.PI) / 180), tan: (x) => Math.tan((x * Math.PI) / 180) };
export function rechne(ausdruck) {
  const s = String(ausdruck || "").replace(/(\d),(\d)/g, "$1.$2").replace(/[×·]/g, "*").replace(/[÷:]/g, "/").replace(/−/g, "-").toLowerCase();
  if (!s.trim() || s.length > 300) throw new Error("Ausdruck fehlt oder ist zu lang");
  let i = 0;
  const leer = () => { while (s[i] === " ") i++; };
  const zahl = () => { leer(); const m = /^\d+(\.\d+)?(e[+-]?\d+)?/.exec(s.slice(i)); if (!m) return null; i += m[0].length; return Number(m[0]); };
  function faktor() {
    leer();
    if (s[i] === "-") { i++; return -faktor(); }
    if (s[i] === "+") { i++; return faktor(); }
    let w;
    if (s[i] === "(") { i++; w = summe(); leer(); if (s[i] !== ")") throw new Error("Klammer fehlt"); i++; }
    else {
      const name = /^[a-z]+/.exec(s.slice(i));
      if (name) {
        i += name[0].length;
        if (name[0] === "pi") w = Math.PI; else if (name[0] === "e") w = Math.E;
        else if (name[0] === "round" || name[0] === "rund") { leer(); if (s[i] !== "(") throw new Error("Klammer fehlt"); i++; const a = summe(); leer(); let st = 0; if (s[i] === ";" || s[i] === ",") { i++; st = summe(); } leer(); if (s[i] !== ")") throw new Error("Klammer fehlt"); i++; const f = 10 ** Math.max(0, Math.min(12, Math.round(st))); w = Math.round(a * f) / f; }
        else if (FN[name[0]]) { leer(); if (s[i] !== "(") throw new Error("Klammer fehlt"); i++; const a = summe(); leer(); if (s[i] !== ")") throw new Error("Klammer fehlt"); i++; w = FN[name[0]](a); }
        else throw new Error("Unbekannt: " + name[0]);
      } else { w = zahl(); if (w === null) throw new Error("Zahl erwartet an Stelle " + (i + 1)); }
    }
    leer();
    if (s[i] === "%") { i++; w = w / 100; }
    leer();
    if (s[i] === "^") { i++; w = w ** faktor(); }
    return w;
  }
  function produkt() { let w = faktor(); for (;;) { leer(); if (s[i] === "*") { i++; w *= faktor(); } else if (s[i] === "/") { i++; w /= faktor(); } else return w; } }
  function summe() { let w = produkt(); for (;;) { leer(); if (s[i] === "+") { i++; w += produkt(); } else if (s[i] === "-") { i++; w -= produkt(); } else return w; } }
  const w = summe(); leer();
  if (i < s.length) throw new Error("Unerwartet: " + s.slice(i, i + 10));
  if (!Number.isFinite(w)) throw new Error("Ergebnis ist keine endliche Zahl");
  return Number(w.toPrecision(15));
}
export default {
  id: "rechner", name: "Rechner", fuer: "alle",
  beschreibung: "Rechnet einen mathematischen Ausdruck genau aus (Grundrechenarten, Klammern, Potenzen mit ^, Prozent mit %, sqrt, round(x;2), ln, log, sin/cos/tan in Grad, pi). Nutze ihn für jede Rechnung statt im Kopf zu rechnen.",
  parameter: { type: "object", properties: { ausdruck: { type: "string", description: "z. B. (17,5 * 3 + 2^4) / 7" } }, required: ["ausdruck"] },
  async ausfuehren({ ausdruck }) { return { ausdruck, ergebnis: rechne(ausdruck) }; },
};
