/** Hilfe für Tests: Tastenfolge als Text, zum Beispiel "sin 1 5 zu gleich". S- steht für SHIFT, A- für ALPHA. */
import { Geraet, type Taste } from "../src/geraet.ts";
import { raster } from "../src/raster.ts";
export function tippe(folge: string, g = new Geraet()): Geraet {
  for (const w of folge.trim().split(/\s+/)) {
    const m = /^([SA])-(.+)$/.exec(w);
    if (m) g.druecke(m[1] === "S" ? "shift" : "alpha");
    const t = m ? m[2] : w;
    if (/^[\d,]+$/.test(t)) for (const c of t) g.druecke((c === "," ? "komma" : c) as Taste); else g.druecke(t as Taste);
  }
  return g;
}
export const punkte = (g: Geraet): Uint8Array => raster(g.bild().befehle);
