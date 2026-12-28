/** Ergebnis als Text für Zwischenablage und Vorleseprogramme, zum Beispiel (3√3+2√2)/6 oder 1,2676506×10^30. */
import { type Zeile, istVorlage } from "./ausdruck.ts";

const ZEICHEN: Record<string, string> = { "𝑥": "x", "𝑦": "y", "𝑒": "e", "−": "-", "×₁₀": "×10^", "\u202f": "" };
export function klartext(z: Zeile): string {
  // Klammern nur, wo sie nötig sind: Eine einzelne Zahl oder Wurzel steht allein.
  const teil = (q: Zeile): string => { const t = klartext(q); return /^[\d,]*$/.test(t) || /^√\d+$/.test(t) ? t : `(${t})`; };
  let t = "";
  for (const k of z) {
    if (!istVorlage(k)) {
      const c = k.c;
      t += ZEICHEN[c] ?? (/^\^.$/.test(c) ? c[1] : /^[«‹].*[»›]$/.test(c) ? c.slice(1, -1) : c);
      continue;
    }
    const [a, b, c] = k.f;
    switch (k.v) {
      case "bruch": t += `${teil(a)}/${teil(b)}`; break;
      case "gemischt": t += `${klartext(a)} ${teil(b)}/${teil(c)}`; break;
      case "wurzel": t += `√${teil(a)}`; break;
      case "kubik": t += `³√${teil(a)}`; break;
      case "nwurzel": t += `${teil(a)}√${teil(b)}`; break;
      case "hoch": t += `^${teil(a)}`; break;
      case "abs": t += `|${klartext(a)}|`; break;
      // Periode mit Überstrich, 0,(3) wäre in deutschen Schulen unüblich, lässt sich aber überall einfügen.
      case "periode": t += `(${klartext(a)})`; break;
      case "log": t += `log_${teil(a)}(${klartext(b)})`; break;
      default: t += `${k.v === "summe" ? "Σ" : "Π"}(${k.f.map(klartext).join("; ")})`;
    }
  }
  return t;
}
