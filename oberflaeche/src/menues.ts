/** Texte und Seiten der Menüs, abgelesen von den Fotos 26741 bis 26906 (Übersicht: „Fotos Menüs“). */
import { type Regression, KONSTANTEN, UMRECHNUNGEN } from "../../rechenkern/src/index.ts";
import { PRAEFIXE } from "./ausdruck.ts";

export const MODI = ["Berechnungen", "Basis−N", "Statistik", "Verteilungsfkt.", "Tabellenkalk.", "Tabellen", "Berechn prüf"];
/** Seiten zu je n Einträgen. */
export const seiten = <T>(l: T[], n: number): T[][] => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
export const KONST_SEITEN = seiten(Object.keys(KONSTANTEN), 4);
export const EINHEIT_SEITEN = seiten(Object.keys(UMRECHNUNGEN), 4);
export const konstanten = (k: string): string[] => Object.keys(KONSTANTEN[k as keyof typeof KONSTANTEN]);
export const umrechnungen = (k: string): string[][] => seiten(UMRECHNUNGEN[k], 12);

export const HYPERBEL = ["sinh(", "cosh(", "tanh(", "sinh⁻¹(", "cosh⁻¹(", "tanh⁻¹("];
export const WINKELZEICHEN = ["‹°›", "‹r›", "‹g›"];
export const PRAEFIX_ZEICHEN = Object.keys(PRAEFIXE);
export const VERGLEICHE = ["=", "≠", ">", "<", "≥", "≤"];
export const BEREICHE: [string, string][] = [["Minimum", "Min("], ["Maximum", "Max("], ["Mittelwert", "Mean("], ["Summe", "Sum("]];

/** Statistiktypen in Menüreihenfolge; der erste rechnet mit einer Variablen. */
export const TYPEN: [string, Regression | undefined][] = [
  ["1 Variable", undefined], ["y=a+bx", "linear"], ["y=a+bx+cx²", "quadratisch"], ["y=a+b•ln(x)", "logarithmisch"],
  ["y=a•𝑒^(bx)", "e-exponentiell"], ["y=a•b^x", "ab-exponentiell"], ["y=a•x^b", "potenz"], ["y=a+b/x", "invers"],
];
