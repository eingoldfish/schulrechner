/**
 * Dezimalzahlen m · 10^e auf BigInt-Basis. Keine Math.*-Funktionen, damit das
 * Ergebnis auf jedem Gerät und in jedem Browser gleich ist.
 *
 * Gerätewerte haben 15 Stellen und werden abgeschnitten, nicht gerundet
 * (aus Messungen abgeleitet). Zwischenrechnungen laufen mit HP Stellen.
 */
export class Rechenfehler extends Error {
  readonly art: "Mathem. Fehler" | "Syntaxfehler" | "Argumentfehler";
  /** Textstelle des Fehlers in der Eingabe, damit "Gehe zu" den Cursor dorthin setzen kann. */
  stelle?: number;
  constructor(art: "Mathem. Fehler" | "Syntaxfehler" | "Argumentfehler") {
    super(art);
    this.art = art;
  }
}

export interface Dez { readonly m: bigint; readonly e: number }

export const HP = 40;
export const STELLEN = 15;
export const NULL: Dez = { m: 0n, e: 0 };

const POT: bigint[] = [1n];
export function p10(n: number): bigint {
  while (POT.length <= n) POT.push(POT[POT.length - 1] * 10n);
  return POT[n];
}
export const babs = (m: bigint): bigint => (m < 0n ? -m : m);
export const laenge = (m: bigint): number => babs(m).toString().length;

/** Auf p Stellen abschneiden. */
export function kappe(m: bigint, e: number, p = HP): Dez {
  if (m === 0n) return NULL;
  const l = laenge(m);
  return l > p ? { m: m / p10(l - p), e: e + l - p } : { m, e };
}
/** Auf p Stellen kaufmännisch runden. */
export function runde(a: Dez, p: number): Dez {
  if (a.m === 0n) return NULL;
  const l = laenge(a.m);
  if (l <= p) return a;
  const t = p10(l - p);
  const b = (babs(a.m) * 2n + t) / (2n * t);
  return { m: a.m < 0n ? -b : b, e: a.e + l - p };
}
export const ganz = (n: number | bigint): Dez => ({ m: BigInt(n), e: 0 });
/** Nur für Konstanten im Quelltext, mit Punkt als Dezimalzeichen. */
export function dez(s: string): Dez {
  const [z, ex] = s.toLowerCase().split("e");
  const [g, n = ""] = z.split(".");
  return { m: BigInt(g + n), e: Number(ex ?? 0) - n.length };
}
/** Exponent der ersten Stelle: 123 hat 2, 0,01 hat -2. */
export const groesse = (a: Dez): number => laenge(a.m) - 1 + a.e;
export const neg = (a: Dez): Dez => ({ m: -a.m, e: a.e });
export const betrag = (a: Dez): Dez => (a.m < 0n ? neg(a) : a);

export function plus(a: Dez, b: Dez): Dez {
  if (a.m === 0n) return b;
  if (b.m === 0n) return a;
  const d = groesse(a) - groesse(b);
  if (d > HP + 5) return a;
  if (d < -HP - 5) return b;
  const e = a.e < b.e ? a.e : b.e;
  return kappe(a.m * p10(a.e - e) + b.m * p10(b.e - e), e);
}
export const minus = (a: Dez, b: Dez): Dez => plus(a, neg(b));
export const mal = (a: Dez, b: Dez): Dez => kappe(a.m * b.m, a.e + b.e);
export function durch(a: Dez, b: Dez): Dez {
  if (b.m === 0n) throw new Rechenfehler("Mathem. Fehler");
  if (a.m === 0n) return NULL;
  const s = Math.max(0, HP + 2 + laenge(b.m) - laenge(a.m));
  return kappe((a.m * p10(s)) / b.m, a.e - s - b.e);
}
export const vgl = (a: Dez, b: Dez): number => {
  const d = minus(a, b).m;
  return d === 0n ? 0 : d < 0n ? -1 : 1;
};
export function isqrt(n: bigint): bigint {
  if (n < 2n) return n;
  let x = p10(Math.ceil(laenge(n) / 2));
  for (;;) {
    const y = (x + n / x) / 2n;
    if (y >= x) return x;
    x = y;
  }
}
export function wurzel(a: Dez): Dez {
  if (a.m < 0n) throw new Rechenfehler("Mathem. Fehler");
  if (a.m === 0n) return NULL;
  let s = 2 * HP + 2 - laenge(a.m);
  if (s < 0) s = 0;
  if ((a.e - s) % 2 !== 0) s++;
  return kappe(isqrt(a.m * p10(s)), (a.e - s) / 2);
}
export function istGanz(a: Dez): boolean {
  if (a.e >= 0 || a.m === 0n) return true;
  return laenge(a.m) + a.e > 0 && a.m % p10(-a.e) === 0n;
}
/** Nachkommastellen abschneiden. */
export const alsBig = (a: Dez): bigint =>
  a.m === 0n ? 0n : a.e >= 0 ? a.m * p10(a.e) : groesse(a) < 0 ? 0n : a.m / p10(-a.e);

/** Übergang zum Gerätewert: 15 Stellen abschneiden, Zahlenbereich prüfen. */
export function geraet(a: Dez): Dez {
  // Erst knapp unter HP runden, damit 2,999…9 aus der Reihenrechnung wieder 3 ist.
  const r = runde(a, HP - 6);
  let { m, e } = kappe(r.m, r.e, STELLEN);
  if (m === 0n) return NULL;
  while (m % 10n === 0n) { m /= 10n; e++; }
  const g = laenge(m) - 1 + e;
  if (g > 99) throw new Rechenfehler("Mathem. Fehler");
  return g < -99 ? NULL : { m, e };
}

/**
 * Summe zweier Gerätewerte. Bleibt beim Abziehen weniger als das 10^-12-fache
 * übrig, wird das Ergebnis 0 (gemessen: 1E-12+1-1 = 1E-12, 1E-13+1-1 = 0).
 */
export function geraetPlus(a: Dez, b: Dez): Dez {
  const s = plus(a, b);
  if (s.m === 0n) return NULL;
  if (a.m !== 0n && b.m !== 0n && groesse(s) < Math.max(groesse(a), groesse(b)) - 12) return NULL;
  return geraet(s);
}
