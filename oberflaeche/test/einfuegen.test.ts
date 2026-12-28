import assert from "node:assert/strict";
import { test } from "node:test";
import { tastenAus } from "../src/einfuegen.ts";
import { Geraet } from "../src/geraet.ts";

/** Fügt Text ein, drückt „=“ und liest das Ergebnis so, wie es beim Kopieren herauskäme. */
function rechne(text: string, linear = false): string | undefined {
  const g = new Geraet();
  if (linear) for (const t of ["shift", "menu", "1", "3"] as const) g.druecke(t); // Lineare Ein- und Ausgabe
  assert.equal(g.nimmtText, linear ? "linear" : "math");
  const e = tastenAus(text, g.nimmtText!);
  if (!e) return undefined;
  for (const [t, zweit] of e.tasten) { g.belege(zweit); g.druecke(t); }
  g.druecke("gleich");
  return g.ergebnistext();
}
test("Zahlen mit Tausenderzeichen, Dezimalpunkt und Zehnerpotenz", () => {
  for (const [t, soll] of [["1.000*3", "3000"], ["1.234,5 + 0,5", "1235"], ["1,234.5+0.5", "1235"], ["12 500 + 1", "12501"], ["0.125*8", "1"], ["2,5×10^3", "2500"],
    ["2.5e3", "2500"], ["10^3", "1000"], ["2+3 =", "5"], ["4 x 5", "20"], ["7 − 9", "-2"]])
    assert.equal(rechne(t), soll, t);
  assert.equal(tastenAus("1.000", "math")!.hinweis, "1.000 als 1000 eingefügt");
});
test("Hochzahlen, Wurzeln und Funktionen in beiden Schreibweisen", () => {
  for (const linear of [false, true])
    for (const [t, soll] of [["2^3*2", "16"], ["2^(1+2)+1", "9"], ["√16+1", "5"], ["√(9+16)*2", "10"], ["sin(30)*2", "1"], ["5²", "25"], ["2^-1*4", "2"], ["(1+2)*(3+4)", "21"]])
      assert.equal(rechne(t, linear), soll, `${t} ${linear}`);
});
test("Kopierte Ergebnisse lassen sich wieder einfügen", () => {
  assert.equal(rechne("(3√3+2√2)/6*6"), rechne("3√3+2√2"));
  assert.equal(rechne("1,2676506×10^30/10^30"), "1,2676506");
});
test("Was keine Rechnung ist, wird abgelehnt", () => {
  for (const t of ["", "Hallo", "1.2.3", "12 34", "2)", "3 € + 2"]) assert.equal(tastenAus(t, "math"), undefined, t);
});
