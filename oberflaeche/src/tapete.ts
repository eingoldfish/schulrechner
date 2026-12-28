/** Hintergrund für Glas: Grundfarbe und darüber je Farbe ein Pfad, im Feld 390 × 844. */
export interface Tapete { farben: string[]; pfade: string[]; foto?: Hintergrundfoto }
/** Eigenes Foto: ersetzt die Formen und bekommt für die Lesbarkeit einen Schleier. */
export interface Hintergrundfoto { bild: HTMLImageElement; schleier: string }
export const tapeteSvg = (t: Tapete): string =>
  `<svg viewBox="0 0 390 844" preserveAspectRatio="none" aria-hidden="true"><path fill="${t.farben[0]}" d="M0 0h390v844H0z"/>${t.pfade.map((p, i) => `<path fill="${t.farben[i + 1]}" d="${p}"/>`).join("")}</svg>`;
/**
 * Weichgezeichnetes Abbild des Hintergrunds mit kräftigeren Farben, einmal in kleiner Größe berechnet:
 * Ein CSS-Filter über das ganze Fenster braucht auf Handys viel Grafikspeicher.
 */
export function weichesBild(t: Tapete, w: number, h: number, streuung = 2, saettigung = 1.5): HTMLCanvasElement {
  const flaeche = document.createElement("canvas"), c = flaeche.getContext("2d", { willReadFrequently: true })!;
  flaeche.width = w; flaeche.height = h;
  c.fillStyle = t.farben[0];
  c.fillRect(0, 0, w, h);
  c.setTransform(w / 390, 0, 0, h / 844, 0, 0);
  if (t.foto) {
    // Wie object-fit: cover in den echten Maßen des Fensters.
    const b = t.foto.bild, g = Math.max(w / b.naturalWidth, h / b.naturalHeight), bb = b.naturalWidth * g, bh = b.naturalHeight * g;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingQuality = "high";
    c.drawImage(b, (w - bb) / 2, (h - bh) / 2, bb, bh);
    c.fillStyle = t.foto.schleier;
    c.fillRect(0, 0, w, h);
  } else t.pfade.forEach((p, i) => { c.fillStyle = t.farben[i + 1]; c.fill(new Path2D(p)); });
  const bild = c.getImageData(0, 0, w, h), d = bild.data, R = Math.ceil(2.5 * streuung), kern = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * streuung ** 2))), summe = kern.reduce((a, b) => a + b);
  const weich = (von: ArrayLike<number>, nach: Float32Array | Uint8ClampedArray, n: number, m: number, sn: number, sm: number): void => {
    for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) for (let k = 0; k < 3; k++) {
      let s = 0;
      for (let r = -R; r <= R; r++) s += kern[r + R] * von[4 * (a * sm + Math.max(0, Math.min(n - 1, b + r)) * sn) + k];
      nach[4 * (a * sm + b * sn) + k] = s / summe;
    }
  };
  const zwischen = new Float32Array(d.length);
  weich(d, zwischen, w, h, 1, w);
  weich(zwischen, d, h, w, w, 1);
  for (let i = 0; i < d.length; i += 4) {
    const grau = 0.213 * d[i] + 0.715 * d[i + 1] + 0.072 * d[i + 2];
    for (let k = 0; k < 3; k++) d[i + k] = 1.06 * (grau + saettigung * (d[i + k] - grau));
  }
  c.putImageData(bild, 0, 0);
  return flaeche;
}
