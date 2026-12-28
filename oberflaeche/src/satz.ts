/**
 * Setzt Ausdrücke in Punkten des 192 × 63-Rasters. Das Ergebnis ist eine Liste von
 * Zeichenbefehlen, die beide Oberflächen nutzen: das Original malt Pixel, die moderne
 * Variante kann dieselben Kästen hochauflösend zeichnen.
 */
import { type Vorlagenknoten, type Zeile, istVorlage } from "./ausdruck.ts";

export type Schriftart = "gross" | "klein" | "exponent" | "tief" | "schmal";
export type Befehl =
  | { t: "z"; x: number; y: number; c: string; s: Schriftart }
  | { t: "f"; x: number; y: number; b: number; h: number }
  | { t: "feld"; x: number; y: number; b: number; h: number }
  | { t: "wurzel"; x: number; y: number; h: number; b: number; s: Schriftart }
  /** Gezeichnetes Bild: Menüsymbole „modus1“ bis „modus7“, „schere“ und „kopie“. */
  | { t: "bild"; x: number; y: number; n: string }
  | { t: "cursor"; x: number; y: number; h: number }
  /** Unsichtbar: Stelle, an die sich der Cursor per Berührung setzen lässt. Kommt nur in der Gerätelogik vor. */
  | { t: "stelle"; x: number; y: number; h: number; zeile: Zeile; i: number }
  /** Fläche löschen, bevor etwas darüber gezeichnet wird. */
  | { t: "leer"; x: number; y: number; b: number; h: number }
  | { t: "umkehr"; x: number; y: number; b: number; h: number };
export interface Kasten { b: number; auf: number; ab: number; l: Befehl[] }
export interface Cursor { zeile: Zeile; i: number }

const MASS = {
  gross: { raster: 11, hoehe: 12, achse: 6, vor: 1 },
  klein: { raster: 6, hoehe: 9, achse: 4, vor: 0 },
  tief: { raster: 6, hoehe: 9, achse: 4, vor: 0 },
  schmal: { raster: 4, hoehe: 9, achse: 4, vor: 0 },
  exponent: { raster: 9, hoehe: 7, achse: 3, vor: 1 },
} as const;
const versetzt = (k: Kasten, dx: number, dy: number): Befehl[] => k.l.map((b) => ({ ...b, x: b.x + dx, y: b.y + dy }));

/** Zeichenfolge eines Tastennamens; Marken wie sin⁻¹( bestehen aus mehreren Rasterzellen. */
const MARKEN = ["⁻¹", "x\u0304", "y\u0304", "x\u0302", "y\u0302"];
export function zellen(c: string): string[] {
  const l: string[] = [];
  for (let i = 0; i < c.length;) {
    const m = MARKEN.find((q) => c.startsWith(q, i));
    const z = m ?? String.fromCodePoint(c.codePointAt(i)!);
    l.push(z);
    i += z.length;
  }
  return l;
}
export function text(t: string, s: Schriftart = "gross"): Kasten {
  const m = MASS[s];
  const z = zellen(t);
  return { b: z.length * m.raster, auf: m.hoehe, ab: 0, l: z.map((c, i) => ({ t: "z", x: i * m.raster + m.vor, y: -m.hoehe, c, s })) };
}

