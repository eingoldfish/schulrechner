/** Statistik mit zwei Variablen und Regression (Anleitung, S. 25 bis 28). */
import { type Dez, NULL, Rechenfehler, durch, ganz, geraet, mal, minus, neg, plus, vgl, wurzel } from "./dezimal.ts";
import { exp, ln } from "./funktionen.ts";
import type { Wert } from "./rechnen.ts";

export type Regression = "linear" | "quadratisch" | "logarithmisch" | "e-exponentiell" | "ab-exponentiell" | "potenz" | "invers";
export interface Punkt { x: Dez; y: Dez; h?: Dez }

const als = (d: Dez): Wert => ({ w: geraet(d) });
const mathe = (): never => { throw new Rechenfehler("Mathem. Fehler"); };

function summen(l: Punkt[]) {
  const s = { n: NULL, x: NULL, x2: NULL, y: NULL, y2: NULL, xy: NULL, x3: NULL, x2y: NULL, x4: NULL };
  for (const { x, y, h = ganz(1) } of l) {
    const x2 = mal(x, x), add = (k: keyof typeof s, d: Dez): void => { s[k] = plus(s[k], mal(h, d)); };
    add("n", ganz(1)); add("x", x); add("x2", x2); add("y", y); add("y2", mal(y, y)); add("xy", mal(x, y));
    add("x3", mal(x2, x)); add("x2y", mal(x2, y)); add("x4", mal(x2, x2));
  }
  return s;
}

/** Kennzahlen in der Reihenfolge der Anleitung. */
export function zweiVariablen(punkte: Punkt[]): Record<string, Wert> {
  const l = punkte.filter((p) => !p.h || p.h.m > 0n);
  if (l.length === 0) return mathe();
  const s = summen(l);
  const mx = durch(s.x, s.n), my = durch(s.y, s.n), n1 = minus(s.n, ganz(1));
  const quad = (k: "x" | "y", m: Dez): Dez =>
    l.reduce((a, p) => plus(a, mal(p.h ?? ganz(1), mal(minus(p[k], m), minus(p[k], m)))), NULL);
  const ax = quad("x", mx), ay = quad("y", my);
  const ext = (k: "x" | "y", z: number): Dez => l.map((p) => p[k]).reduce((a, b) => (vgl(b, a) * z > 0 ? b : a));
  const e: Record<string, Dez> = {
    "x̄": mx, "Σx": s.x, "Σx²": s.x2, "σ²x": durch(ax, s.n), "σx": wurzel(durch(ax, s.n)),
    ...(n1.m > 0n ? { "s²x": durch(ax, n1), sx: wurzel(durch(ax, n1)) } : {}),
    n: s.n, "ȳ": my, "Σy": s.y, "Σy²": s.y2, "σ²y": durch(ay, s.n), "σy": wurzel(durch(ay, s.n)),
    ...(n1.m > 0n ? { "s²y": durch(ay, n1), sy: wurzel(durch(ay, n1)) } : {}),
    "Σxy": s.xy, "Σx³": s.x3, "Σx²y": s.x2y, "Σx⁴": s.x4,
    "min(x)": ext("x", -1), "max(x)": ext("x", 1), "min(y)": ext("y", -1), "max(y)": ext("y", 1),
  };
  return Object.fromEntries(Object.entries(e).map(([k, d]) => [k, als(d)]));
}

export interface Ergebnis {
  a: Wert; b: Wert; c?: Wert;
  /** Korrelationskoeffizient, nicht bei quadratischer Regression. */
  r?: Wert;
  y: (x: Dez) => Wert;
  /** Eine Lösung, bei quadratischer Regression zwei. */
  x: (y: Dez) => Wert[];
}

export function regression(art: Regression, punkte: Punkt[]): Ergebnis {
  const l = punkte.filter((p) => !p.h || p.h.m > 0n);
  const id = (d: Dez): Dez => d, kehr = (d: Dez): Dez => durch(ganz(1), d);
  if (art === "quadratisch") return quadratisch(l);
  // Alle übrigen Arten sind linear in u(x) und v(y).
  const lnX = art === "logarithmisch" || art === "potenz";
  const lnY = art === "e-exponentiell" || art === "ab-exponentiell" || art === "potenz";
  const u = lnX ? ln : art === "invers" ? kehr : id, uInv = lnX ? exp : art === "invers" ? kehr : id;
  const v = lnY ? ln : id, vInv = lnY ? exp : id;
  const s = summen(l.map((p) => ({ x: u(p.x), y: v(p.y), h: p.h })));
  const sxx = minus(mal(s.n, s.x2), mal(s.x, s.x)), syy = minus(mal(s.n, s.y2), mal(s.y, s.y));
  const sxy = minus(mal(s.n, s.xy), mal(s.x, s.y));
  if (l.length < 2 || sxx.m <= 0n) return mathe();
  const b = durch(sxy, sxx), a = durch(minus(s.y, mal(b, s.x)), s.n);
  return {
    a: als(lnY ? exp(a) : a),
    b: als(art === "ab-exponentiell" ? exp(b) : b),
    ...(syy.m > 0n ? { r: als(durch(sxy, mal(wurzel(sxx), wurzel(syy)))) } : {}),
    y: (x) => als(vInv(plus(a, mal(b, u(x))))),
    x: (y) => [als(uInv(durch(minus(v(y), a), b)))],
  };
}

function quadratisch(l: Punkt[]): Ergebnis {
  const s = summen(l);
  const m = (p: Dez, q: Dez, r: Dez): Dez => minus(p, durch(mal(q, r), s.n));
  const xx = m(s.x2, s.x, s.x), xy = m(s.xy, s.x, s.y), xx2 = m(s.x3, s.x, s.x2);
  const x2x2 = m(s.x4, s.x2, s.x2), x2y = m(s.x2y, s.x2, s.y);
  const nenner = minus(mal(xx, x2x2), mal(xx2, xx2));
  if (l.length < 3 || nenner.m === 0n) return mathe();
  const b = durch(minus(mal(xy, x2x2), mal(x2y, xx2)), nenner);
  const c = durch(minus(mal(x2y, xx), mal(xy, xx2)), nenner);
  const a = durch(minus(minus(s.y, mal(b, s.x)), mal(c, s.x2)), s.n);
  return {
    a: als(a), b: als(b), c: als(c),
    y: (x) => als(plus(a, mal(x, plus(b, mal(c, x))))),
    x: (y) => {
      const d = wurzel(minus(mal(b, b), mal(mal(ganz(4), c), minus(a, y)))), zc = mal(ganz(2), c);
      return [als(durch(plus(neg(b), d), zc)), als(durch(minus(neg(b), d), zc))];
    },
  };
}
