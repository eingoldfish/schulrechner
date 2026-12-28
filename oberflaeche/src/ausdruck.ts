/** Eingabe als Baum aus Zeilen, damit Brüche, Wurzeln und Hochzahlen wie im Lehrbuch stehen. */
export type Zeile = Knoten[];
export type Vorlage = "bruch" | "gemischt" | "wurzel" | "kubik" | "nwurzel" | "hoch" | "log" | "summe" | "produkt" | "abs" | "periode";
export interface Zeichenknoten { c: string }
export interface Vorlagenknoten { v: Vorlage; f: Zeile[] }
export type Knoten = Zeichenknoten | Vorlagenknoten;
export const istVorlage = (k: Knoten): k is Vorlagenknoten => "v" in k;
export const FELDER: Record<Vorlage, number> = {
  bruch: 2, gemischt: 3, wurzel: 1, kubik: 1, nwurzel: 2, hoch: 1, log: 2, summe: 3, produkt: 3, abs: 1, periode: 1,
};
export const kopie = (z: Zeile): Zeile => z.map((k) => (istVorlage(k) ? { v: k.v, f: k.f.map(kopie) } : { c: k.c }));

/** Schreibweise des Rechenkerns für einzelne Tasten. */
const KERN: Record<string, string> = {
  "×₁₀": "ᴇ", "𝑥": "x", "𝑦": "y", "𝑒": "e", "-": "−", "³": "^(3)", "≤": "≦", "≥": "≧",
  "sinh⁻¹(": "arsinh(", "cosh⁻¹(": "arcosh(", "tanh⁻¹(": "artanh(",
};
/** Dezimalpräfixe aus OPTN, in der Reihenfolge des Menüs. */
export const PRAEFIXE: Record<string, number> = { m: -3, μ: -6, n: -9, p: -12, f: -15, k: 3, M: 6, G: 9, T: 12, P: 15, E: 18 };
/** Winkelzeichen aus OPTN: Faktor in die eingestellte Einheit. */
const WINKEL: Record<string, Record<string, string>> = {
  "‹°›": { D: "", R: "×(π÷180)", G: "×(10÷9)" }, "‹r›": { D: "×(180÷π)", R: "", G: "×(200÷π)" }, "‹g›": { D: "×(9÷10)", R: "×(π÷200)", G: "" },
};
export interface Text {
  text: string;
  /** Zu jeder Textstelle der Platz im Baum, für Klammern, die der Rechner selbst setzt. */
  ort: Map<number, { zeile: Zeile; i: number }>;
}
export function alsText(wurzel: Zeile, winkel = "D"): Text {
  let s = "";
  const ort: Text["ort"] = new Map();
  const zeile = (z: Zeile): void => {
    z.forEach((k, i) => {
      if (!ort.has(s.length)) ort.set(s.length, { zeile: z, i });
      if (!istVorlage(k)) { s += k.c.startsWith("‹") ? zusatz(k.c) : grad(z, i) ?? KERN[k.c] ?? k.c; return; }
      const [a, b, c] = k.f;
      const teil = (vor: string, ...t: (Zeile | string)[]): void => {
        s += vor;
        for (const x of t) if (typeof x === "string") s += x; else zeile(x);
      };
      switch (k.v) {
        case "bruch": teil("bruch(", a, ";", b, ")"); break;
        case "gemischt": teil("(", a, "+bruch(", b, ";", c, "))"); break;
        case "wurzel": teil("√(", a, ")"); break;
        case "kubik": teil("³√(", a, ")"); break;
        case "nwurzel": teil("wurzel(", a, ";", b, ")"); break;
        case "hoch": teil("^(", a, ")"); break;
        case "log": teil("log(", a, ";", b, ")"); break;
        case "summe": teil("Σ(", a, ";", b, ";", c, ")"); break;
        case "produkt": teil("Π(", a, ";", b, ";", c, ")"); break;
        case "abs": teil("Abs(", a, ")"); break;
        case "periode": teil("[", a, "]"); break;
      }
    });
    if (!ort.has(s.length)) ort.set(s.length, { zeile: z, i: z.length });
  };
  const zusatz = (c: string): string => {
    const w = WINKEL[c];
    if (w) return w[winkel];
    const e = PRAEFIXE[c.slice(1, -1)];
    return /(^|[^\dᴇ,−-])[\d,]+$/.test(s) ? `ᴇ${e}` : `×(1ᴇ${e})`;
  };
  /** Die Taste °'" schreibt immer °; der Rechenkern erwartet °, ' und ". */
  const grad = (z: Zeile, i: number): string | undefined => {
    const k = z[i];
    if (istVorlage(k) || k.c !== "°") return undefined;
    let n = 0;
    for (let j = i - 1; j >= 0; j--) {
      const q = z[j];
      if (istVorlage(q) || !/^[\d,°]$/.test(q.c)) break;
      if (q.c === "°") n++;
    }
    return ["°", "'", '"'][n % 3];
  };
  zeile(wurzel);
  return { text: s, ort };
}

