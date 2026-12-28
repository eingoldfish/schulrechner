/** Erzeugt alle App-Symbole für Web und Android aus quelle/symbol.svg. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
const svg = readFileSync("quelle/symbol.svg", "utf8");
const inhalt = svg.slice(svg.indexOf("<g"), svg.lastIndexOf("</svg>"));
/** ausschnitt: sichtbarer Bereich der 108er-Fläche; kleiner bedeutet größeres Zeichen. */
const bild = (ausschnitt, form) => {
  const r = (108 - ausschnitt) / 2;
  const grund = { voll: `<rect width="108" height="108" fill="#1a1b1e"/>`, ecken: `<rect x="${r}" y="${r}" width="${ausschnitt}" height="${ausschnitt}" rx="${ausschnitt * 0.22}" fill="#1a1b1e"/>`, rund: `<circle cx="54" cy="54" r="${ausschnitt / 2}" fill="#1a1b1e"/>`, ohne: "" }[form];
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r} ${r} ${ausschnitt} ${ausschnitt}" width="1024" height="1024">${grund}${inhalt}</svg>`);
};
const schreibe = (datei, groesse, ausschnitt, form) => sharp(bild(ausschnitt, form)).resize(groesse).png().toFile(datei);
mkdirSync("quelle/symbole", { recursive: true });
await schreibe("quelle/symbole/symbol-192.png", 192, 72, "ecken");
await schreibe("quelle/symbole/symbol-512.png", 512, 72, "ecken");
await schreibe("quelle/symbole/symbol-maske-512.png", 512, 84, "voll");
await schreibe("quelle/symbole/apple-touch-icon.png", 180, 76, "voll");
const res = "android/app/src/main/res";
for (const [name, faktor] of [["mdpi", 1], ["hdpi", 1.5], ["xhdpi", 2], ["xxhdpi", 3], ["xxxhdpi", 4]]) {
  await schreibe(`${res}/mipmap-${name}/ic_launcher.png`, 48 * faktor, 72, "ecken");
  await schreibe(`${res}/mipmap-${name}/ic_launcher_round.png`, 48 * faktor, 72, "rund");
  await schreibe(`${res}/mipmap-${name}/ic_launcher_foreground.png`, 108 * faktor, 108, "ohne");
}
writeFileSync(`${res}/values/ic_launcher_background.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1A1B1E</color>\n</resources>\n`);
