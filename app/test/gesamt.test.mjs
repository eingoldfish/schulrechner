/** Tippt am Gerät belegte Rechnungen mit echten Berührungen in allen drei Oberflächen und vergleicht mit dem Rechenkern. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { tippe } from "../../oberflaeche/test/tippen.ts";
const FOLGEN = ["sin 15 zu gleich", "6 durch 2 auf 1 plus 2 zu gleich", "wurzel 2 rechts plus wurzel 3 rechts plus wurzel 5 gleich", "3 hoch 0,7 rechts minus 2,157669279 gleich",
  "wurzel 2 rechts durch 2 plus wurzel 3 rechts durch 3 gleich", "S-plus 3 S-zu 4 zu gleich", "7 sto vz ac A-vz mal 2 gleich", "5 mplus 3 mplus", "1 durch 3 gleich sd", "x quadrat plus 1 calc 5 gleich"];
const ausgang = (folge) => folge.split(" ").flatMap((w) => {
  const m = /^([SA])-(.+)$/.exec(w), t = m ? m[2] : w;
  return [...(m ? [m[1] === "S" ? "shift" : "alpha"] : []), ...(/^[\d,]+$/.test(t) ? [...t].map((c) => (c === "," ? "komma" : c)) : [t])];
});
for (const ui of ["original", "modern", "glas"]) test(`gleiche Ergebnisse durch Tippen: ${ui}`, async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome" });
  try {
    await Promise.all(FOLGEN.map(async (folge) => {
      const k = await b.newContext({ viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true });
      const s = await k.newPage();
      const fehler = [];
      s.on("pageerror", (e) => fehler.push(e.message));
      await s.addInitScript((ui) => localStorage.setItem("fx87dex-wahl", JSON.stringify({ ui, farbe: "dunkel", touch: true, motiv: "sinus" })), ui);
      await s.goto(pathToFileURL("web/index.html").href);
      for (const t of ausgang(folge)) {
        const r = await s.locator(`[data-t="${t}"]`).first().boundingBox();
        assert.ok(r, `Taste ${t} fehlt`);
        await s.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
      }
      await s.waitForTimeout(500);
      const stand = JSON.parse(await s.evaluate(() => localStorage.getItem("fx87dex")));
      const soll = JSON.parse(tippe(folge).sichere());
      assert.ok(Object.keys(soll.speicher).length, `${folge}: kein Ergebnis gespeichert`);
      assert.deepEqual(stand, soll, folge);
      assert.deepEqual(fehler, []);
      await k.close();
    }));
  } finally { await b.close(); }
});
