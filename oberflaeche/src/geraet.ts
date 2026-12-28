/**
 * Gerätelogik: nimmt Tasten entgegen und beschreibt, was auf dem Display steht.
 * Sie kennt weder Farben noch Bildschirmgröße, damit beide Oberflächen sie teilen.
 */
import {
  type Basis, type Dez, Rechenfehler, Rechner, STANDARD, type Setup, Tabelle, type Wert, Zirkelbezug, ausDez, binomialDichte,
  binomialKumuliert, dez, dezimal, einVariable, eng, normalDichte, normalInvers, normalKumuliert, poissonDichte, poissonKumuliert,
  pol, primfaktoren, pruefe, rec, rechneBasisN, regression, sexagesimal, wertetabelle, zeige, zeigeBasisN, zeigeListe, zeigeZelle,
  zweiVariablen,
} from "../../rechenkern/src/index.ts";
import { rundeStellen } from "../../rechenkern/src/rechnen.ts";
import { type Zeile, PRAEFIXE, alsText, ausErgebnis, istVorlage, kerntext, kopie, mitKlammern } from "./ausdruck.ts";
import { Eingabe, type Eingabestand, type Zeichen, linksVon } from "./eingabe.ts";
import {
  BEREICHE, EINHEIT_SEITEN, HYPERBEL, KONST_SEITEN, MODI, PRAEFIX_ZEICHEN, TYPEN, VERGLEICHE, WINKELZEICHEN, konstanten, seiten,
  umrechnungen,
} from "./menues.ts";
import { klartext } from "./klartext.ts";
import { type Befehl, type Cursor, type Kasten, marke, setze, text, zellen } from "./satz.ts";

export const BREITE = 192, HOEHE = 63;
export type Taste =
  | "shift" | "alpha" | "oben" | "unten" | "links" | "rechts" | "menu" | "on" | "optn" | "calc" | "summe" | "x"
  | "bruch" | "wurzel" | "quadrat" | "hoch" | "logb" | "ln" | "vz" | "grad" | "invers" | "sin" | "cos" | "tan"
  | "sto" | "eng" | "auf" | "zu" | "sd" | "mplus" | "del" | "ac" | "mal" | "durch" | "plus" | "minus"
  | "komma" | "exp" | "ans" | "gleich" | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";
export interface Status {
  shift: boolean; alpha: boolean; m: boolean; sto: boolean; math: boolean; winkel?: "D" | "R" | "G"; fix: boolean; sci: boolean;
  praefix: boolean; links: boolean; unten: boolean; oben: boolean; rechts: boolean;
}
export interface Bild {
  befehle: Befehl[]; status: Status; an: boolean;
  /** Eingestellter Kontrast von -5 (hell) bis 5 (dunkel). */
  kontrast: number;
}

/** Berührbare Fläche im Display, in Punkten des Rasters; `nr` geht an `beruehre()`. */
export interface Ziel { nr: number; art: "modus" | "menuepunkt" | "zeile" | "zelle" | "taste"; name: string; x: number; y: number; b: number; h: number }
type Stelle = Extract<Befehl, { t: "stelle" }>;
/** Cursor, der nicht gezeichnet wird: die Zeile meldet trotzdem ihre Stellen. */
const OHNE_CURSOR = { zeile: [], i: -1 };

/** Eingabefeld: Zeile als Baum, mit Cursor, wenn dort gerade geschrieben wird. */
export interface Feldsicht { zeile: Zeile; cur?: Cursor; name?: string }
/** Inhalt des Displays ohne Lage, für Oberflächen mit eigenem Layout. Die Reihenfolge der wählbaren Teile ist die von `ziele()`. */
export type Sicht =
  | { art: "aus" }
  | { art: "haupt"; wahl: number }
  | { art: "menue"; seiten: string[][]; seite: number; spalten: number; klein: boolean; kopf?: string; fuss?: string }
  | { art: "text"; zeilen: string[] }
  | { art: "kontrast" }
  | { art: "speicher"; werte: Feldsicht[] }
  | { art: "formular"; titel: string; felder: Feldsicht[]; wahl: number; erste: number }
  | { art: "rechnung"; kopf?: string; vor?: string; ein: Feldsicht; linear: boolean; ergebnis?: Zeile; hinweis?: string[]; abfrage?: Feldsicht; ergebnisNr: number }
  | { art: "werte"; kopf?: string; werte: Feldsicht[]; seite: number; seiten: number }
  | { art: "gitter"; erste: number; anzahl: number; blatt: boolean; spalten: string[]; titel?: string[]; zeilen: { nr: number; zellen: (Zeile | undefined)[] }[]; z: number; s: number; unten?: Feldsicht; hinweis?: string };

const v = (n: Extract<Zeichen, object>["v"], vor?: string[]): Zeichen => ({ v: n, vor });
/** Was eine Taste schreibt: ohne, mit SHIFT, mit ALPHA. */
const SCHREIBT: Partial<Record<Taste, [Zeichen?, Zeichen?, Zeichen?]>> = {
  x: ["𝑥", ":"], summe: [v("summe"), v("produkt")], calc: [undefined, "="],
  bruch: [v("bruch"), v("gemischt"), "÷R"], wurzel: [v("wurzel"), v("kubik"), v("periode")],
  quadrat: ["²", "³"], hoch: [v("hoch"), v("nwurzel")], logb: [v("log"), v("hoch", ["1", "0"])], ln: ["ln(", v("hoch", ["𝑒"])],
  vz: ["-", "log(", "A"], grad: ["°", undefined, "B"], invers: ["⁻¹", "!", "C"],
  sin: ["sin(", "sin⁻¹(", "D"], cos: ["cos(", "cos⁻¹(", "E"], tan: ["tan(", "tan⁻¹(", "F"],
  auf: ["(", v("abs")], zu: [")", ";", "𝑥"], sd: [undefined, undefined, "𝑦"], mplus: [undefined, undefined, "M"],
  mal: ["×", "nPr", "GCD("], durch: ["÷", "nCr", "LCM("], plus: ["+", "Pol(", "Int("], minus: ["−", "Rec(", "Intg("],
  "0": ["0", "Rnd(", "RndFix("], komma: [",", "Ran#", "RanInt("], exp: ["×₁₀", "π", "𝑒"], ans: ["Ans", "%"],
  "1": ["1"], "2": ["2"], "3": ["3"], "4": ["4"], "5": ["5"], "6": ["6"], "7": ["7"], "8": ["8"], "9": ["9"],
};
const VARIABLE: Partial<Record<Taste, string>> = {
  vz: "A", grad: "B", invers: "C", sin: "D", cos: "E", tan: "F", mplus: "M", zu: "x", sd: "y", x: "x",
};
/** Tasten für Menüpunkte: 1 bis 9, dann A bis F, M und x. */
const MENUETASTE: Partial<Record<Taste, number>> = {
  ...Object.fromEntries([..."123456789"].map((c, i) => [c, i])), vz: 9, grad: 10, invers: 11, sin: 12, cos: 13, tan: 14, mplus: 15, zu: 16, x: 16,
};
const MENUEZEICHEN = [..."123456789ABCDEFM", "𝑥"];
/** Nach einem Ergebnis setzen diese Zeichen die Rechnung mit Ans fort. */
const FORTSETZEN = new Set(["+", "−", "×", "÷", "÷R", "nPr", "nCr", "²", "³", "⁻¹", "!", "%", "×₁₀", "=", "≠", "<", ">", "≤", "≥", "and", "or", "xor", "xnor"]);
const BASISTASTE: Partial<Record<Taste, Basis>> = { quadrat: "DEC", hoch: "HEX", logb: "BIN", ln: "OCT" };
const BASISNAME: Record<Basis, string> = { DEC: "Dec", HEX: "Hex", BIN: "Bin", OCT: "Oct" };

/** Einstellungen, die nur Bedienung und Darstellung betreffen. */
interface Einstellungen {
  linear: boolean; praefixe: boolean; gemischt: boolean; haeufigkeit: boolean; auto: boolean; zellwert: boolean; zweiFunktionen: boolean;
  periode: boolean; tausender: boolean; klein: boolean; qr: 3 | 11; aus: 10 | 60; kontrast: number;
}
const WERK: Einstellungen = {
  linear: false, praefixe: false, gemischt: false, haeufigkeit: false, auto: true, zellwert: false, zweiFunktionen: false,
  periode: true, tausender: false, klein: false, qr: 11, aus: 10, kontrast: 0,
};
type Modus = "rechnen" | "basis" | "statistik" | "verteilung" | "blatt" | "tabellen" | "pruefen";
const MODUS: Modus[] = ["rechnen", "basis", "statistik", "verteilung", "blatt", "tabellen", "pruefen"];

interface Punkt { text: string; tun: () => void }
interface Haupt { art: "haupt"; wahl: number }
interface Menue { art: "menue"; seiten: Punkt[][]; seite: number; spalten: 1 | 2 | 3; klein: boolean; kopf?: string; fuss?: string; zurueck?: () => void }
interface Hinweis { art: "hinweis"; zeilen: string[]; danach: () => void; ac: () => void; zurueck?: boolean }
interface Zahl { art: "zahl"; text: string; tun: (n: number) => void }
interface Einfach { art: "kontrast" | "speicher" | "rechnen" | "basis" | "blatt" }
interface Formular { art: "formular"; titel: string; felder: { name: string; wert: Wert; neu?: Eingabe }[]; wahl: number; erste: number; zurueck: () => void; fertig: (w: Wert[]) => void }
interface Einzelwert { art: "wert"; kopf: string; wert: Wert; danach: () => void }
interface Gitter {
  art: "gitter"; kopf: string[]; titel?: string[]; z: number; s: number; erste: number; neu?: Eingabe; max: number;
  laenge: () => number; hole: (z: number, s: number) => Wert | "FEHLER" | undefined;
  setze?: (z: number, s: number, w: Wert) => void; loesche?: (z: number) => void; fertig?: () => void; ac: () => void;
}
interface Werte { art: "werte"; zeilen: [string, Wert][]; seite: number; kopf?: string; zurueck: () => void }
interface Funktion { art: "funktion"; n: 0 | 1 }
interface Fuellen { art: "fuellen"; formel: boolean; inhalt: Eingabe; zellen: Eingabe; frisch: boolean; wahl: 0 | 1 }
type Ansicht = Haupt | Menue | Hinweis | Zahl | Einfach | Formular | Einzelwert | Gitter | Werte | Funktion | Fuellen;
/** Ansichten, die sich über die Arbeit im Modus legen und danach wieder verschwinden. */
const UEBERLAGERT = new Set<Ansicht["art"]>(["haupt", "menue", "hinweis", "zahl", "kontrast", "speicher"]);

interface Ergebnis {
  wert?: Wert; fest?: string; form: "math" | "dezim" | "gemischt" | "periode" | "grad" | "eng" | "fakt"; schritt: number;
}
interface Verlauf { zeile: Zeile; ergebnis?: Ergebnis }
interface Blattstand {
  t: Tabelle; s: number; z: number; es: number; ez: number; neu?: Eingabe; auswahl?: { s: number; z: number };
  einfuegen?: { schneiden: boolean; von: string };
}

/** Was über einen Neustart der App hinweg weitergeht, ohne Werte, die sich neu berechnen lassen. */
interface Arbeit {
  ansicht?: Ansicht["art"]; n: 0 | 1; ein: Eingabestand; ergebnis?: Ergebnis; verlauf: Verlauf[]; stelle: number;
  gitter?: { z: number; s: number; erste: number; neu?: Eingabestand };
  basis?: Basis; basisWert?: number; basisAns?: number; stat?: { typ: number; x: Wert[]; y: Wert[]; h: Wert[] };
  blatt?: { zellen: ReturnType<Tabelle["inhalt"]>; s: number; z: number; es: number; ez: number; neu?: Eingabestand };
  funktionen?: Eingabestand[]; bereich?: Wert[];
  formular?: Formularstand; verteilung?: { name: string; liste?: Wert[]; formular?: Formularstand };
  abfrage?: { namen: string[]; n: number; neu?: Eingabestand };
}
interface Formularstand { wahl: number; erste: number; felder: { wert: Wert; neu?: Eingabestand }[] }
const sichereFormular = (f: Formular): Formularstand => ({ wahl: f.wahl, erste: f.erste, felder: f.felder.map((q) => ({ wert: q.wert, neu: q.neu?.sichere() })) });
function fuelleFormular(f: Formular, s: Formularstand): void {
  if (s.felder.length !== f.felder.length) return;
  f.wahl = s.wahl; f.erste = s.erste;
  s.felder.forEach((q, i) => { f.felder[i].wert = q.wert; f.felder[i].neu = q.neu && Eingabe.aus(true, q.neu); });
}

const an = (k: Kasten, x: number, y: number): Befehl[] => k.l.map((b) => ({ ...b, x: b.x + x, y: b.y + y }));
const gross = (s: string, x: number, zeile: number): Befehl[] => an(text(s), x, 13 + 16 * zeile);
const klein = (s: string, x: number, zeile: number): Befehl[] => an(text(s, "klein"), x, 9 + 10 * zeile);
const zelle = (s: number, z: number): string => String.fromCharCode(64 + s) + z;
const NULLWERT = ausDez(dez("0"));

export class Geraet {
  readonly r = new Rechner();
  private einst: Einstellungen = { ...WERK };
  private modus: Modus = "rechnen";
  private ansicht: Ansicht = { art: "rechnen" };
  private davor?: Ansicht;
  private shift = false;
  private alpha = false;
  private sto = false;
  private an = true;
  private ein = new Eingabe(false);
  private ergebnis?: Ergebnis;
  private verlauf: Verlauf[] = [];
  private stelle = -1;
  private rollX = 0;
  private rollY = 0;
  private rollE = 0;
  private abfrage?: { namen: string[]; n: number; neu?: Eingabe };
  private bestaetige?: () => void;
  private basis: Basis = "DEC";
  private basisWert?: number;
  private basisAns = 0;
  private stat: { typ: number; x: Wert[]; y: Wert[]; h: Wert[] } = { typ: 0, x: [], y: [], h: [] };
  private blatt: Blattstand = { t: new Tabelle(), s: 1, z: 1, es: 1, ez: 1 };
  /** Gewählte Verteilung mit ihren Werten, damit sie einen Neustart übersteht. */
  private verteilung?: { name: string; form?: Formular; liste?: { daten: Gitter; ks: Wert[] } };
  private funktionen: [Eingabe, Eingabe] = [new Eingabe(false), new Eingabe(false)];
  private bereich: Wert[] = [ausDez(dez("1")), ausDez(dez("5")), ausDez(dez("1"))];

  constructor(gespeichert?: string) { if (gespeichert) this.lade(gespeichert); }

