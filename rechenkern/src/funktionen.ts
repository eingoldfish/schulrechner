/** Elementare Funktionen mit HP Stellen, danach Abschneiden auf den Gerätewert. */
import {
  type Dez, HP, NULL, Rechenfehler, alsBig, betrag, dez, durch, ganz, geraet, groesse,
  istGanz, mal, minus, neg, plus, runde, vgl, wurzel,
} from "./dezimal.ts";

export const PI = dez("3.14159265358979323846264338327950288419716939937510");
export const LN10 = dez("2.30258509299404568401799145468436420760110148862877");
/** Interne Gerätewerte laut Casio-Anleitung, S. 17. */
export const PI_GERAET = dez("3.14159265358980");
export const E_GERAET = dez("2.71828182845904");
const LN10_GERAET = dez("2.30258509299405");
const EINS = ganz(1), ZWEI = ganz(2);
const halb = (a: Dez): Dez => mal(a, dez("0.5"));
const klein = (t: Dez, s: Dez): boolean => t.m === 0n || (s.m !== 0n && groesse(t) < groesse(s) - HP);

export function exp(x: Dez): Dez {
  if (x.m === 0n) return EINS;
  if (groesse(x) > 5) {
    if (x.m < 0n) return NULL;
    throw new Rechenfehler("Mathem. Fehler");
  }
  const k = alsBig(runde0(durch(x, LN10)));
  let r = minus(x, mal(ganz(k), LN10));
  r = mal(r, dez("0.00390625")); // 2^-8
  let t = EINS, s = EINS;
  for (let i = 1; i < 80; i++) {
    t = durch(mal(t, r), ganz(i));
    if (klein(t, s)) break;
    s = plus(s, t);
  }
  for (let i = 0; i < 8; i++) s = mal(s, s);
  return { m: s.m, e: s.e + Number(k) };
}
function runde0(a: Dez): Dez {
  return ganz(alsBig(plus(a, a.m < 0n ? dez("-0.5") : dez("0.5"))));
}

function atanhReihe(z: Dez): Dez {
  const q = mal(z, z);
  let p = z, s = z;
  for (let i = 3; i < 400; i += 2) {
    p = mal(p, q);
    const t = durch(p, ganz(i));
    if (klein(t, s)) break;
    s = plus(s, t);
  }
  return s;
}
const LN2 = mal(ZWEI, atanhReihe(durch(EINS, ganz(3))));

export function ln(x: Dez): Dez {
  if (x.m <= 0n) throw new Rechenfehler("Mathem. Fehler");
  const k = groesse(x);
  let y: Dez = { m: x.m, e: x.e - k };
  let n = 0;
  while (vgl(y, dez("1.42")) > 0) { y = halb(y); n++; }
  const s = mal(ZWEI, atanhReihe(durch(minus(y, EINS), plus(y, EINS))));
  return plus(plus(s, mal(ganz(n), LN2)), mal(ganz(k), LN10));
}
export const log10 = (x: Dez): Dez => durch(ln(x), LN10);

/**
 * ln des Geräts. Vermutung, passt zu ln(2) (einziger Messwert mit versteckten
 * Stellen): log10 mit 15 Stellen mal ln(10) mit 15 Stellen.
 */
export const lnGeraet = (x: Dez): Dez => geraet(mal(geraet(log10(x)), LN10_GERAET));

export function sin(x: Dez): Dez {
  const q = neg(mal(x, x));
  let t = x, s = x;
  for (let i = 2; i < 200; i += 2) {
    t = durch(mal(t, q), ganz(i * (i + 1)));
    if (klein(t, s)) break;
    s = plus(s, t);
  }
  return s;
}
export function cos(x: Dez): Dez {
  const q = neg(mal(x, x));
  let t = EINS, s = EINS;
  for (let i = 1; i < 200; i += 2) {
    t = durch(mal(t, q), ganz(i * (i + 1)));
    if (klein(t, EINS)) break;
    s = plus(s, t);
  }
  return s;
}
export function atan(x: Dez): Dez {
  if (x.m === 0n) return NULL;
  if (x.m < 0n) return neg(atan(neg(x)));
  if (vgl(x, EINS) > 0) return minus(halb(PI), atan(durch(EINS, x)));
  let y = x;
  for (let i = 0; i < 2; i++) y = durch(y, plus(EINS, wurzel(plus(EINS, mal(y, y)))));
  const q = neg(mal(y, y));
  let p = y, s = y;
  for (let i = 3; i < 400; i += 2) {
    p = mal(p, q);
    const t = durch(p, ganz(i));
    if (klein(t, s)) break;
    s = plus(s, t);
  }
  return mal(s, ganz(4));
}
export function asin(x: Dez): Dez {
  const r = minus(EINS, mal(x, x));
  if (r.m < 0n) throw new Rechenfehler("Mathem. Fehler");
  if (r.m === 0n) return x.m < 0n ? neg(halb(PI)) : halb(PI);
  return atan(durch(x, wurzel(r)));
}
export function acos(x: Dez): Dez {
  // Halbwinkelformel, bleibt auch nahe 1 genau.
  const o = minus(EINS, x), u = plus(EINS, x);
  if (o.m < 0n || u.m < 0n) throw new Rechenfehler("Mathem. Fehler");
  if (u.m === 0n) return PI;
  return mal(ZWEI, atan(wurzel(durch(o, u))));
}

