/**
 * Modus Basis-N: 32-Bit-Ganzzahlen im Zweierkomplement (Anleitung, S. 28 und 29).
 * Zahlen gelten in der eingestellten Basis; d, h, b, o davor legen sie einzeln fest.
 */
import { Rechenfehler } from "./dezimal.ts";

export type Basis = "DEC" | "HEX" | "BIN" | "OCT";
const RADIX: Record<Basis, number> = { DEC: 10, HEX: 16, BIN: 2, OCT: 8 };
const PRAEFIX: Record<string, Basis> = { d: "DEC", h: "HEX", b: "BIN", o: "OCT" };
const MIN = -(2 ** 31), MAX = 2 ** 31 - 1;

const syntax = (): never => { throw new Rechenfehler("Syntaxfehler"); };
const bereich = (x: number): number => {
  if (x < MIN || x > MAX) throw new Rechenfehler("Mathem. Fehler");
  return x === 0 ? 0 : x;
};

export function rechneBasisN(eingabe: string, basis: Basis, ans = 0): number {
  const s = eingabe.replaceAll(" ", "");
  let i = 0;
  const nimm = (...w: string[]): string | undefined => {
    const t = w.find((x) => s.startsWith(x, i));
    if (t) i += t.length;
    return t;
  };
  const oder = (): number => {
    let a = und();
    for (let o; (o = nimm("xnor", "xor", "or")); ) {
      const b = und();
      a = o === "or" ? a | b : o === "xor" ? a ^ b : ~(a ^ b);
    }
    return a;
  };
  const und = (): number => {
    let a = summe();
    while (nimm("and")) a &= summe();
    return a;
  };
  const summe = (): number => {
    let a = punkt();
    for (let o; (o = nimm("+", "−", "-")); ) a = bereich(o === "+" ? a + punkt() : a - punkt());
    return a;
  };
  const punkt = (): number => {
    let a = wert();
    for (;;) {
      if (nimm("×", "*")) a = produkt(a, wert());
      else if (nimm("÷", "/")) {
        const b = wert();
        if (b === 0) throw new Rechenfehler("Mathem. Fehler");
        a = bereich(Number(BigInt(a) / BigInt(b)));
      } else if (s[i] === "(") a = produkt(a, wert());
      else return a;
    }
  };
  const produkt = (a: number, b: number): number => {
    const p = BigInt(a) * BigInt(b);
    if (p < BigInt(MIN) || p > BigInt(MAX)) throw new Rechenfehler("Mathem. Fehler");
    return Number(p);
  };
  const klammer = (): number => {
    const a = oder();
    if (!nimm(")") && i < s.length) syntax();
    return a;
  };
  const wert = (): number => {
    if (nimm("−", "-")) {
      const m = /^2147483648(?!\d)/.exec(s.slice(i));
      if (basis === "DEC" && m) { i += 10; return MIN; }
      return bereich(-wert());
    }
    if (nimm("Not(")) return ~klammer();
    if (nimm("Neg(")) return bereich(-klammer());
    if (nimm("(")) return klammer();
    if (nimm("Ans")) return ans;
    let b = basis;
    const p = PRAEFIX[s[i]];
    if (p) { b = p; i++; }
    const m = { DEC: /^\d+/, HEX: /^[\dA-F]+/, BIN: /^[01]+/, OCT: /^[0-7]+/ }[b].exec(s.slice(i));
    if (!m) return syntax();
    i += m[0].length;
    if (/^[\dA-F.,]/.test(s.slice(i))) syntax();
    const n = parseInt(m[0], RADIX[b]);
    if (b === "DEC") return bereich(n);
    if (n > 0xffffffff) throw new Rechenfehler("Mathem. Fehler");
    return n | 0; // Werte ab 80000000 (HEX) sind negativ.
  };
  if (s === "") syntax();
  const e = oder();
  if (i < s.length) syntax();
  return e;
}

/** HEX mit 8, OCT mit 11 und BIN mit 32 Stellen, DEC mit Vorzeichen. */
export function zeigeBasisN(x: number, basis: Basis): string {
  if (basis === "DEC") return String(x);
  const stellen = basis === "HEX" ? 8 : basis === "OCT" ? 11 : 32;
  return (x >>> 0).toString(RADIX[basis]).toUpperCase().padStart(stellen, "0");
}