  // --- Speichern über Neustarts hinweg -------------------------------------------------
  sichere(): string {
    return JSON.stringify(
      { setup: this.r.setup, speicher: this.r.speicher, einst: this.einst, modus: this.modus, arbeit: this.arbeit() },
      (_, w) => (typeof w === "bigint" ? `${w}n` : w),
    );
  }
  /**
   * Die angefangene Arbeit: Ein Handy beendet Apps im Hintergrund jederzeit, für den Benutzer war der Rechner aber nie aus.
   * Nach OFF bleibt wie am Gerät nur, was `schalteEin()` stehen lässt.
   */
  private arbeit(): Arbeit | undefined {
    if (!this.an) return undefined;
    const a = UEBERLAGERT.has(this.ansicht.art) ? this.davor : this.ansicht, b = this.blatt, m = this.modus;
    return {
      ansicht: a?.art, n: a?.art === "funktion" ? a.n : 0, ein: this.ein.sichere(), ergebnis: this.ergebnis, verlauf: this.verlauf.slice(-60), stelle: this.stelle < 0 ? -1 : Math.max(-1, this.stelle - Math.max(0, this.verlauf.length - 60)),
      ...(a?.art === "gitter" ? { gitter: { z: a.z, s: a.s, erste: a.erste, neu: a.neu?.sichere() } } : {}),
      ...(m === "basis" ? { basis: this.basis, basisWert: this.basisWert, basisAns: this.basisAns } : {}),
      ...(m === "statistik" ? { stat: this.stat } : {}),
      ...(m === "blatt" ? { blatt: { zellen: b.t.inhalt(), s: b.s, z: b.z, es: b.es, ez: b.ez, neu: b.neu?.sichere() } } : {}),
      ...(m === "tabellen" ? { funktionen: this.funktionen.map((e) => e.sichere()), bereich: this.bereich } : {}),
      ...(m === "tabellen" && a?.art === "formular" ? { formular: sichereFormular(a) } : {}),
      ...(m === "verteilung" && this.verteilung ? { verteilung: { name: this.verteilung.name, liste: this.verteilung.liste?.ks, formular: this.verteilung.form && sichereFormular(this.verteilung.form) } } : {}),
      ...(this.abfrage ? { abfrage: { ...this.abfrage, neu: this.abfrage.neu?.sichere() } } : {}),
    };
  }
  private setzeFort(o: Arbeit): void {
    const linear = !this.math;
    this.ein = Eingabe.aus(linear, o.ein);
    this.ergebnis = o.ergebnis; this.verlauf = o.verlauf; this.stelle = o.stelle;
    if (o.basis) { this.basis = o.basis; this.basisWert = o.basisWert; this.basisAns = o.basisAns ?? 0; }
    if (o.stat) {
      this.stat = o.stat;
      if (o.ansicht === "gitter" || o.ansicht === "werte" || o.ansicht === "wert") this.zeigeDaten();
      else if (o.ansicht === "rechnen" && o.stat.x.length) { this.davor = undefined; this.ansicht = { art: "rechnen" }; }
    }
    if (o.blatt) {
      const { zellen, neu, ...ort } = o.blatt;
      this.blatt.t.uebernimm(zellen);
      Object.assign(this.blatt, ort, { neu: neu && Eingabe.aus(true, neu) });
    }
    if (o.funktionen && o.bereich) {
      const f = o.funktionen.map((e) => Eingabe.aus(linear, e));
      this.funktionen = [f[0], f[1]]; this.bereich = o.bereich;
      const erste: Funktion = { art: "funktion", n: o.n };
      this.ansicht = erste;
      if (o.ansicht === "formular") {
        this.zeigeBereich(erste);
        if (o.formular) fuelleFormular(this.ansicht as unknown as Formular, o.formular);
      }
      if (o.ansicht === "gitter") this.zeigeWertetabelle(this.bereich);
    }
    if (o.verteilung) this.setzeVerteilungFort(o.verteilung, o.ansicht === "formular" || o.ansicht === "wert");
    if (o.abfrage) this.abfrage = { ...o.abfrage, neu: o.abfrage.neu && Eingabe.aus(true, o.abfrage.neu) };
    const a = this.ansicht;
    if (o.gitter && a.art === "gitter" && o.gitter.z <= a.laenge()) Object.assign(a, o.gitter, { neu: o.gitter.neu && Eingabe.aus(true, o.gitter.neu) });
  }
  /** Öffnet die Verteilung über ihr Menü und trägt die alten Werte ein; Ergebnisse rechnet „=“ neu aus. */
  private setzeVerteilungFort(o: NonNullable<Arbeit["verteilung"]>, imFormular: boolean): void {
    const waehle = (text: string): void => { if (this.ansicht.art === "menue") this.ansicht.seiten.flat().find((p) => p.text === text)?.tun(); };
    waehle(o.name);
    waehle(o.liste ? "Liste" : "Variable");
    const v = this.verteilung;
    if (v?.liste && o.liste) {
      const { daten } = v.liste;
      o.liste.forEach((w, z) => daten.setze!(z, 0, w));
      if (imFormular) daten.fertig!();
    }
    if (v?.form && o.formular) fuelleFormular(v.form, o.formular);
  }
  private lade(t: string): void {
    try {
      const o = JSON.parse(t, (_, w) => (typeof w === "string" && /^-?\d+n$/.test(w) ? BigInt(w.slice(0, -1)) : w));
      this.r.setup = { ...STANDARD, ...o.setup };
      this.r.speicher = o.speicher ?? {};
      this.einst = { ...WERK, ...o.einst };
      this.starte(MODUS.includes(o.modus) ? o.modus : "rechnen");
      if (o.arbeit) try { this.setzeFort(o.arbeit); } catch { this.verlauf = []; this.starte(this.modus); }
    } catch { /* Beschädigter Stand: mit Werkseinstellungen beginnen. */ }
  }
  /** Minuten ohne Tastendruck, nach denen sich das Gerät ausschaltet. */
  get ausNach(): number { return this.einst.aus; }
  /** ON wirkt im Betrieb wie aus- und wieder einschalten: Nur Modus, Einstellungen, Ans und Variablen bleiben. */
  private schalteEin(): void {
    this.an = true;
    this.bestaetige = undefined;
    this.verlauf = [];
    this.stat = { typ: 0, x: [], y: [], h: [] };
    this.basis = "DEC";
    this.bereich = [ausDez(dez("1")), ausDez(dez("5")), ausDez(dez("1"))];
    this.starte(this.modus);
  }
  schalteAus(): void { this.shift = this.alpha = false; this.leere(); this.an = false; }

  // --- Tasten --------------------------------------------------------------------------
  druecke(t: Taste): void {
    if (!this.an) { if (t === "on") this.schalteEin(); return; }
    if (t === "shift") { this.shift = !this.shift; this.alpha = false; return; }
    if (t === "alpha") { this.alpha = !this.alpha; this.shift = false; return; }
    const { shift, alpha } = this;
    this.shift = this.alpha = false;
    if (t === "on") { this.schalteEin(); return; }
    if (t === "ac" && shift) { this.schalteAus(); return; }
    if (t === "menu") { this.bestaetige = undefined; if (shift) this.zeigeSetup(); else this.lege({ art: "haupt", wahl: MODUS.indexOf(this.modus) }); return; }
    if (this.bestaetige) {
      if (t !== "gleich" && t !== "ac") return;
      const tun = this.bestaetige;
      this.bestaetige = undefined;
      if (t === "gleich") tun(); else this.zumDavor();
      return;
    }
    const a = this.ansicht;
    switch (a.art) {
      case "haupt": this.imHauptmenue(a, t); return;
      case "menue": this.imMenue(a, t); return;
      case "hinweis":
        if (t === "ac") a.ac(); else if (t === "links" || t === "rechts" || t === "gleich") a.danach();
        return;
      case "zahl": if (/^\d$/.test(t)) a.tun(Number(t)); else if (t === "ac") this.zumDavor(); else if (t === "links") this.zeigeSetup(); return;
      case "kontrast":
        if (t === "links" || t === "rechts") this.einst.kontrast = Math.max(-5, Math.min(5, this.einst.kontrast + (t === "links" ? -1 : 1)));
        if (t === "ac" || t === "gleich") this.zumDavor();
        return;
      case "speicher": if (t === "ac" || t === "gleich") this.zumDavor(); return;
    }
    if (shift && t === "9") { this.zeigeReset(); return; }
    if (shift && t === "sto") { this.lege({ art: "speicher" }); return; }
    if (shift && t === "optn") { this.hinweis(["QR Code", "", "In der App nicht", "verfügbar"]); return; }
    if (shift && t === "7" && this.modus !== "basis") { this.zeigeKonstanten(); return; }
    if (shift && t === "8" && this.modus !== "basis") { this.zeigeUmrechnungen(); return; }
    if (t === "optn") { this.zeigeOptn(); return; }
    switch (a.art) {
      case "formular": this.imFormular(a, t, shift, alpha); return;
      case "wert": if (t === "ac" || t === "gleich") a.danach(); return;
      case "werte": this.inWerten(a, t); return;
      case "gitter": this.imGitter(a, t, shift, alpha); return;
      case "funktion": this.inFunktion(a, t, shift, alpha); return;
      case "basis": this.inBasis(t, shift); return;
      case "blatt": this.imBlatt(t, shift, alpha); return;
      case "fuellen": this.beimFuellen(a, t, shift, alpha); return;
      default: this.beimRechnen(t, shift, alpha);
    }
  }
  private zeichen(t: Taste, shift: boolean, alpha: boolean): Zeichen | undefined { return SCHREIBT[t]?.[shift ? 1 : alpha ? 2 : 0]; }
  /** Gemeinsame Tasten aller Eingabefelder; false, wenn die Taste dort nichts bedeutet. */
  private imFeld(e: Eingabe, t: Taste, shift: boolean, alpha: boolean): boolean {
    if (t === "del") { if (shift) e.ins = true; else if (alpha) e.zurueck(); else e.loesche(); return true; }
    if (t === "links" || t === "rechts") { e.bewege(t); return true; }
    const z = this.zeichen(t, shift, alpha);
    if (z === undefined) return false;
    e.schreibe(z);
    return true;
  }
  /** Zeichen aus einem Menü (OPTN, CONST, CONV) an der Stelle einfügen, an der gerade eingegeben wird. */
  private gib(z: Zeichen): void {
    this.zumDavor();
    const a = this.ansicht;
    switch (a.art) {
      case "rechnen": if (this.abfrage) (this.abfrage.neu ??= new Eingabe(true)).schreibe(z); else this.schreibe(z); return;
      case "formular": (a.felder[a.wahl].neu ??= new Eingabe(true)).schreibe(z); return;
      case "gitter": if (a.setze) (a.neu ??= new Eingabe(true)).schreibe(z); return;
      case "funktion": this.funktionen[a.n].schreibe(z); return;
      case "basis": this.schreibeBasis(z as string); return;
      case "blatt": (this.blatt.neu ??= new Eingabe(true)).schreibe(z); return;
      case "fuellen": if (a.wahl === 0) a.inhalt.schreibe(z); return;
    }
  }
  private wert(e: Eingabe): Wert { return this.r.berechne(this.kern(e.zeile)); }
  private kern(z: Zeile): string { return kerntext(z, this.r.setup.winkel, this.modus === "blatt"); }

