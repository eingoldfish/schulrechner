/** Baut die Web-App als eine einzige Datei ohne weitere Ladevorgänge: dist/index.html. */
import { build } from "esbuild";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const r = await build({ entryPoints: ["src/app.ts"], bundle: true, minify: true, write: false, format: "iife", target: ["es2022"], charset: "utf8" });
const b = (n) => readFileSync(`schrift/${n}.woff2`).toString("base64");
/** Macht aus den beiden Abweichungslisten HTML: Überschriften, Absätze, Listen und Fettdruck. */
const absaetze = (datei) => {
  if (!existsSync(datei)) { console.warn(`Achtung: ${datei} fehlt`); return ""; }
  const sauber = readFileSync(datei, "utf8").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  return sauber.split(/\n\s*\n|\n(?=#)|(?<=^#.*)\n/m).map((s) => s.trim()).filter((s) => s && !/^# /.test(s)).map((s) => {
    if (s.startsWith("## ")) return `<h3>${s.slice(3)}</h3>`;
    if (s.startsWith("- ")) return `<ul>${s.split(/\n(?=- )/).map((z) => `<li>${z.slice(2).replace(/\s*\n\s*/g, " ")}</li>`).join("")}</ul>`;
    return `<p>${s.replace(/\s*\n\s*/g, " ")}</p>`;
  }).join("");
};
const html = readFileSync("src/seite.html", "utf8")
  .replace("/*TASTEN*/", () => b("tasten")).replace("/*KURSIV*/", () => b("kursiv-latin")).replace("/*GRIECHISCH*/", () => b("kursiv-greek"))
  .replace("/*MODERN*/", () => readFileSync("src/modern.css", "utf8"))
  .replace("/*PLEX5*/", () => b("plex-500")).replace("/*PLEX6*/", () => b("plex-600")).replace("/*PLEXG*/", () => b("plex-greek-500"))
  .replace("/*STIX*/", () => b("stix-400")).replace("/*STIXI*/", () => b("stix-400i")).replace("/*STIXG*/", () => b("stix-greek-400"))
  .replace("<!--ABWEICHUNGEN-->", () => absaetze("../rechenkern/ABWEICHUNGEN.md") + absaetze("ABWEICHUNGEN.md"))
  .replace("<!--FASSUNG-->", () => JSON.parse(readFileSync("package.json", "utf8")).version)
  .replace("/*CODE*/", () => r.outputFiles[0].text.replace(/<\/script/g, "<\\/script"));
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
console.log(`dist/index.html: ${(html.length / 1024).toFixed(0)} KB`);
