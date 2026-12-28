/** Zurück-Taste, „Wie System“ und eigene Glas-Hintergründe, so wie die Android-App sie nutzt. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { after, test } from "node:test";
import { chromium } from "playwright-core";
import sharp from "sharp";
// Über HTTP wie in der App: Bei file:// verliert Chrome den localStorage gelegentlich beim sofortigen Neuladen.
const server = createServer((q, a) => {
  if (q.url !== "/") { a.statusCode = 404; a.end(); return; }
  a.setHeader("content-type", "text/html");
  a.end(readFileSync("web/index.html"));
}).listen(0);
const seite = `http://localhost:${server.address().port}/`;
after(() => { server.closeAllConnections(); server.close(); });
const offen = (s) => s.evaluate(() => [...document.querySelectorAll("dialog[open]")].map((d) => d.id));
const farbe = (s) => s.evaluate(() => document.querySelector('meta[name="theme-color"]').content);
async function starte(b, wahl, extra = {}) {
  const k = await b.newContext({ viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true, ...extra });
  const s = await k.newPage();
  // Hülle der Android-App nachstellen und die gemeldeten Farben mitschreiben.
  await s.addInitScript((w) => {
    window.farben = [];
    window.Capacitor = { Plugins: { Huelle: { farbe: (o) => window.farben.push(o.farbe) } } };
    if (!localStorage.getItem("fx87dex-wahl")) localStorage.setItem("fx87dex-wahl", JSON.stringify(w));
  }, wahl);
  await s.goto(seite);
  return s;
}
test("Zurück schließt genau eine Ebene, danach geht die App in den Hintergrund; System wird übernommen", async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome" });
  try {
    for (const ui of ["original", "modern", "glas"]) {
      const s = await starte(b, { ui, farbe: "system", touch: true, motiv: "sinus" }, { colorScheme: "dark" });
      await s.evaluate(() => { document.querySelector("#einstellungen").showModal(); document.querySelector("#hinweise").showModal(); });
      assert.equal(await s.evaluate(() => window.zurueck()), true);
      assert.deepEqual(await offen(s), ["einstellungen"], ui);
      assert.equal(await s.evaluate(() => window.zurueck()), true);
      assert.deepEqual(await offen(s), []);
      assert.equal(await s.evaluate(() => window.zurueck()), false);
      const dunkel = await farbe(s);
      await s.emulateMedia({ colorScheme: "light" });
      await s.waitForTimeout(200);
      const hell = await farbe(s);
      assert.match(hell, /^#[0-9a-f]{6}$/i);
      assert.notEqual(hell, dunkel, `${ui} folgt dem System nicht`);
      assert.equal((await s.evaluate(() => window.farben)).at(-1), hell);
      await s.context().close();
    }
  } finally { await b.close(); }
});
test("eigenes Bild bei Glas bleibt nach dem Neustart erhalten", async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome" });
  try {
    const s = await starte(b, { ui: "glas", farbe: "dunkel", touch: true, motiv: "sinus" });
    await s.locator("#zahnrad:visible, .regler:visible").first().tap();
    const start = await farbe(s);
    const bild = await sharp({ create: { width: 3000, height: 4000, channels: 3, background: "#207040" } }).jpeg().toBuffer();
    await s.locator('input[type="file"]').setInputFiles({ name: "bild.jpg", mimeType: "image/jpeg", buffer: bild });
    await s.waitForFunction(() => JSON.parse(localStorage.getItem("fx87dex-wahl")).motiv !== "sinus", null, { timeout: 10_000 });
    await s.waitForFunction((v) => document.querySelector('meta[name="theme-color"]').content !== v, start, { timeout: 10_000 });
    const wahl = await s.evaluate(() => JSON.parse(localStorage.getItem("fx87dex-wahl")));
    assert.notEqual(wahl.motiv, "sinus");
    const vorher = await farbe(s);
    assert.notEqual(vorher, start, "das Bild wurde nicht übernommen");
    await s.reload();
    // Das Bild kommt nach der Oberfläche, unter Last auch später als sonst. Vorher gilt eine andere Farbe.
    await s.waitForFunction((v) => document.querySelector('meta[name="theme-color"]').content === v, vorher, { timeout: 10_000 });
    assert.deepEqual(await s.evaluate(() => JSON.parse(localStorage.getItem("fx87dex-wahl"))), wahl);
    await s.screenshot({ path: "/tmp/eigen.png" });
  } finally { await b.close(); }
});
