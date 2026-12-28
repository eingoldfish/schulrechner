/** Macht aus der fertigen Oberfläche (eine HTML-Datei) die installierbare Web-App in web/. */
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
const quelle = process.env.OBERFLAECHE ?? "../oberflaeche/dist/index.html";
let html = readFileSync(quelle, "utf8");
const ersetze = (was, womit) => {
  const teile = html.split(was);
  if (teile.length < 2) throw new Error(`${was} fehlt in ${quelle}`);
  const i = was === "</body>" ? html.lastIndexOf(was) : html.indexOf(was);
  html = html.slice(0, i) + womit + html.slice(i);
};
html = html.replace(/<title>[^<]*<\/title>/, "<title>Schulrechner</title>").replace(/<meta name="claude:search"[^>]*>\n?/, "");
ersetze("<style>", `<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="symbol-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Schulrechner">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
`);
ersetze("</body>", `<script>${readFileSync("quelle/huelle.js", "utf8")}</script>\n`);
const fremd = html.match(/(?:src|href)="https?:|url\(["']?https?:|@import/);
if (fremd) throw new Error(`Verweis ins Netz gefunden: ${fremd[0]}`);
rmSync("web", { recursive: true, force: true });
mkdirSync("web");
writeFileSync("web/index.html", html);
for (const d of readdirSync("quelle/symbole")) copyFileSync(`quelle/symbole/${d}`, `web/${d}`);
copyFileSync("quelle/manifest.webmanifest", "web/manifest.webmanifest");
const summe = createHash("sha256");
for (const d of readdirSync("web").sort()) summe.update(readFileSync(`web/${d}`));
const fassung = summe.digest("hex").slice(0, 12);
writeFileSync("web/sw.js", readFileSync("quelle/sw.js", "utf8").replace("/*FASSUNG*/", fassung));
console.log(`web/: ${(html.length / 1024).toFixed(0)} KB, Fassung ${fassung}`);