  // --- Berühren: für den Touch-Schalter der modernen Variante. Das Original nutzt nichts davon ---------------------------------
  /** Wo eingefügter Text landen würde, und in welcher Schreibweise; undefined, wenn gerade nichts einzugeben ist. */
  get nimmtText(): "math" | "linear" | "basis" | undefined {
    const a = this.ansicht;
    if (!this.an || this.sto || this.bestaetige) return undefined;
    switch (a.art) {
      case "rechnen": return this.abfrage || this.ein.linear ? "linear" : "math";
      case "basis": return "basis";
      case "funktion": return this.funktionen[a.n].linear ? "linear" : "math";
      case "formular": case "fuellen": case "blatt": return "linear";
      case "gitter": return a.setze ? "linear" : undefined;
      default: return undefined;
    }
  }
  /** Schaltet SHIFT oder ALPHA gezielt ein oder ohne Angabe aus; die Tasten selbst würden umschalten. */
  belege(t?: "shift" | "alpha"): void { this.shift = t === "shift"; this.alpha = t === "alpha"; }
  /** Alles, was sich gerade direkt wählen lässt. Der Zurück-Pfeil der Untermenüs ist weiter die Taste „links“ (status.links). */
  ziele(): Ziel[] { return this.flaechen().map(({ tun: _, ...z }, nr) => ({ nr, ...z })); }
  /** Wählt ein Ziel aus `ziele()`. */
  beruehre(nr: number): boolean {
    const f = this.flaechen()[nr];
    if (!f) return false;
    this.shift = this.alpha = false;
    f.tun();
    return true;
  }
  /** Tippen oder Ziehen an einem Punkt des Rasters: setzt erst den Cursor, sonst gilt das Ziel an dieser Stelle. */
  tippeAuf(x: number, y: number): boolean {
    if (this.setzeCursor(x, y)) return true;
    const i = this.flaechen().findIndex((f) => x >= f.x && x < f.x + f.b && y >= f.y && y < f.y + f.h);
    return i >= 0 && this.beruehre(i);
  }
  /** Setzt den Cursor an die nächste Stelle der Eingabe; false, wenn dort keine Eingabe steht. */
  setzeCursor(x: number, y: number): boolean {
    if (!this.an || !this.aktiveEingabe()) return false;
    if (this.ansicht.art === "rechnen" && this.ergebnis) {
      const k = setze(this.ergebnisZeile());
      if (y >= HOEHE - 3 - k.auf - k.ab) return false; // Dort steht das Ergebnis.
    }
    let nah: Stelle | undefined, weit = Infinity;
    for (const s of this.zeichneBild().stellen) {
      const dy = Math.max(s.y - y, y - s.y - s.h + 1, 0), w = Math.abs(s.x - x) + 3 * dy;
      if (dy <= 8 && w < weit) { nah = s; weit = w; }
    }
    return !!nah && this.setzeCursorAn(nah.zeile, nah.i);
  }
  /** Setzt den Cursor vor den i-ten Knoten einer Zeile aus `sicht()`. */
  setzeCursorAn(zeile: Zeile, i: number): boolean {
    const e = this.an ? this.aktiveEingabe() : undefined;
    if (!e) return false;
    this.shift = this.alpha = false;
    if (this.ansicht.art === "rechnen" && this.ergebnis) this.bearbeite(true);
    if (this.ansicht.art === "basis") this.basisWert = undefined;
    e.cur = { zeile, i };
    return true;
  }
  private aktiveEingabe(): Eingabe | undefined {
    const a = this.ansicht;
    switch (a.art) {
      case "rechnen": return this.abfrage ? this.abfrage.neu : this.ein.leer ? undefined : this.ein;
      case "basis": return this.ein.leer ? undefined : this.ein;
      case "funktion": return this.funktionen[a.n];
      case "formular": return a.felder[a.wahl].neu;
      case "gitter": return a.neu;
      case "blatt": return this.blatt.auswahl ? undefined : this.blatt.neu;
      case "fuellen": return a.wahl ? a.zellen : a.inhalt;
    }
  }
  /** Weg in Rasterpunkten, nach dem eine Wischbewegung einen Schritt von `scrolle()` auslösen soll; 0: dort nicht scrollbar. */
  schritt(): { x: number; y: number } {
    const a = this.ansicht;
    switch (a.art) {
      case "menue": return { x: 0, y: a.seiten.length > 1 ? 30 : 0 };
      case "werte": return { x: 0, y: a.zeilen.length > 6 ? 30 : 0 };
      case "formular": return { x: 0, y: a.felder.length > 3 ? 16 : 0 };
      case "gitter": return { x: 0, y: 10 };
      case "blatt": return { x: 42, y: 10 };
      case "rechnen": return { x: this.ergebnis && setze(this.ergebnisZeile()).b > BREITE ? 11 : 0, y: this.verlauf.length ? 30 : 0 };
      case "basis": return { x: 0, y: this.verlauf.length ? 30 : 0 };
      default: return { x: 0, y: 0 };
    }
  }
  /** Verschiebt den Ausschnitt um ganze Schritte; positiv heißt weiter rechts oder weiter unten. Die Auswahl bleibt. */
  scrolle(dx: number, dy: number): void {
    const a = this.ansicht, b = this.blatt, grenze = (n: number, von: number, bis: number): number => Math.max(von, Math.min(bis, n));
    switch (a.art) {
      case "menue": a.seite = grenze(a.seite + dy, 0, a.seiten.length - 1); return;
      case "werte": a.seite = grenze(a.seite + dy, 0, Math.ceil(a.zeilen.length / 6) - 1); return;
      case "formular": if (!a.felder[a.wahl].neu) a.erste = grenze(a.erste + dy, 0, Math.max(0, a.felder.length - 3)); return;
      case "gitter": a.erste = grenze(a.erste + dy, 0, Math.max(0, Math.min(a.laenge() + (a.setze ? 1 : 0), a.max) - 4)); return;
      case "blatt": b.es = grenze(b.es + dx, 1, 2); b.ez = grenze(b.ez + dy, 1, 42); return;
      case "rechnen":
        if (dx && this.ergebnis) this.rollE = grenze(this.rollE + 11 * dx, 0, Math.max(0, setze(this.ergebnisZeile()).b - BREITE));
      // Ohne waagrechte Bewegung blättern beide Rechenansichten im Verlauf.
      case "basis": if (dy && !this.abfrage) this.druecke(dy < 0 ? "oben" : "unten");
    }
  }
  private flaechen(): (Omit<Ziel, "nr"> & { tun: () => void })[] {
    const a = this.ansicht, l: (Omit<Ziel, "nr"> & { tun: () => void })[] = [];
    const dazu = (art: Ziel["art"], name: string, x: number, y: number, b: number, h: number, tun: () => void): void => { l.push({ art, name, x, y, b, h, tun }); };
    const taste = (name: string, t: Taste, x: number, y: number, b: number, h = 16): void => dazu("taste", name, x, y, b, h, () => this.druecke(t));
    if (!this.an) return l;
    switch (a.art) {
      case "haupt": MODI.forEach((m, i) => dazu("modus", m, 48 * (i % 4), i < 4 ? 0 : 24, 48, 24, () => this.starte(MODUS[i]))); break;
      case "menue": {
        const { spalten, breite, zeile, ab } = menuemass(a);
        a.seiten[a.seite].forEach((p, i) => dazu("menuepunkt", p.text, (i % spalten) * breite, (Math.floor(i / spalten) + ab) * zeile, spalten === 1 ? 188 : Math.min(breite, 188 - (i % spalten) * breite), zeile, p.tun));
        break;
      }
      case "hinweis": {
        const vor = l.length;
        a.zeilen.forEach((z, i) => {
          if (z.startsWith("[=]")) taste("Ja", "gleich", 0, 16 * i, BREITE);
          if (z.startsWith("[AC]")) taste("Abbrechen", "ac", 0, 16 * i, BREITE);
          if (z.startsWith("[◄]")) taste("Gehe zu", "rechts", 0, 16 * i, BREITE, 15);
        });
        if (l.length === vor) taste("Schließen", "ac", 0, 0, BREITE, HOEHE);
        break;
      }
      case "kontrast": taste("Hell", "links", 0, 31, 96, 32); taste("Dunkel", "rechts", 96, 31, 96, 32); break;
      case "speicher": taste("Schließen", "ac", 0, 0, BREITE, HOEHE); break;
      case "wert": taste("Zurück", "ac", 0, 0, BREITE, HOEHE); break;
      case "formular":
        a.felder.slice(a.erste, a.erste + 3).forEach((f, i) => dazu("zeile", f.name.trim(), 0, 16 * (i + 1), BREITE, 15, () => this.uebernimm(a.felder[a.wahl], () => { a.wahl = a.erste + i; })));
        break;
      case "fuellen": [a.formel ? "Formel" : "Wert", "Zellen"].forEach((n, i) => dazu("zeile", n, 0, 16 * (i + 1), BREITE, 15, () => { a.wahl = i as 0 | 1; })); break;
      case "gitter": {
        const letzte = Math.min(a.laenge() + (a.setze ? 1 : 0), a.max);
        for (let i = 0; i < 4 && a.erste + i < letzte; i++) a.kopf.forEach((k, s) => dazu("zelle", `${k} ${a.erste + i + 1}`, 21 + 42 * s, 10 * (i + 1), 41, 10, () => {
          const z = a.erste + i;
          this.uebernimm({ get neu() { return a.neu; }, set neu(e) { a.neu = e; }, set wert(w: Wert) { a.setze!(a.z, a.s, w); } }, () => { a.z = Math.min(z, Math.min(a.laenge(), a.max - 1)); a.s = s; });
        }));
        break;
      }
      case "blatt": {
        const b = this.blatt;
        for (let j = 0; j < 4 && b.ez + j <= 45; j++) for (let i = 0; i < 4 && b.es + i <= 5; i++) {
          const o = { s: b.es + i, z: b.ez + j }, name = zelle(o.s, o.z);
          dazu("zelle", name, 21 + 42 * i, 9 + 10 * j, 41, 10, () => {
            if (b.auswahl) { b.auswahl = o; return; }
            // In einer Formel fügt das Antippen den Zellnamen ein, sonst wird die Eingabe zuerst übernommen.
            const erstes = b.neu?.zeile[0];
            if (b.neu && erstes && !istVorlage(erstes) && erstes.c === "=") { for (const c of name) b.neu.schreibe(c); return; }
            if (b.neu) this.druecke("gleich");
            if (!b.neu && this.ansicht === a) Object.assign(b, o);
          });
        }
        if (b.auswahl || b.einfuegen) taste(b.auswahl ? "Einstellen" : "Einfügen", "gleich", 0, 49, BREITE, 14);
        break;
      }
    }
    return l;
  }
  /** Übernimmt eine angefangene Eingabe und wechselt dann zum angetippten Feld; bei einem Fehler bleibt alles stehen. */
  private uebernimm(f: { neu?: Eingabe; wert: Wert }, weiter: () => void): void {
    this.versuche(() => {
      if (f.neu && !f.neu.leer) f.wert = this.wert(f.neu);
      f.neu = undefined;
      weiter();
    });
  }

  // --- Modi und Ansichten ------------------------------------------------------------------
  private get math(): boolean { return !this.einst.linear && (this.modus === "rechnen" || this.modus === "pruefen" || this.modus === "tabellen"); }
  private leere(): void {
    this.ein = new Eingabe(!this.math);
    this.ergebnis = undefined; this.abfrage = undefined; this.basisWert = undefined;
    this.sto = false; this.stelle = -1; this.rollX = this.rollY = this.rollE = 0;
  }
  private starte(m: Modus): void {
    if (m !== this.modus) { this.verlauf = []; this.stat = { typ: 0, x: [], y: [], h: [] }; }
    this.modus = m;
    this.davor = undefined;
    this.leere();
    switch (m) {
      case "basis": this.ansicht = { art: "basis" }; break;
      case "statistik": this.ansicht = { art: "rechnen" }; this.zeigeTypen(); break;
      case "verteilung": this.ansicht = { art: "rechnen" }; this.zeigeVerteilungen(); break;
      case "blatt":
        this.blatt = { t: new Tabelle(this.r.setup), s: 1, z: 1, es: 1, ez: 1 };
        this.blatt.t.autoBerechnen = this.einst.auto;
        this.ansicht = { art: "blatt" };
        break;
      case "tabellen":
        this.funktionen = [new Eingabe(!this.math), new Eingabe(!this.math)];
        this.ansicht = { art: "funktion", n: 0 };
        break;
      default: this.ansicht = { art: "rechnen" };
    }
  }
  private lege(a: Ansicht): void {
    if (!UEBERLAGERT.has(this.ansicht.art)) this.davor = this.ansicht;
    this.ansicht = a;
  }
  private zumDavor(): void {
    const d = this.davor;
    this.davor = undefined;
    if (d) this.ansicht = d; else this.starte(this.modus);
  }
  /** Startauswahl von Statistik und Verteilungen: dahinter liegt noch nichts. */
  private startmenue(p: Punkt[][]): void { this.menue(p, { zurueck: undefined }); this.davor = undefined; }
  private menue(p: Punkt[][], o: Partial<Omit<Menue, "art" | "seiten">> = {}): void {
    this.lege({ art: "menue", seiten: p, seite: 0, spalten: 1, klein: false, ...o });
  }
  private hinweis(zeilen: string[]): void { this.lege({ art: "hinweis", zeilen, danach: () => this.zumDavor(), ac: () => this.zumDavor() }); }
  private imHauptmenue(a: Haupt, t: Taste): void {
    if (t === "ac") { this.zumDavor(); return; }
    const d = { links: -1, rechts: 1, oben: -4, unten: 4 }[t as string];
    if (d) { const w = a.wahl + d; if (w >= 0 && w < MODI.length) a.wahl = w; return; }
    if (t === "gleich") this.starte(MODUS[a.wahl]);
    else if (/^[1-7]$/.test(t)) this.starte(MODUS[Number(t) - 1]);
  }
  private imMenue(l: Menue, t: Taste): void {
    if (t === "ac") { if (this.davor) this.zumDavor(); return; }
    if (t === "links") { l.zurueck?.(); return; }
    if (t === "unten") { l.seite = Math.min(l.seiten.length - 1, l.seite + 1); return; }
    if (t === "oben") { l.seite = Math.max(0, l.seite - 1); return; }
    const n = MENUETASTE[t];
    if (n !== undefined) l.seiten[l.seite][n]?.tun();
  }
  private versuche(f: () => void): void {
    try { f(); } catch (e) {
      const art = e instanceof Rechenfehler ? e.art : e instanceof Zirkelbezug ? "Zirkelbezug" : e instanceof Speicherfehler ? "Speicherfehler" : "Syntaxfehler";
      this.lege({
        art: "hinweis", zeilen: [art, "", "[AC]   :Abbrechen", "[◄][►]:Gehe zu"], danach: () => this.zumDavor(),
        ac: () => { this.zumDavor(); if (this.ansicht.art === "rechnen" || this.ansicht.art === "basis") this.leere(); },
      });
    }
  }