export type Winkel = "D" | "R" | "G";
/** Vollkreis in der jeweiligen Einheit, gerechnet mit dem π des Geräts. */
const VOLL: Record<Winkel, Dez> = { D: ganz(360), R: mal(ZWEI, PI_GERAET), G: ganz(400) };
const GRENZE: Record<Winkel, Dez> = { D: dez("9e9"), R: dez("157079632.7"), G: dez("1e10") };

/** Winkel in 24tel des Vollkreises (15°-Schritte), falls er genau darauf liegt. */
export function schritt15(x: Dez, w: Winkel): number | undefined {
  const k = durch(mal(x, ganz(24)), VOLL[w]);
  const n = runde0(k);
  if (w === "R" ? n.m === 0n ? x.m !== 0n : vgl(betrag(minus(k, n)), mal(betrag(n), dez("5e-14"))) > 0 : k.m !== 0n && !istGanz(runde(k, 30)))
    return undefined;
  return Number(((alsBig(n) % 24n) + 24n) % 24n);
}
export function trig(f: "sin" | "cos" | "tan", x: Dez, w: Winkel): Dez {
  if (vgl(betrag(x), GRENZE[w]) >= 0) throw new Rechenfehler("Mathem. Fehler");
  const voll = VOLL[w], viertel = mal(voll, dez("0.25"));
  let r = betrag(x);
  r = minus(r, mal(voll, ganz(alsBig(durch(r, voll)))));
  const q = Number(alsBig(durch(r, viertel)));
  r = minus(r, mal(viertel, ganz(q)));
  // q: Quadrant, r: Rest in [0, Viertelkreis)
  const inR = (y: Dez): Dez => (w === "R" ? y : durch(mal(mal(y, ZWEI), PI_GERAET), voll));
  const spitz = q % 2 === 0 ? r : minus(viertel, r);
  let s = (): Dez => sin(inR(spitz));
  let c = (): Dez => cos(inR(spitz));
  const sPlus = q < 2, cPlus = q === 0 || q === 3, xNeg = x.m < 0n;
  const vz = (a: Dez, p: boolean): Dez => (p ? a : neg(a));
  if (f === "sin") return geraet(vz(s(), sPlus !== xNeg));
  if (f === "cos") return geraet(vz(c(), cPlus));
  const cc = c();
  if (cc.m === 0n) throw new Rechenfehler("Mathem. Fehler");
  return geraet(vz(durch(s(), cc), (sPlus === cPlus) !== xNeg));
}
export function arcus(f: "asin" | "acos" | "atan", x: Dez, w: Winkel): Dez {
  const r = f === "asin" ? asin(x) : f === "acos" ? acos(x) : atan(x);
  return geraet(w === "R" ? r : durch(mal(r, VOLL[w]), mal(ZWEI, PI_GERAET)));
}
export function hyp(f: string, x: Dez): Dez {
  switch (f) {
    case "sinh": return geraet(halb(minus(exp(x), exp(neg(x)))));
    case "cosh": return geraet(halb(plus(exp(x), exp(neg(x)))));
    case "tanh": {
      if (groesse(x) >= 2) return ganz(x.m < 0n ? -1 : 1);
      const a = exp(x), b = exp(neg(x));
      return geraet(durch(minus(a, b), plus(a, b)));
    }
    case "arsinh": {
      const a = betrag(x), r = ln(plus(a, wurzel(plus(mal(a, a), EINS))));
      return geraet(x.m < 0n ? neg(r) : r);
    }
    case "arcosh":
      if (vgl(x, EINS) < 0) throw new Rechenfehler("Mathem. Fehler");
      return geraet(ln(plus(x, wurzel(minus(mal(x, x), EINS)))));
    default: // artanh
      if (vgl(betrag(x), EINS) >= 0) throw new Rechenfehler("Mathem. Fehler");
      return geraet(halb(ln(durch(plus(EINS, x), minus(EINS, x)))));
  }
}

/** Ganzzahlige Potenz mit HP Stellen. */
export function potGanz(a: Dez, n: bigint): Dez {
  if (n < 0n) return durch(EINS, potGanz(a, -n));
  let r = EINS, b = a;
  while (n > 0n) {
    if (n & 1n) r = mal(r, b);
    n >>= 1n;
    if (n > 0n) b = mal(b, b);
    if (groesse(r) > 5000 || groesse(b) > 1e7) throw new Rechenfehler("Mathem. Fehler");
    if (groesse(r) < -5000 || groesse(b) < -1e7) return NULL;
  }
  return r;
}
export function fakultaet(n: bigint): bigint {
  let r = 1n;
  for (let i = 2n; i <= n; i++) r *= i;
  return r;
}
