/**
 * Liest eine Eingabezeile und rechnet sie aus.
 *
 * Schreibweise: Komma oder Punkt als Dezimalzeichen, ";" trennt Argumente,
 * √2, √(…), ³√(…) für die Kubikwurzel, wurzel(n;x), x^2 oder x^(…), ², ³, ⁻¹,
 * !, %, bruch(a;b), log(b;x), nCr, nPr, ÷R, Σ(f;a;b), Π(f;a;b), 0,[3] für Perioden,
 * ×10^ als normale Rechnung oder ᴇ für die Taste ×10ˣ, 2°20'30" für Grad,
 * Minuten und Sekunden, «mp» für eine Konstante, 5«in▶cm» für eine Umrechnung.
 */
import {
  type Dez, NULL, Rechenfehler, alsBig, betrag, durch, ganz, geraet, geraetPlus,
  groesse, istGanz, laenge, mal, neg, plus, wurzel,
} from "./dezimal.ts";
import {
  E_GERAET, PI_GERAET, type Winkel, arcus, exp, fakultaet, hyp, ln, lnGeraet, log10, potGanz,
  schritt15, trig,
} from "./funktionen.ts";
import {
  type Exakt, exArcsin, exArctan, exDurch, exMal, exNeg, exPlus, exSin, exWert, exWurzel, bruchPasst, ggt,
  istRational, rational,
} from "./exakt.ts";

import { istKonstante, istUmrechnung, konstante, rechneUm } from "./einheiten.ts";

/** Gerätewert mit 15 Stellen, dazu die exakte Form, solange es eine gibt. */
export interface Wert {
  readonly w: Dez;
  readonly x?: Exakt;
  /** In Grad, Minuten und Sekunden anzeigen. */
  readonly grad?: boolean;
}
export interface Rest { readonly quotient: Wert; readonly rest: Wert }
export interface Setup {
  winkel: Winkel;
  format: { art: "Norm"; n: 1 | 2 } | { art: "Fix"; n: number } | { art: "Sci"; n: number };
  /** Math→Math zeigt Brüche, Wurzeln und π; Math→Dezim. nur Dezimalzahlen. */
  ausgabe: "Math" | "Dezim";
}
export const STANDARD: Setup = { winkel: "D", format: { art: "Norm", n: 1 }, ausgabe: "Math" };
export type Speicher = Record<string, Wert>;

type Knoten =
  | { t: "zahl"; w: Wert }
  | { t: "var"; name: string }
  | { t: "op"; op: string; a: Knoten; b: Knoten }
  | { t: "neg"; a: Knoten }
  | { t: "post"; op: string; a: Knoten }
  | { t: "conv"; name: string; a: Knoten }
  | { t: "f"; f: string; a: Knoten[] }
  | { t: "zelle"; z: string }
  | { t: "bereich"; f: string; b: string };

const mathe = (): never => { throw new Rechenfehler("Mathem. Fehler"); };
const syntax = (): never => { throw new Rechenfehler("Syntaxfehler"); };
const argument = (): never => { throw new Rechenfehler("Argumentfehler"); };
/** Ende jedes Rechenschritts im Text; bei Funktionen das Ende des letzten Arguments. */
const ENDE = new WeakMap<Knoten, number>();
/** Hängt an einen Fehler die Stelle an, wenn ein innerer Schritt sie nicht schon kennt. */
function mitStelle<T>(stelle: () => number | undefined, f: () => T): T {
  try { return f(); } catch (e) {
    if (e instanceof Rechenfehler) e.stelle ??= stelle();
    throw e;
  }
}

const kurz = (x: Exakt): boolean =>
  !istRational(x) || x.length === 0 || bruchPasst(x[0].n, x[0].d);
export function wert(w: Dez, x?: Exakt): Wert {
  if (x && kurz(x)) return { w: geraet(exWert(x)), x };
  return { w: geraet(w) };
}
export function ausDez(w: Dez): Wert {
  const g = geraet(w);
  if (laenge(g.m) > 10 || g.e < -9 || g.e > 9) return { w: g };
  const x = g.e >= 0 ? rational(g.m * 10n ** BigInt(g.e)) : rational(g.m, 10n ** BigInt(-g.e));
  return wert(g, x);
}

