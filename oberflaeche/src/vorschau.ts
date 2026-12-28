/** Kleine Bilder der drei Oberflächen für die Auswahl, in der gerade gewählten Helligkeit. */
import { type Tapete, tapeteSvg } from "./tapete.ts";

export type Ui = "original" | "modern" | "glas";
/** Tastenreihen: Anzahl, Höhe und Farbe. Vier Reihen Funktionstasten zu sechst, vier Reihen Ziffern zu fünft. */
function tasten(x: number, y: number, b: number, fn: string, zahl: string, gelb: string, r: number, nurGleich: boolean): string {
  let s = "";
  const reihe = (n: number, oben: number, h: number, farbe: (i: number) => string): void => {
    const l = 2.4, w = (b - l * (n - 1)) / n;
    for (let i = 0; i < n; i++) s += `<rect x="${(x + i * (w + l)).toFixed(1)}" y="${oben}" width="${w.toFixed(1)}" height="${h}" rx="${r}" fill="${farbe(i)}"/>`;
  };
  for (let i = 0; i < 3; i++) reihe(6, y + 22 + i * 9, 6, () => fn);
  for (let i = 0; i < 4; i++) reihe(5, y + 50 + i * 12, 9, (k) => ((nurGleich ? i === 3 && k === 4 : i === 0 && k > 2) ? gelb : zahl));
  return s;
}
export function vorschau(ui: Ui, hell: boolean, tapete: Tapete): string {
  const svg = (i: string): string => `<svg viewBox="0 0 100 168" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${i}</svg>`;
  const ZIFFER: Record<string, string> = { "6": "111100111101111", "7": "111001010010010", "×": "000101010101000", "4": "101101111001001", "2": "111001111100111" };
  const pixel = `<path fill="#10130c" d="${([["6", 27, 38], ["×", 34, 38], ["7", 41, 38], ["4", 61, 49], ["2", 68, 49]] as const).map(([c, x, y]) => [...ZIFFER[c]].map((p, i) => (p === "1" ? `M${x + 1.6 * (i % 3)} ${y + 1.6 * Math.floor(i / 3)}h1.65v1.65h-1.65z` : "")).join("")).join("")}"/>`;
  if (ui === "original") {
    const f = hell ? { g: "#dfe1e5", k: "#f3f3f1", r: "#c3c6cb", d: "#cdd0d4", fn: "#d3d5d9", z: "#ffffff", s: "#b4b7bc", x: "#c3c6ca" } : { g: "#1a1b1e", k: "#46474a", r: "#2b2c2f", d: "#26272a", fn: "#36373a", z: "#161618", s: "#0f1011", x: "#1c1c1e" };
    return svg(`<path fill="${f.g}" d="M0 0h100v168H0z"/><path d="M21 9Q50 5 79 9q7 1 7.500 8L88 78q1 40 0 73-.5 7-8 8-30 3-60 0-7.500-1-8-8-1-33 0-73l1.500-61q.5-7 7.500-8z" fill="${f.k}" stroke="${f.r}"/><rect x="35" y="12" width="30" height="13" rx="2.500" fill="#3c2319" stroke="${f.s}" stroke-width="2"/><rect x="19" y="30" width="62" height="35" rx="4" fill="${f.d}"/><rect x="24" y="35" width="52" height="26" rx="1.500" fill="#c4cdae"/>${pixel}` +
      `<ellipse cx="50" cy="77" rx="12" ry="8" fill="${f.s}"/><ellipse cx="50" cy="77" rx="5" ry="3" fill="${f.k}"/>${[23, 32, 68, 77].map((x) => `<circle cx="${x}" cy="76" r="3" fill="${f.x}" stroke="${f.s}"/>`).join("")}${tasten(18, 68, 64, f.fn, f.z, "#f5b523", 1.6, false)}`);
  }
  const glas = ui === "glas", tx = hell ? "#15181b" : "#f2f4f5";
  const f = glas ? (hell ? { fn: "rgba(255,255,255,.5)", z: "rgba(255,255,255,.78)" } : { fn: "rgba(255,255,255,.2)", z: "rgba(255,255,255,.28)" }) : hell ? { fn: "#d0d6dc", z: "#fff" } : { fn: "#2c3138", z: "#434a52" };
  const grund = glas ? tapeteSvg(tapete).replace("<svg ", '<svg x="0" y="0" width="100" height="168" ') : `<path fill="${hell ? "#E9ECEF" : "#111316"}" d="M0 0h100v168H0z"/><rect x="9" y="14" width="82" height="50" rx="5" fill="${hell ? "#fff" : "#1f2328"}"/>`;
  const rechnung = `<g fill="${tx}" font-family="Stix,serif"><text x="15" y="31" font-size="13">6×7</text><text x="85" y="58" font-size="${glas ? 25 : 20}" text-anchor="end">42</text></g>`;
  const p = (x: number, y: number): string => `<circle cx="${x}" cy="${y}" r="3.600" fill="${f.fn}"/>`;
  return svg(`${grund}${rechnung}${p(50, 73)}${p(42.5, 79.5)}${p(57.5, 79.5)}${p(50, 86)}${[9, 22, 66, 79].map((x) => `<rect x="${x}" y="73" width="11" height="6" rx="1.500" fill="${f.fn}"/><rect x="${x}" y="82" width="11" height="6" rx="1.500" fill="${f.fn}"/>`).join("")}${tasten(9, 69, 82, f.fn, f.z, "#F5B82E", 1.5, glas)}`);
}
