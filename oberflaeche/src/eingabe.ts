/** Eingabezeile mit Cursor: in Lehrbuchform mit Vorlagen oder als einfache Zeile (linear). */
import { type Knoten, type Vorlage, type Vorlagenknoten, type Zeile, FELDER, istVorlage, kopie } from "./ausdruck.ts";
import type { Cursor } from "./satz.ts";

/** Was eine Taste schreibt: ein Zeichen oder eine Vorlage, davor eventuell feste Zeichen. */
export type Zeichen = string | { v: Vorlage; vor?: string[] };
const LINEAR: Partial<Record<Vorlage, string>> = {
  bruch: "⌟", gemischt: "⌟", wurzel: "√(", kubik: "³√(", nwurzel: "ˣ√(", hoch: "^(", log: "log(", summe: "Σ(", produkt: "Π(", abs: "Abs(",
};

export interface Eingabestand { zeile: Zeile; weg: number[] }
export class Eingabe {
  zeile: Zeile;
  cur: Cursor;
  ins = false;
  readonly linear: boolean;
  private rueck?: Eingabestand;

  constructor(linear: boolean, zeile: Zeile = []) {
    this.linear = linear;
    this.zeile = zeile;
    this.cur = { zeile, i: zeile.length };
  }
  /** Zeile und Cursor als einfache Daten, zum Speichern. */
  sichere(): Eingabestand { return { zeile: this.zeile, weg: this.weg() }; }
  static aus(linear: boolean, s: Eingabestand): Eingabe { const e = new Eingabe(linear, s.zeile); e.folge(s.weg); return e; }
  get leer(): boolean { return this.zeile.length === 0; }