const FUNKTIONEN = [
  "arsinh", "arcosh", "artanh", "wurzel", "RanInt", "bruch", "sinh", "cosh", "tanh", "sin⁻¹",
  "cos⁻¹", "tan⁻¹", "log", "sin", "cos", "tan", "Abs", "Intg", "Int", "RndFix", "Rnd", "GCD", "LCM", "ln", "Σ", "Π",
];
const VARIABLEN = ["Ans", "A", "B", "C", "D", "E", "F", "M", "x", "y"];
const POSTFIX = ["⁻¹", "²", "³", "!", "%"];

type Token = { t: string; v: string; von: number; bis: number; w?: Wert };

const BEREICH = ["Sum", "Mean", "Min", "Max"];
/** Zellbezug der Tabellenkalkulation: A1 bis E45, mit $ fest, ? nach ungültigem Kopieren. */
const ZELLE = /^(?:\$?[A-E]\$?(?:4[0-5]|[1-3]\d|[1-9])(?!\d)|\?)/;

function zerlege(s: string, tabelle = false): Token[] {
  const l: Token[] = [], ort = { i: 0 };
  return mitStelle(() => ort.i, () => zerlegeAb(s, tabelle, l, ort));
}
function zerlegeAb(s: string, tabelle: boolean, l: Token[], ort: { i: number }): Token[] {
  let i = 0;
  const rest = (k: string): boolean => s.startsWith(k, i);
  const nimm = (t: string, v: string, w?: Wert): void => {
    l.push({ t, v, von: i, bis: i + v.length, w });
    i += v.length;
  };
  aussen: while (i < s.length) {
    ort.i = i;
    if (s[i] === " ") { i++; continue; }
    if (rest("«")) {
      const v = s.slice(i, s.indexOf("»", i) + 1), name = v.slice(1, -1);
      if (istKonstante(name)) nimm("zeichen", v, ausDez(konstante(name)));
      else if (istUmrechnung(name)) nimm("conv", v);
      else syntax();
      continue;
    }
    if (tabelle) {
      for (const f of BEREICH) if (rest(f + "(")) { nimm("fb", f); continue aussen; }
      const z = ZELLE.exec(s.slice(i));
      if (z) { nimm("zelle", z[0]); continue; }
      if (rest(":")) { nimm(":", ":"); continue; }
    }
    const g = /^(\d+(?:[.,]\d*)?)°(?:(\d+(?:[.,]\d*)?)['′°](?:(\d+(?:[.,]\d*)?)["″°])?)?/.exec(s.slice(i));
    if (g) {
      let w = NULL;
      [g[1], g[2] ?? "0", g[3] ?? "0"].forEach((t, k) => {
        const [v, n = ""] = t.split(/[.,]/);
        w = plus(w, durch({ m: BigInt(v + n), e: -n.length }, ganz(60 ** k)));
      });
      nimm("zahl", g[0], { ...ausDez(w), grad: true });
      continue;
    }
    const z = /^(\d*)(?:[.,](\d*)(?:\[(\d+)\])?)?(?:ᴇ([-−]?\d{1,2}))?/.exec(s.slice(i));
    if (z && z[0] !== "" && /\d/.test(z[0]) && !z[0].startsWith("ᴇ")) {
      nimm("zahl", z[0], literal(z[1], z[2] ?? "", z[3], z[4]));
      continue;
    }
    if (rest("³√(")) { nimm("f", "³√"); continue; }
    for (const o of ["÷R", "nPr", "nCr"]) if (rest(o)) { nimm("op", o); continue aussen; }
    for (const p of POSTFIX) if (rest(p)) { nimm("post", p); continue aussen; }
    for (const f of FUNKTIONEN) if (rest(f + "(")) { nimm("f", f); continue aussen; }
    if (rest("√")) { nimm("f", "√"); continue; }
    for (const v of VARIABLEN) if (rest(v)) { nimm("var", v); continue aussen; }
    if (rest("Ran#")) { nimm("ran", "Ran#"); continue; }
    if (rest("π") || rest("e")) { nimm("konst", s[i]); continue; }
    const c = s[i];
    if ("+-−×*÷/^();".includes(c)) {
      nimm("(" === c || ")" === c || ";" === c || "^" === c ? c : "op", c);
      const t = l[l.length - 1];
      if (c === "-") t.v = "−"; else if (c === "*") t.v = "×"; else if (c === "/") t.v = "÷";
      continue;
    }
    syntax();
  }
  return l;
}
function literal(vor: string, nach: string, periode?: string, ex?: string): Wert {
  if (vor + nach === "" && !periode) syntax();
  const e = Number((ex ?? "0").replace("−", "-"));
  if (periode) {
    const a = BigInt(vor + nach + periode) - BigInt(vor + nach || "0");
    const n = 10n ** BigInt(nach.length) * (10n ** BigInt(periode.length) - 1n);
    const w = durch(ganz(a), ganz(n));
    return e === 0 ? wert(w, rational(a, n)) : { w: geraet({ m: w.m, e: w.e + e }) };
  }
  return ausDez({ m: BigInt(vor + nach), e: e - nach.length });
}

/** Rangfolge laut Casio-Anleitung, S. 9 und 10. */
class Leser {
  private i = 0;
  readonly einschub: { von: number; bis: number }[] = [];
  private readonly l: Token[];
  constructor(l: Token[]) { this.l = l; }

  alles(): Knoten {
    return mitStelle(() => this.t?.von ?? this.l[this.l.length - 1]?.bis ?? 0, () => {
      if (this.l.length === 0) syntax();
      const k = this.summe();
      if (this.i < this.l.length) syntax();
      return k;
    });
  }
  /** Merkt sich, wo der eben gelesene Schritt endet. */
  private bis<K extends Knoten>(k: K): K { ENDE.set(k, this.l[this.i - 1].bis); return k; }
  private get t(): Token | undefined { return this.l[this.i]; }
  private ist(t: string, v?: string): boolean {
    return this.t?.t === t && (v === undefined || this.t.v === v);
  }
  private summe(): Knoten {
    let a = this.punkt();
    while (this.ist("op", "+") || this.ist("op", "−")) {
      const op = this.l[this.i++].v;
      a = this.bis({ t: "op", op, a, b: this.punkt() });
    }
    return a;
  }
  private punkt(): Knoten {
    let a = this.kombi().k;
    while (this.ist("op", "×") || this.ist("op", "÷") || this.ist("op", "÷R")) {
      const op = this.l[this.i++].v;
      const von = this.t?.von ?? 0;
      const { k, implizit } = this.kombi();
      // Das Gerät schreibt die Klammern selbst: 6÷2(1+2) wird 6÷(2(1+2)).
      if (op === "÷" && implizit) this.einschub.push({ von, bis: this.l[this.i - 1].bis });
      a = this.bis({ t: "op", op, a, b: k });
    }
    return a;
  }
  private kombi(): { k: Knoten; implizit: boolean } {
    let { k, implizit } = this.implizit();
    while (this.ist("op", "nPr") || this.ist("op", "nCr")) {
      const op = this.l[this.i++].v;
      k = this.bis({ t: "op", op, a: k, b: this.implizit().k });
      implizit = false;
    }
    return { k, implizit };
  }
  private implizit(): { k: Knoten; implizit: boolean } {
    let k = this.umrechnung();
    let implizit = false;
    while (this.ist("(") || this.ist("f") || this.ist("var") || this.ist("konst") ||
      this.ist("ran") || this.ist("zeichen") || this.ist("zelle") || this.ist("fb")) {
      k = this.bis({ t: "op", op: "×", a: k, b: this.nachgestellt(this.potenz()) });
      implizit = true;
    }
    return { k, implizit };
  }
  /** Umrechnungen stehen in der Rangfolge nach dem Vorzeichen, vor dem weggelassenen Malzeichen. */
  private umrechnung(): Knoten { return this.nachgestellt(this.vorzeichen()); }
  private nachgestellt(a: Knoten): Knoten {
    while (this.ist("conv")) a = { t: "conv", name: this.l[this.i++].v.slice(1, -1), a };
    return a;
  }
  private vorzeichen(): Knoten {
    if (this.ist("op", "−")) { this.i++; return { t: "neg", a: this.vorzeichen() }; }
    if (this.ist("op", "+")) { this.i++; return this.vorzeichen(); }
    return this.potenz();
  }
  private potenz(): Knoten {
    let a = this.atom();
    for (;;) {
      if (this.ist("post")) a = this.bis({ t: "post", op: this.l[this.i++].v, a });
      else if (this.ist("^")) {
        this.i++;
        let minus = false;
        if (this.ist("op", "−")) { this.i++; minus = true; }
        const b = this.atom();
        a = this.bis({ t: "op", op: "^", a, b: minus ? { t: "neg", a: b } : b });
      } else return a;
    }
  }
  private atom(): Knoten {
    const t = this.t;
    if (!t) return syntax();
    this.i++;
    switch (t.t) {
      case "zahl": case "zeichen": return { t: "zahl", w: t.w! };
      case "var": case "konst": return { t: "var", name: t.v };
      case "zelle": return { t: "zelle", z: t.v };
      case "fb": {
        const [auf, a, dp, b] = this.l.slice(this.i, this.i + 4);
        if (auf?.t !== "(" || a?.t !== "zelle" || dp?.t !== ":" || b?.t !== "zelle") return syntax();
        this.i += 4;
        this.zu();
        return { t: "bereich", f: t.v, b: `${a.v}:${b.v}` };
      }
      case "ran": return { t: "f", f: "Ran#", a: [] };
      case "(": {
        const k = this.summe();
        this.zu();
        return k;
      }
      case "f": {
        if (!this.ist("(")) return this.bis({ t: "f", f: t.v, a: [this.atom()] }); // nur √2
        this.i++;
        const a = [this.summe()];
        while (this.ist(";")) { this.i++; a.push(this.summe()); }
        const k = this.bis<Knoten>({ t: "f", f: t.v, a });
        this.zu();
        return k;
      }
      default: this.i--; return syntax();
    }
  }
  /** Schließende Klammern am Ende darf man weglassen. */
  private zu(): void {
    if (this.ist(")")) this.i++;
    else if (this.i < this.l.length) syntax();
  }
}

export function zweiexakt(a: Wert, b: Wert, f: (a: Exakt, b: Exakt) => Exakt | undefined): Exakt | undefined {
  return a.x && b.x ? f(a.x, b.x) : undefined;
}
/** Summen aus zwei Gradwerten sowie Gradwert mal oder durch Zahl bleiben Gradwerte. */
const mitGrad = (w: Wert, grad: boolean | undefined): Wert => (grad ? { ...w, grad } : w);
export const addiere = (a: Wert, b: Wert): Wert => {
  const x = zweiexakt(a, b, exPlus);
  return mitGrad(x && kurz(x) ? wert(NULL, x) : { w: geraetPlus(a.w, b.w) }, a.grad && b.grad);
};
export const negiere = (a: Wert): Wert => ({ ...a, w: neg(a.w), x: a.x && exNeg(a.x) });
export const multipliziere = (a: Wert, b: Wert): Wert =>
  mitGrad(wert(mal(a.w, b.w), zweiexakt(a, b, exMal)), !!a.grad !== !!b.grad);
export const dividiere = (a: Wert, b: Wert): Wert =>
  b.w.m === 0n ? mathe() : mitGrad(wert(durch(a.w, b.w), zweiexakt(a, b, exDurch)), a.grad && !b.grad);
const alsGanz = (a: Wert): bigint | undefined => (istGanz(a.w) ? alsBig(a.w) : undefined);

function potenz(a: Wert, b: Wert): Wert {
  const n = alsGanz(b);
  if (a.w.m === 0n) return b.w.m > 0n ? { w: NULL, x: [] } : mathe();
  if (n !== undefined && groesse(b.w) < 12) {
    if (a.x && n >= -30n && n <= 30n) {
      let r: Exakt | undefined = rational(1n);
      for (let i = 0n; r && i < (n < 0n ? -n : n); i++) r = exMal(r, a.x);
      if (r && n < 0n) r = exDurch(rational(1n), r);
      if (r && kurz(r)) return wert(NULL, r);
    }
    return { w: geraet(potGanz(a.w, n)) };
  }
  if (a.w.m > 0n) return { w: geraet(exp(mal(b.w, ln(a.w)))) };
  // Negative Basis nur bei Brüchen mit ungeradem Nenner, zum Beispiel (−8)^(1÷3).
  if (b.x && istRational(b.x) && b.x[0].d % 2n === 1n) {
    const r = exp(mal(b.w, ln(betrag(a.w))));
    return { w: geraet(b.x[0].n % 2n === 0n ? r : neg(r)) };
  }
  return mathe();
}
function nteWurzel(n: Wert, a: Wert): Wert {
  if (n.w.m === 0n) mathe();
  if (a.w.m === 0n) return n.w.m > 0n ? a : mathe();
  const g = alsGanz(n);
  if (a.w.m < 0n && (g === undefined || g % 2n === 0n)) mathe();
  const r = exp(durch(ln(betrag(a.w)), n.w));
  const w = geraet(a.w.m < 0n ? neg(r) : r);
  return istGanz(w) ? ausDez(w) : { w };
}
export const quadratwurzel = (a: Wert): Wert =>
  a.w.m < 0n ? mathe() : wert(wurzel(a.w), a.x && exWurzel(a.x));

export class Rechner {
  setup: Setup;
  speicher: Speicher = {};
  /** Liefert eine Zufallszahl aus 0 bis 999, für Tests austauschbar. */
  zufall: () => number = () => crypto.getRandomValues(new Uint16Array(1))[0] % 1000;

  /** Zellwerte der Tabellenkalkulation; ohne Tabelle sind A bis E Variablen. */
  zellen?: (bezug: string) => Wert[];

  constructor(setup: Partial<Setup> = {}) { this.setup = { ...STANDARD, ...setup }; }

  /** Rechnet eine Zeile aus und legt das Ergebnis in Ans ab. */
  rechne(eingabe: string): { ergebnis: Wert; rest?: Rest; eingabe: string } {
    const leser = new Leser(zerlege(eingabe, !!this.zellen));
    const k = leser.alles();
    let zeile = eingabe;
    for (const p of [...leser.einschub].sort((a, b) => b.bis - a.bis || b.von - a.von))
      zeile = zeile.slice(0, p.von) + "(" + zeile.slice(p.von, p.bis) + ")" + zeile.slice(p.bis);
    let rest: Rest | undefined;
    let ergebnis: Wert;
    if (k.t === "op" && k.op === "÷R") {
      rest = mitStelle(() => ENDE.get(k), () => this.mitRest(this.wert(k.a), this.wert(k.b)));
      ergebnis = rest ? rest.quotient : this.wert(k);
    } else ergebnis = this.wert(k);
    this.speicher.Ans = { w: ergebnis.w, x: ergebnis.x };
    return { ergebnis, rest, eingabe: zeile };
  }
  /** Rechnet einen Term aus, ohne Ans zu ändern. */
  berechne(term: string): Wert { return this.wert(new Leser(zerlege(term, !!this.zellen)).alles()); }
  /** Übersetzt einen Term in x zu einer Funktion, für Wertetabellen. */
  funktion(term: string): (x: Wert) => Wert {
    const k = new Leser(zerlege(term)).alles();
    return (x) => this.mitX(x, () => this.wert(k));
  }
  private mitX<T>(x: Wert, f: () => T): T {
    const alt = this.speicher.x;
    this.speicher.x = x;
    try { return f(); } finally {
      if (alt) this.speicher.x = alt; else delete this.speicher.x;
    }
  }
  private mitRest(a: Wert, b: Wert): Rest | undefined {
    if (b.w.m === 0n) mathe();
    const m = alsGanz(a), n = alsGanz(b);
    if (m === undefined || n === undefined || m < 0n || n < 0n || m < n || laenge(m) > 10 || laenge(n) > 10) return undefined;
    return { quotient: ausDez(ganz(m / n)), rest: ausDez(ganz(m % n)) };
  }

  private wert(k: Knoten): Wert {
    switch (k.t) {
      case "zahl": return k.w;
      case "var":
        if (k.name === "π") return { w: PI_GERAET };
        if (k.name === "e") return { w: E_GERAET };
        return this.speicher[k.name] ?? { w: NULL, x: [] };
      case "zelle": return this.zellen!(k.z)[0] ?? ausDez(NULL);
      case "bereich": {
        const l = this.zellen!(k.b);
        if (l.length === 0) return mathe();
        if (k.f === "Min" || k.f === "Max")
          return l.reduce((a, b) => ((geraetPlus(a.w, neg(b.w)).m > 0n) === (k.f === "Min") ? b : a));
        const s = l.reduce(addiere);
        return k.f === "Sum" ? s : dividiere(s, ausDez(ganz(l.length)));
      }
      case "neg": return negiere(this.wert(k.a));
      case "conv": return ausDez(rechneUm(k.name, this.wert(k.a).w));
      case "post": return mitStelle(() => ENDE.get(k), () => this.postfix(k.op, this.wert(k.a)));
      case "op": return mitStelle(() => ENDE.get(k), () => this.zweistellig(k));
      case "f": return mitStelle(() => ENDE.get(k), () => this.funktionswert(k.f, k.a));
    }
  }
  private zweistellig(k: Knoten & { t: "op" }): Wert {
    // eˣ rechnet mit der echten Funktion, nicht mit dem 15-stelligen e (gemessen: e²).
    if (k.op === "^" && k.a.t === "var" && k.a.name === "e") {
      const b = this.wert(k.b);
      return b.w.m === 0n ? ausDez(ganz(1)) : { w: geraet(exp(b.w)) };
    }
    const a = this.wert(k.a), b = this.wert(k.b);
    switch (k.op) {
      case "+": return addiere(a, b);
      case "−": return addiere(a, negiere(b));
      case "×": return multipliziere(a, b);
      case "÷": return dividiere(a, b);
      case "÷R": return this.mitRest(a, b)?.quotient ?? dividiere(a, b);
      case "^": return potenz(a, b);
      default: {
        const n = alsGanz(a), r = alsGanz(b);
        if (n === undefined || r === undefined || r < 0n || r > n || laenge(n) > 10) return mathe();
        let m = 1n;
        const s = k.op === "nCr" && r > n - r ? n - r : r;
        for (let i = 0n; i < s; i++) {
          m *= n - i;
          if (k.op === "nCr") m /= i + 1n;
          if (laenge(m) > 110) mathe();
        }
        return ausDez(ganz(m));
      }
    }
  }
  private postfix(op: string, a: Wert): Wert {
    switch (op) {
      case "²": return multipliziere(a, a);
      case "³": return potenz(a, ausDez(ganz(3)));
      case "⁻¹": return dividiere(ausDez(ganz(1)), a);
      case "%": return dividiere(a, ausDez(ganz(100)));
      default: {
        const n = alsGanz(a);
        return n === undefined || n < 0n || n > 69n ? mathe() : ausDez(ganz(fakultaet(n)));
      }
    }
  }
  private funktionswert(f: string, k: Knoten[]): Wert {
    const anzahl = (...n: number[]): void => { if (!n.includes(k.length)) syntax(); };
    if (f === "Σ" || f === "Π") { anzahl(3); return this.reihe(f, k); }
    const a = k.map((x) => this.wert(x));
    const w = this.setup.winkel;
    switch (f) {
      case "Ran#": return ausDez({ m: BigInt(this.zufall()), e: -3 });
      case "RanInt": {
        anzahl(2);
        const u = alsGanz(a[0]), o = alsGanz(a[1]);
        if (u === undefined || o === undefined || u >= o) return argument();
        const n = o - u + 1n;
        let z = 0n;
        for (let i = 0; i < 5; i++) z = z * 1000n + BigInt(this.zufall());
        return ausDez(ganz(u + (z % n)));
      }
      case "GCD": case "LCM": {
        anzahl(2);
        const m = alsGanz(a[0]), n = alsGanz(a[1]);
        if (m === undefined || n === undefined) return mathe();
        const g = ggt(m, n);
        if (f === "GCD") return ausDez(ganz(g));
        const p = m * n;
        return ausDez(ganz(g === 0n ? 0n : (p < 0n ? -p : p) / g));
      }
      case "log":
        anzahl(1, 2);
        if (a.length === 1) return this.glatt(geraet(log10(a[0].w)));
        return this.glatt(geraet(durch(ln(a[1].w), ln(a[0].w))));
      case "RndFix": {
        // Anleitung, S. 20: 0 bis 9 Nachkommastellen. Die Fehlerart außerhalb ist eine Annahme.
        anzahl(2);
        const n = alsGanz(a[1]);
        if (n === undefined || n < 0n || n > 9n) return argument();
        return ausDez(rundeStellen(a[0].w, groesse(a[0].w) + 1 + Number(n)));
      }
      case "bruch": anzahl(2); return dividiere(a[0], a[1]);
      case "wurzel": anzahl(2); return nteWurzel(a[0], a[1]);
    }
    anzahl(1);
    const x = a[0];
    switch (f) {
      case "√": return quadratwurzel(x);
      case "³√": return nteWurzel(ausDez(ganz(3)), x);
      case "ln": return this.glatt(lnGeraet(x.w));
      case "Abs": return x.w.m < 0n ? negiere(x) : x;
      case "Int": return ausDez(ganz(alsBig(x.w)));
      case "Intg": {
        const g = alsBig(x.w);
        return ausDez(ganz(x.w.m < 0n && !istGanz(x.w) ? g - 1n : g));
      }
      case "Rnd": return ausDez(rundeNachFormat(x.w, this.setup));
      case "sin": case "cos": case "tan": {
        const s = schritt15(x.w, w);
        if (s !== undefined) {
          if (f === "sin") return wert(NULL, exSin(s));
          if (f === "cos") return wert(NULL, exSin(s + 6));
          const c = exSin(s + 6);
          return c.length === 0 ? mathe() : wert(NULL, exDurch(exSin(s), c));
        }
        return { w: trig(f, x.w, w) };
      }
      case "sin⁻¹": case "cos⁻¹": case "tan⁻¹": {
        let s = x.x && (f === "tan⁻¹" ? exArctan(x.x) : exArcsin(x.x));
        if (s !== undefined) {
          if (f === "cos⁻¹") s = 6 - s;
          if (w === "D") return ausDez(ganz(15 * s));
          if (w === "R") return { w: geraet(durch(mal(PI_GERAET, ganz(s)), ganz(12))) };
          return wert(NULL, rational(50n * BigInt(s), 3n));
        }
        return { w: arcus(f === "sin⁻¹" ? "asin" : f === "cos⁻¹" ? "acos" : "atan", x.w, w) };
      }
      default: return this.glatt(hyp(f, x.w));
    }
  }
  private glatt(w: Dez): Wert { return istGanz(w) ? ausDez(w) : { w }; }
  private reihe(f: string, [t, von, bis]: Knoten[]): Wert {
    const a = alsGanz(this.wert(von)), b = alsGanz(this.wert(bis));
    if (a === undefined || b === undefined || a > b) return argument();
    let s = ausDez(ganz(f === "Σ" ? 0 : 1));
    for (let i = a; i <= b; i++) {
      const y = this.mitX(ausDez(ganz(i)), () => this.wert(t));
      s = f === "Σ" ? addiere(s, y) : multipliziere(s, y);
    }
    return s;
  }
}

/** Runden wie die Anzeige; bei Norm auf 10 Stellen (Anleitung, S. 20 und 21). */
export function rundeNachFormat(w: Dez, s: Setup): Dez {
  if (w.m === 0n) return NULL;
  const f = s.format;
  const st = f.art === "Norm" ? 10 : f.art === "Sci" ? (f.n === 0 ? 10 : f.n) : groesse(w) + 1 + f.n;
  return rundeStellen(w, st);
}
export function rundeStellen(w: Dez, st: number): Dez {
  if (st < 0) return NULL;
  const l = laenge(w.m);
  if (l <= st) return w;
  const t = 10n ** BigInt(l - st), b = (betrag(w).m + t / 2n) / t;
  return b === 0n ? NULL : { m: w.m < 0n ? -b : b, e: w.e + l - st };
}
