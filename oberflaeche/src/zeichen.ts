/** Gezeichnete Symbole für die Tasten von Modern und Glas. Alle im selben Maß: Hauptzeichen zu 17 px Schrift, Zweitbelegung zu 11 px. */
const svg = (w: number, h: number, schrift: number, inhalt: string): string =>
  `<svg class="gl" viewBox="0 0 ${w} ${h}" style="width:${(w / schrift).toFixed(3)}em;height:${(h / schrift).toFixed(3)}em" aria-hidden="true">${inhalt}</svg>`;
const voll = (x: number, y: number, b: number, h: number): string => `<rect class="v" x="${x}" y="${y}" width="${b}" height="${h}" rx="${b > 5 ? 1.2 : 0.8}"/>`;
const leer = (x: number, y: number, b: number, h: number): string => `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${b > 5 ? 1 : 0.6}"/>`;
const strich = (d: string): string => `<path d="${d}"/>`;
const gross = (w: number, h: number, i: string): string => svg(w, h, 17, `<g stroke-width="1.6">${i}</g>`), klein = (w: number, h: number, i: string): string => svg(w, h, 11, `<g stroke-width="1.15">${i}</g>`);
/** Hochgestelltes Kästchen hinter einem Buchstaben. */
const HOCH = `<span class="hk">${gross(7, 7, voll(0.5, 0.5, 6, 6))}</span>`, HOCH_KLEIN = `<span class="hk">${klein(5, 5, voll(0.4, 0.4, 4.2, 4.2))}</span>`;
export const kaestchen = (zweit: boolean): string => (zweit ? HOCH_KLEIN : HOCH);

export const ZEICHEN: Record<string, string> = {
  bruch: gross(18, 26, voll(5, 1, 8, 8) + strich("M1.5 13h15") + leer(5.6, 17.2, 6.8, 6.8)),
  wurzel: gross(27, 22, strich("M1.5 12.5l2.8-1.4 4 8.4L13 2.5h12.5") + voll(15, 7, 8.5, 11)),
  log: `log${gross(17, 22, voll(1.5, 14, 4.6, 5.4) + leer(9, 4, 6.4, 13))}`,
  summe: gross(31, 32, leer(5.6, 1, 6, 4.8) + strich("M14 10.5H4l5.2 5.5L4 21.5h10") + leer(5.6, 26.2, 6, 4.8) + voll(19.5, 11, 8.5, 10)),
  gemischt: klein(21, 14, voll(1, 4.6, 5, 5) + leer(12.6, 0.8, 4, 3.4) + strich("M10.4 7h8.4") + leer(12.6, 9.8, 4, 3.4)),
  kubik: klein(22, 14, `<text x="0" y="6.4">3</text>` + strich("M4.6 8l1.9-1 2.5 5.2L12.4 1.6h8.4") + voll(14, 4.6, 5, 7)),
  nwurzel: klein(22, 14, voll(0.6, 1.4, 3.6, 3.6) + strich("M4.6 8l1.9-1 2.5 5.2L12.4 1.6h8.4") + leer(14.4, 5, 4.2, 6)),
  periode: klein(9, 14, strich("M1 1.6h7") + voll(1.8, 4.2, 5.4, 8)),
  produkt: klein(18, 14, strich("M.8 3h8.4M2.6 3v8.6M7.4 3v8.6") + voll(12, 3.6, 5, 7)),
  pfeil: klein(14, 10, strich("M13 5H1.6M5 1.6L1.6 5 5 8.4")),
  dms: "° ’ ”", sd: "S⇔D", abc: '<span class="abc">a<sup>b</sup>/<sub>c</sub>⇔<sup>d</sup>/<sub>c</sub></span>', exp: "×10<sup><i>x</i></sup>", mal: "×", durch: "÷", plus: "+", minus: "−", ist: "=",
};
/** Schmale Zeichen für Display und Knöpfe, gleiche Strichstärke wie die Pfeiltasten. */
const ding = (d: string, g = 18): string => `<svg class="ding" width="${g}" height="${g}" viewBox="0 0 18 18" aria-hidden="true"><path d="${d}"/></svg>`;
export const ZURUECK = ding("M11.2 3.8L6 9l5.2 5.2", 20);
export const AUF = ding("M4 11.5l5-5 5 5", 16), AB = ding("M4 6.5l5 5 5-5", 16);
export const REGLER = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>';