  // --- Berechnungen, Berechn prüf und Statistik-Rechnungen -----------------------------------
  private beimRechnen(t: Taste, shift: boolean, alpha: boolean): void {
    if (this.abfrage) { this.beiAbfrage(t, shift, alpha); return; }
    if (this.sto) {
      this.sto = false;
      const n = VARIABLE[t];
      if (n) this.speichere(n);
      return;
    }
    if (t === "ac") { this.leere(); return; }
    if (t === "del") { if (this.ergebnis) this.bearbeite(true); else this.imFeld(this.ein, t, shift, alpha); return; }
    if (t === "links" || t === "rechts") { this.bewege(t); return; }
    if (t === "oben" || t === "unten") { this.hoehe(t); return; }
    if (t === "gleich") { this.werte(shift ? "dezim" : undefined); return; }
    if (t === "sto") { this.sto = true; return; }
    if (t === "mplus" && !alpha) { this.zuM(shift); return; }
    if (t === "calc" && !shift) { this.beginneCalc(); return; }
    const e = this.ergebnis;
    if (e?.wert) {
      const w = e.wert;
      if (t === "sd" && !alpha) { this.wechsle(shift); return; }
      if (t === "eng") {
        e.schritt = e.form === "eng" ? e.schritt + (shift ? -1 : 1) : shift ? -1 : 0;
        e.form = "eng"; return;
      }
      if (t === "grad" && !shift && !alpha) { e.form = e.form === "grad" ? "math" : "grad"; return; }
      if (t === "grad" && shift) {
        if (e.form === "fakt") e.form = "math";
        else if (w.w.m > 0n && zeige(w, STANDARD).form === "ganz") e.form = "fakt";
        return;
      }
    }
    const was = this.zeichen(t, shift, alpha);
    if (was !== undefined) this.schreibe(was);
  }
  private schreibe(z: Zeichen): void {
    if (this.ergebnis) {
      const fort = typeof z === "string" ? FORTSETZEN.has(z) || /^§[xy]\u0302/u.test(z.normalize("NFD")) || /^«.*▶/.test(z) : (z.v === "hoch" && !z.vor) || z.v === "bruch";
      this.leere();
      if (fort) this.ein.schreibe("Ans");
    }
    this.ein.schreibe(z);
  }
  /** Zurück in die Eingabe, Cursor am Ende oder am Anfang. */
  private bearbeite(ende: boolean): void {
    this.ergebnis = undefined; this.stelle = -1; this.rollX = this.rollY = this.rollE = 0;
    this.ein.cur = { zeile: this.ein.zeile, i: ende ? this.ein.zeile.length : 0 };
  }
  private bewege(t: "links" | "rechts"): void {
    if (!this.ergebnis) { this.ein.bewege(t); return; }
    const b = setze(this.ergebnisZeile()).b;
    if (b > BREITE) this.rollE = Math.max(0, Math.min(b - BREITE, this.rollE + (t === "rechts" ? 88 : -88)));
    else this.bearbeite(t === "links");
  }
  private hoehe(t: "oben" | "unten"): void {
    if (!this.ergebnis && this.ein.hoehe(t)) return;
    const n = this.verlauf.length;
    if (!n || (!this.ergebnis && !this.ein.leer)) return;
    const s = this.stelle < 0 ? (this.ergebnis ? n - 1 : n) : this.stelle, neu = s + (t === "oben" ? -1 : 1);
    if (neu < 0 || neu >= n) return;
    const h = this.verlauf[neu];
    this.ein = new Eingabe(!this.math, kopie(h.zeile));
    this.ergebnis = h.ergebnis && { ...h.ergebnis }; this.stelle = neu; this.rollX = this.rollY = this.rollE = 0;
  }
  private werte(form?: "dezim"): void {
    if (this.ergebnis) this.bearbeite(true);
    if (this.ein.leer) return;
    this.versuche(() => {
      const e = this.rechne(this.ein.zeile);
      if (form && e.wert) e.form = form;
      this.ergebnis = e;
      this.verlauf.push({ zeile: kopie(this.ein.zeile), ergebnis: { ...e } });
      if (this.verlauf.length > 30) this.verlauf.shift();
      this.stelle = -1; this.rollX = this.rollY = this.rollE = 0;
    });
  }
  private rechne(z: Zeile): Ergebnis {
    const winkel = this.r.setup.winkel, t = this.kern(this.modus === "statistik" ? this.mitStatistik(z) : z);
    if (this.modus === "pruefen") return { fest: pruefe(this.r, t) ? "Wahr" : "Falsch", form: "math", schritt: 0 };
    const teile = t.split(":");
    const s = teile[teile.length - 1], setup = this.r.setup;
    // Bei einem Fehler steht der Cursor nach "Gehe zu" an der fehlerhaften Stelle (Anleitung, Fehlermeldungen).
    let ab = 0;
    const amFehler = <T>(f: () => T): T => {
      try { return f(); } catch (e) {
        const x = alsText(z, winkel);
        const o = e instanceof Rechenfehler && e.stelle !== undefined && x.text === t ? x.ort.get(ab + e.stelle) : undefined;
        if (o && this.ein.zeile === z) this.ein.cur = { ...o };
        throw e;
      }
    };
    for (const v of teile.slice(0, -1)) { amFehler(() => this.r.rechne(v)); ab += v.length + 1; }
    const kreis = /^(Pol|Rec)\((.*?);(.*?)\)?$/.exec(s);
    if (kreis) {
      const [a, b] = [this.r.berechne(kreis[2]), this.r.berechne(kreis[3])];
      const p = kreis[1] === "Pol" ? pol(this.r, a, b) : rec(this.r, a, b);
      const [x, y] = "r" in p ? [p.r, p.winkel] : [p.x, p.y];
      const [n, m] = kreis[1] === "Pol" ? ["r", "θ"] : ["𝑥", "𝑦"];
      return { fest: `${n}=${dezimal(x.w, setup)};${m}=${dezimal(y.w, setup)}`, form: "dezim", schritt: 0 };
    }
    const q = amFehler(() => this.r.rechne(s));
    if (teile.length === 1 && t === alsText(z, winkel).text) this.ein = new Eingabe(this.ein.linear, mitKlammern(z, q.eingabe, winkel));
    if (q.rest) return { fest: `${zeige(q.rest.quotient, setup).text};R=${zeige(q.rest.rest, setup).text}`, wert: q.ergebnis, form: "math", schritt: 0 };
    const e: Ergebnis = { wert: q.ergebnis, form: q.ergebnis.grad ? "grad" : "math", schritt: 0 };
    if (this.einst.gemischt && e.form === "math" && this.gemischteZahl(q.ergebnis)) e.form = "gemischt";
    return e;
  }
  /** S⇔D: Lehrbuchform, bei Brüchen danach die Periode, dann die Dezimalzahl. */
  private wechsle(gemischt: boolean): void {
    const e = this.ergebnis!, bruch = this.gemischteZahl(e.wert!) ? "gemischt" : "math";
    e.fest = undefined;
    this.rollE = 0;
    if (gemischt) {
      if (bruch === "gemischt") e.form = e.form === "gemischt" ? "math" : "gemischt";
      return;
    }
    const start = this.einst.gemischt ? bruch : "math";
    if (e.form === "math" || e.form === "gemischt") e.form = this.einst.periode && periodisch(this.bruchVon(e.wert!)) ? "periode" : "dezim";
    else e.form = e.form === "periode" ? "dezim" : start;
  }
  private bruchVon(w: Wert): [string, bigint, bigint] | undefined {
    const m = /^(-?)(\d+)\/(\d+)$/.exec(zeige({ ...w, grad: false }, { ...this.r.setup, ausgabe: "Math" }).text);
    return m ? [m[1], BigInt(m[2]), BigInt(m[3])] : undefined;
  }
  private gemischteZahl(w: Wert): boolean { const b = this.bruchVon(w); return !!b && b[1] > b[2]; }
  private ergebnisZeile(): Zeile {
    const e = this.ergebnis!;
    if (e.fest) return ausFest(e.fest);
    const w = e.wert!, s = this.r.setup, b = this.bruchVon(w);
    const roh = zeige({ ...w, grad: false }, s);
    const linear = (...t: bigint[]): Zeile => [...`${b![0]}${t.join("⌟")}`].map((c) => ({ c }));
    switch (e.form) {
      case "dezim": return this.dezimalzeile(w.w);
      case "grad": return ausErgebnis(sexagesimal(w.w));
      case "eng": return ausErgebnis(eng(w.w, e.schritt));
      case "fakt": return primZeile(primfaktoren(w));
      case "periode": return periodisch(b) ?? this.dezimalzeile(w.w);
      case "gemischt":
        if (b && b[1] > b[2]) {
          if (this.einst.linear) return linear(b[1] / b[2], b[1] % b[2], b[2]);
          return [...ausErgebnis(b[0]), { v: "gemischt", f: [b[1] / b[2], b[1] % b[2], b[2]].map((n) => ausErgebnis(`${n}`)) }];
        }
    }
    if (roh.form === "ganz" || roh.form === "dezimal") return this.dezimalzeile(w.w);
    if (!this.einst.linear) return ausErgebnis(roh.text);
    return roh.form === "bruch" ? linear(b![1], b![2]) : this.dezimalzeile(w.w);
  }
  /** Dezimalzahl mit den Einstellungen Dezimalpräfixe und 1000er-Trennung. */
  private dezimalzeile(w: Dez): Zeile {
    let t = dezimal(w, this.r.setup), nach: Zeile = [];
    if (this.einst.praefixe && w.m !== 0n) {
      const [m, e] = eng(w).split("×10^"), p = Object.entries(PRAEFIXE).find(([, x]) => x === Number(e));
      if (p) { t = m; nach = [{ c: `‹${p[0]}›` }]; } else if (e === "0") t = m;
    }
    // Bei Fix 0 bleibt das Komma am Ende stehen, Tausender trennt eine schmale Lücke (Foto 26943).
    if (this.r.setup.format.art === "Fix" && this.r.setup.format.n === 0 && !/[,×]/.test(t)) t += ",";
    if (this.einst.tausender) t = t.replace(/^(-?)(\d+)/, (_, s: string, g: string) => s + g.replace(/\B(?=(\d{3})+$)/g, "\u202f"));
    return [...ausErgebnis(t), ...nach];
  }
  private ergebnisOderRechne(): Wert | undefined {
    if (!this.ergebnis) this.werte();
    return this.ansicht.art === "rechnen" ? this.ergebnis?.wert : undefined;
  }
  /** Hängt nach STO oder M+ das Zeichen an die Zeile. */
  private anhang(neu: boolean, ...c: string[]): void {
    this.ein = new Eingabe(this.ein.linear, [...(neu ? this.ein.zeile : [{ c: "Ans" }]), ...c.map((x) => ({ c: x }))]);
  }
  private speichere(n: string): void {
    const neu = !this.ergebnis;
    if (neu && this.ein.leer) return;
    const w = this.ergebnisOderRechne();
    if (!w) return;
    this.r.speicher[n] = { w: w.w, x: w.x };
    this.anhang(neu, "→", schraeg(n));
  }
  private zuM(minus: boolean): void {
    const neu = !this.ergebnis;
    if (neu && this.ein.leer) return;
    if (!this.ergebnisOderRechne()) return;
    this.r.speicher.M = this.r.berechne(minus ? "M−Ans" : "M+Ans");
    this.anhang(neu, minus ? "M−" : "M+");
  }
  private beginneCalc(): void {
    if (this.ergebnis) this.bearbeite(true);
    const namen: string[] = [];
    const suche = (z: Zeile): void => z.forEach((k) => {
      if (istVorlage(k)) { k.f.forEach(suche); return; }
      const n = k.c === "𝑥" ? "x" : k.c === "𝑦" ? "y" : k.c;
      if (/^[A-FMxy]$/.test(n) && !namen.includes(n)) namen.push(n);
    });
    suche(this.ein.zeile);
    if (!namen.length) { this.werte(); return; }
    this.abfrage = { namen, n: 0 };
  }
  private beiAbfrage(t: Taste, shift: boolean, alpha: boolean): void {
    const a = this.abfrage!;
    if (t === "ac") { this.abfrage = undefined; return; }
    if (t === "gleich") {
      this.versuche(() => {
        if (a.neu && !a.neu.leer) this.r.speicher[a.namen[a.n]] = this.wert(a.neu);
        a.neu = undefined;
        if (++a.n >= a.namen.length) { this.abfrage = undefined; this.werte(); }
      });
      return;
    }
    if (a.neu || this.zeichen(t, shift, alpha) !== undefined) this.imFeld(a.neu ??= new Eingabe(true), t, shift, alpha);
  }

  // --- SETUP, RESET, OPTN, CONST, CONV -----------------------------------------------------------
  private setze(s: Partial<Setup>, e: Partial<Einstellungen> = {}): () => void {
    return () => {
      const alt = this.einst;
      this.r.setup = { ...this.r.setup, ...s };
      this.einst = { ...alt, ...e };
      this.blatt.t["rechner"].setup = this.r.setup;
      this.blatt.t.autoBerechnen = this.einst.auto;
      if (alt.haeufigkeit !== this.einst.haeufigkeit && this.modus === "statistik") { this.stat = { ...this.stat, x: [], y: [], h: [] }; this.starte("statistik"); return; }
      if (alt.linear !== this.einst.linear || alt.zweiFunktionen !== this.einst.zweiFunktionen) { this.verlauf = []; this.starte(this.modus); return; }
      this.zumDavor();
    };
  }
  private zeigeSetup(seite = 0): void {
    const u = (text: string, p: [string, () => void][], o: Partial<Menue> = {}): Punkt =>
      ({ text, tun: () => this.menue([p.map(([t, tun]) => ({ text: t, tun }))], { zurueck: () => this.zeigeSetup(), ...o }) });
    const jaNein = (text: string, kopf: string, k: keyof Einstellungen): Punkt => u(text, [["Ein", this.setze({}, { [k]: true })], ["Aus", this.setze({}, { [k]: false })]], { kopf });
    const zahl = (text: string, art: "Fix" | "Sci" | "Norm", bis: string): [string, () => void] => [text, () => this.lege({
      art: "zahl", text: `${art}:${bis} wählen`, tun: (n) => { if (art !== "Norm" || n === 1 || n === 2) this.setze({ format: { art, n } as Setup["format"] })(); },
    })];
    this.menue([[
      u("Eingabe/Ausgabe", [
        ["Math −−> Math", this.setze({ ausgabe: "Math" }, { linear: false })], ["Math −−> Dezim.", this.setze({ ausgabe: "Dezim" }, { linear: false })],
        ["Lin. −−> Linear", this.setze({ ausgabe: "Math" }, { linear: true })], ["Lin. −−> Dezim.", this.setze({ ausgabe: "Dezim" }, { linear: true })],
      ]),
      u("Winkeleinheit", [["Gradmaß (D)", this.setze({ winkel: "D" })], ["Bogenmaß (R)", this.setze({ winkel: "R" })], ["Gon (G)", this.setze({ winkel: "G" })]]),
      u("Zahlenformat", [zahl("Fix", "Fix", "0~9"), zahl("Sci", "Sci", "0~9"), zahl("Norm", "Norm", "1~2")]),
      jaNein("Dezimalpräfixe", "Dezimalpräfixe?", "praefixe"),
    ], [
      u("Bruchergebnis", [["ab/c", this.setze({}, { gemischt: true })], ["d/c", this.setze({}, { gemischt: false })]]),
      jaNein("Statistik", "Häufigkeit ein?", "haeufigkeit"),
      u("Tabellenkalk.", [
        ["Autom. Berechn.", jaNein("", "Autom. Berechn.?", "auto").tun],
        ["Zelle anzeigen", u("", [["Formel", this.setze({}, { zellwert: false })], ["Wert", this.setze({}, { zellwert: true })]]).tun],
      ]),
      u("Tabellen", [["f(𝑥)", this.setze({}, { zweiFunktionen: false })], ["f(𝑥),g(𝑥)", this.setze({}, { zweiFunktionen: true })]]),
    ], [
      jaNein("Period. Darst.", "Period. Darst.?", "periode"),
      jaNein("1000er−Trennung", "1000er−Trennung?", "tausender"),
      u("Mehrzeilengröße", [["Normale Schrift", this.setze({}, { klein: false })], ["Kleine Schrift", this.setze({}, { klein: true })]]),
      u("QR Code", [["Version 3", this.setze({}, { qr: 3 })], ["Version 11", this.setze({}, { qr: 11 })]]),
    ], [
      u("Automat Aus", [["10 Min", this.setze({}, { aus: 10 })], ["60 Min", this.setze({}, { aus: 60 })]], { kopf: "Automat Aus", fuss: `Aktuell:${this.einst.aus} Min` }),
      { text: "Kontrast", tun: () => this.lege({ art: "kontrast" }) },
    ]], { seite });
  }
  private zeigeReset(): void {
    const frage = (name: string, tun: () => void): Punkt => ({
      text: name, tun: () => { this.hinweis([" Zurücksetzen OK?", name, "[=]   :Ja", "[AC]  :Abbrechen"]); this.bestaetige = () => { tun(); this.starte("rechnen"); }; },
    });
    const setup = (): void => { this.r.setup = { ...STANDARD }; this.einst = { ...WERK, kontrast: this.einst.kontrast }; };
    const speicher = (): void => { this.r.speicher = {}; };
    this.menue([[
      frage("Setupdaten", setup), frage("Speicher", speicher), frage("Alle initialis.", () => { setup(); speicher(); this.verlauf = []; }),
    ]], { kopf: "Zurücksetzen?" });
  }
  private zeichenliste(l: string[], o: Partial<Menue>, name = (s: string): string => s): void {
    this.menue([l.map((z) => ({ text: name(z), tun: () => this.gib(z) }))], o);
  }
  private zeigeKonstanten(seite = 0): void {
    this.menue(KONST_SEITEN.map((s, i) => s.map((k) => ({
      text: k, tun: () => this.zeichenliste(konstanten(k).map((n) => `«${n}»`), { spalten: 3, klein: true, zurueck: () => this.zeigeKonstanten(i) }),
    }))), { seite });
  }
  private zeigeUmrechnungen(seite = 0): void {
    this.menue(EINHEIT_SEITEN.map((s, i) => s.map((k) => ({
      text: k, tun: () => this.menue(umrechnungen(k).map((u) => u.map((n) => ({ text: `«${n}»`, tun: () => this.gib(`«${n}»`) }))),
        { spalten: 2, klein: true, zurueck: () => this.zeigeUmrechnungen(i) }),
    }))), { seite });
  }
  /** Die letzte OPTN-Seite ist in allen Modi außer Basis-N gleich. */
  private funktionsseite(): Punkt[] {
    const zurueck = (): void => this.zeigeOptn();
    return [
      { text: "Hyperbol. Fkt.", tun: () => this.zeichenliste(HYPERBEL, { spalten: 2, zurueck }, (s) => s.slice(0, -1)) },
      { text: "Winkeleinheit", tun: () => this.zeichenliste(WINKELZEICHEN, { spalten: 2, zurueck }) },
      { text: "Dezimalpräfixe", tun: () => this.zeichenliste(PRAEFIX_ZEICHEN.map((c) => `‹${c}›`), { spalten: 3, zurueck }) },
    ];
  }
  private zeigeOptn(): void {
    const w = this.funktionsseite();
    const zeichen = (l: string[], name = (s: string): string => s): Punkt[] => l.map((z) => ({ text: name(z), tun: () => this.gib(z) }));
    if (this.modus === "basis") {
      this.menue([zeichen(["Neg(", "Not(", "and", "or", "xor", "xnor"], (s) => s.replace("(", "")), zeichen(["d", "h", "b", "o"])], { spalten: 2 });
    } else if (this.modus === "pruefen") {
      this.menue([zeichen(VERGLEICHE), w], { spalten: 2 });
    } else if (this.modus === "statistik") this.zeigeStatistikOptn(w);
    else if (this.modus === "blatt") this.zeigeBlattOptn(w);
    else this.menue([w]);
  }

