import { test } from "node:test";
import assert from "node:assert/strict";
import { Rechner, dezimal } from "../src/index.ts";

test("RndFix rundet auf n Nachkommastellen", () => {
  const r = new Rechner();
  for (const [e, a] of [
    ["RndFix(1,23456;4)", "1,2346"], ["RndFix(0,5;0)", "1"], ["RndFix(0,04;0)", "0"], ["RndFix(0;3)", "0"],
    ["RndFix(-2,345;2)", "-2,35"], ["RndFix(1234,5;1)", "1234,5"], ["RndFix(10÷3;3)×3", "9,999"], ["2RndFix(π;2)", "6,28"],
  ]) assert.equal(dezimal(r.berechne(e).w), a, e);
  for (const e of ["RndFix(1;10)", "RndFix(1;-1)", "RndFix(1;0,5)"]) assert.throws(() => r.berechne(e), /Argument/);
  assert.throws(() => r.berechne("RndFix(1)"), /Syntax/);
});