  schreibe(e: Zeichen): void {
    this.merke();
    const { zeile } = this.cur;
    const zeichen = (c: string): void => { zeile.splice(this.cur.i++, 0, { c }); };
    if (typeof e === "string") { zeichen(e); return; }
    e.vor?.forEach(zeichen);
    if (this.linear) { const c = LINEAR[e.v]; if (c) zeichen(c); return; }
    const f: Zeile[] = Array.from({ length: FELDER[e.v] }, () => []);
    let feld = 0;
    if (this.ins) f[0].push(...zeile.splice(this.cur.i, rechtsVon(zeile, this.cur.i)));
    else if (e.v === "bruch") {
      const n = linksVon(zeile, this.cur.i);
      f[0].push(...zeile.splice(this.cur.i - n, n));
      this.cur.i -= n;
      if (n) feld = 1;
    }
    this.ins = false;
    zeile.splice(this.cur.i, 0, { v: e.v, f });
    this.cur = { zeile: f[feld], i: f[feld].length };
  }
  loesche(): void {
    this.merke();
    const { zeile, i } = this.cur;
    if (i > 0) { zeile.splice(i - 1, 1); this.cur.i--; return; }
    const e = this.eltern(zeile);
    if (!e) { zeile.shift(); return; }
    // Am Anfang eines Felds löst DEL die Vorlage auf, der Inhalt bleibt stehen.
    const k = e.zeile[e.i] as Vorlagenknoten;
    const davor = k.f.slice(0, e.feld).reduce((s, f) => s + f.length, 0);
    e.zeile.splice(e.i, 1, ...k.f.flat());
    this.cur = { zeile: e.zeile, i: e.i + davor };
  }
  bewege(t: "links" | "rechts"): void {
    const { zeile, i } = this.cur;
    const d = t === "links" ? -1 : 1, k = zeile[d < 0 ? i - 1 : i];
    if (k) {
      if (istVorlage(k)) { const f = d < 0 ? k.f[k.f.length - 1] : k.f[0]; this.cur = { zeile: f, i: d < 0 ? f.length : 0 }; } else this.cur.i += d;
      return;
    }
    const e = this.eltern(zeile);
    if (!e) { this.cur.i = d < 0 ? zeile.length : 0; return; }
    const f = (e.zeile[e.i] as Vorlagenknoten).f[e.feld + d];
    this.cur = f ? { zeile: f, i: d < 0 ? f.length : 0 } : { zeile: e.zeile, i: d < 0 ? e.i : e.i + 1 };
  }
  /** In Brüchen, Wurzeln und Summen zwischen den Feldern wechseln; false, wenn es dort keins gibt. */
  hoehe(t: "oben" | "unten"): boolean {
    let z = this.cur.zeile;
    for (let e = this.eltern(z); e; z = e.zeile, e = this.eltern(z)) {
      const k = e.zeile[e.i] as Vorlagenknoten;
      const reihe = k.v === "bruch" ? [0, 1] : k.v === "gemischt" ? [1, 2] : k.v === "summe" || k.v === "produkt" ? [2, 0, 1] : [];
      const j = reihe.indexOf(e.feld) + (t === "oben" ? -1 : 1);
      if (reihe.includes(e.feld) && reihe[j] !== undefined) {
        const f = k.f[reihe[j]];
        this.cur = { zeile: f, i: Math.min(this.cur.i, f.length) };
        return true;
      }
    }
    return false;
  }
  /** UNDO: letzte Änderung zurücknehmen, erneut gedrückt stellt sie wieder her. */
  zurueck(): void {
    const alt = this.rueck;
    if (!alt) return;
    this.merke();
    this.zeile = alt.zeile;
    this.folge(alt.weg);
  }
  private folge(weg: number[]): void {
    let z = this.zeile, i = 0;
    for (; i + 2 < weg.length; i += 2) z = (z[weg[i]] as Vorlagenknoten).f[weg[i + 1]];
    this.cur = { zeile: z, i: weg[i] };
  }
  private merke(): void { this.rueck = { zeile: kopie(this.zeile), weg: this.weg() }; }
  /** Weg zum Cursor als Zahlenfolge, damit er in einer Kopie wiedergefunden wird. */
  private weg(): number[] {
    const suche = (z: Zeile): number[] | undefined => {
      if (z === this.cur.zeile) return [this.cur.i];
      for (let i = 0; i < z.length; i++) {
        const k = z[i];
        if (istVorlage(k)) for (let j = 0; j < k.f.length; j++) { const w = suche(k.f[j]); if (w) return [i, j, ...w]; }
      }
      return undefined;
    };
    return suche(this.zeile) ?? [this.zeile.length];
  }
  private eltern(ziel: Zeile, z: Zeile = this.zeile): { zeile: Zeile; i: number; feld: number } | undefined {
    for (let i = 0; i < z.length; i++) {
      const k: Knoten = z[i];
      if (!istVorlage(k)) continue;
      for (let j = 0; j < k.f.length; j++) {
        if (k.f[j] === ziel) return { zeile: z, i, feld: j };
        const e = this.eltern(ziel, k.f[j]);
        if (e) return e;
      }
    }
    return undefined;
  }
}

/** Wie viele Knoten links vom Cursor als Zähler eines neuen Bruchs dienen. */
export function linksVon(z: Zeile, i: number): number {
  const vorn = z[i - 1];
  if (!vorn) return 0;
  if (!istVorlage(vorn) && vorn.c === ")") {
    let t = 0;
    for (let j = i - 1; j >= 0; j--) {
      const k = z[j];
      if (istVorlage(k)) continue;
      if (k.c === ")") t++;
      if (k.c.endsWith("(") && --t === 0) return i - j;
    }
    return 0;
  }
  let n = 0;
  while (n < i) {
    const k = z[i - n - 1];
    if (!istVorlage(k) && !/^([\d,]|π|𝑥|𝑦|𝑒|Ans|[A-FM]|²|³)$/.test(k.c)) break;
    n++;
  }
  return n;
}
function rechtsVon(z: Zeile, i: number): number {
  const k = z[i];
  if (!k) return 0;
  if (istVorlage(k)) return 1;
  if (k.c.endsWith("(")) {
    let t = 0;
    for (let j = i; j < z.length; j++) {
      const q = z[j];
      if (istVorlage(q)) continue;
      if (q.c.endsWith("(")) t++;
      if (q.c === ")" && --t === 0) return j - i + 1;
    }
    return z.length - i;
  }
  let n = 0;
  while (i + n < z.length) { const q = z[i + n]; if (istVorlage(q) || !/^[\d,]$/.test(q.c)) break; n++; }
  return n || 1;
}