  // --- Basis-N --------------------------------------------------------------------------------------
  private schreibeBasis(c: string): void {
    if (this.basisWert !== undefined) { this.leere(); if (FORTSETZEN.has(c)) this.ein.schreibe("Ans"); }
    this.ein.schreibe(c);
  }
  private inBasis(t: Taste, shift: boolean): void {
    const b = BASISTASTE[t], fertig = this.basisWert !== undefined;
    if (b && !shift) { this.basis = b; return; }
    if (t === "ac") { this.leere(); return; }
    if (t === "gleich") {
      if (this.ein.leer) return;
      this.versuche(() => {
        this.basisWert = this.basisAns = rechneBasisN(this.ein.zeile.map((k) => (istVorlage(k) ? "" : k.c)).join(""), this.basis, this.basisAns);
        this.verlauf.push({ zeile: kopie(this.ein.zeile) });
      });
      return;
    }
    if (t === "oben" || t === "unten") {
      const n = this.verlauf.length, neu = (this.stelle < 0 ? n : this.stelle) + (t === "oben" ? -1 : 1);
      if ((this.ein.leer || this.stelle >= 0 || fertig) && neu >= 0 && neu < n) {
        const h = kopie(this.verlauf[neu].zeile);
        this.leere(); this.ein = new Eingabe(true, h); this.stelle = neu;
      }
      return;
    }
    if (t === "links" || t === "rechts" || t === "del") {
      if (fertig) { this.basisWert = undefined; this.bearbeite(t !== "rechts"); } else this.imFeld(this.ein, t, false, false);
      return;
    }
    const hex = this.basis === "HEX" ? VARIABLE[t] : undefined;
    if (hex && /^[A-F]$/.test(hex)) { this.schreibeBasis(hex); return; }
    const c = t === "vz" ? "-" : this.zeichen(t, false, false);
    if (typeof c === "string" && /^([\d+−×÷()-]|Ans)$/.test(c)) this.schreibeBasis(c);
  }

  // --- Statistik ---------------------------------------------------------------------------------------
  private zeigeTypen(zurueck?: () => void): void {
    const p = seiten(TYPEN.map(([text], typ) => ({
      text, tun: () => {
        if ((typ === 0) !== (this.stat.typ === 0)) this.stat = { typ, x: [], y: [], h: [] };
        this.stat.typ = typ;
        this.zeigeDaten();
      },
    })), 4);
    if (zurueck) this.menue(p, { zurueck }); else this.startmenue(p);
  }
  private zeigeDaten(): void {
    const s = this.stat, spalten = [s.x, ...(s.typ ? [s.y] : []), ...(this.einst.haeufigkeit ? [s.h] : [])];
    this.davor = undefined;
    this.ansicht = {
      art: "gitter", kopf: ["x", ...(s.typ ? ["y"] : []), ...(this.einst.haeufigkeit ? ["Freq"] : [])], z: 0, s: 0, erste: 0,
      max: [160, 80, 53][spalten.length - 1], laenge: () => s.x.length, hole: (z, n) => spalten[n][z],
      setze: (z, n, w) => {
        if (z >= s.x.length) { s.x.push(NULLWERT); s.y.push(NULLWERT); s.h.push(ausDez(dez("1"))); }
        spalten[n][z] = w;
      },
      loesche: (z) => { for (const l of [s.x, s.y, s.h]) l.splice(z, 1); },
      ac: () => { this.leere(); this.ansicht = { art: "rechnen" }; },
    };
  }
  private punkte(): { x: Dez; y: Dez; h: Dez }[] { const s = this.stat; return s.x.map((x, i) => ({ x: x.w, y: s.y[i].w, h: s.h[i].w })); }
  private kennzahlen(): [string, Wert][] {
    if (this.stat.typ) return Object.entries(zweiVariablen(this.punkte()));
    const p = this.punkte(), e = einVariable(p.map((q) => q.x), p.map((q) => q.h));
    return [
      ["x̄", e.mittel], ["Σx", e.summe], ["Σx²", e.quadratsumme], ["σ²x", e.varianz], ["σx", e.sigma],
      ...(e.s2 && e.s ? [["s²x", e.s2], ["sx", e.s]] as [string, Wert][] : []),
      ["n", e.n], ["min(x)", e.min], ["Q1", e.q1], ["Med", e.median], ["Q3", e.q3], ["max(x)", e.max],
    ];
  }
  private koeffizienten(): [string, Wert][] {
    const g = regression(TYPEN[this.stat.typ][1]!, this.punkte());
    return [["a", g.a], ["b", g.b], ...(g.c ? [["c", g.c]] as [string, Wert][] : g.r ? [["r", g.r]] as [string, Wert][] : [])];
  }
  private zeigeWerte(l: () => [string, Wert][], kopf?: string): void {
    this.zumDavor();
    const d = this.ansicht;
    this.versuche(() => { this.ansicht = { art: "werte", zeilen: l(), seite: 0, kopf, zurueck: () => { this.ansicht = d; } }; });
  }
  private inWerten(a: Werte, t: Taste): void {
    if (t === "ac" || t === "links" || t === "gleich") a.zurueck();
    if (t === "unten") a.seite = Math.min(Math.ceil(a.zeilen.length / 6) - 1, a.seite + 1);
    if (t === "oben") a.seite = Math.max(0, a.seite - 1);
  }
  private zeigeStatistikOptn(funktionen: Punkt[]): void {
    const zwei = this.stat.typ > 0, liste = this.ansicht.art === "gitter", zurueck = (): void => this.zeigeOptn();
    const typ: Punkt = { text: "Typ auswählen", tun: () => this.zeigeTypen(zurueck) };
    const kenn: Punkt = { text: zwei ? "2−Variab−Berech" : "1−Variab−Berech", tun: () => this.zeigeWerte(() => this.kennzahlen()) };
    const regr: Punkt[] = zwei ? [{ text: "Regression", tun: () => this.zeigeWerte(() => this.koeffizienten(), TYPEN[this.stat.typ][0]) }] : [];
    if (liste) {
      const g = this.ansicht as Gitter;
      const editor: Punkt = { text: "Editor", tun: () => this.menue([[
        { text: "Zeile einfügen", tun: () => { this.zumDavor(); const s = this.stat; if (g.z < s.x.length && s.x.length < g.max) { s.x.splice(g.z, 0, NULLWERT); s.y.splice(g.z, 0, NULLWERT); s.h.splice(g.z, 0, ausDez(dez("1"))); } } },
        { text: "Alles löschen", tun: () => { this.stat = { typ: this.stat.typ, x: [], y: [], h: [] }; this.zeigeDaten(); } },
      ]], { zurueck }) };
      const rechnen: Punkt = { text: "Statistik−Rechn", tun: () => { this.zumDavor(); g.ac(); } };
      this.menue([...seiten([typ, editor, kenn, ...regr, rechnen], 4), funktionen]);
      return;
    }
    // Fotos 26917 bis 26919; Regression und die Untermenüs nach der Anleitung.
    const gruppe = (text: string, l: string[]): Punkt => ({ text, tun: () => this.menue(seiten(l.map((n) => ({ text: `§${n}`, tun: () => this.gib(`§${n}`) })), 8), { spalten: 2, zurueck }) });
    this.menue([[typ, kenn, ...regr, { text: "Daten", tun: () => this.zeigeDaten() }], [
      gruppe("Addition", zwei ? ["Σx", "Σx²", "Σy", "Σy²", "Σxy", "Σx³", "Σx²y", "Σx⁴"] : ["Σx", "Σx²"]),
      gruppe("Variable", ["x̄", "σ²x", "σx", "s²x", "sx", "n", ...(zwei ? ["ȳ", "σ²y", "σy", "s²y", "sy"] : [])]),
      gruppe("Minimum/Maximum", zwei ? ["min(x)", "max(x)", "min(y)", "max(y)"] : ["min(x)", "Q1", "Med", "Q3", "max(x)"]),
      ...(zwei ? [gruppe("Regression", this.stat.typ === 2 ? ["a", "b", "c", "x̂1", "x̂2", "ŷ"] : ["a", "b", "r", "x̂", "ŷ"])] : []),
    ], funktionen]);
  }
  /** Ersetzt Größen wie σx oder 5ŷ durch ihre Werte. */
  private mitStatistik(z: Zeile): Zeile {
    const l: Zeile = [];
    let alle: Map<string, Wert> | undefined;
    for (const k of z) {
      if (istVorlage(k) || !k.c.startsWith("§")) { l.push(k); continue; }
      const n = k.c.slice(1), s = /^([xy])\u0302([12]?)$/u.exec(n.normalize("NFD"));
      let w: Wert | undefined;
      if (s) {
        const anzahl = linksVon(l, l.length);
        if (!anzahl) throw new Rechenfehler("Syntaxfehler");
        const x = this.r.berechne(this.kern(l.splice(l.length - anzahl))).w, g = regression(TYPEN[this.stat.typ][1]!, this.punkte());
        w = s[1] === "y" ? g.y(x) : g.x(x)[s[2] === "2" ? 1 : 0];
      } else {
        alle ??= new Map([...this.kennzahlen(), ...(/^[abcr]$/.test(n) ? this.koeffizienten() : [])]);
        w = alle.get(n) ?? new Map(this.koeffizientenSicher()).get(n);
      }
      if (!w) throw new Rechenfehler("Mathem. Fehler");
      l.push({ c: `(${w.w.m < 0n ? "−" : ""}${w.w.m < 0n ? -w.w.m : w.w.m}ᴇ${w.w.e})` });
    }
    return l;
  }
  private koeffizientenSicher(): [string, Wert][] { return this.stat.typ ? this.koeffizienten() : []; }

  // --- Listen: Statistikdaten, Werte der Verteilungen, Wertetabelle ----------------------------------------
  private imGitter(g: Gitter, t: Taste, shift: boolean, alpha: boolean): void {
    if (g.neu) {
      if (t === "ac") { g.neu = undefined; return; }
      if (t === "gleich") {
        this.versuche(() => {
          if (!g.neu!.leer) g.setze!(g.z, g.s, this.wert(g.neu!));
          g.neu = undefined;
          this.imGitterWeiter(g, 1);
        });
        return;
      }
      this.imFeld(g.neu, t, shift, alpha);
      return;
    }
    if (t === "ac") { g.ac(); return; }
    if (t === "gleich") { if (g.fertig) g.fertig(); else this.imGitterWeiter(g, 1); return; }
    if (t === "oben" || t === "unten") { this.imGitterWeiter(g, t === "oben" ? -1 : 1); return; }
    if (t === "links" || t === "rechts") { g.s = Math.max(0, Math.min(g.kopf.length - 1, g.s + (t === "links" ? -1 : 1))); return; }
    if (t === "del") { if (g.z < g.laenge()) g.loesche?.(g.z); return; }
    const z = this.zeichen(t, shift, alpha);
    if (z !== undefined && g.setze && g.z < g.max) { g.neu = new Eingabe(true); g.neu.schreibe(z); }
  }
  private imGitterWeiter(g: Gitter, d: number): void {
    g.z = Math.max(0, Math.min(Math.min(g.laenge(), g.max - 1), g.z + d));
    if (!g.setze) g.z = Math.min(g.z, g.laenge() - 1);
    if (g.z < g.erste) g.erste = g.z;
    if (g.z > g.erste + 3) g.erste = g.z - 3;
  }

