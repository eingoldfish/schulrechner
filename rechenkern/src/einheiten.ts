/**
 * Konstanten (CONST) und Umrechnungen (CONV). Beschriftung und Reihenfolge stammen von den
 * Fotos 26792 bis 26824 in "Fotos Menüs".
 *
 * Werte: Laut Casio-Anleitung S. 45 und 46 CODATA 2010 und NIST SP 811 (2008), Anhang B.8.
 * Dort sind die meisten Faktoren auf 7 Stellen gerundet. Runde 11 am Gerät bestätigt das für lb
 * und r, der Rückweg teilt durch denselben Faktor. Abweichend gemessen: hp▶kW 0,7457 (in NIST SP 811
 * das britische hp), km/h genau durch 3,6, Btu/min genau Btu÷60. Annahme: knot ebenso genau.
 */
import { type Dez, Rechenfehler, dez, durch, ganz, geraet, mal, minus, plus } from "./dezimal.ts";

export const KONSTANTEN = {
  "Univers. Konst.": {
    h: "6.62606957e-34", "ħ": "1.054571726e-34", c0: "299792458", "ε0": "8.854187817e-12",
    "μ0": "12.566370614e-7", Z0: "376.730313461", G: "6.67384e-11", lP: "1.616199e-35", tP: "5.39106e-44",
  },
  "E-magn. Konst.": {
    "μN": "5.05078353e-27", "μB": "927.400968e-26", e: "1.602176565e-19", "Φ0": "2.067833758e-15",
    G0: "7.7480917346e-5", KJ: "483597.870e9", RK: "25812.8074434",
  },
  "Atom./Nuk.Konst": {
    mp: "1.672621777e-27", mn: "1.674927351e-27", me: "9.10938291e-31", "mμ": "1.883531475e-28",
    a0: "0.52917721092e-10", "α": "7.2973525698e-3", re: "2.8179403267e-15", "λC": "2.4263102389e-12",
    "γp": "2.675222005e8", "λCp": "1.32140985623e-15", "λCn": "1.3195909068e-15", "R∞": "10973731.568539",
    "μp": "1.410606743e-26", "μe": "-928.476430e-26", "μn": "-0.96623647e-26", "μμ": "-4.49044807e-26",
    "mτ": "3.16747e-27",
  },
  "Phys/Chem.Konst": {
    u: "1.660538921e-27", F: "96485.3365", NA: "6.02214129e23", k: "1.3806488e-23", Vm: "22.413968e-3",
    R: "8.3144621", c1: "3.74177153e-16", c2: "1.4387770e-2", "σ": "5.670373e-8",
  },
  "Übernomm. Werte": { g: "9.80665", atm: "101325", "RK-90": "25812.807", "KJ-90": "483597.9e9" },
  Andere: { t: "273.15" },
} as const;