/** Teilt Namen wie mp, λCp, RK-90 oder calth in normale (false) und tiefgestellte (true) Stücke. */
export function stuecke(n: string): [string, boolean][] {
  if (n.includes("▶")) return n.split(/((?<=cal)IT|(?<=cal)th|(?<=mmH)2)/).filter(Boolean).map((t) => [t, /^(IT|th|2)$/.test(t)]);
  // Größen der Statistik: nur die Ziffer in Q1, Q3 und x̂1, x̂2 steht tief.
  if (/^(min|max)\(|^Med$|^[Σσs]|^[xy]./.test(n.normalize("NFD"))) return n.split(/(\d$)/).filter(Boolean).map((t) => [t, /^\d$/.test(t)]);
  const [a, ...rest] = [...n];
  return n === "atm" || !rest.length ? [[n, false]] : [[a, false], [rest.join(""), true]];
}
/** Name einer Konstanten oder Umrechnung; sehr lange Namen in schmaler Schrift. */
export function marke(n: string, s: "gross" | "klein"): Kasten {
  const l: Befehl[] = [];
  let x = 0;
  const schmal = s === "klein" && [...n].length > 16;
  for (const [t, tief] of stuecke(n)) {
    const k = text(t, schmal ? "schmal" : tief ? (s === "gross" ? "klein" : "tief") : s);
    l.push(...versetzt(k, x, tief && s === "gross" ? 3 : 0));
    x += k.b;
  }
  return { b: x, auf: MASS[s].hoehe, ab: s === "gross" ? 3 : 0, l };
}

export function setze(z: Zeile, s: "gross" | "klein" = "gross", cur?: Cursor, leer = true): Kasten {
  const m = MASS[s];
  let x = 0, auf: number = m.hoehe, ab = 0;
  const l: Befehl[] = [];
  const dazu = (k: Kasten, dy = 0): void => {
    l.push(...versetzt(k, x, dy));
    auf = Math.max(auf, k.auf - dy);
    ab = Math.max(ab, k.ab + dy);
    x += k.b;
  };
  const cursor = (i: number): void => {
    if (cur) l.push({ t: "stelle", x, y: -m.hoehe, h: m.hoehe, zeile: z, i });
    if (cur && cur.zeile === z && cur.i === i) l.push({ t: "cursor", x, y: -m.hoehe, h: m.hoehe });
  };
  if (z.length === 0 && leer) {
    const b = s === "gross" ? 9 : 5;
    l.push({ t: "feld", x: s === "gross" ? 1 : 0, y: -m.hoehe + 1, b, h: m.hoehe - 1 });
    cursor(0);
    return { b: m.raster, auf, ab, l };
  }
  z.forEach((k, i) => {
    cursor(i);
    if (istVorlage(k)) dazu(vorlage(k, s, cur, auf));
    else if (k.c.startsWith("«")) dazu(marke(k.c.slice(1, -1), s));
    else if (k.c.startsWith("§")) dazu(marke(k.c.slice(1), s));
    else if (k.c === "‹r›" || k.c === "‹g›") { const w = text(k.c[1], "klein"); l.push(...versetzt(w, x + 1, s === "gross" ? -4 : -3)); x += w.b + 1; }
    else if (k.c === "\u202f") x += s === "gross" ? 6 : 3;
    else if (k.c.startsWith("‹")) dazu(text(k.c.slice(1, -1), s));
    else if (k.c === "×₁₀" && s === "klein") { l.push({ t: "z", x, y: -9, c: "×₁₀", s: "tief" }); x += 11; }
    else if (k.c.startsWith("^") && s === "klein" && k.c.length === 2 && k.c !== "^(") {
      if (k.c === "^-") x -= 4; // Das Minus steht über der kleinen 10 (Foto 26944).
      l.push({ t: "z", x, y: -12, c: k.c.slice(1), s: "tief" }); x += 6;
    }
    else if (k.c === "×₁₀") { l.push({ t: "z", x: x + 1, y: -12, c: "×₁₀", s: "gross" }); x += 18; }
    else if (k.c.startsWith("^") && k.c !== "^(") {
      l.push({ t: "z", x, y: -12, c: k.c.slice(1), s: "exponent" });
      x += k.c === "^-" ? 7 : 9;
    } else if (k.c === "²" || k.c === "³") dazu(hoch([{ c: k.c === "²" ? "2" : "3" }], s, undefined, auf));
    else dazu(text(k.c, s));
  });
  cursor(z.length);
  return { b: x, auf, ab, l };
}
function hoch(f: Zeile, s: "gross" | "klein", cur: Cursor | undefined, auf: number): Kasten {
  const k = setze(f, "klein", cur);
  const m = MASS[s];
  // Die Hochzahl überdeckt die obere Hälfte und ragt drei Punkte über die Ziffern hinaus.
  const dy = -(m.hoehe - 6) - k.ab - (auf > m.hoehe + 3 ? auf - m.hoehe : 0);
  return { b: k.b, auf: k.auf - dy, ab: 0, l: versetzt(k, 0, dy) };
}
function vorlage(k: Vorlagenknoten, s: "gross" | "klein", cur: Cursor | undefined, auf: number): Kasten {
  const m = MASS[s];
  const f = (i: number, art: "gross" | "klein" = s): Kasten => setze(k.f[i], art, cur);
  const l: Befehl[] = [];
  switch (k.v) {
    case "hoch": return hoch(k.f[0], s, cur, auf);
    case "gemischt": case "bruch": {
      const g = k.v === "gemischt";
      const vor = g ? f(0) : undefined;
      const a = f(g ? 1 : 0), b = f(g ? 2 : 1);
      const x0 = vor ? vor.b + 1 : 0, w = Math.max(a.b, b.b) + 3;
      const achse = -m.achse;
      const da = achse - 2 - a.ab, db = achse + 2 + b.auf;
      if (vor) l.push(...vor.l);
      l.push(...versetzt(a, x0 + 1 + ((w - a.b) >> 1), da), ...versetzt(b, x0 + 1 + ((w - b.b) >> 1), db));
      l.push({ t: "f", x: x0, y: achse, b: w + 1, h: 1 });
      return { b: x0 + w + 2, auf: Math.max(a.auf - da, vor?.auf ?? 0), ab: Math.max(b.ab + db, vor?.ab ?? 0), l };
    }
    case "wurzel": case "kubik": case "nwurzel": {
      const i = k.v === "nwurzel" ? f(1) : f(0);
      const n = k.v === "nwurzel" ? f(0, "klein") : k.v === "kubik" ? text("3", "klein") : undefined;
      const x0 = n ? Math.max(0, n.b - (k.v === "nwurzel" ? 1 : 3)) : 0, kopf = s === "gross" ? 7 : 6;
      const h = i.auf + i.ab + 2;
      l.push({ t: "wurzel", x: x0, y: -i.auf - 2, h, b: kopf + i.b, s });
      l.push(...versetzt(i, x0 + kopf, 0));
      let oben = i.auf + 2;
      if (n) { const dy = i.ab - 7; l.push(...versetzt(n, 0, dy)); oben = Math.max(oben, n.auf - dy); }
      return { b: x0 + kopf + i.b + 1, auf: oben, ab: i.ab, l };
    }
    case "log": {
      const t = text("log", s), b = f(0, "klein"), a = f(1), kl = text("(", s), zu = text(")", s);
      const db = 5 + (b.auf - 9);
      let x = t.b;
      l.push(...t.l, ...versetzt(b, x, db)); x += b.b;
      l.push(...versetzt(kl, x, 0)); x += kl.b;
      l.push(...versetzt(a, x, 0)); x += a.b;
      l.push(...versetzt(zu, x, 0)); x += zu.b;
      return { b: x, auf: Math.max(m.hoehe, a.auf), ab: Math.max(db + b.ab, a.ab), l };
    }
    case "summe": case "produkt": {
      const z = text(k.v === "summe" ? "Σ" : "Π", s), a = f(0), u = f(1, "klein"), o = f(2, "klein");
      const xx = text("𝑥=", "klein");
      const w = Math.max(z.b, xx.b + u.b, o.b), kl = text("(", s), zu = text(")", s);
      const du = 3 + u.auf, dob = -m.hoehe - 3 - o.ab;
      l.push(...versetzt(z, (w - z.b) >> 1, 0), ...versetzt(xx, 0, du), ...versetzt(u, xx.b, du), ...versetzt(o, (w - o.b) >> 1, dob));
      let x = w + 1;
      l.push(...versetzt(kl, x, 0)); x += kl.b;
      l.push(...versetzt(a, x, 0)); x += a.b;
      l.push(...versetzt(zu, x, 0)); x += zu.b;
      return { b: x, auf: Math.max(o.auf - dob, a.auf), ab: Math.max(du + u.ab, a.ab), l };
    }
    case "abs": {
      const a = f(0), h = a.auf + a.ab + 2;
      l.push({ t: "f", x: 2, y: -a.auf - 1, b: 1, h }, ...versetzt(a, 5, 0), { t: "f", x: a.b + 7, y: -a.auf - 1, b: 1, h });
      return { b: a.b + 10, auf: a.auf + 1, ab: a.ab + 1, l };
    }
    default: {
      const a = f(0);
      l.push(...a.l, { t: "f", x: 1, y: -a.auf - 2, b: Math.max(1, a.b - 1), h: 1 });
      return { b: a.b, auf: a.auf + 2, ab: a.ab, l };
    }
  }
}
