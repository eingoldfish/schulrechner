import { test } from "node:test";
import assert from "node:assert/strict";
import { KONSTANTEN, Rechner, UMRECHNUNGEN, dezimal, zeige } from "../src/index.ts";

const r = new Rechner();
const d = (s: string): string => dezimal(r.berechne(s).w);
const gl = assert.equal;

test("Anzahl wie auf den Menüfotos und in der Anleitung", () => {
  gl(Object.values(KONSTANTEN).flatMap((g) => Object.keys(g)).length, 47);
  gl(new Set(Object.values(KONSTANTEN).flatMap((g) => Object.keys(g))).size, 47);
  const alle = Object.values(UMRECHNUNGEN).flat();
  gl(new Set(alle).size, alle.length);
  assert.deepEqual(Object.entries(UMRECHNUNGEN).map(([, l]) => l.length),
    [26, 14, 20, 2, 12, 8, 6, 2, 2, 6, 18, 16, 2, 2, 2, 2, 2, 2, 8, 4, 8]);
});
test("Konstanten", () => {
  gl(zeige(r.berechne("«c0»")).text, "299792458");
  gl(d("«mp»"), "1,672621777×10^-27");
  gl(d("«μe»"), "-9,2847643×10^-24");
  gl(d("2«g»"), "19,6133");
  gl(d("«h»«c0»"), "1,986445683×10^-25");
  gl(d("«me»×«c0»²"), "8,187105065×10^-14");
  gl(d("1÷2«g»"), "0,05098581065");
});
test("Umrechnungen und Rangfolge", () => {
  gl(d("5«cm▶in»"), "1,968503937");
  gl(d("5«in▶cm»"), "12,7");
  gl(d("-40«°F▶°C»"), "-40");
  gl(d("-10«°C▶°F»"), "14");
  gl(d("100«°C▶°F»"), "212");
  gl(d("2^3«ft▶m»"), "2,4384");
  gl(d("1+1«h▶s»"), "3601");
  gl(d("5«cm▶in»«in▶cm»"), "5");
});
test("Hin und zurück ergibt wieder den Anfangswert", () => {
  for (const l of Object.values(UMRECHNUNGEN)) for (const n of l) {
    const [a, b] = n.split("▶");
    gl(d(`7«${n}»«${b}▶${a}»`), "7", n);
  }
});
test("Unbekannte Namen und fehlende Zahl", () => {
  for (const e of ["«xyz»", "«in▶cm»", "5«in▶cm", "«toString»"]) assert.throws(() => r.berechne(e), /Syntax/, e);
});
