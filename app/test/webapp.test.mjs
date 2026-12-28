/** Prüft die fertige Web-App in web/ im Browser, unter der eigenen Domain und im Unterpfad von GitHub Pages: Start, Offline-Betrieb, keine Zugriffe ins Netz. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
const typen = { html: "text/html", js: "text/javascript", png: "image/png", webmanifest: "application/manifest+json" };
const PFADE = ["/", "/schulrechner/"];
let server, browser, port;
before(async () => {
  server = createServer((q, a) => {
    const pfad = new URL(q.url, "http://x").pathname;
    const name = pfad.slice((pfad.startsWith(PFADE[1]) ? PFADE[1] : "/").length) || "index.html";
    try { a.setHeader("content-type", typen[name.split(".").pop()] ?? "text/plain"); a.end(readFileSync(`web/${name}`)); } catch { a.statusCode = 404; a.end(); }
  }).listen(0);
  port = server.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome" });
});
after(async () => { await browser.close(); server.closeAllConnections(); server.close(); });

for (const pfad of PFADE) test(`startet ohne Fehler und ohne fremde Adressen: ${pfad}`, async () => {
  const adresse = `http://localhost:${port}${pfad}`;
  const k = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
  const s = await k.newPage();
  const fehler = [], fremd = [];
  s.on("pageerror", (e) => fehler.push(e.message));
  s.on("request", (r) => { if (!r.url().startsWith(adresse) && !/^(data|blob):/.test(r.url())) fremd.push(r.url()); });
  await s.goto(adresse);
  await s.waitForTimeout(500);
  assert.deepEqual(fehler, []);
  assert.deepEqual(fremd, []);
  await k.close();
});

for (const pfad of PFADE) test(`läuft nach dem ersten Besuch ohne Netz: ${pfad}`, async () => {
  const adresse = `http://localhost:${port}${pfad}`;
  const k = await browser.newContext();
  const s = await k.newPage();
  await s.goto(adresse);
  await s.waitForFunction(() => navigator.serviceWorker.controller);
  await k.setOffline(true);
  await s.goto(adresse);
  assert.equal(await s.title(), "Schulrechner");
  assert.ok(await s.evaluate(() => document.querySelector("#app").childElementCount > 0));
  await k.close();
});

for (const pfad of PFADE) test(`lässt sich installieren: ${pfad}`, async () => {
  const adresse = `http://localhost:${port}${pfad}`;
  const k = await browser.newContext();
  const s = await k.newPage();
  await s.goto(adresse);
  await s.waitForFunction(() => navigator.serviceWorker.controller);
  const cdp = await k.newCDPSession(s);
  const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
  assert.deepEqual(installabilityErrors.filter((f) => f.errorId !== "in-incognito"), []);
  await k.close();
});
