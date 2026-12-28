/** Statistik mit einer Variablen und Wertetabellen. */
import { type Dez, NULL, Rechenfehler, alsBig, durch, ganz, geraet, istGanz, mal, minus, plus, vgl, wurzel } from "./dezimal.ts";
import { type Rechner, type Wert, addiere, ausDez } from "./rechnen.ts";

export interface EinVariable {
  mittel: Wert; summe: Wert; quadratsumme: Wert; varianz: Wert; sigma: Wert;
  /** Stichprobenwerte, erst ab n = 2. */
  s2?: Wert; s?: Wert;
  n: Wert; min: Wert; q1: Wert; median: Wert; q3: Wert; max: Wert;
}

export function einVariable(werte: Dez[], haeufigkeit?: Dez[]): EinVariable {
  const l = werte.map((x, i) => ({ x, h: haeufigkeit?.[i] ?? ganz(1) })).filter((p) => p.h.m > 0n);
  if (l.length === 0) throw new Rechenfehler("Mathem. Fehler");
  let n = NULL, s = NULL, q = NULL;
  for (const { x, h } of l) {
    n = plus(n, h);
    s = plus(s, mal(h, x));
    q = plus(q, mal(h, mal(x, x)));
  }
  const m = durch(s, n);
  let abw = NULL;
  for (const { x, h } of l) abw = plus(abw, mal(h, mal(minus(x, m), minus(x, m))));
  const w = (d: Dez): Wert => ({ w: geraet(d) });
  const var0 = durch(abw, n), n1 = minus(n, ganz(1));

  l.sort((a, b) => vgl(a.x, b.x));
  if (!istGanz(n)) throw new Rechenfehler("Mathem. Fehler");
  const anzahl = alsBig(n);
  const stelle = (i: bigint): Dez => {
    let k = 0n;
    for (const { x, h } of l) { k += alsBig(h); if (i < k) return x; }
    return l[l.length - 1].x;
  };
  /** Median des Abschnitts [von, von + laenge). */
  const mitte = (von: bigint, laenge: bigint): Dez =>
    durch(plus(stelle(von + (laenge - 1n) / 2n), stelle(von + laenge / 2n)), ganz(2));
  // Bei ungerader Anzahl zählt der Median nicht zu den Hälften (gemessen).
  const haelfte = anzahl / 2n;
  const q1 = haelfte === 0n ? l[0].x : mitte(0n, haelfte);
  const q3 = haelfte === 0n ? l[0].x : mitte(anzahl - haelfte, haelfte);
  return {
    mittel: w(m), summe: w(s), quadratsumme: w(q), varianz: w(var0), sigma: w(wurzel(var0)),
    ...(n1.m > 0n ? { s2: w(durch(abw, n1)), s: w(wurzel(durch(abw, n1))) } : {}),
    n: w(n), min: w(l[0].x), q1: w(q1), median: w(mitte(0n, anzahl)), q3: w(q3), max: w(l[l.length - 1].x),
  };
}

export interface Zeile { x: Wert; f: Wert | "FEHLER"; g?: Wert | "FEHLER" }

/** Wertetabelle: bis 45 Zeilen, mit g(x) bis 30 (Anleitung, S. 33 und 34). */
export function wertetabelle(r: Rechner, f: string, start: Dez, ende: Dez, schritt: Dez, g?: string): Zeile[] {
  const auf = vgl(ende, start) >= 0;
  if (schritt.m === 0n || (schritt.m > 0n) !== auf) throw new Rechenfehler("Argumentfehler");
  const anzahl = alsBig(durch(minus(ende, start), schritt)) + 1n;
  if (anzahl > (g ? 30n : 45n)) throw new Rechenfehler("Argumentfehler");
  const ff = r.funktion(f), gg = g === undefined ? undefined : r.funktion(g);
  const sicher = (h: (x: Wert) => Wert, x: Wert): Wert | "FEHLER" => {
    try { return h(x); } catch (e) {
      if (e instanceof Rechenfehler) return "FEHLER";
      throw e;
    }
  };
  const l: Zeile[] = [];
  let x = ausDez(start);
  const h = ausDez(schritt);
  for (let i = 0n; i < anzahl; i++) {
    l.push({ x, f: sicher(ff, x), ...(gg ? { g: sicher(gg, x) } : {}) });
    x = addiere(x, h);
  }
  return l;
}

/** Primfaktorzerlegung (Taste FACT) mit den Grenzen aus der Anleitung, S. 14. */
export function primfaktoren(w: Wert): string {
  if (!istGanz(w.w) || w.w.m <= 0n) throw new Rechenfehler("Mathem. Fehler");
  let n = alsBig(w.w);
  if (n >= 10n ** 10n) throw new Rechenfehler("Mathem. Fehler");
  const teile: string[] = [];
  for (let p = 2n; p < 1000n && n > 1n; p += p === 2n ? 1n : 2n) {
    let k = 0;
    while (n % p === 0n) { n /= p; k++; }
    if (k > 0) teile.push(k > 1 ? `${p}^${k}` : `${p}`);
  }
  // Ein Rest unter 1009² ist prim; sonst zeigt das Gerät ihn in Klammern.
  if (n > 1n) teile.push(n < 1018081n ? `${n}` : `(${n})`);
  return teile.length ? teile.join("×") : "1";
}
