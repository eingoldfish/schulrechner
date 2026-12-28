/** Malt die Zeichenbefehle in das Punktraster des Displays. */
import { BREITE, HOEHE } from "./geraet.ts";
import type { Befehl } from "./satz.ts";
import { BILDER, EXPONENT, GROSS, KLEIN, MAL_ZEHN, SCHMAL, TIEF, type Zeichen } from "./schrift.ts";

const SCHRIFT = { gross: GROSS, klein: KLEIN, exponent: EXPONENT, tief: TIEF, schmal: SCHMAL };
const ERSATZ: Zeichen = { oben: 1, z: ["#######", "#.....#", "#.....#", "#.....#", "#.....#", "#######"] };

export function raster(l: Befehl[], cursorAn = true): Uint8Array {
  const p = new Uint8Array(BREITE * HOEHE);
  const setze = (x: number, y: number, w = 1): void => { if (x >= 0 && x < BREITE && y >= 0 && y < HOEHE) p[y * BREITE + x] = w; };
  const flaeche = (x: number, y: number, b: number, h: number, w = 1): void => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + b; i++) setze(i, j, w);
  };
  for (const b of l) {
    switch (b.t) {
      case "z": {
        const g = b.c === "×₁₀" && b.s !== "tief" ? MAL_ZEHN : SCHRIFT[b.s][b.c] ?? ERSATZ;
        g.z.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === "#") setze(b.x + i, b.y + g.oben + j); });
        break;
      }
      case "bild": BILDER[b.n].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === "#") setze(b.x + i, b.y + j); }); break;
      case "f": flaeche(b.x, b.y, b.b, b.h); break;
      case "leer": flaeche(b.x, b.y, b.b, b.h, 0); break;
      case "feld": flaeche(b.x, b.y, b.b, b.h); flaeche(b.x + 1, b.y + 1, b.b - 2, b.h - 2, 0); break;
      case "cursor": if (cursorAn) flaeche(b.x, b.y, 2, b.h); break;
      case "umkehr":
        for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.b; i++) setze(i, j, p[j * BREITE + i] ? 0 : 1);
        break;
      case "wurzel": {
        // Haken unten, dann der steigende Strich und der Balken über dem Inhalt.
        const u = b.y + b.h - 1, m = b.y + (b.h >> 1), x = b.x;
        flaeche(x + 5, b.y, b.b - 5, 1);
        flaeche(x + 5, b.y, 1, Math.max(1, (b.h >> 2)));
        flaeche(x + 4, b.y + (b.h >> 2), 1, m - b.y - (b.h >> 2) + 1);
        flaeche(x + 3, m, 1, u - m + 1);
        for (const [i, j] of [[0, 5], [1, 6], [1, 5], [1, 4], [2, 3], [2, 2], [2, 1]]) setze(x + i, u - j);
        break;
      }
    }
  }
  return p;
}
