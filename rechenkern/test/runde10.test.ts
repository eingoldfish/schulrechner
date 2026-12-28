import { test } from "node:test";
import assert from "node:assert/strict";
import { Rechner, Tabelle, dez, pol, pruefe, rechneBasisN, regression, zeige, zeigeBasisN, zeigeListe, zeigeZelle, zweiVariablen, type Wert } from "../src/index.ts";

const gl = assert.equal;
const P = [["1.5", "2.3"], ["2.7", "4.1"], ["4.2", "5.2"], ["6.1", "9.8"], ["8.8", "11.4"]].map(([x, y]) => ({ x: dez(x), y: dez(y) }));

test("Runde 10: Basis-N", () => {
  gl(rechneBasisN("-7÷2", "DEC"), -3);
  assert.throws(() => rechneBasisN("2147483647+1", "DEC"), /Mathem. Fehler/);
  gl(zeigeBasisN(rechneBasisN("Not(A5)", "HEX"), "HEX"), "FFFFFF5A");
  gl(rechneBasisN("12xnor10", "DEC"), -7);
});
test("Runde 10: Regression", () => {
  const q = regression("quadratisch", P), p = regression("potenz", P);
  gl([q.a, q.b, q.c!].map((w) => zeigeListe(w)).join(" "), "-0,605382301 1,859293486 -0,052842323");
  gl([p.a, p.b, p.r!].map((w) => zeigeListe(w)).join(" "), "1,567154734 0,9333122345 0,9870634681");
});
test("Runde 10: Kennzahlen mit zwei Variablen, Reihenfolge wie am Gerät", () => {
  gl(Object.entries(zweiVariablen(P)).map(([k, w]) => `${k}=${zeigeListe(w)}`).join(" "),
    "x̄=4,66 Σx=23,3 Σx²=141,83 σ²x=6,6504 σx=2,578836947 s²x=8,313 sx=2,883227358 n=5 ȳ=6,56 Σy=32,8 Σy²=275,14 " +
    "σ²y=11,9944 σy=3,46329323 s²y=14,993 sy=3,872079545 Σxy=196,46 Σx³=1005,599 Σx²y=1374,266 Σx⁴=7750,9139 " +
    "min(x)=1,5 max(x)=8,8 min(y)=2,3 max(y)=11,4");
});
test("Runde 10: Tabellenkalkulation zeigt dezimal", () => {
  const b = new Tabelle();
  b.setze("A1", "1÷3"); b.setze("A2", "√2"); b.setze("A3", "=A1+A2"); b.setze("A4", "=Mean(A1:A3)");
  gl(["A1", "A2", "A3", "A4"].map((z) => zeigeZelle(b.wert(z) as Wert)).join(" "), "0,3333333333 1,414213562 1,747546896 1,165031264");
});
test("Runde 10: Berechn prüf, Grad-Minuten-Sekunden, Pol", () => {
  const r = new Rechner({ winkel: "D" }), w = (s: string) => r.berechne(s);
  gl(pruefe(r, "0.1+0.2=0.3"), true); gl(pruefe(r, "(√3)^2=3"), true); gl(pruefe(r, "1÷3=0.3333333333"), false);
  gl(zeige(r.rechne("1°0'0\"÷7").ergebnis).text, "0°8'34,29\"");
  const a = pol(r, w("3"), w("4")), b = pol(r, w("-5"), w("-12"));
  gl([a.r, a.winkel, b.r, b.winkel].map((v) => zeige(v).text).join(" "), "5 53,13010235 13 -112,6198649");
});
