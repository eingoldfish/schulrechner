/** Übersetzt eingefügten Text in Tasten, zum Beispiel „1.234,5 × 10^3“ oder „√(2)/3“ aus einem Dokument. */
import type { Taste } from "./geraet.ts";

export type Druck = [Taste, ("shift" | "alpha")?];
/** `math`: Lehrbuchform, dort hat eine Hochzahl ein eigenes Feld, das man mit ▶ verlässt. Sonst schließt sie mit einer Klammer. */
export type Eingabeart = "math" | "linear" | "basis";
export interface Einfuegung { tasten: Druck[]; /** So wurden Punkte gelesen, wenn das nicht eindeutig war. */ hinweis?: string }

const EINZELN: Record<string, Druck> = {
  ",": ["komma"], "+": ["plus"], "-": ["minus"], "*": ["mal"], "/": ["durch"], "(": ["auf"], ")": ["zu"], ";": ["zu", "shift"],
  "²": ["quadrat"], "³": ["quadrat", "shift"], "!": ["invers", "shift"], "%": ["ans", "shift"], "π": ["exp", "shift"], x: ["x"], e: ["exp", "alpha"],
};
const WORT: Record<string, Druck> = { sin: ["sin"], cos: ["cos"], tan: ["tan"], ln: ["ln"], log: ["vz", "shift"] };

/** Eine Zahl mit Komma als Dezimalzeichen und ohne Tausenderzeichen; undefined, wenn sie sich nicht lesen lässt. */
function zahl(t: string, merke: (alt: string, neu: string) => void): string | undefined {
  const gruppen = (s: string, trenner: string): boolean => s.split(trenner).every((g, i) => (i ? /^\d{3}$/ : /^\d{1,3}$/).test(g));
  const punkt = t.lastIndexOf("."), komma = t.lastIndexOf(",");
  if (punkt < 0 && komma < 0) return t;
  // Kommen beide vor, ist das hintere das Dezimalzeichen: 1.234,5 oder 1,234.5.
  const dezimal = punkt >= 0 && komma >= 0 ? (punkt > komma ? "." : ",") : undefined;
  if (dezimal) {
    const [vorn, hinten, ...mehr] = t.split(dezimal), tausend = dezimal === "." ? "," : ".";
    return mehr.length || !gruppen(vorn, tausend) || !/^\d*$/.test(hinten) ? undefined : `${vorn.replaceAll(tausend, "")},${hinten}`;
  }
  const zeichen = punkt >= 0 ? "." : ",", teile = t.split(zeichen);
  if (teile.length > 2) return gruppen(t, zeichen) ? teile.join("") : undefined;
  // „1.000“ ist im Deutschen tausend. Wer 3.142 aus einem englischen Text meint, erfährt, was daraus wurde.
  if (zeichen === "." && gruppen(t, ".") && teile[0] !== "0") { merke(t, teile.join("")); return teile.join(""); }
  return teile.join(",");
}

export function tastenAus(text: string, art: Eingabeart): Einfuegung | undefined {
  let hinweis: string | undefined;
  let s = text.trim().replace(/[−–]/g, "-").replace(/[×·⋅∙]/g, "*").replace(/[÷:]/g, "/").replace(/𝑥/gu, "x").replace(/\*\*/g, "^")
    .replace(/(\d)[ \u00a0\u202f'’](?=\d{3}(?!\d))/g, "$1").replace(/[\s\u00a0\u202f]+/g, " ").replace(/ ?= ?$/, "");
  if (!s || s.length > 200 || /\d \d/.test(s)) return undefined;
  s = s.replace(/ /g, "").replace(/(\d)[xX](?=\d)/g, "$1*");
  if (art === "basis") return /^[\dA-Fa-f+\-*/()]+$/.test(s) ? { tasten: [...s].map((c) => (/[A-F]/i.test(c) ? [["vz", "grad", "invers", "sin", "cos", "tan"]["ABCDEF".indexOf(c.toUpperCase())] as Taste] : EINZELN[c] ?? [c as Taste])) } : undefined;
  let i = 0;
  const l: Druck[] = [];
  const ziffern = (t: string): void => { for (const c of t) l.push(EINZELN[c] ?? [c as Taste]); };
  const lies = (r: RegExp): RegExpExecArray | undefined => { r.lastIndex = i; const m = r.exec(s); if (m) i += m[0].length; return m ?? undefined; };
  /** Inhalt einer Hochzahl oder Wurzel: eine Klammer oder ein einzelner Wert. */
  const feld = (): boolean => {
    if (s[i] === "(") { i++; if (!teile(true)) return false; }
    else {
      if (lies(/-/y)) l.push(["minus"]);
      if (!eins()) return false;
    }
    l.push([art === "math" ? "rechts" : "zu"]);
    return true;
  };
  const eins = (): boolean => {
    const hoch = lies(/(?:\*10\^|[eE](?=[+-]?\d))\(?([+-]?\d{1,2})\)?/y);
    if (hoch) {
      if (!/\d|,/.test(s[i - hoch[0].length - 1] ?? "")) ziffern("1");
      l.push(["exp"]);
      if (hoch[1].startsWith("-")) l.push(["vz"]);
      ziffern(hoch[1].replace(/[+-]/, ""));
      return true;
    }
    const n = lies(/[\d.,]*\d[\d.,]*/y);
    if (n) {
      const w = zahl(n[0], (alt, neu) => { hinweis = `${alt} als ${neu} eingefügt`; });
      if (w === undefined) return false;
      ziffern(w);
      return true;
    }
    if (lies(/\^/y)) { l.push(["hoch"]); return feld(); }
    if (lies(/√/y)) { l.push(["wurzel"]); return feld(); }
    if (lies(/pi/iy)) { l.push(EINZELN["π"]); return true; }
    if (lies(/Ans/iy)) { l.push(["ans"]); return true; }
    const w = lies(/(sin|cos|tan|ln|log)\(/iy);
    if (w) { l.push(WORT[w[1].toLowerCase()]); return teile(true) && (l.push(["zu"]), true); }
    const c = s[i], t = EINZELN[c];
    if (!t || c === "(" || c === ")") return false;
    i++;
    l.push(t);
    return true;
  };
  /** Liest bis zum Ende, in einer Klammer bis zu deren Schluss. Fehlt der, gilt sie wie am Gerät am Ende als geschlossen. */
  const teile = (innen: boolean): boolean => {
    while (i < s.length) {
      if (s[i] === ")") { if (!innen) return false; i++; return true; }
      if (s[i] === "(") { i++; l.push(["auf"]); if (!teile(true)) return false; l.push(["zu"]); continue; }
      if (!eins()) return false;
    }
    return true;
  };
  return teile(false) ? { tasten: l, hinweis } : undefined;
}