  // --- Verteilungen --------------------------------------------------------------------------------------------
  private zeigeVerteilungen(): void {
    this.verteilung = undefined;
    const ganz = (w: Wert): number => {
      if (w.w.e < 0 || w.w.m < 0n) throw new Rechenfehler("Mathem. Fehler");
      return Number(w.w.m) * 10 ** w.w.e;
    };
    type Rechne = (w: Wert[]) => Wert;
    const zurueck = (): void => this.zeigeVerteilungen();
    const formular = (titel: string, namen: string, vorgabe: string, fertig: (w: Wert[]) => void, ende: () => void): void => {
      this.davor = undefined;
      const form: Formular = {
        art: "formular", titel, wahl: 0, erste: 0, zurueck: ende, fertig,
        felder: namen.split(" ").map((name, i) => ({ name, wert: ausDez(dez(vorgabe.split(" ")[i])) })),
      };
      this.verteilung = { name: titel, liste: this.verteilung?.liste, form };
      this.ansicht = form;
    };
    const variable = (titel: string, namen: string, vorgabe: string, kopf: string, rechne: Rechne) => (): void => formular(titel, namen, vorgabe, (w) => {
      const f = this.ansicht, wert = rechne(w);
      this.r.speicher.Ans = wert;
      this.ansicht = { art: "wert", kopf, wert, danach: () => { this.ansicht = f; } };
    }, zurueck);
    /** Listen gibt es nur für Binomial und Poisson (Fotos 26846 bis 26854). */
    const liste = (titel: string[], name: string, namen: string, vorgabe: string, rechne: Rechne) => (): void => {
      const ks: Wert[] = [];
      let ps: (Wert | "FEHLER")[] = [];
      const daten: Gitter = {
        art: "gitter", kopf: ["k", "P"], titel, z: 0, s: 0, erste: 0, max: 45, laenge: () => ks.length, ac: zurueck,
        hole: (z, s) => (s ? ps[z] : ks[z]),
        setze: (z, s, w) => { if (s) return; ks[z] = w; ps = []; },
        loesche: (z) => { ks.splice(z, 1); ps = []; },
        fertig: () => {
          if (!ks.length) return;
          formular(name, namen.slice(2), vorgabe.slice(2), (w) => {
            ps = ks.map((k) => { try { return rechne([k, ...w]); } catch (e) { if (e instanceof Rechenfehler) return "FEHLER"; throw e; } });
            daten.z = daten.erste = 0; daten.s = 1;
            this.ansicht = daten;
          }, () => { this.ansicht = daten; });
        },
      };
      this.davor = undefined;
      this.verteilung = { name, liste: { daten, ks } };
      this.ansicht = daten;
    };
    const direkt = (name: string, namen: string, vorgabe: string, kopf: string, rechne: Rechne): Punkt => ({ text: name, tun: variable(name, namen, vorgabe, kopf, rechne) });
    const beides = (name: string, titel: string[], namen: string, vorgabe: string, rechne: Rechne): Punkt => ({
      text: name, tun: () => {
        this.menue([[{ text: "Liste", tun: liste(titel, name, namen, vorgabe, rechne) }, { text: "Variable", tun: variable(name, namen, vorgabe, "P=", rechne) }]], { zurueck });
      },
    });
    this.startmenue(seiten([
      direkt("Normal−Dichte", "𝑥 σ μ", "0 1 0", "p=", ([x, s, m]) => normalDichte(x.w, s.w, m.w)),
      direkt("Kumul. Normal−V", "Untere Obere σ μ", "0 0 1 0", "P=", ([a, b, s, m]) => normalKumuliert(a.w, b.w, s.w, m.w)),
      direkt("Inv. Normal−V.", "Fläche σ μ", "0 1 0", "𝑥Inv=", ([a, s, m]) => normalInvers(a.w, s.w, m.w)),
      beides("Binomial−Dichte", ["Binomial", "Dichte"], "k n p", "0 0 0", ([k, n, p]) => binomialDichte(ganz(k), ganz(n), p.w)),
      beides("Kumul. Binom.−V", ["Kumul.", "Binom.−V"], "k n p", "0 0 0", ([k, n, p]) => binomialKumuliert(ganz(k), ganz(n), p.w)),
      beides("Poisson−Dichte", ["Poisson−", "Dichte"], "k μ", "0 0", ([k, m]) => poissonDichte(ganz(k), m.w)),
      beides("Kumul.Poisson−V", ["Kumul.", "Poiss.−V"], "k μ", "0 0", ([k, m]) => poissonKumuliert(ganz(k), m.w)),
    ], 4));
  }
  private imFormular(f: Formular, t: Taste, shift: boolean, alpha: boolean): void {
    const feld = f.felder[f.wahl];
    const gehe = (n: number): void => {
      f.wahl = Math.max(0, Math.min(f.felder.length - 1, n));
      if (f.wahl < f.erste) f.erste = f.wahl;
      if (f.wahl > f.erste + 2) f.erste = f.wahl - 2;
    };
    if (t === "ac") { if (feld.neu) feld.neu = undefined; else f.zurueck(); return; }
    if (t === "oben" || t === "unten") { feld.neu = undefined; gehe(f.wahl + (t === "oben" ? -1 : 1)); return; }
    if (t === "gleich") {
      this.versuche(() => {
        const letztes = f.wahl === f.felder.length - 1;
        if (feld.neu) {
          if (!feld.neu.leer) feld.wert = this.wert(feld.neu);
          feld.neu = undefined;
          if (!letztes) gehe(f.wahl + 1);
        } else if (letztes) f.fertig(f.felder.map((x) => x.wert));
        else gehe(f.wahl + 1);
      });
      return;
    }
    if (feld.neu) this.imFeld(feld.neu, t, shift, alpha);
    else {
      const z = this.zeichen(t, shift, alpha);
      if (z !== undefined) { feld.neu = new Eingabe(true); feld.neu.schreibe(z); }
    }
  }

  // --- Tabellen -----------------------------------------------------------------------------------------------------
  private inFunktion(a: Funktion, t: Taste, shift: boolean, alpha: boolean): void {
    const e = this.funktionen[a.n];
    if (t === "ac") { this.funktionen[a.n] = new Eingabe(e.linear); this.rollX = this.rollY = 0; return; }
    if (t === "oben" || t === "unten") { e.hoehe(t); return; }
    if (t === "gleich") {
      this.rollX = this.rollY = 0;
      this.versuche(() => {
        if (e.leer && a.n === 0) return;
        if (!e.leer) this.r.funktion(this.kern(e.zeile));
        if (a.n === 0 && this.einst.zweiFunktionen) this.ansicht = { art: "funktion", n: 1 }; else this.zeigeBereich(a);
      });
      return;
    }
    this.imFeld(e, t, shift, alpha);
  }
  private zeigeBereich(von: Funktion): void {
    this.ansicht = {
      art: "formular", titel: "Tabellenbereich", wahl: 0, erste: 0, zurueck: () => { this.ansicht = von; },
      felder: [" Start", " Ende", " Inkre"].map((name, i) => ({ name, wert: this.bereich[i] })),
      fertig: (w) => { this.bereich = w; this.zeigeWertetabelle(w); },
    };
  }
  private zeigeWertetabelle([a, b, c]: Wert[]): void {
    const [f, g] = this.funktionen.map((e) => (e.leer ? undefined : this.kern(e.zeile)));
    const zwei = this.einst.zweiFunktionen && g !== undefined;
    let l;
    try { l = wertetabelle(this.r, f!, a.w, b.w, c.w, zwei ? g : undefined); } catch (e) {
      throw e instanceof Rechenfehler && e.art === "Argumentfehler" && c.w.m !== 0n ? new Rechenfehler("Bereichsfehler" as Rechenfehler["art"]) : e;
    }
    const zeilen = l;
    this.ansicht = {
      art: "gitter", kopf: ["𝑥", "f(𝑥)", ...(zwei ? ["g(𝑥)"] : [])], z: 0, s: 0, erste: 0, max: zwei ? 30 : 45, laenge: () => zeilen.length,
      hole: (z, s) => (s === 0 ? zeilen[z]?.x : s === 1 ? zeilen[z]?.f : zeilen[z]?.g),
      setze: (z, s, w) => { if (s === 0) zeilen[z] = wertetabelle(this.r, f!, w.w, w.w, dez("1"), zwei ? g : undefined)[0]; },
      ac: () => { this.ansicht = { art: "funktion", n: 0 }; },
    };
  }

  // --- Tabellenkalkulation ---------------------------------------------------------------------------------------------
  private zeigeBlattOptn(funktionen: Punkt[]): void {
    const b = this.blatt, hier = zelle(b.s, b.z), p = (text: string, tun: () => void): Punkt => ({ text, tun: () => { this.zumDavor(); tun(); } });
    const einfuegen: Punkt[][] = [
      [{ text: "$", tun: () => this.gib("$") }, p("Zell−Auswahl", () => {
        if (this.ansicht.art === "blatt") { b.neu ??= new Eingabe(true); b.auswahl = { s: b.s, z: b.z }; }
      })],
      BEREICHE.map(([text, c]) => ({ text, tun: () => this.gib(c) })), funktionen,
    ];
    if (b.neu || this.ansicht.art !== "blatt") { this.menue(einfuegen); return; }
    const fuelle = (formel: boolean) => (): void => {
      this.ansicht = { art: "fuellen", formel, inhalt: new Eingabe(true), zellen: new Eingabe(true, [...`${hier}:${hier}`].map((c) => ({ c }))), frisch: true, wahl: 0 };
    };
    this.menue([[
      p("Formel füllen", fuelle(true)), p("Wert füllen", fuelle(false)), p("Zelle bearbeit.", () => {
        const f = b.t.formel(hier), w = b.t.wert(hier);
        b.neu = new Eingabe(true, f ? blattzeile(f) : w && w !== "ERROR" ? ausErgebnis(dezimal(w.w, STANDARD)) : []);
      }),
      { text: "Freier Speicher", tun: () => this.lege({ art: "hinweis", zeilen: [`${this.freierSpeicher()} Bytes frei`], danach: () => this.zeigeOptn(), ac: () => this.zumDavor(), zurueck: true }) },
    ], [
      p("Ausschn.&Einf.", () => { b.einfuegen = { schneiden: true, von: hier }; }), p("Kopier.&Einfüg", () => { b.einfuegen = { schneiden: false, von: hier }; }),
      p("Alles löschen", () => b.t.allesLoeschen()), p("Neu berechnen", () => this.versuche(() => b.t.neuBerechnen())),
    ], ...einfuegen]);
  }
  /** Laut Anleitung: 1700 Bytes, eine Konstante belegt 10, eine Formel ihre Länge und 11 dazu. */
  private freierSpeicher(): number {
    let n = 1700;
    for (let s = 1; s <= 5; s++) for (let z = 1; z <= 45; z++) {
      const f = this.blatt.t.formel(zelle(s, z));
      if (f) n -= zellen(f).length + 10; else if (this.blatt.t.wert(zelle(s, z))) n -= 10;
    }
    return n;
  }
  private blattText(e: Eingabe): string {
    const t = this.kern(e.zeile);
    if (t.startsWith("=") && zellen(t).length > 50) throw new Speicherfehler();
    return t;
  }
  private geheZu(o: { s: number; z: number }, t: Taste): void {
    const b = this.blatt;
    o.s = Math.max(1, Math.min(5, o.s + (t === "links" ? -1 : t === "rechts" ? 1 : 0)));
    o.z = Math.max(1, Math.min(45, o.z + (t === "oben" ? -1 : t === "unten" ? 1 : 0)));
    if (o.s < b.es) b.es = o.s; else if (o.s > b.es + 3) b.es = o.s - 3;
    if (o.z < b.ez) b.ez = o.z; else if (o.z > b.ez + 3) b.ez = o.z - 3;
  }
  private imBlatt(t: Taste, shift: boolean, alpha: boolean): void {
    const b = this.blatt, pfeil = t === "oben" || t === "unten" || t === "links" || t === "rechts";
    if (b.auswahl && b.neu) {
      if (pfeil) this.geheZu(b.auswahl, t);
      if (t === "gleich") for (const c of zelle(b.auswahl.s, b.auswahl.z)) b.neu.schreibe(c);
      if (t === "gleich" || t === "ac") { b.auswahl = undefined; this.geheZu(b, "on"); }
      return;
    }
    if (b.neu) {
      if (t === "ac") { b.neu = undefined; return; }
      if (t === "gleich") {
        if (b.neu.leer) { b.neu = undefined; return; }
        this.versuche(() => {
          if (this.freierSpeicher() < 21) throw new Speicherfehler();
          b.t.setze(zelle(b.s, b.z), this.blattText(b.neu!));
          b.neu = undefined;
          this.geheZu(b, "unten");
        });
        return;
      }
      this.imFeld(b.neu, t, shift, alpha);
      return;
    }
    if (pfeil) { this.geheZu(b, t); return; }
    if (b.einfuegen) {
      const { schneiden, von } = b.einfuegen, nach = zelle(b.s, b.z);
      if (t === "ac") b.einfuegen = undefined;
      if (t === "gleich") {
        if (schneiden) b.einfuegen = undefined;
        this.versuche(() => { if (von !== nach) { if (schneiden) b.t.verschiebeZelle(von, nach); else b.t.kopiere(von, nach); } });
      }
      return;
    }
    if (t === "del") { b.t.loesche(zelle(b.s, b.z)); return; }
    if (t === "gleich" && !shift) { this.geheZu(b, "unten"); return; }
    const z = this.zeichen(t, shift, alpha);
    if (z !== undefined) { b.neu = new Eingabe(true); b.neu.schreibe(z); }
  }
  private beimFuellen(a: Fuellen, t: Taste, shift: boolean, alpha: boolean): void {
    if (t === "ac") { this.ansicht = { art: "blatt" }; return; }
    if (t === "oben" || t === "unten") { a.wahl = t === "oben" ? 0 : 1; return; }
    if (t === "gleich") {
      if (a.wahl === 0) { if (!a.inhalt.leer) a.wahl = 1; return; }
      this.versuche(() => {
        const was = this.blattText(a.inhalt).replace(/^=/, ""), wo = this.kern(a.zellen.zeile);
        if (!was || !/^[A-E]\d+(:[A-E]\d+)?$/.test(wo)) throw new Rechenfehler(was ? ("Bereichsfehler" as Rechenfehler["art"]) : "Syntaxfehler");
        if (a.formel) this.blatt.t.fuelleFormel(was, wo); else this.blatt.t.fuelleWert(was, wo);
        this.ansicht = { art: "blatt" };
        if (this.freierSpeicher() < 0) { this.blatt.t.allesLoeschen(); throw new Speicherfehler(); }
      });
      return;
    }
    if (a.wahl === 0) { this.imFeld(a.inhalt, t, shift, alpha); return; }
    if (a.frisch && this.zeichen(t, shift, alpha) !== undefined) a.zellen = new Eingabe(true);
    a.frisch = false;
    this.imFeld(a.zellen, t, shift, alpha);
  }

