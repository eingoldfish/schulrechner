import { test } from "node:test";
import assert from "node:assert/strict";
import { Rechner, zeige } from "../src/index.ts";

test("Runde 11: Umrechnungen und Konstanten", () => {
  const r = new Rechner({ winkel: "D" });
  for (const [e, a] of [
    ["5«cm▶in»", "250/127"], ["1«hp▶kW»", "7457/10000"], ["1«Btu/min▶W»", "17,58426667"],
    ["1«kg▶lb»", "2,204622476"], ["1«r▶rad»", "6,283185"], ["1«km/h▶m/s»-0,2777777", "7,7777777×10^-8"],
    ["«ε0»", "8,854187817×10^-12"], ["«R»", "8,3144621"],
  ]) assert.equal(zeige(r.berechne(e)).text, a, e);
});