/** Je Zeile: von, nach, Faktor (auch als Quotient). Im Menü folgt auf jede Zeile die Umkehrung. */
const PAARE: Record<string, [string, string, string][]> = {
  "Länge": [
    ["in", "cm", "2.54"], ["ft", "m", "0.3048"], ["yd", "m", "0.9144"], ["mile", "km", "1.609344"],
    ["n mile", "m", "1852"], ["pc", "km", "3.085678e13"], ["Å", "m", "1e-10"], ["fm", "m", "1e-15"],
    ["ch", "m", "20.11684"], ["ua", "m", "1.495979e11"], ["l.y.", "m", "9.46073e15"], ["mil", "m", "2.54e-5"],
    ["fath", "m", "1.828804"],
  ],
  "Fläche": [
    ["acre", "m²", "4046.873"], ["b", "m²", "1e-28"], ["a", "m²", "100"], ["ha", "m²", "1e4"],
    ["ft²", "m²", "0.09290304"], ["in²", "cm²", "6.4516"], ["mile²", "km²", "2.589988"],
  ],
  Volumen: [
    ["gal(US)", "L", "3.785412"], ["gal(UK)", "L", "4.54609"], ["L", "m³", "0.001"], ["bu", "L", "35.23907"],
    ["bbl", "L", "158.9873"], ["ton", "m³", "2.831685"], ["fl oz(US)", "mL", "29.57353"],
    ["fl oz(UK)", "mL", "28.41306"], ["ft³", "m³", "0.02831685"], ["in³", "m³", "1.638706e-5"],
  ],
  Winkel: [["r", "rad", "6.283185"]],
  Masse: [
    ["oz", "g", "28.34952"], ["lb", "kg", "0.4535924"], ["mton", "kg", "1000"], ["ton(long)", "kg", "1016.047"],
    ["ton(short)", "kg", "907.1847"], ["mcarat", "g", "0.2"],
  ],
  Zeit: [["t-yr", "s", "3.155693e7"], ["min", "s", "60"], ["h", "s", "3600"], ["day", "s", "86400"]],
  Geschwindigkeit: [["km/h", "m/s", "1/3.6"], ["mile/h", "m/s", "0.44704"], ["knot", "m/s", "1852/3600"]],
  Beschleunigung: [["Gal", "m/s²", "0.01"]],
  Drehmoment: [["N•m", "dyn•cm", "1e7"]],
  Kraft: [["dyn", "N", "1e-5"], ["lbf", "N", "4.448222"], ["kgf", "N", "9.80665"]],
  Druck: [
    ["atm", "Pa", "101325"], ["mmHg", "Pa", "133.3224"], ["kgf/cm²", "Pa", "98066.5"], ["lbf/in²", "kPa", "6.894757"],
    ["bar", "Pa", "1e5"], ["dyn/cm²", "Pa", "0.1"], ["lbf/in²", "Pa", "6894.757"], ["mmH2O", "Pa", "9.80665"],
    ["inHg", "Pa", "3386.389"],
  ],
  Energie: [
    ["kgf•m", "J", "9.80665"], ["cal", "J", "4.1858"], ["erg", "J", "1e-7"], ["eV", "J", "1.602177e-19"],
    ["Btu", "J", "1055.056"], ["calIT", "J", "4.1868"], ["calth", "J", "4.184"], ["kW•h", "J", "3.6e6"],
  ],
  Leistung: [["hp", "kW", "0.7457"]],
  "Wärmedurchfluss": [["Btu/min", "W", "1055.056/60"]],
  Temperatur: [["°F", "°C", ""]],
  "Spezif. Wärme": [["calth/(g•K)", "J/(kg•K)", "4184"]],
  "Viskosität": [["P", "Pa•s", "0.1"]],
  "Kinem. Viskosit": [["St", "m²/s", "1e-4"]],
  Magnetismus: [["G", "T", "1e-4"], ["Oe", "A/m", "79.57747"], ["Mx", "Wb", "1e-8"], ["γ", "T", "1e-9"]],
  "Lichtstärke": [["sb", "cd/m²", "1e4"], ["ph", "lx", "1e4"]],
  "Radioaktivität": [["Ci", "Bq", "3.7e10"], ["rad", "Gy", "0.01"], ["rem", "Sv", "0.01"], ["R", "C/kg", "2.58e-4"]],
};

const werte = new Map<string, Dez>();
for (const gruppe of Object.values(KONSTANTEN)) for (const [n, w] of Object.entries(gruppe)) werte.set(n, dez(w));

const rechnungen = new Map<string, (x: Dez) => Dez>();
/** Namen je Kategorie in Menüreihenfolge, zum Beispiel "in▶cm", "cm▶in". */
export const UMRECHNUNGEN: Record<string, string[]> = {};
for (const [kategorie, paare] of Object.entries(PAARE)) {
  UMRECHNUNGEN[kategorie] = paare.flatMap(([a, b, f]) => {
    const hin = `${a}▶${b}`, her = `${b}▶${a}`;
    if (a === "°F") {
      rechnungen.set(hin, (x) => durch(minus(x, ganz(32)), dez("1.8")));
      rechnungen.set(her, (x) => plus(mal(x, dez("1.8")), ganz(32)));
    } else {
      const [z, n] = [...f.split("/"), "1"].map(dez);
      rechnungen.set(hin, (x) => durch(mal(x, z), n));
      rechnungen.set(her, (x) => durch(mal(x, n), z));
    }
    // Einzige Ausnahme im Menü: J▶cal steht vor cal▶J (Foto 26814).
    return a === "cal" ? [her, hin] : [hin, her];
  });
}

export const istKonstante = (name: string): boolean => werte.has(name);
export const istUmrechnung = (name: string): boolean => rechnungen.has(name);
export const konstante = (name: string): Dez => werte.get(name) ?? unbekannt();
export const rechneUm = (name: string, x: Dez): Dez => geraet((rechnungen.get(name) ?? unbekannt())(x));
const unbekannt = (): never => { throw new Rechenfehler("Syntaxfehler"); };
