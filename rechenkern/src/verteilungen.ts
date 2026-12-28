/**
 * Verteilungen mit den Näherungen des Geräts. Aus Messwerten abgeleitet und mit
 * vorab festgehaltenen Vorhersagen bestätigt. Ausnahme: Die inverse
 * Normalverteilung rechnet hier exakt, das Verfahren des Geräts ist unbekannt.
 */
import {
  type Dez, NULL, Rechenfehler, betrag, dez, durch, ganz, geraet, groesse, mal, minus, neg, plus, vgl, wurzel,
} from "./dezimal.ts";
import { PI, exp, fakultaet, ln } from "./funktionen.ts";
import type { Wert } from "./rechnen.ts";

const EINS = ganz(1), HALB = dez("0.5");
/** Abbruchgrenze der Kettenbrüche und Reihen des Geräts. */
const ABBRUCH = dez("3e-7");
const LN_WURZEL_2PI = mal(ln(mal(ganz(2), PI)), HALB);

/** ln Γ(z): exakt bis z = 51, darüber Stirling mit nur einem Korrekturglied. */
function lnGamma(z: number): Dez {
  if (z <= 51) return ln(ganz(fakultaet(BigInt(z - 1))));
  const x = ganz(z);
  return plus(plus(minus(mal(minus(x, HALB), ln(x)), x), LN_WURZEL_2PI), durch(EINS, ganz(12 * z)));
}
const pruefe = (ok: boolean): void => { if (!ok) throw new Rechenfehler("Argumentfehler"); };
const mitte = (p: Dez): boolean => p.m >= 0n && vgl(p, EINS) <= 0;
const als = (d: Dez): Wert => ({ w: geraet(d) });

export function binomialDichte(k: number, n: number, p: Dez): Wert {
  pruefe(Number.isInteger(k) && Number.isInteger(n) && k >= 0 && k <= n && mitte(p));
  const q = minus(EINS, p);
  if (p.m === 0n || q.m === 0n) return als(ganz((p.m === 0n ? k === 0 : k === n) ? 1 : 0));
  let s = minus(minus(minus(lnGamma(n + 2), lnGamma(k + 1)), lnGamma(n - k + 1)), ln(ganz(n + 1)));
  s = plus(s, plus(mal(ganz(k), ln(p)), mal(ganz(n - k), ln(q))));
  return als(exp(s));
}

function kettenbruchBeta(a: number, b: number, x: Dez): Dez {
  let c = EINS;
  let d = durch(EINS, minus(EINS, durch(mal(ganz(a + b), x), ganz(a + 1))));
  let h = d;
  for (let m = 1; m < 5000; m++) {
    let z = durch(mal(ganz(m * (b - m)), x), ganz((a - 1 + 2 * m) * (a + 2 * m)));
    d = durch(EINS, plus(EINS, mal(z, d)));
    c = plus(EINS, durch(z, c));
    h = mal(h, mal(d, c));
    z = neg(durch(mal(ganz((a + m) * (a + b + m)), x), ganz((a + 2 * m) * (a + 1 + 2 * m))));
    d = durch(EINS, plus(EINS, mal(z, d)));
    c = plus(EINS, durch(z, c));
    const f = mal(d, c);
    h = mal(h, f);
    if (vgl(betrag(minus(f, EINS)), ABBRUCH) < 0) return h;
  }
  throw new Rechenfehler("Mathem. Fehler");
}
export function binomialKumuliert(k: number, n: number, p: Dez): Wert {
  pruefe(Number.isInteger(k) && Number.isInteger(n) && k >= 0 && k <= n && mitte(p));
  const q = minus(EINS, p);
  if (k === n || p.m === 0n) return als(EINS);
  if (q.m === 0n) return als(NULL);
  const a = k + 1, b = n - k;
  const vor = exp(plus(
    minus(minus(lnGamma(a + b), lnGamma(a)), lnGamma(b)),
    plus(mal(ganz(a), ln(p)), mal(ganz(b), ln(q))),
  ));
  if (vgl(p, durch(ganz(a + 1), ganz(a + b + 2))) < 0)
    return als(minus(EINS, durch(mal(vor, kettenbruchBeta(a, b, p)), ganz(a))));
  return als(durch(mal(vor, kettenbruchBeta(b, a, q)), ganz(b)));
}

