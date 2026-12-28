/** Setzt Zeilen aus der Gerätelogik als HTML in voller Auflösung, für Modern und Glas. */
import { type Vorlagenknoten, type Zeile, istVorlage } from "./ausdruck.ts";
import { type Cursor, stuecke, zellen } from "./satz.ts";

/** Stelle, vor (oder hinter) die sich der Cursor setzen lässt; der Index steht als data-i am Element. */
export interface Ort { zeile: Zeile; i: number }
const roh = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const KURSIV: Record<string, string> = { "𝑥": "x", "𝑦": "y", "𝑒": "e", "x\u0304": "x", "y\u0304": "y", "x\u0302": "x", "y\u0302": "y" };

/** Text mit Hochzahlen, kursiven Variablen und Akzenten. */
export function textHtml(t: string): string {
  return zellen(t.normalize("NFD").replace(/([aouAOU])\u0308/g, (m) => m.normalize("NFC"))).map((c) => {
    if (c === "⁻¹") return "<sup>−1</sup>";
    if (c === "²" || c === "³") return `<sup>${c === "²" ? 2 : 3}</sup>`;
    if (c === "⁴") return "<sup>4</sup>";
    if (c === "▶" || c === "►") return '<span class="pf">▶</span>';
    const k = KURSIV[c];
    if (!k) return roh(c);
    return c.endsWith("\u0304") ? `<i class="quer">${k}</i>` : c.endsWith("\u0302") ? `<i class="dach">${k}</i>` : `<i>${k}</i>`;
  }).join("");
}
/** Name einer Konstanten, Umrechnung oder Statistikgröße mit tiefgestellten Teilen. */
export const markeHtml = (n: string): string => stuecke(n).map(([t, tief]) => (tief ? `<sub>${textHtml(t)}</sub>` : textHtml(t))).join("");
/** Eintrag eines Menüs oder einer Spalte. */
export const eintragHtml = (t: string): string => (/^[«§‹]/.test(t) ? markeHtml(/^[«‹]/.test(t) ? t.slice(1, -1) : t.slice(1)) : textHtml(t));

export function formelHtml(z: Zeile, orte?: Ort[], cur?: Cursor): string {
  const cursor = '<span class="cursor"></span>', hier = (zeile: Zeile, i: number): boolean => cur?.zeile === zeile && cur.i === i;
  const zeile = (q: Zeile): string => {
    if (!q.length) {
      const nr = orte ? orte.push({ zeile: q, i: 0 }) - 1 : -1;
      return `<span class="feld" data-i="${nr}">${hier(q, 0) ? cursor : ""}</span>`;
    }
    let h = "";
    for (let i = 0; i < q.length; i++) {
      if (hier(q, i)) h += cursor;
      const nr = orte ? orte.push({ zeile: q, i }) - 1 : -1, k = q[i];
      let t: string;
      if (istVorlage(k)) t = vorlage(k);
      else if (k.c === "×₁₀") t = '<span class="exp">×10</span>';
      else if (k.c.startsWith("^") && k.c.length === 2 && k.c !== "^(") t = `<sup>${k.c === "^-" ? "−" : k.c[1]}</sup>`;
      else if (k.c === "‹r›" || k.c === "‹g›") t = `<sup>${k.c[1]}</sup>`;
      else t = /^[«§‹]/.test(k.c) ? eintragHtml(k.c) : textHtml(k.c === "-" ? "−" : k.c);
      h += `<span class="k" data-i="${nr}">${t}</span>`;
    }
    return h + (hier(q, q.length) ? cursor : "");
  };
  const wurzel = (inhalt: string, n = ""): string =>
    `${n && `<span class="grad">${n}</span>`}<span class="wurzel"><svg viewBox="0 0 11 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12l3-1.5 4 8.5L11 .6"/></svg><span class="unter">${inhalt}</span></span>`;
  const gross = (s: string, f: Zeile[]): string => `<span class="gross"><span>${zeile(f[2])}</span><span class="s">${s}</span><span><i>x</i>=${zeile(f[1])}</span></span>(${zeile(f[0])})`;
  const vorlage = (k: Vorlagenknoten): string => {
    const f = k.f, bruch = (a: Zeile, b: Zeile): string => `<span class="bruch"><span>${zeile(a)}</span><span>${zeile(b)}</span></span>`;
    switch (k.v) {
      case "bruch": return bruch(f[0], f[1]);
      case "gemischt": return zeile(f[0]) + bruch(f[1], f[2]);
      case "wurzel": return wurzel(zeile(f[0]));
      case "kubik": return wurzel(zeile(f[0]), "3");
      case "nwurzel": return wurzel(zeile(f[1]), zeile(f[0]));
      case "hoch": return `<sup>${zeile(f[0])}</sup>`;
      case "log": return `log<sub>${zeile(f[0])}</sub>(${zeile(f[1])})`;
      case "summe": return gross("Σ", f);
      case "produkt": return gross("Π", f);
      case "abs": return `<span class="betrag">${zeile(f[0])}</span>`;
      case "periode": return `<span class="periode">${zeile(f[0])}</span>`;
    }
  };
  return z.length ? zeile(z) : cur ? `${cursor}` : "";
}
