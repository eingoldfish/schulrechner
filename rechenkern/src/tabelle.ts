/** Tabellenkalkulation A1 bis E45 (Anleitung, S. 41 bis 45). */
import { Rechenfehler } from "./dezimal.ts";
import { Rechner, type Setup, type Wert } from "./rechnen.ts";

export type Zellwert = Wert | "ERROR";
interface Zelle { formel?: string; wert: Zellwert }

const BEZUG = /(\$?)([A-E])(\$?)(4[0-5]|[1-3]\d|[1-9])(?!\d)/g;
/** "$B$7" → [2, 7] */
const ort = (b: string): [number, number] => {
  const m = /^\$?([A-E])\$?(\d+)$/.exec(b);
  if (!m) throw new Rechenfehler("Syntaxfehler");
  return [m[1].charCodeAt(0) - 64, Number(m[2])];
};
const name = (s: number, z: number): string => String.fromCharCode(64 + s) + z;
function felder(bereich: string): string[] {
  const [a, b = a] = bereich.split(":");
  const [s1, z1] = ort(a), [s2, z2] = ort(b);
  if (s1 > s2 || z1 > z2) throw new Rechenfehler("Argumentfehler");
  const l: string[] = [];
  for (let z = z1; z <= z2; z++) for (let s = s1; s <= s2; s++) l.push(name(s, z));
  return l;
}
/** Verschiebt relative Bezüge. Außerhalb der Tabelle wird der Bezug zu "?". */
export function verschiebe(formel: string, ds: number, dz: number): string {
  return formel.replace(BEZUG, (_, f1: string, sp: string, f2: string, ze: string) => {
    const s = sp.charCodeAt(0) - 64 + (f1 ? 0 : ds), z = Number(ze) + (f2 ? 0 : dz);
    return s < 1 || s > 5 || z < 1 || z > 45 ? "?" : `${f1}${String.fromCharCode(64 + s)}${f2}${z}`;
  });
}

export class Zirkelbezug extends Error {}

export class Tabelle {
  autoBerechnen = true;
  private readonly zellen = new Map<string, Zelle>();
  private readonly rechner: Rechner;
  private aktiv: Set<string> | undefined;
  private fertig = new Set<string>();

  constructor(setup: Partial<Setup> = {}) {
    this.rechner = new Rechner(setup);
    this.rechner.zellen = (b) => felder(b === "?" ? "" : b).flatMap((z) => {
      const w = this.hole(z);
      if (w === "ERROR") throw new Rechenfehler("Mathem. Fehler");
      return w ? [w] : [];
    });
  }

  /** Mit "=" am Anfang eine Formel, sonst eine Konstante, die sofort ausgerechnet wird. */
  setze(zelle: string, inhalt: string): void {
    const z = name(...ort(zelle));
    if (inhalt.startsWith("=")) {
      this.aendere(() => {
        this.zellen.set(z, { formel: inhalt.slice(1), wert: "ERROR" });
        if (!this.autoBerechnen) this.einzeln([z]);
      });
      return;
    }
    const wert = this.rechner.berechne(inhalt);
    this.aendere(() => this.zellen.set(z, { wert }));
  }
  wert(zelle: string): Zellwert | undefined { return this.zellen.get(name(...ort(zelle)))?.wert; }
  /** Formel mit "=", undefined bei Konstanten und leeren Zellen. */
  formel(zelle: string): string | undefined {
    const f = this.zellen.get(name(...ort(zelle)))?.formel;
    return f === undefined ? undefined : "=" + f;
  }
  loesche(zelle: string): void { this.aendere(() => this.zellen.delete(name(...ort(zelle)))); }
  allesLoeschen(): void { this.zellen.clear(); }
  /** Alle Zellen zum Speichern und zurück. Die Werte bleiben, wie sie zuletzt berechnet waren. */
  inhalt(): [string, { formel?: string; wert: Zellwert }][] { return [...this.zellen].map(([z, c]) => [z, { ...c }]); }
  uebernimm(l: [string, { formel?: string; wert: Zellwert }][]): void { this.zellen.clear(); for (const [z, c] of l) this.zellen.set(z, { ...c }); }

