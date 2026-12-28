import { test } from "node:test";
import assert from "node:assert/strict";
import { Rechner, dez, dezimal, eng, rec, regression, wertetabelle, zeigeListe } from "../src/index.ts";

const gl = assert.equal;
test("Runde 13: Wertetabelle", () => {
  const l = wertetabelle(new Rechner({ winkel: "D" }), "x²×e^(-x)", dez("0"), dez("2"), dez("0.5"));
  gl(l.map((z) => (z.f === "FEHLER" ? z.f : dezimal(z.f.w))).join(" "), "0 0,1516326649 0,3678794412 0,5020428603 0,5413411329");
});
test("Runde 13: Regression y=a·e^(bx)", () => {
  const P = [["1.5", "2.3"], ["2.7", "4.1"], ["4.2", "5.2"], ["6.1", "9.8"], ["8.8", "11.4"]].map(([x, y]) => ({ x: dez(x), y: dez(y) }));
  const e = regression("e-exponentiell", P);
  gl([e.a, e.b, e.r!].map((w) => zeigeListe(w)).join(" "), "2,037786341 0,2167051504 0,9547680765");
});
test("Runde 13: Rec (am Gerät immer dezimal) und ENG", () => {
  const r = new Rechner({ winkel: "D" }), q = rec(r, r.berechne("5"), r.berechne("30"));
  gl(`${dezimal(q.x.w)} ${dezimal(q.y.w)}`, "4,330127019 2,5");
  gl(eng(dez("12345")), "12,345×10^3"); gl(eng(dez("12345"), 1), "12345×10^0");
});