  // --- Bild ---------------------------------------------------------------------------------------------------------------
  bild(): Bild { const { stellen: _, ...b } = this.zeichneBild(); return b; }
  sicht(): Sicht {
    const a = this.ansicht, s = this.r.setup, feld = (e: Eingabe, name?: string, aktiv = true): Feldsicht => ({ zeile: e.zeile, cur: aktiv ? e.cur : undefined, name });
    const wert = (w: Wert | "FEHLER" | "ERROR", z?: Zeile): Zeile => (typeof w === "string" ? alsZeichen("ERROR") : z ?? this.dezimalzeile(w.w));
    if (!this.an) return { art: "aus" };
    switch (a.art) {
      case "haupt": return { art: "haupt", wahl: a.wahl };
      case "menue": return { art: "menue", seiten: a.seiten.map((p) => p.map((q) => q.text)), seite: a.seite, spalten: menuemass(a).spalten, klein: a.klein, kopf: a.kopf, fuss: a.fuss };
      case "hinweis": return { art: "text", zeilen: a.zeilen };
      case "zahl": return { art: "text", zeilen: ["1:Fix", "2:Sci", "3:Norm", a.text] };
      case "kontrast": return { art: "kontrast" };
      case "speicher": return { art: "speicher", werte: ["A", "B", "C", "D", "E", "F", "M", "x", "y"].map((n) => ({ name: schraeg(n), zeile: kurzzeile(this.r.speicher[n]?.w ?? NULLWERT.w, 10) })) };
      case "formular":
        return { art: "formular", titel: a.titel, wahl: a.wahl, erste: a.erste, felder: a.felder.map((f) => (f.neu ? feld(f.neu, f.name.trim()) : { name: f.name.trim(), zeile: this.dezimalzeile(f.wert.w) })) };
      case "fuellen":
        return { art: "formular", titel: a.formel ? "Formel füllen" : "Wert füllen", wahl: a.wahl, erste: 0, felder: [feld(a.inhalt, a.formel ? "Formel" : "Wert", a.wahl === 0), feld(a.zellen, "Zellen", a.wahl === 1)] };
      case "wert": return { art: "rechnung", ein: { zeile: alsZeichen(a.kopf) }, linear: true, ergebnis: this.dezimalzeile(a.wert.w), ergebnisNr: 0 };
      case "werte":
        return { art: "werte", kopf: a.kopf, seite: a.seite, seiten: Math.ceil(a.zeilen.length / 6), werte: a.zeilen.slice(6 * a.seite, 6 * a.seite + 6).map(([name, w]) => ({ name, zeile: ausErgebnis(zeigeListe(w, s)) })) };
      case "funktion": return { art: "rechnung", vor: a.n ? "g(𝑥)=" : "f(𝑥)=", ein: feld(this.funktionen[a.n]), linear: this.funktionen[a.n].linear, ergebnisNr: 0 };
      case "basis": {
        const fertig = this.basisWert !== undefined;
        return { art: "rechnung", kopf: `[${BASISNAME[this.basis]}]`, ein: feld(this.ein, undefined, !fertig), linear: true, ergebnis: fertig ? alsZeichen(zeigeBasisN(this.basisWert!, this.basis)) : undefined, ergebnisNr: this.verlauf.length };
      }
      case "gitter": {
        const zeilen = [0, 1, 2, 3].map((i) => ({ nr: a.erste + i + 1, zellen: a.kopf.map((_, n) => { const w = a.hole(a.erste + i, n); return w === undefined ? undefined : wert(w, w === "FEHLER" ? undefined : kurzzeile(w.w, 6)); }) }));
        const w = a.hole(a.z, a.s);
        return { art: "gitter", erste: a.erste, anzahl: Math.min(a.laenge() + (a.setze ? 1 : 0), a.max), blatt: false, spalten: a.kopf, titel: a.titel, zeilen, z: a.z - a.erste, s: a.s, unten: a.neu ? feld(a.neu) : w ? { zeile: wert(w) } : undefined };
      }
      case "blatt": {
        const b = this.blatt, o = b.auswahl ?? b, hier = zelle(b.s, b.z), f = b.t.formel(hier), w = b.t.wert(hier), vier = [0, 1, 2, 3];
        const unten = b.neu ? feld(b.neu) : f && !this.einst.zellwert ? { zeile: blattzeile(f) } : w ? { zeile: wert(w, w === "ERROR" ? undefined : ausErgebnis(zeigeZelle(w, s))) } : undefined;
        return {
          art: "gitter", erste: b.ez - 1, anzahl: 45, blatt: true, spalten: vier.map((i) => String.fromCharCode(64 + b.es + i)), z: o.z - b.ez, s: o.s - b.es, unten,
          zeilen: vier.map((j) => ({ nr: b.ez + j, zellen: vier.map((i) => { const q = b.t.wert(zelle(b.es + i, b.ez + j)); return q ? wert(q, q === "ERROR" ? undefined : kurzzeile(q.w, 6)) : undefined; }) })),
          hinweis: b.auswahl ? "Einstellen:[=]" : b.einfuegen ? (b.einfuegen.schneiden ? "✂ Einfügen:[=]" : "Einfügen:[=]") : undefined,
        };
      }
      default: {
        const leer = !this.ergebnis && this.ein.leer && !this.verlauf.length, q = this.abfrage, n = q?.namen[q.n];
        return {
          art: "rechnung", ein: feld(this.ein, undefined, !this.ergebnis && !q), linear: this.ein.linear, ergebnis: this.ergebnis && this.ergebnisZeile(), ergebnisNr: this.stelle < 0 ? this.verlauf.length : this.stelle,
          hinweis: leer && this.modus === "pruefen" ? ["Berechn prüf"] : leer && this.modus === "statistik" ? ["Statistik", TYPEN[this.stat.typ][0]] : undefined,
          abfrage: q && (q.neu ? feld(q.neu, schraeg(n!)) : { name: schraeg(n!), zeile: this.dezimalzeile(this.r.speicher[n!]?.w ?? NULLWERT.w) }),
        };
      }
    }
  }
  /** Das angezeigte Ergebnis oder die markierte Zelle als einfacher Text, zum Kopieren und Vorlesen. */
  ergebnistext(): string | undefined {
    const s = this.sicht();
    if (s.art === "rechnung" && s.ergebnis) return klartext(s.ergebnis);
    return s.art === "gitter" && s.unten && !s.unten.cur ? klartext(s.unten.zeile) : undefined;
  }
  /** Wie weit ein zu langes Ergebnis verschoben ist, 0 bis 1; −1 ohne Ergebnis oder wenn es ganz passt. */
  get rolle(): number {
    const weit = this.ergebnis ? setze(this.ergebnisZeile()).b - BREITE : 0;
    return weit > 0 ? Math.max(0, Math.min(1, this.rollE / weit)) : -1;
  }
  get kleineSchrift(): boolean { return this.einst.klein; }
  /** Name des laufenden Modus für die Kopfzeile. */
  get modusname(): string { return MODI[MODUS.indexOf(this.modus)]; }
  private zeichneBild(): Bild & { stellen: Stelle[] } {
    const s = this.r.setup, a = this.ansicht, ueber = UEBERLAGERT.has(a.art) || a.art === "werte";
    const fehler = a.art === "hinweis" && a.zeilen.length === 4 && a.zeilen[3].startsWith("[◄]");
    const voll = !ueber || fehler;
    const status: Status = {
      shift: this.shift, alpha: this.alpha, m: voll && (this.r.speicher.M?.w.m ?? 0n) !== 0n, sto: this.sto, math: voll && this.math,
      winkel: voll && this.modus !== "basis" ? s.winkel : undefined, fix: voll && s.format.art === "Fix", sci: voll && s.format.art === "Sci",
      praefix: voll && this.einst.praefixe, links: false, rechts: false, oben: false, unten: false,
    };
    const b: Befehl[] = [];
    if (this.an) switch (a.art) {
      case "haupt": bildHaupt(a, b); break;
      case "menue": bildMenue(a, b); status.links = !!a.zurueck; break;
      case "hinweis": a.zeilen.forEach((z, i) => b.push(...(z.startsWith(" ") ? gross(z.slice(1), 8, i) : gross(z, 0, i)))); status.links = !!a.zurueck; break;
      case "zahl": ["1:Fix", "2:Sci", "3:Norm", a.text].forEach((z, i) => b.push(...gross(z, 0, i))); status.links = true; break;
      case "kontrast":
        b.push(...gross("Kontrast", 0, 0), ...gross("Hell", 0, 2), ...gross("Dunkel", 126, 2), ...gross("[◄]", 11, 3), ...gross("[►]", 148, 3));
        break;
      case "speicher":
        ["A", "B", "C", "D", "E", "F", "M", "x", "y"].forEach((n, i) => {
          const k = text(`${schraeg(n)}=`, "klein"), x = i % 2 ? 96 : 0, y = 10 + 12 * (i >> 1);
          b.push(...an(k, x, y), ...an(kurz(this.r.speicher[n]?.w ?? NULLWERT.w, 10), x + k.b, y));
        });
        break;
      case "formular": this.bildFormular(a, b, status); break;
      case "wert": b.push(...gross(a.kopf, 0, 0)); this.rechtsbuendig(this.dezimalzeile(a.wert.w), b, 0); break;
      case "werte": bildWerte(a, b, s); status.links = true; break;
      case "gitter": this.bildGitter(a, b); break;
      case "funktion": {
        const vor = text(a.n ? "g(𝑥)=" : "f(𝑥)=");
        this.bildZeile(this.funktionen[a.n], b, true, vor);
        break;
      }
      case "basis": this.bildBasis(b, status); break;
      case "blatt": this.bildBlatt(b); break;
      case "fuellen":
        b.push(...gross(a.formel ? "Formel füllen" : "Wert füllen", 0, 0));
        this.bildFeld(a.inhalt, b, 77, 29, a.wahl === 0, a.formel ? "Formel=" : "Wert  :");
        this.bildFeld(a.zellen, b, 77, 45, a.wahl === 1, "Zellen:");
        b.push({ t: "umkehr", x: 0, y: 16 * (a.wahl + 1), b: BREITE, h: 15 });
        break;
      default: this.bildRechnung(b, status);
    }
    const stellen = b.filter((x): x is Stelle => x.t === "stelle");
    return { befehle: stellen.length ? b.filter((x) => x.t !== "stelle") : b, status, an: this.an, kontrast: this.einst.kontrast, stellen };
  }
  private bildFormular(f: Formular, b: Befehl[], status: Status): void {
    b.push(...gross(f.titel, 0, 0));
    f.felder.slice(f.erste, f.erste + 3).forEach((x, i) => {
      const allein = [...x.name].length === 1, name = (allein ? ` ${x.name}` : x.name).padEnd(allein ? 6 + x.name.length - 1 : 6) + ":";
      if (x.neu) this.bildFeld(x.neu, b, 77, 13 + 16 * (i + 1), true, name);
      else b.push(...gross(name, 0, i + 1), ...an(setze(this.dezimalzeile(x.wert.w), "gross", undefined, false), 77, 13 + 16 * (i + 1)));
      if (f.erste + i === f.wahl && !x.neu) b.push({ t: "umkehr", x: 0, y: 16 * (i + 1), b: BREITE, h: 15 });
    });
    status.oben = f.erste > 0; status.unten = f.erste + 3 < f.felder.length;
  }
  /** Einzeiliges Feld, das beim Schreiben mitwandert; die Beschriftung links bleibt stehen. */
  private bildFeld(e: Eingabe, b: Befehl[], x: number, y: number, aktiv: boolean, vor = ""): void {
    const k = setze(e.zeile, "gross", aktiv ? e.cur : undefined, false), c = k.l.find((q) => q.t === "cursor");
    const weg = c ? Math.max(0, c.x + 3 - (BREITE - x)) : 0;
    b.push(...an(k, x - weg, y));
    if (weg || vor) b.push({ t: "leer", x: 0, y: y - 13, b: x, h: 16 }, ...an(text(vor), 0, y));
  }
  private rechtsbuendig(z: Zeile, b: Befehl[], rolle: number): void {
    const k = setze(z, this.modus === "rechnen" && this.einst.linear && this.einst.klein ? "klein" : "gross");
    const y = HOEHE - 2 - k.ab;
    const x = k.b <= BREITE ? BREITE - k.b : -rolle;
    b.push({ t: "leer", x: 0, y: y - k.auf - 1, b: BREITE, h: HOEHE }, ...an(k, x, y));
    if (k.b > BREITE) {
      if (rolle > 0) b.push(...rand("◂", 0, y));
      if (rolle < k.b - BREITE) b.push(...rand("▸", BREITE - 9, y));
    }
  }
  /** Eingabezeile in Lehrbuchform (wandert mit dem Cursor) oder linear (bricht um). */
  private bildZeile(e: Eingabe, b: Befehl[], cursor: boolean, vor?: Kasten): void {
    const cur = cursor ? e.cur : OHNE_CURSOR, vb = vor?.b ?? 0;
    if (e.linear) {
      const s = this.einst.klein && this.modus !== "tabellen" ? "klein" : "gross";
      if (vor) b.push(...an(vor, 0, 13));
      this.rollY = umbruch(e, b, s, cursor, vb, 0, this.rollY, s === "klein" ? 6 : 4);
      return;
    }
    const k = setze(e.zeile, "gross", cur, !e.leer);
    if (e.leer && cursor) k.l.push({ t: "cursor", x: 0, y: -12, h: 12 });
    const alles: Befehl[] = [...(vor?.l ?? []), ...an(k, vb, 0)], breit = k.b + vb;
    let y = Math.max(13, k.auf);
    const c = alles.find((q) => q.t === "cursor") as (Befehl & { h: number }) | undefined;
    if (c) {
      // Ausschnitt so verschieben, dass der Cursor sichtbar bleibt.
      const platz = BREITE - 12;
      if (c.x - this.rollX > platz) this.rollX = c.x - platz;
      if (c.x - this.rollX < (this.rollX > 0 ? 12 : 0)) this.rollX = Math.max(0, c.x - 12);
      if (breit <= BREITE - 2) this.rollX = 0;
      const o = y + c.y - this.rollY, u = o + c.h;
      if (u > HOEHE) this.rollY += u - HOEHE;
      if (o < 0) this.rollY += o;
      if (y + k.ab <= HOEHE) this.rollY = 0;
      y -= this.rollY;
    }
    b.push(...an({ ...k, l: alles }, -this.rollX, y));
    const rahmen = Math.min(HOEHE, Math.max(13, y));
    if (this.rollX > 0) b.push(...rand("◁", 0, rahmen));
    if (breit - this.rollX > BREITE) b.push(...rand("▷", BREITE - 9, rahmen));
  }
  private bildRechnung(b: Befehl[], status: Status): void {
    const fertig = !!this.ergebnis;
    this.bildZeile(this.ein, b, !fertig && !this.abfrage);
    if (this.abfrage) for (let i = b.length - 1; i >= 0; i--) if (b[i].t === "stelle") b.splice(i, 1);
    if (!fertig && this.ein.leer && !this.verlauf.length) {
      if (this.modus === "pruefen") this.rechtsText(b, "Berechn prüf", 61);
      if (this.modus === "statistik") { this.rechtsText(b, "Statistik", 45); this.rechtsText(b, TYPEN[this.stat.typ][0], 61); }
    }
    if (this.abfrage) {
      const a = this.abfrage, n = a.namen[a.n];
      b.push({ t: "leer", x: 0, y: 47, b: BREITE, h: 16 });
      if (a.neu) this.bildFeld(a.neu, b, 22, 61, true, `${schraeg(n)}=`);
      else b.push(...gross(`${schraeg(n)}=`, 0, 3), ...an(setze(this.dezimalzeile(this.r.speicher[n]?.w ?? NULLWERT.w), "gross", undefined, false), 22, 61));
    }
    if (fertig) this.rechtsbuendig(this.ergebnisZeile(), b, this.rollE);
    status.oben = fertig ? this.verlauf.length > 0 : this.ein.leer && this.verlauf.length > 0;
    status.unten = this.stelle >= 0 && this.stelle < this.verlauf.length - 1;
  }
  private rechtsText(b: Befehl[], t: string, y: number): void { const k = text(t); b.push(...an(k, BREITE - k.b, y)); }
  private bildBasis(b: Befehl[], status: Status): void {
    const fertig = this.basisWert !== undefined;
    this.rollY = umbruch(this.ein, b, "klein", !fertig, 0, 16, this.rollY, fertig ? 3 : 4);
    b.push({ t: "leer", x: 0, y: 0, b: BREITE, h: 16 }, ...gross(`[${BASISNAME[this.basis]}]`, 0, 0));
    if (fertig) {
      const k = text(zeigeBasisN(this.basisWert!, this.basis), "klein");
      const y = Math.min(61, 16 + 9 + 10 * zeilenzahl(this.ein, "klein"));
      b.push({ t: "leer", x: 0, y: y - 9, b: BREITE, h: HOEHE }, ...an(k, BREITE - k.b, y));
    }
    status.oben = this.verlauf.length > 0 && (fertig || this.ein.leer);
  }
  private bildGitter(g: Gitter, b: Befehl[]): void {
    const n = g.kopf.length;
    g.kopf.forEach((t, s) => { const k = text(t, "klein"); b.push(...an(k, 20 + 42 * s + ((42 - k.b) >> 1), 9)); });
    for (let s = 0; s <= n; s++) b.push({ t: "f", x: 20 + 42 * s, y: 0, b: 1, h: 49 });
    for (let i = 0; i < 4; i++) {
      const z = g.erste + i, y = 19 + 10 * i, nr = text(`${z + 1}`, "klein");
      b.push(...an(nr, 19 - nr.b, y));
      for (let s = 0; s < n; s++) {
        const w = g.hole(z, s);
        if (w !== undefined) { const k = w === "FEHLER" ? text("ERROR", "klein") : kurz(w.w, 6); b.push(...an(k, 61 + 42 * s - k.b, y)); }
        if (z === g.z && s === g.s) b.push({ t: "umkehr", x: 22 + 42 * s, y: y - 9, b: 39, h: 9 });
      }
    }
    g.titel?.forEach((t, i) => b.push(...gross(t, 104, i)));
    if (g.neu) this.bildFeld(g.neu, b, 0, 61, true);
    else { const w = g.hole(g.z, g.s); if (w === "FEHLER") this.rechtsText(b, "ERROR", 61); else if (w) this.bildRechts(setze(this.dezimalzeile(w.w)), b); }
  }
  private bildRechts(k: Kasten, b: Befehl[]): void { b.push(...an(k, Math.max(0, BREITE - k.b), 61)); }
  private bildBlatt(b: Befehl[]): void {
    const t = this.blatt, o = t.auswahl ?? t;
    for (let i = 0; i < 4 && t.es + i <= 5; i++) b.push(...klein(String.fromCharCode(64 + t.es + i), 38 + 42 * i, 0));
    for (let j = 0; j < 4 && t.ez + j <= 45; j++) { const k = text(`${t.ez + j}`, "klein"); b.push(...an(k, 18 - k.b, 18 + 10 * j)); }
    b.push({ t: "umkehr", x: 20, y: 0, b: 172, h: 9 }, { t: "umkehr", x: 0, y: 8, b: 20, h: 40 });
    for (let j = 1; j < 4; j++) b.push({ t: "f", x: 20, y: 8 + 10 * j, b: 172, h: 1 });
    for (let i = 1; i <= 4; i++) b.push({ t: "f", x: 20 + 42 * i, y: 9, b: 1, h: 39 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const s = t.es + i, z = t.ez + j;
      if (s > 5 || z > 45) continue;
      const w = t.t.wert(zelle(s, z));
      if (w) { const k = w === "ERROR" ? text("ERROR", "klein") : kurz(w.w, 6); b.push(...an(k, 61 + 42 * i - k.b, 18 + 10 * j)); }
      if (s === o.s && z === o.z) b.push({ t: "umkehr", x: 20 + 42 * i + (i ? 1 : 0), y: 9 + 10 * j, b: i ? 41 : 42, h: 9 });
    }
    if (t.auswahl) b.push(...gross("Einstellen:[=]", 0, 3));
    else if (t.neu) this.bildFeld(t.neu, b, 0, 61, true);
    else if (t.einfuegen) b.push({ t: "bild", x: 0, y: 49, n: t.einfuegen.schneiden ? "schere" : "kopie" }, ...gross("Einfügen:[=]", 11, 3));
    else {
      const hier = zelle(t.s, t.z), f = t.t.formel(hier), w = t.t.wert(hier);
      if (f && !this.einst.zellwert) b.push(...an(setze(blattzeile(f)), 0, 61));
      else if (w === "ERROR") this.rechtsText(b, "ERROR", 61);
      else if (w) this.bildRechts(setze(ausErgebnis(zeigeZelle(w, this.r.setup))), b);
    }
  }
}
class Speicherfehler extends Error {}

// --- Bilder ohne eigenen Zustand ----------------------------------------------------------------------------------------------
/** Hauptmenü: vier Felder oben, drei unten, die Ziffer steht im Kästchen rechts unten (Fotos 26741 bis 26747). */
function bildHaupt(a: Haupt, b: Befehl[]): void {
  const LAGE = [[11, 3], [8, 3], [10, 3], [4, 2], [9, 4], [9, 4], [8, 3]];
  MODI.forEach((_, i) => {
    const x = 48 * (i % 4), y = i < 4 ? 0 : 24;
    b.push({ t: "bild", x: x + LAGE[i][0], y: y + LAGE[i][1], n: `modus${i + 1}` });
    if (i === a.wahl) {
      b.push({ t: "umkehr", x: x + 1, y, b: 46, h: 22 }, { t: "leer", x: x + 38, y: y + 11, b: 9, h: 11 }, ...an(text(`${i + 1}`, "klein"), x + 40, y + 21));
      return;
    }
    b.push(
      { t: "f", x: x + 1, y: y + 21, b: 46, h: 1 }, { t: "f", x: x + 46, y, b: 1, h: 22 },
      ...an(text(`${i + 1}`, "klein"), x + 40, y + 21), { t: "umkehr", x: x + 38, y: y + 11, b: 8, h: 10 },
    );
  });
  b.push(...gross(`${a.wahl + 1}:${MODI[a.wahl]}`, 0, 3));
}
function balken(b: Befehl[], seite: number, n: number): void {
  if (n > 1) b.push({ t: "leer", x: 188, y: 0, b: 4, h: HOEHE }, { t: "f", x: 189, y: Math.round((60 * seite) / n), b: 3, h: Math.max(8, Math.round(60 / n)) });
}
function menuemass(a: Menue): { spalten: number; breite: number; zeile: number; ab: number } {
  // Die Funktionsseite von „Berechn prüf“ ist einspaltig, obwohl die erste Seite zwei Spalten hat.
  const spalten = a.seiten[a.seite].some((q) => q.text.length > 9 && !q.text.startsWith("«")) ? 1 : a.spalten;
  const [breite, zeile] = a.klein ? [spalten === 2 ? 96 : 60, 10] : [spalten === 2 ? 99 : 66, 16];
  return { spalten, breite, zeile, ab: a.kopf ? 1 : 0 };
}
function bildMenue(a: Menue, b: Befehl[]): void {
  const p = a.seiten[a.seite], { spalten, breite, zeile, ab } = menuemass(a);
  if (a.kopf) b.push(...gross(a.kopf, 0, 0));
  p.forEach((q, i) => {
    const s = i % spalten, z = Math.floor(i / spalten) + ab, nr = `${MENUEZEICHEN[i]}:`;
    const x = s * breite, y = (a.klein ? 9 : 13) + z * zeile, art = a.klein ? "klein" : "gross";
    const k = text(nr, art);
    b.push(...an(k, x, y), ...an(/^[«‹§]/.test(q.text) ? setze([{ c: q.text }], art) : text(q.text, art), x + k.b, y));
  });
  if (a.fuss) b.push(...gross(a.fuss, 0, 3));
  balken(b, a.seite, a.seiten.length);
}
function bildWerte(a: Werte, b: Befehl[], s: Setup): void {
  const x = a.kopf ? 66 : 36;
  if (a.kopf) b.push(...klein(a.kopf, 36, 0));
  a.zeilen.slice(6 * a.seite, 6 * a.seite + 6).forEach(([n, w], i) => {
    const y = 9 + 10 * (i + (a.kopf ? 1 : 0)), z = ausErgebnis(zeigeListe(w, s));
    b.push(...an(marke(n, "klein"), x, y), ...an(text("=", "klein"), a.kopf ? 72 : 78, y), ...an(setze(z, "klein"), a.kopf ? 78 : 84, y));
  });
  balken(b, a.seite, Math.ceil(a.zeilen.length / 6));
}
// Rechts fällt das Zeichen unter dem Pfeil ganz weg, ein Periodenstrich läuft weiter (Foto 26964).
const rand = (c: string, x: number, y: number): Befehl[] => [{ t: "leer", x: c === "▸" ? 176 : x && x - 2, y: y - 13, b: c === "▸" ? 16 : 11, h: 14 }, { t: "z", x, y: y - 12, c, s: "gross" }];
const schraeg = (n: string): string => (n === "x" ? "𝑥" : n === "y" ? "𝑦" : n);

/** Lage der Zeichen einer linearen Eingabe, die am rechten Rand umbricht. */
function fliesse(e: Eingabe, s: "gross" | "klein", x0: number): { k: Kasten; x: number; z: number }[] {
  let x = x0, z = 0;
  return e.zeile.map((c) => {
    const k = setze([c], s);
    if (x + k.b > BREITE) { x = 0; z++; }
    const o = { k, x, z };
    x += k.b;
    return o;
  });
}
const zeilenzahl = (e: Eingabe, s: "gross" | "klein"): number => (fliesse(e, s, 0).at(-1)?.z ?? 0) + 1;
/** Zeichnet die umbrochene Eingabe und gibt die erste sichtbare Zeile zurück. */
function umbruch(e: Eingabe, b: Befehl[], s: "gross" | "klein", cursor: boolean, x0: number, y0: number, erste: number, sichtbar: number): number {
  const l = fliesse(e, s, x0), [grund, abstand, hoehe] = s === "klein" ? [9, 10, 9] : [13, 16, 12];
  const i = e.cur.i, letztes = l[l.length - 1];
  let c = l[i] ? { x: l[i].x, z: l[i].z } : letztes ? { x: letztes.x + letztes.k.b, z: letztes.z } : { x: x0, z: 0 };
  if (c.x > BREITE - 2) c = { x: 0, z: c.z + 1 };
  let ab = cursor ? erste : 0;
  if (cursor && c.z < ab) ab = c.z;
  if (cursor && c.z >= ab + sichtbar) ab = c.z - sichtbar + 1;
  for (const { k, x, z } of l) if (z >= ab && z < ab + sichtbar) b.push(...an(k, x, y0 + grund + (z - ab) * abstand));
  if (cursor) b.push({ t: "cursor", x: c.x, y: y0 + grund - hoehe + (c.z - ab) * abstand, h: hoehe });
  const stelle = (i: number, x: number, z: number): void => { if (z >= ab && z < ab + sichtbar) b.push({ t: "stelle", x, y: y0 + grund - hoehe + (z - ab) * abstand, h: hoehe, zeile: e.zeile, i }); };
  l.forEach(({ x, z }, n) => stelle(n, x, z));
  if (letztes) stelle(l.length, letztes.x + letztes.k.b, letztes.z);
  return ab;
}

/** Zahl in höchstens n kleinen Zeichen, für RECALL (10) und Tabellen (6). */
const kurz = (w: Dez, n: number): Kasten => setze(kurzzeile(w, n), "klein");
const alsZeichen = (t: string): Zeile => zellen(t).map((c) => ({ c }));
function kurzzeile(w: Dez, n: number): Zeile {
  // Tabellenzellen werden abgeschnitten, nicht gerundet: 0,3678794412 steht als 0,3678 da (Foto 26974).
  const voll = dezimal(w, STANDARD);
  if (n === 6 && !voll.includes("×") && voll.split(",")[0].length <= n)
    return ausErgebnis(voll.includes(",") ? voll.slice(0, n).replace(/,?0*$/, "") : voll);
  const klar = (t: string): boolean => !t.includes("×") && t.length <= n;
  for (let st = 10; st > 0; st--) { const t = dezimal(rundeStellen(w, st), STANDARD); if (klar(t)) return ausErgebnis(t); if (t.includes("×")) break; }
  let t = "";
  for (let st = 10; st > 0; st--) {
    t = dezimal(rundeStellen(w, st), { ...STANDARD, format: { art: "Sci", n: st } }).replace(/,?0+×/, (m) => (m.startsWith(",") || t.includes(",") ? "×" : m));
    const [m, e] = t.split("×10^");
    if (6 * (m.length + e.length) + 11 <= 6 * n + 5) break;
  }
  return ausErgebnis(t);
}
/** Bruch als periodische Dezimalzahl, zum Beispiel 0,3 mit Strich über der 3. */
function periodisch(b: [string, bigint, bigint] | undefined): Zeile | undefined {
  if (!b) return undefined;
  const [vz, z, n] = b, reste = new Map<bigint, number>();
  let r = z % n, s = "";
  while (r !== 0n && !reste.has(r) && s.length < 99) { reste.set(r, s.length); r *= 10n; s += r / n; r %= n; }
  const ab = reste.get(r);
  if (r === 0n || ab === undefined) return undefined;
  return [...ausErgebnis(`${vz}${z / n},${s.slice(0, ab)}`), { v: "periode", f: [ausErgebnis(s.slice(ab))] }];
}
/** Gespeicherte Formel wieder als Zeichen, damit man sie anzeigen und bearbeiten kann. */
function blattzeile(f: string): Zeile {
  const RUECK: Record<string, string> = { ᴇ: "×₁₀", x: "𝑥", y: "𝑦", e: "𝑒" };
  const l: Zeile = [];
  f = f.replace(/bruch\(([^();]*);([^();]*)\)/g, "$1⌟$2").replace(/wurzel\(([^();]*);/g, "$1ˣ√(");
  for (let i = 0; i < f.length;) {
    const m = /^(«[^»]*»|(?:ar)?(?:sin|cos|tan)h?(?:⁻¹)?\(|Intg?\(|RanInt\(|Ran#|RndFix\(|Rnd\(|Abs\(|GCD\(|LCM\(|Min\(|Max\(|Mean\(|Sum\(|log\(|ln\(|[³ˣ]?√\(|\^\(|Ans|nPr|nCr|÷R|⁻¹)/u.exec(f.slice(i));
    const c = m ? m[0] : String.fromCodePoint(f.codePointAt(i)!);
    l.push({ c: RUECK[c] ?? c });
    i += c.length;
  }
  return l;
}
const ausFest = (s: string): Zeile => s.split(/(;)/).flatMap((teil) => {
  const m = /^([^=]*=)?(.*)$/.exec(teil)!;
  return [...zellen(m[1] ?? "").map((c) => ({ c })), ...(/^[;WF]/.test(m[2]) ? [...m[2]].map((c) => ({ c })) : ausErgebnis(m[2]))];
});
function primZeile(s: string): Zeile {
  const l: Zeile = [];
  for (const m of s.matchAll(/\^\(?(\d+)\)?|./gu)) if (m[1]) l.push({ v: "hoch", f: [ausErgebnis(m[1])] }); else l.push({ c: m[0] });
  return l;
}
