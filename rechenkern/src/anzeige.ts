/** Wählt die Anzeigeform wie das Gerät: Bruch, Wurzel, π oder Dezimalzahl. */
import { type Dez, alsBig, betrag, dez, durch, ganz, groesse, istGanz, mal, minus, plus, vgl } from "./dezimal.ts";
import { PI_GERAET } from "./funktionen.ts";
import { type Exakt, type Glied, bruch, bruchPasst, ggt, istRational } from "./exakt.ts";
import { type Setup, STANDARD, type Wert, rundeStellen } from "./rechnen.ts";

export type Form = "ganz" | "bruch" | "wurzel" | "pi" | "dezimal" | "grad";
export interface Anzeige { form: Form; text: string }

/**
 * Wie nah eine Dezimalzahl an einem Bruch oder π-Vielfachen liegen muss.
 * Gemessen: 13 Dreien (Abstand 1E-13) werden 1/3, 12 Dreien (1E-12) nicht.
 * Der genaue Wert dazwischen ist offen.
 */
const NAH = dez("5e-13");
/** π-Vielfache werden nur mit diesem Nenner gesucht (inoffizielle Quelle, passt zu allen Messungen). */
const PI_NENNER = 25200n;

const nah = (a: Dez, b: Dez): boolean => vgl(betrag(minus(a, b)), mal(betrag(b), NAH)) <= 0;
const rund = (a: Dez): bigint => alsBig(plus(a, dez(a.m < 0n ? "-0.5" : "0.5")));

export function dezimal(w: Dez, s: Setup = STANDARD): string {
  const f = s.format;
  if (w.m === 0n) return f.art === "Fix" && f.n > 0 ? "0," + "0".repeat(f.n) : "0";
  const g0 = groesse(w);
  const sci = f.art === "Sci" || g0 >= 10 || (f.art === "Norm" && g0 < (f.n === 1 ? -2 : -9));
  let stellen = 10;
  if (f.art === "Sci") stellen = f.n === 0 ? 10 : f.n;
  else if (f.art === "Fix") stellen = sci ? Math.min(10, f.n + 1) : Math.min(10, g0 + 1 + f.n);
  const r = rundeStellen(w, stellen);
  if (!sci && r.m !== 0n && groesse(r) >= 10) return dezimal(r, s);
  const vz = r.m < 0n ? "-" : "";
  let z = betrag(r).m.toString();
  if (sci) {
    const e = groesse(r);
    let n = z.slice(1);
    n = f.art === "Norm" ? n.replace(/0+$/, "") : n.padEnd(stellen - 1, "0").slice(0, stellen - 1);
    return `${vz}${z[0]}${n ? "," + n : ""}×10^${e}`;
  }
  if (r.e >= 0) z += "0".repeat(r.e);
  let vor = z, nach = "";
  if (r.e < 0) {
    z = z.padStart(1 - r.e, "0");
    vor = z.slice(0, z.length + r.e);
    nach = z.slice(z.length + r.e);
  }
  if (f.art === "Fix") nach = nach.padEnd(f.n, "0").slice(0, Math.max(0, Math.min(f.n, 10 - Math.max(1, g0 + 1))));
  else nach = nach.replace(/0+$/, "");
  return `${vz}${vor}${nach ? "," + nach : ""}`;
}

const bruchtext = (n: bigint, d: bigint): string => `${n}/${d}`;

