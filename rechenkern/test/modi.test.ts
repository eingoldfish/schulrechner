import { test } from "node:test";
import assert from "node:assert/strict";
import { Rechner, Tabelle, Zirkelbezug, dez, eng, pol, pruefe, rec, rechneBasisN as bn, regression, zeige, zeigeBasisN as zb, zweiVariablen, type Setup, type Wert } from "../src/index.ts";

const t = (w: Wert | "ERROR" | undefined, s?: Setup): string => (w === undefined ? "leer" : w === "ERROR" ? w : zeige(w, s).text);
const gl = assert.equal;
const punkte = (...p: [string, string, string?][]) => p.map(([x, y, h]) => ({ x: dez(x), y: dez(y), h: h ? dez(h) : undefined }));

test("Anleitung: Basis-N", () => {
  gl(bn("d10+h10+b10+o10", "DEC"), 36);
  gl(zb(bn("15×37", "DEC"), "HEX"), "0000022B");
  gl(zb(bn("1010and1100", "BIN"), "BIN"), "1000".padStart(32, "0"));
  gl(zb(bn("Not(1010)", "BIN"), "BIN"), "0101".padStart(32, "1"));
});
test("Basis-N: Grenzen und Vorrang", () => {
  gl(bn("80000000", "HEX"), -2147483648);
  gl(bn("37777777777", "OCT"), -1);
  gl(bn("-2147483648", "DEC"), -2147483648);
  gl(bn("7÷2", "DEC"), 3);
  gl(bn("-7÷2", "DEC"), -3);
  gl(bn("1or2and2+1", "DEC"), 3);
  gl(bn("5xnor3", "DEC"), ~(5 ^ 3));
  assert.throws(() => bn("2147483647+1", "DEC"), /Mathem/);
  assert.throws(() => bn("12", "BIN"), /Syntax/);
  assert.throws(() => bn("1.5", "DEC"), /Syntax/);
  assert.throws(() => bn("5÷0", "DEC"), /Mathem/);
});
test("Anleitung: logarithmische Regression", () => {
  const r = regression("logarithmisch", punkte(["20", "3150"], ["110", "7310"], ["200", "8800"], ["290", "9310"]));
  const f = { winkel: "D", ausgabe: "Dezim", format: { art: "Fix", n: 3 } } as Setup;
  gl(t(r.r, f), "0,998"); gl(t(r.a, f), "-3857,984"); gl(t(r.b, f), "2357,532");
  gl(t(r.y(dez("160")), f), "8106,898");
});
test("Regressionen auf exakten Kurven", () => {
  const f = (w: Wert) => Number(w.w.m) * 10 ** w.w.e;
  const nah = (a: Wert, b: number) => assert.ok(Math.abs(f(a) - b) < 1e-9, `${f(a)} statt ${b}`);
  const q = regression("quadratisch", punkte(["0", "1"], ["1", "6"], ["2", "17"], ["3", "34"]));
  nah(q.a, 1); nah(q.b, 2); nah(q.c!, 3); gl(q.r, undefined);
  nah(q.y(dez("4")), 57); nah(q.x(dez("17"))[0], 2); nah(q.x(dez("17"))[1], -8 / 3);
  const p = regression("potenz", punkte(["1", "2"], ["2", "8"], ["3", "18"]));
  nah(p.a, 2); nah(p.b, 2); nah(p.x(dez("32"))[0], 4);
  const ab = regression("ab-exponentiell", punkte(["0", "3"], ["1", "6"], ["2", "12"]));
  nah(ab.a, 3); nah(ab.b, 2);
  const e = regression("e-exponentiell", punkte(["0", "3"], ["1", "6"], ["2", "12"]));
  nah(e.b, Math.LN2);
  const i = regression("invers", punkte(["1", "7"], ["2", "4"], ["3", "3"]));
  nah(i.a, 1); nah(i.b, 6);
  const h = regression("linear", punkte(["1", "1", "2"], ["2", "3"], ["3", "2"]));
  const o = regression("linear", punkte(["1", "1"], ["1", "1"], ["2", "3"], ["3", "2"]));
  gl(f(h.b), f(o.b));
  const s = zweiVariablen(punkte(["1", "2"], ["3", "5"]));
  nah(s["Σxy"], 17); nah(s["σx"], 1); nah(s["Σx²y"], 47);
});
test("Anleitung: Tabellenkalkulation", () => {
  const b = new Tabelle();
  b.setze("A1", "7×5"); b.setze("A2", "7×6"); b.setze("A3", "=A2+7");
  gl(t(b.wert("A3")), "49");
  b.setze("B1", "=A1+7"); gl(t(b.wert("B1")), "42");
  b.setze("A4", "=Sum(A1:A3)"); gl(t(b.wert("A4")), "126");
  b.fuelleFormel("=2A1-3", "B1:B3");
  gl(["B1", "B2", "B3"].map((z) => t(b.wert(z))).join(), "67,81,95");
  gl(b.formel("B3"), "=2A3-3");
  b.fuelleWert("B1×3", "C1:C3");
  gl(["C1", "C2", "C3"].map((z) => t(b.wert(z))).join(), "201,243,285");
  gl(b.formel("C1"), undefined);
  b.setze("A1", "10"); gl(t(b.wert("B1")), "17"); gl(t(b.wert("A4")), "101"); gl(t(b.wert("C1")), "201");
});
test("Tabelle: Bezüge, Fehler, Zirkel, Auto aus", () => {
  const b = new Tabelle();
  b.setze("A1", "2"); b.setze("B2", "=A1+$A$1"); b.kopiere("B2", "C3");
  gl(b.formel("C3"), "=B2+$A$1"); gl(t(b.wert("C3")), "6");
  b.kopiere("B2", "A1"); gl(b.formel("A1"), "=?+$A$1"); gl(b.wert("A1"), "ERROR");
  b.setze("A1", "4"); gl(t(b.wert("B2")), "8");
  b.verschiebeZelle("B2", "D5"); gl(b.formel("D5"), "=A1+$A$1"); gl(b.wert("B2"), undefined);
  assert.throws(() => b.setze("A1", "=D5"), Zirkelbezug); gl(t(b.wert("A1")), "4");
  gl(t((b.setze("E1", "=Max(A1:D5)"), b.wert("E1"))), "8");
  gl(t((b.setze("E2", "=Min(A1:D5)"), b.wert("E2"))), "4");
  gl(t((b.setze("E3", "=Mean(A1:D5)"), b.wert("E3"))), "16/3");
  b.autoBerechnen = false; b.setze("A1", "5"); gl(t(b.wert("D5")), "8");
  b.neuBerechnen(); gl(t(b.wert("D5")), "10");
  // Zirkel durch Kopieren oder Füllen darf nicht abstürzen, ohne die Tabelle zurückzusetzen.
  const c = new Tabelle();
  c.setze("A1", "1"); c.setze("B1", "=A1");
  assert.throws(() => c.fuelleFormel("=B1", "A1:A1"), Zirkelbezug);
  gl(t(c.wert("A1")), "1"); gl(t(c.wert("B1")), "1");
});
test("Anleitung: Berechn prüf", () => {
  const r = new Rechner();
  for (const [e, w] of [["4=16", false], ["4≠3", true], ["π>3", true], ["3<π<4", true], ["1<1", false], ["1≦1", true], ["0.1+0.2=0.3", true], ["√2×√2=2", true]] as const) {
    gl(pruefe(r, e), w, e); gl(t(r.speicher.Ans), w ? "1" : "0");
  }
  for (const e of ["5≦6≧4", "4<6≠8", "5"]) assert.throws(() => pruefe(r, e), /Syntax/);
});
test("Anleitung: Grad-Minuten-Sekunden und ENG", () => {
  const r = new Rechner();
  gl(t(r.rechne("2°20'30\"+0°9'30\"").ergebnis), "2°30'0\"");
  gl(t(r.rechne("2°30'0\"×2").ergebnis), "5°0'0\"");
  gl(t(r.rechne("1°0'0\"÷3").ergebnis), "0°20'0\"");
  gl(eng(dez("1234")), "1,234×10^3"); gl(eng(dez("1234"), 1), "1234×10^0");
  gl(eng(dez("0.05")), "50×10^-3");
});
test("Pol und Rec", () => {
  const r = new Rechner(), w = (s: string) => r.berechne(s);
  const p = pol(r, w("√2"), w("√2")); gl(t(p.r), "2"); gl(t(p.winkel), "45"); gl(t(r.speicher.y), "45");
  gl(t(pol(r, w("-1"), w("0")).winkel), "180");
  gl(t(pol(r, w("-1"), w("-1")).winkel), "-135");
  gl(t(pol(r, w("0"), w("-3")).winkel), "-90");
  const q = rec(r, w("√2"), w("45")); gl(t(q.x), "1"); gl(t(q.y), "1");
});
