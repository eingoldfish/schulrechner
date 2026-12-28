/**
 * Exakte Werte: Summe aus höchstens zwei Gliedern (n/d)·√r, r quadratfrei.
 * r = 1 ist der rationale Teil. Mehr Glieder kennt das Gerät nicht
 * (gemessen: √2+√3+√5 wird sofort zur Dezimalzahl).
 */
import { type Dez, durch, ganz, isqrt, laenge, mal, NULL, plus, wurzel } from "./dezimal.ts";

export interface Glied { readonly n: bigint; readonly d: bigint; readonly r: bigint }
export type Exakt = readonly Glied[];

export function ggt(a: bigint, b: bigint): bigint {
  if (a < 0n) a = -a;
  if (b < 0n) b = -b;
  while (b) [a, b] = [b, a % b];
  return a;
}
export const bruch = (n: bigint, d: bigint = 1n, r = 1n): Glied => {
  const g = ggt(n, d) * (d < 0n ? -1n : 1n);
  return { n: n / g, d: d / g, r };
};
export const rational = (n: bigint, d = 1n): Exakt => (n === 0n ? [] : [bruch(n, d)]);

function normal(g: Glied[]): Exakt | undefined {
  const m = new Map<bigint, Glied>();
  for (const x of g) {
    const a = m.get(x.r);
    m.set(x.r, a ? bruch(a.n * x.d + x.n * a.d, a.d * x.d, x.r) : x);
  }
  const l = [...m.values()].filter((x) => x.n !== 0n);
  if (l.length > 2 || l.some((x) => laenge(x.n) > 15 || laenge(x.d) > 15)) return undefined;
  // Rationaler Teil zuerst, dann der größere Radikand (gemessen: √2+√3 zeigt √3+√2).
  return l.sort((a, b) => (a.r === 1n ? -1 : b.r === 1n ? 1 : a.r > b.r ? -1 : 1));
}
export const exPlus = (a: Exakt, b: Exakt): Exakt | undefined => normal([...a, ...b]);
export const exNeg = (a: Exakt): Exakt => a.map((x) => ({ ...x, n: -x.n }));
export function exMal(a: Exakt, b: Exakt): Exakt | undefined {
  const l: Glied[] = [];
  for (const x of a) for (const y of b) {
    const g = ggt(x.r, y.r);
    l.push(bruch(x.n * y.n * g, x.d * y.d, (x.r / g) * (y.r / g)));
  }
  return normal(l);
}
export function exDurch(a: Exakt, b: Exakt): Exakt | undefined {
  if (b.length === 0) return undefined;
  if (b.length === 1) {
    const [y] = b;
    return exMal(a, [bruch(y.d, y.n * y.r, y.r)]);
  }
  const k: Exakt = [b[0], { ...b[1], n: -b[1].n }];
  const nenner = exMal(b, k), zaehler = exMal(a, k);
  if (!nenner || !zaehler || nenner.length !== 1 || nenner[0].r !== 1n) return undefined;
  return exDurch(zaehler, nenner);
}
/**
 * Ganzer Teil, Zähler, Nenner und Trennzeichen dürfen als gemischter Bruch
 * zusammen 10 Stellen haben (Anleitung, S. 12). Darüber rechnet das Gerät
 * dezimal weiter (gemessen: 11^6÷13, dann Ans−136273,923).
 */
export function bruchPasst(n: bigint, d: bigint): boolean {
  if (n < 0n) n = -n;
  if (d === 1n) return laenge(n) <= 10;
  const g = n / d;
  return (g > 0n ? laenge(g) + 1 : 0) + laenge(n % d) + 1 + laenge(d) <= 10;
}
export const istRational = (a: Exakt): boolean => a.length === 0 || (a.length === 1 && a[0].r === 1n);
/** Wurzel aus einer rationalen Zahl, wenn der Radikand unter 1000 bleibt. */
export function exWurzel(a: Exakt): Exakt | undefined {
  if (!istRational(a)) return undefined;
  if (a.length === 0) return a;
  const { n, d } = a[0];
  if (n < 0n) return undefined;
  const p = n * d;
  for (let r = 1n; r < 1000n; r++) {
    if (p % r !== 0n || !quadratfrei(r)) continue;
    const q = p / r, w = isqrt(q);
    if (w * w === q) return [bruch(w, d, r)];
  }
  return undefined;
}
function quadratfrei(r: bigint): boolean {
  for (let i = 2n; i * i <= r; i++) if (r % (i * i) === 0n) return false;
  return true;
}
export function exWert(a: Exakt): Dez {
  let s = NULL;
  for (const x of a) {
    const w = x.r === 1n ? ganz(x.n) : mal(ganz(x.n), wurzel(ganz(x.r)));
    s = plus(s, durch(w, ganz(x.d)));
  }
  return s;
}

/** Sinus der 15°-Schritte 0 bis 6. */
const SIN: Exakt[] = [
  [], [bruch(1n, 4n, 6n), bruch(-1n, 4n, 2n)], [bruch(1n, 2n)], [bruch(1n, 2n, 2n)],
  [bruch(1n, 2n, 3n)], [bruch(1n, 4n, 6n), bruch(1n, 4n, 2n)], [bruch(1n)],
];
export function exSin(k: number): Exakt {
  k = ((k % 24) + 24) % 24;
  if (k >= 12) return exNeg(exSin(k - 12));
  return SIN[k > 6 ? 12 - k : k];
}
/** Umkehrung: 15°-Schritt in [-6, 6] zu einem exakten Sinuswert. */
export function exArcsin(a: Exakt): number | undefined {
  for (let k = -6; k <= 6; k++) if (gleich(exSin(k), a)) return k;
  return undefined;
}
export function exArctan(a: Exakt): number | undefined {
  for (let k = -5; k <= 5; k++) {
    const t = exDurch(exSin(k), exSin(k + 6));
    if (t && gleich(t, a)) return k;
  }
  return undefined;
}
export const gleich = (a: Exakt, b: Exakt): boolean =>
  a.length === b.length && a.every((x, i) => x.n === b[i].n && x.d === b[i].d && x.r === b[i].r);