function wurzeltext(x: Exakt): string | undefined {
  for (const g of x) {
    const a = g.n < 0n ? -g.n : g.n;
    if (a >= 100n || g.d >= 100n || g.r >= 1000n) return undefined;
  }
  const nenner = x.reduce((n, g) => (n * g.d) / ggt(n, g.d), 1n);
  const glied = (g: Glied, erstes: boolean): string => {
    const n = (g.n * nenner) / g.d, a = n < 0n ? -n : n;
    const kopf = g.r === 1n ? `${a}` : `${a === 1n ? "" : a}√${g.r}`;
    return (n < 0n ? "-" : erstes ? "" : "+") + kopf;
  };
  const oben = x.map((g, i) => glied(g, i === 0)).join("");
  if (nenner === 1n) return oben;
  return x.length > 1 ? `(${oben})/${nenner}` : `${oben}/${nenner}`;
}
function piForm(w: Dez): string | undefined {
  if (groesse(w) >= 6) return undefined; // Anleitung, S. 51: |x| < 10^6
  const k = durch(mal(w, ganz(PI_NENNER)), PI_GERAET), n = rund(k);
  if (n === 0n || !nah(k, ganz(n))) return undefined;
  const b = bruch(n, PI_NENNER);
  const kopf = b.d === 1n ? (b.n === 1n ? "" : b.n === -1n ? "-" : `${b.n}`) : bruchtext(b.n, b.d);
  return `${kopf}π`;
}
/** Einfachster naher Bruch über die Kettenbruchentwicklung. */
function naherBruch(w: Dez): { n: bigint; d: bigint } | undefined {
  if (w.m === 0n || groesse(w) < -9 || groesse(w) > 9) return undefined;
  const a = betrag(w);
  let [n0, n1, d0, d1] = [0n, 1n, 1n, 0n];
  let r = a;
  for (let i = 0; i < 25; i++) {
    const g = alsBig(r);
    [n0, n1, d0, d1] = [n1, g * n1 + n0, d1, g * d1 + d0];
    if (d1 > 1n && !bruchPasst(n1, d1)) return undefined;
    if (n1 > 0n && nah(durch(ganz(n1), ganz(d1)), a)) return { n: w.m < 0n ? -n1 : n1, d: d1 };
    const f = minus(r, ganz(g));
    if (f.m === 0n) return undefined;
    r = durch(ganz(1), f);
  }
  return undefined;
}

/** Grad, Minuten, Sekunden mit höchstens zwei Nachkommastellen bei den Sekunden. */
export function sexagesimal(w: Dez): string {
  const h = rund(mal(betrag(w), ganz(360000)));
  const sek = h % 6000n, nach = (sek % 100n).toString().padStart(2, "0").replace(/0+$/, "");
  return `${w.m < 0n ? "-" : ""}${h / 360000n}°${(h / 6000n) % 60n}'${sek / 100n}${nach ? "," + nach : ""}"`;
}
/** Taste ENG: Exponent als Vielfaches von 3; schritt verschiebt um je drei Stellen. */
export function eng(w: Dez, schritt = 0): string {
  if (w.m === 0n) return "0×10^0";
  const r = rundeStellen(w, 10), g = groesse(r);
  const e = (g - (((g % 3) + 3) % 3)) - 3 * schritt;
  return `${dezimal({ m: r.m, e: r.e - e }, { ...STANDARD, format: { art: "Norm", n: 2 } })}×10^${e}`;
}

export function zeige(v: Wert, s: Setup = STANDARD): Anzeige {
  const { w, x } = v;
  if (v.grad) return { form: "grad", text: sexagesimal(w) };
  const dez10: Anzeige = { form: "dezimal", text: dezimal(w, s) };
  if (istGanz(w)) return { form: "ganz", text: dezimal(w, s) };
  if (s.ausgabe === "Dezim") return dez10;
  if (x && !istRational(x)) {
    const t = wurzeltext(x);
    return t ? { form: "wurzel", text: t } : dez10;
  }
  // 11^6÷13 ist als Bruch zu lang und erscheint deshalb als 156158413/3600 π.
  const p = piForm(w);
  if (p) return { form: "pi", text: p };
  const b = x ? x[0] : naherBruch(w);
  if (!b) return dez10;
  if (b.d === 1n) return { form: "ganz", text: dezimal(ganz(b.n), s) };
  return bruchPasst(b.n, b.d) ? { form: "bruch", text: bruchtext(b.n, b.d) } : dez10;
}

/**
 * Wert in einer Ergebnisliste der Statistik: immer dezimal und höchstens 12 Zeichen breit.
 * Was nicht passt, wird abgeschnitten, nicht gerundet (Messung Runde 10: -0,605382301|7).
 * Annahme: Bei Werten mit ×10^ wird nichts gekürzt, dazu fehlt eine Messung.
 */
export function zeigeListe(v: Wert, s: Setup = STANDARD): string {
  const t = dezimal(v.w, s);
  return t.includes("×") ? t : t.slice(0, 12);
}
/** Ergebniszeile der Tabellenkalkulation: immer dezimal, nie Bruch oder Wurzel (Messung Runde 10). */
export const zeigeZelle = (v: Wert, s: Setup = STANDARD): string => dezimal(v.w, s);
