/** „Berechn prüf“ sowie Pol und Rec. */
import { NULL, Rechenfehler, ganz, geraet, mal, plus, wurzel } from "./dezimal.ts";
import { type Rechner, type Wert, addiere, ausDez, dividiere, multipliziere, negiere, quadratwurzel } from "./rechnen.ts";

/**
 * Prüft Gleichungen und Ungleichungsketten wie 3<π<4. Ans wird 1 oder 0.
 * Gemischte Richtungen und ≠ neben < oder > sind Syntaxfehler (Anleitung, S. 37).
 */
export function pruefe(r: Rechner, eingabe: string): boolean {
  const teile = eingabe.split(/([=≠<>≦≧])/);
  const zeichen = teile.filter((_, i) => i % 2 === 1), seiten = teile.filter((_, i) => i % 2 === 0);
  const hat = (z: string): boolean => zeichen.some((c) => z.includes(c));
  if (zeichen.length === 0 || (hat("<≦") && hat(">≧")) || (hat("≠") && hat("<>≦≧")))
    throw new Rechenfehler("Syntaxfehler");
  const w = seiten.map((s) => r.berechne(s));
  const wahr = zeichen.every((z, i) => {
    const d = addiere(w[i], negiere(w[i + 1])).w.m;
    switch (z) {
      case "=": return d === 0n;
      case "≠": return d !== 0n;
      case "<": return d < 0n;
      case ">": return d > 0n;
      case "≦": return d <= 0n;
      default: return d >= 0n;
    }
  });
  r.speicher.Ans = ausDez(ganz(wahr ? 1 : 0));
  return wahr;
}

/** Rechtwinklig nach polar, Winkel in (−180°, 180°]. Setzt die Variablen x = r und y = θ. */
export function pol(r: Rechner, x: Wert, y: Wert): { r: Wert; winkel: Wert } {
  const w = r.setup.winkel;
  const halb = r.berechne(w === "D" ? "180" : w === "G" ? "200" : "π");
  let radius = quadratwurzel(addiere(multipliziere(x, x), multipliziere(y, y)));
  if (!radius.x) radius = { w: geraet(wurzel(plus(mal(x.w, x.w), mal(y.w, y.w)))) };
  let winkel: Wert;
  if (x.w.m === 0n) {
    const v = dividiere(halb, ausDez(ganz(2)));
    winkel = y.w.m === 0n ? ausDez(NULL) : y.w.m < 0n ? negiere(v) : v;
  } else {
    const alt = r.speicher.Ans, q = dividiere(y, x);
    r.speicher.Ans = q;
    winkel = r.berechne("tan⁻¹(Ans)");
    if (alt) r.speicher.Ans = alt; else delete r.speicher.Ans;
    if (x.w.m < 0n) winkel = addiere(winkel, y.w.m < 0n ? negiere(halb) : halb);
  }
  r.speicher.x = radius;
  r.speicher.y = winkel;
  return { r: radius, winkel };
}
/** Polar nach rechtwinklig. Setzt die Variablen x und y. */
export function rec(r: Rechner, radius: Wert, winkel: Wert): { x: Wert; y: Wert } {
  if (radius.w.m < 0n) throw new Rechenfehler("Mathem. Fehler");
  const alt = r.speicher.Ans;
  r.speicher.Ans = winkel;
  const x = multipliziere(radius, r.berechne("cos(Ans)")), y = multipliziere(radius, r.berechne("sin(Ans)"));
  if (alt) r.speicher.Ans = alt; else delete r.speicher.Ans;
  r.speicher.x = x;
  r.speicher.y = y;
  return { x, y };
}