export function poissonDichte(k: number, mu: Dez): Wert {
  pruefe(Number.isInteger(k) && k >= 0 && mu.m >= 0n);
  if (mu.m === 0n) return als(ganz(k === 0 ? 1 : 0));
  return als(exp(minus(minus(mal(ganz(k), ln(mu)), mu), lnGamma(k + 1))));
}
export function poissonKumuliert(k: number, mu: Dez): Wert {
  pruefe(Number.isInteger(k) && k >= 0 && mu.m >= 0n);
  if (mu.m === 0n) return als(EINS);
  const a = k + 1;
  const vor = exp(minus(minus(mal(ganz(a), ln(mu)), mu), lnGamma(a)));
  if (vgl(mu, ganz(a + 1)) < 0) {
    let t = durch(EINS, ganz(a)), s = t;
    for (let i = a + 1; i < a + 20000; i++) {
      t = durch(mal(t, mu), ganz(i));
      s = plus(s, t);
      if (vgl(t, mal(s, ABBRUCH)) < 0) break;
    }
    return als(minus(EINS, mal(s, vor)));
  }
  let b = minus(plus(mu, EINS), ganz(a));
  let c = dez("1e30"), d = durch(EINS, b), h = d;
  for (let i = 1; i < 20000; i++) {
    const z = ganz(-i * (i - a));
    b = plus(b, ganz(2));
    // Bei ganzzahligem a endet der Kettenbruch nach a Schritten.
    if (z.m === 0n) break;
    d = durch(EINS, plus(mal(z, d), b));
    c = plus(b, durch(z, c));
    const f = mal(d, c);
    h = mal(h, f);
    if (vgl(betrag(minus(f, EINS)), ABBRUCH) < 0) break;
  }
  return als(mal(vor, h));
}

const dichte0 = (z: Dez): Dez => durch(exp(neg(mal(mal(z, z), HALB))), wurzel(mal(ganz(2), PI)));
/** Fläche rechts von z ≥ 0. */
function rechts(z: Dez): Dez {
  if (groesse(z) >= 2) return NULL;
  if (vgl(z, ganz(9)) > 0) {
    let f = z;
    for (let i = 80; i > 0; i--) f = plus(z, durch(ganz(i), f));
    return durch(dichte0(z), f);
  }
  const q = mal(z, z);
  let t = z, s = z;
  for (let i = 3; i < 1200; i += 2) {
    t = durch(mal(t, q), ganz(i));
    if (t.m === 0n || groesse(t) < groesse(s) - 40) break;
    s = plus(s, t);
  }
  return minus(HALB, mal(s, dichte0(z)));
}
export function normalDichte(x: Dez, sigma: Dez, mu: Dez): Wert {
  pruefe(sigma.m > 0n);
  return als(durch(dichte0(durch(minus(x, mu), sigma)), sigma));
}
export function normalKumuliert(unten: Dez, oben: Dez, sigma: Dez, mu: Dez): Wert {
  pruefe(sigma.m > 0n);
  const a = durch(minus(unten, mu), sigma), b = durch(minus(oben, mu), sigma);
  if (a.m >= 0n && b.m >= 0n) return als(minus(rechts(a), rechts(b)));
  if (a.m <= 0n && b.m <= 0n) return als(minus(rechts(neg(b)), rechts(neg(a))));
  const s = minus(minus(EINS, rechts(betrag(a))), rechts(betrag(b)));
  return als(a.m < 0n ? s : neg(s));
}
export function normalInvers(flaeche: Dez, sigma: Dez, mu: Dez): Wert {
  pruefe(sigma.m > 0n && flaeche.m > 0n && vgl(flaeche, EINS) < 0);
  const links = vgl(flaeche, HALB) < 0;
  const q = links ? flaeche : minus(EINS, flaeche);
  let z = NULL;
  if (vgl(q, HALB) !== 0) {
    // Newton auf ln Q(z), Startwert aus der Näherung für die Flanke.
    const lq = ln(q);
    z = wurzel(mal(ganz(-2), ln(mal(ganz(2), q))));
    for (let i = 0; i < 60; i++) {
      const r = rechts(z);
      const s = durch(mal(minus(ln(r), lq), r), dichte0(z));
      z = plus(z, s);
      if (z.m < 0n) z = NULL;
      if (s.m === 0n || groesse(s) < -22) break;
    }
  }
  return als(plus(mu, mal(sigma, links ? neg(z) : z)));
}