/** Text für den Rechenkern, auch für die Zeilenschreibweise mit ⌟ und ˣ√. */
export function kerntext(z: Zeile, winkel = "D", blatt = false): string {
  const zahl = `(${blatt ? "\\$?[A-E]\\$?\\d+|" : ""}` + "\\d+(?:,\\d*)?|Ans|[A-FMxyπe]|\\([^()]*\\))";
  return alsText(z, winkel).text
    .replace(new RegExp(`${zahl}⌟${zahl}⌟${zahl}`, "gu"), "($1+bruch($2;$3))")
    .replace(new RegExp(`${zahl}⌟${zahl}`, "gu"), "bruch($1;$2)").replaceAll("⌟", "÷")
    .replace(new RegExp(`${zahl}ˣ√\\(`, "gu"), "wurzel($1;");
}

/** Überträgt Klammern, die der Rechenkern ergänzt hat (6÷2(1+2) wird 6÷(2(1+2))), in die Eingabe. */
export function mitKlammern(wurzel: Zeile, neu: string, winkel = "D"): Zeile {
  const z = kopie(wurzel);
  const { text, ort } = alsText(z, winkel);
  if (text === neu) return z;
  const plan: { zeile: Zeile; i: number; c: string }[] = [];
  let i = 0;
  for (let j = 0; j < neu.length; j++) {
    if (i < text.length && text[i] === neu[j]) {
      // Bei "((" gehört die zusätzliche Klammer nach vorn, das Ergebnis ist dasselbe.
      i++;
    } else {
      const o = ort.get(i);
      if (!o || !"()".includes(neu[j])) return z;
      plan.push({ ...o, c: neu[j] });
    }
  }
  if (i !== text.length) return z;
  for (const p of plan.reverse()) p.zeile.splice(p.i, 0, { c: p.c });
  return z;
}

/** Baut aus der Textform eines Ergebnisses, etwa (2√3+3√2)/6 oder 1/7π, einen Baum. */
export function ausErgebnis(t: string): Zeile {
  const teile = (s: string): Zeile => {
    const z: Zeile = [];
    for (let i = 0; i < s.length; i++) {
      if (s[i] === "√") {
        const m = /^√(\d+)/.exec(s.slice(i))!;
        z.push({ v: "wurzel", f: [teile(m[1])] });
        i += m[0].length - 1;
      } else z.push({ c: s[i] === "-" && i > 0 && !"(;=".includes(s[i - 1]) ? "−" : s[i] });
    }
    return z;
  };
  const e = /^(.*)×10\^(-?\d+)$/.exec(t);
  if (e) return [...teile(e[1]), { c: "×₁₀" }, ...[...e[2]].map((c) => ({ c: `^${c}` }))];
  const b = /^(-?)(\(.*\)|[^/]*)\/(\d+)(π?)$/.exec(t);
  if (b) {
    const oben = b[2].startsWith("(") ? b[2].slice(1, -1) : b[2];
    return [...teile(b[1]), { v: "bruch", f: [teile(oben), teile(b[3])] }, ...teile(b[4])];
  }
  return teile(t);
}