  /** Ausschneiden und Einfügen: Bezüge bleiben unverändert. */
  verschiebeZelle(von: string, nach: string): void {
    this.aendere(() => {
      const z = this.zellen.get(von);
      this.zellen.delete(von);
      if (z) this.zellen.set(nach, z); else this.zellen.delete(nach);
    });
  }
  /** Kopieren und Einfügen: relative Bezüge wandern mit. */
  kopiere(von: string, nach: string): void {
    const z = this.zellen.get(von), [s1, z1] = ort(von), [s2, z2] = ort(nach);
    this.aendere(() => {
      if (!z) this.zellen.delete(nach);
      else if (z.formel === undefined) this.zellen.set(nach, { ...z });
      else {
        this.zellen.set(nach, { formel: verschiebe(z.formel, s2 - s1, z2 - z1), wert: "ERROR" });
        if (!this.autoBerechnen) this.einzeln([nach]);
      }
    });
  }
  /** "Formel füllen": Die Formel gilt für die linke obere Zelle des Bereichs. */
  fuelleFormel(formel: string, bereich: string): void {
    const l = felder(bereich), [s1, z1] = ort(l[0]), f = formel.replace(/^=/, "");
    this.aendere(() => {
      for (const c of l) {
        const [s, z] = ort(c);
        this.zellen.set(c, { formel: verschiebe(f, s - s1, z - z1), wert: "ERROR" });
      }
      if (!this.autoBerechnen) this.einzeln(l);
    });
  }
  /** "Wert füllen": wie Formel füllen, gespeichert wird aber nur das Ergebnis. */
  fuelleWert(term: string, bereich: string): void {
    const l = felder(bereich), [s1, z1] = ort(l[0]);
    for (const c of l) {
      const [s, z] = ort(c);
      this.zellen.set(c, { wert: this.sicher(verschiebe(term, s - s1, z - z1)) });
      if (this.autoBerechnen) this.neuBerechnen();
    }
  }
  neuBerechnen(): void {
    this.fertig.clear();
    for (const [z, c] of this.zellen) if (c.formel === undefined) this.fertig.add(z);
    for (const z of this.zellen.keys()) this.rechneZelle(z);
  }

  /** Führt eine Änderung aus und rechnet neu. Bei einem Zirkelbezug bleibt die Tabelle, wie sie war. */
  private aendere(tu: () => void): void {
    const alt = [...this.zellen].map(([k, c]) => [k, { ...c }] as const);
    try {
      tu();
      if (this.autoBerechnen) this.neuBerechnen();
    } catch (e) {
      this.zellen.clear();
      for (const [k, c] of alt) this.zellen.set(k, c);
      throw e;
    }
  }
  private einzeln(l: string[]): void {
    this.fertig = new Set([...this.zellen.keys()].filter((k) => !l.includes(k)));
    for (const z of l) this.rechneZelle(z);
  }
  private sicher(term: string): Zellwert {
    this.fertig = new Set(this.zellen.keys());
    try { return this.rechner.berechne(term); } catch (e) {
      if (e instanceof Rechenfehler) return "ERROR";
      throw e;
    }
  }
  private hole(z: string): Zellwert | undefined {
    if (this.zellen.has(z)) this.rechneZelle(z);
    return this.zellen.get(z)?.wert;
  }
  private rechneZelle(z: string): void {
    const c = this.zellen.get(z);
    if (!c || c.formel === undefined || this.fertig.has(z)) return;
    const oben = !this.aktiv;
    this.aktiv ??= new Set();
    try {
      if (this.aktiv.has(z)) throw new Zirkelbezug("Zirkelbezug");
      this.aktiv.add(z);
      try { c.wert = this.rechner.berechne(c.formel); } catch (e) {
        if (!(e instanceof Rechenfehler)) throw e;
        c.wert = "ERROR";
      }
      this.aktiv.delete(z);
      this.fertig.add(z);
    } finally { if (oben) this.aktiv = undefined; }
  }
}
