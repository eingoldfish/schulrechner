/** Lage und Beschriftung der Tasten, abgemessen am Foto des Geräts. Gehäuse: 1000 Einheiten breit. */
import type { Taste } from "./geraet.ts";
export interface Feld {
  t: Taste; name: string; x: number; y: number; b: number; h: number;
  art: "rund" | "funktion" | "zahl" | "gelb"; text: string; shift?: string; alpha?: string; blau?: string; ecke?: "lo" | "ro" | "lu" | "ru";
}
const S = [[47, 126], [204, 125], [361, 126], [518, 126], [675, 126], [830, 126]];
const Z = [[45, 161], [234, 160], [424, 161], [614, 161], [801, 160]];
const f = (t: Taste, s: number, y: number, name: string, text: string, shift?: string, alpha?: string, blau?: string, ecke?: Feld["ecke"]): Feld =>
  ({ t, name, x: S[s][0], b: S[s][1], y, h: 78, art: "funktion", text, shift, alpha, blau, ecke });
const z = (t: Taste, s: number, r: number, name: string, text: string, shift?: string, alpha?: string, ecke?: Feld["ecke"]): Feld =>
  ({ t, name, x: Z[s][0], b: Z[s][1], y: 1465 + 157 * r, h: 111, art: t === "del" || t === "ac" ? "gelb" : "zahl", text, shift, alpha, ecke });
const r = (t: Taste, x: number, name: string): Feld => ({ t, name, x: x - 46, y: 754, b: 92, h: 92, art: "rund", text: "" });

export const TASTEN: Feld[] = [
  r("shift", 116, "SHIFT"), r("alpha", 253, "ALPHA"), r("menu", 751, "MENU, mit SHIFT: SETUP"), r("on", 887, "ON"),
  f("optn", 0, 934, "OPTN", "OPTN", "QR", undefined, undefined, "lo"), f("calc", 1, 934, "CALC", "CALC", "="),
  f("summe", 4, 934, "Summe", "@summe", "@produkt"), f("x", 5, 934, "x", "*x", ":", undefined, undefined, "ro"),
  f("bruch", 0, 1065, "Bruch", "@bruch", "@gemischt", "÷R"), f("wurzel", 1, 1065, "Wurzel", "@wurzel", "@kubik", "@periode"),
  f("quadrat", 2, 1065, "x Quadrat", "*x^2", "*x^3", undefined, "DEC"), f("hoch", 3, 1065, "x hoch", "*x^#", "@nwurzel", undefined, "HEX"),
  f("logb", 4, 1065, "Logarithmus mit Basis", "@log", "10^#", undefined, "BIN"), f("ln", 5, 1065, "ln", "ln", "*e^#", undefined, "OCT"),
  f("vz", 0, 1193, "Vorzeichen", "(−)", "log", "A", "["), f("grad", 1, 1193, "Grad, Minuten, Sekunden", "@dms", "FACT", "B", "["),
  f("invers", 2, 1193, "x hoch minus 1", "*x^-1", "*x!", "C", "["), f("sin", 3, 1193, "sin", "sin", "sin^-1", "D", "["),
  f("cos", 4, 1193, "cos", "cos", "cos^-1", "E", "["), f("tan", 5, 1193, "tan", "tan", "tan^-1", "F", "["),
  f("sto", 0, 1324, "STO", "STO", "RECALL", undefined, undefined, "lu"), f("eng", 1, 1324, "ENG", "ENG", "@pfeil"), f("auf", 2, 1324, "Klammer auf", "(", "Abs"),
  f("zu", 3, 1324, "Klammer zu", ")", ";", "*x"), f("sd", 4, 1324, "S⇔D", "@sd", "@abc", "*y"), f("mplus", 5, 1324, "M plus", "M+", "M−", "M", undefined, "ru"),
  z("7", 0, 0, "7", "7", "CONST", undefined, "lo"), z("8", 1, 0, "8", "8", "CONV"), z("9", 2, 0, "9", "9", "RESET"),
  z("del", 3, 0, "DEL", "DEL", "INS", "UNDO"), z("ac", 4, 0, "AC", "AC", "OFF", undefined, "ro"),
  z("4", 0, 1, "4", "4"), z("5", 1, 1, "5", "5"), z("6", 2, 1, "6", "6"), z("mal", 3, 1, "mal", "@mal", "nPr", "GCD"), z("durch", 4, 1, "geteilt", "@durch", "nCr", "LCM"),
  z("1", 0, 2, "1", "1"), z("2", 1, 2, "2", "2"), z("3", 2, 2, "3", "3"), z("plus", 3, 2, "plus", "@plus", "Pol", "Int"), z("minus", 4, 2, "minus", "@minus", "Rec", "Intg"),
  z("0", 0, 3, "0", "0", "Rnd", "RndFix", "lu"), z("komma", 1, 3, "Komma", ",", "Ran#", "RanInt"), z("exp", 2, 3, "mal 10 hoch", "@exp", "*π", "*e"),
  z("ans", 3, 3, "Ans", "Ans", "%"), z("gleich", 4, 3, "gleich", "@ist", "≈", undefined, "ru"),
];
/** Rechnertastatur am Computer. */
export const TASTATUR: Record<string, [Taste, ("shift" | "alpha")?]> = {
  ...Object.fromEntries([..."0123456789"].map((c) => [c, [c as Taste]])),
  "+": ["plus"], "-": ["minus"], "*": ["mal"], "/": ["durch"], ",": ["komma"], ".": ["komma"], "(": ["auf"], ")": ["zu"], ";": ["zu", "shift"],
  "^": ["hoch"], Enter: ["gleich"], "=": ["gleich"], Backspace: ["del"], Escape: ["ac"], Delete: ["ac"],
  ArrowLeft: ["links"], ArrowRight: ["rechts"], ArrowUp: ["oben"], ArrowDown: ["unten"],
  x: ["x"], s: ["sin"], c: ["cos"], t: ["tan"], l: ["ln"], p: ["exp", "shift"], e: ["exp", "alpha"], r: ["wurzel"], b: ["bruch"], a: ["ans"], m: ["menu"],
  Shift: ["shift"], Alt: ["alpha"],
};
