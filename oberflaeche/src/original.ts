/** Oberfläche „Original“: Gehäuse und Tasten als SVG, das Display als Punktraster darüber. */
import { type Status, type Taste, BREITE, Geraet, HOEHE } from "./geraet.ts";
import { type Oberflaeche, verbindeDauerdruck, verbindeTasten } from "./bedienung.ts";
import { raster } from "./raster.ts";
import { type Feld, TASTEN } from "./tasten.ts";

const GELB = "#d8c23f", ROT = "#ef7f89", BLAU = "#62b2ea", WEISS = "#f2f1ea";
const HOCH = 2130;

/** Beschriftung: "*" schräg, "^" hochgestellt, "#" gefülltes Kästchen, "@" gezeichnetes Symbol. */
function schrift(t: string, x: number, y: number, g: number, farbe: string, an: "start" | "middle" | "end" = "middle"): string {
  if (t.startsWith("@")) return symbol(t.slice(1), x, t === "@produkt" ? y - 3 : y, t === "@produkt" ? 26 : t === "@exp" ? 54 : g, farbe, an);
  const kursiv = t.startsWith("*");
  const [grund, oben] = (kursiv ? t.slice(1) : t).split("^");
  const zeichen = (s: string): string => s.replace("&", "&amp;").replace("<", "&lt;");
  const kasten = oben === "#";
  const klasse = kursiv ? "k" : "t";
  const q = kursiv ? g * 1.18 : g;
  const wg = kursiv ? q * 0.5 * grund.length : g * 0.5 * grund.length;
  const mitte = an === "middle" && kasten ? x - g * 0.2 : x;
  const teil = oben && !kasten ? `<tspan class="t" dy="${-g * 0.34}" font-size="${g * 0.66}">${zeichen(oben)}</tspan>` : "";
  const s = `<text class="${klasse}" x="${mitte}" y="${y + g * 0.33}" font-size="${q}" fill="${farbe}" text-anchor="${an}">${zeichen(grund)}${teil}</text>`;
  if (!kasten) return s;
  const kx = an === "start" ? x + wg + 2 : mitte + wg / 2 + 2;
  return s + `<rect x="${kx}" y="${y - g * 0.42}" width="${g * 0.36}" height="${g * 0.36}" fill="${farbe}"/>`;
}
function symbol(n: string, x: number, y: number, g: number, f: string, an: string): string {
  const e = g / 44;
  const voll = (a: number, b: number, c: number, d: number): string => `<rect x="${a}" y="${b}" width="${c}" height="${d}" fill="${f}"/>`;
  const leer = (a: number, b: number, c: number, d: number): string => `<rect x="${a}" y="${b}" width="${c}" height="${d}" fill="none" stroke="${f}" stroke-width="3.4"/>`;
  const txt = (s: string, a: number, b: number, q: number): string => `<text class="t" x="${a}" y="${b}" font-size="${q}" fill="${f}" text-anchor="middle">${s}</text>`;
  const strich = (d: string, w = 4): string => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}"/>`;
  const wurzel = (a: number): string => strich(`M${a} 3 l6 -4 l8 17 l9 -31 h27`) + voll(a + 26, -9, 21, 23);
  const bruch = (a: number): string => voll(a - 14, -22, 28, 14) + voll(a - 23, -3, 46, 4) + leer(a - 12, 7, 24, 13);
  let w = 50, i = "";
  switch (n) {
    case "bruch": i = bruch(0); break;
    case "gemischt": i = voll(-34, -9, 16, 16) + bruch(12); w = 72; break;
    case "wurzel": i = wurzel(-25); break;
    case "kubik": i = wurzel(-18) + txt("3", -20, -6, 27); w = 60; break;
    case "nwurzel": i = strich("M-14 3 l6 -4 l8 17 l9 -31 h25") + leer(12, -8, 18, 20) + voll(-26, -18, 14, 14); w = 58; break;
    case "log": i = `<text class="t" x="-48" y="13" font-size="48" fill="${f}">log</text>` + voll(17, 5, 11, 11) + leer(33, -15, 13, 29); w = 96; break;
    case "summe": case "produkt":
      i = leer(-24, -29, 20, 8) + leer(-24, 20, 20, 8) + strich(n === "summe" ? "M-5 -13 H-23 L-12 1 L-23 14 H-5" : "M-26 -12 H-2 M-21 -12 V14 M-7 -12 V14") + voll(3, -5, 21, 12);
      break;
    case "periode": i = voll(-12, -12, 23, 26) + voll(-14, -20, 27, 4); w = 28; break;
    case "pfeil": i = strich("M-22 0 H22", 5) + `<path d="M-25 0 L-8 -11 V11Z" fill="${f}"/>`; break;
    case "sd": case "abc": {
      const p = (a: number): string => strich(`M${a} 0 l12 -11 v7 h16 v-7 l12 11 l-12 11 v-7 h-16 v7z`, 3.4);
      if (n === "sd") { i = txt("S", -33, 14, 46) + p(-20) + txt("D", 35, 14, 46); w = 92; } else {
        const b = (a: number, o: string, u: string): string => txt(o, a, -5, 30) + voll(a - 9, -2, 18, 3) + txt(u, a, 21, 30);
        i = txt("a", -47, 11, 38) + b(-28, "b", "c") + `<g transform="translate(-15 0) scale(.85)">${p(0)}</g>` + b(35, "d", "c"); w = 104;
      }
      break;
    }
    case "dms": i = `<circle cx="-27" cy="2" r="6" fill="none" stroke="${f}" stroke-width="5"/>` + [-8, 13, 26].map((a) => `<path d="M${a} -5h9v8l-5 10h-5l3 -10h-2z" fill="${f}"/>`).join(""); break;
    case "mal": i = strich("M-19 -19L19 19M19 -19L-19 19", 10); break;
    case "durch": i = strich("M-26 0H26", 10) + voll(-6, -25, 12, 12) + voll(-6, 13, 12, 12); break;
    case "plus": i = strich("M-26 0H26M0 -26V26", 10); break;
    case "minus": i = strich("M-26 0H26", 10); break;
    case "ist": i = strich("M-25 -9H25M-25 10H25", 9); break;
    case "exp": i = txt("×", -46, 14, 50) + txt("10", -8, 16, 62) + `<text class="k" x="22" y="-2" font-size="46" fill="${f}">x</text>`; w = 100; break;
  }
  const dx = an === "start" ? (w / 2) * e : an === "end" ? (-w / 2) * e : 0;
  return `<g transform="translate(${x + dx} ${y}) scale(${e})">${i}</g>`;
}
/** Umriss einer Taste; bei den Randtasten ist eine Ecke stärker gerundet. */
function umriss(k: Feld, e = 0): string {
  const x = k.x + e, y = k.y + e, b = k.b - 2 * e, h = k.h - 2 * e, r = k.art === "funktion" ? 13 : 15, g = k.art === "funktion" ? 32 : 40;
  const [a, c, d, f] = [k.ecke === "lo" ? g : r, k.ecke === "ro" ? g : r, k.ecke === "ru" ? g : r, k.ecke === "lu" ? g : r];
  return `M${x + a} ${y}H${x + b - c}Q${x + b} ${y} ${x + b} ${y + c}V${y + h - d}Q${x + b} ${y + h} ${x + b - d} ${y + h}H${x + f}Q${x} ${y + h} ${x} ${y + h - f}V${y + a}Q${x} ${y} ${x + a} ${y}Z`;
}
function taste(k: Feld): string {
  const mx = k.x + k.b / 2, my = k.y + k.h / 2;
  const kopf = `<g class="taste" data-t="${k.t}" role="button" aria-label="${k.name}">`;
  if (k.art === "rund")
    return `${kopf}<circle cx="${mx}" cy="${my}" r="66" fill="transparent"/><circle cx="${mx}" cy="${my + 4}" r="50" fill="#0b0b0c"/><g class="kappe"><circle cx="${mx}" cy="${my}" r="46" fill="url(#rund)"/><circle cx="${mx}" cy="${my}" r="37" fill="url(#rund2)"/></g></g>`;
  const zahl = k.art !== "funktion", q = !zahl ? 49 : k.text.startsWith("@") ? 44 : k.text.length > 1 ? 70 : 94;
  const farbe = k.art === "gelb" ? "#17130a" : WEISS;
  return `${kopf}<rect x="${k.x - 15}" y="${k.y - 22}" width="${k.b + 30}" height="${k.h + 42}" fill="transparent"/>` +
    `<path d="${umriss(k, -4)}" fill="#0a0a0b" opacity=".75" transform="translate(0 5)"/>` +
    `<g class="kappe"><path d="${umriss(k)}" fill="url(#${k.art}r)"/><path d="${umriss(k, 5)}" fill="url(#${k.art})"/>` +
    `${schrift(k.text, mx, my + (zahl ? 2 : 0), q, farbe)}</g></g>`;
}
function beschriftung(k: Feld): string {
  if (k.art === "rund") return "";
  const y = k.y - (k.art === "funktion" ? 23 : 20), g = k.t === "komma" || k.t === "0" ? 28 : k.art === "funktion" ? 33 : 31, r = k.x + k.b - 6, l = k.x + 4, m = k.x + k.b / 2;
  const paar = k.alpha || k.blau;
  let s = k.shift ? schrift(k.shift, paar ? l : m, y, g, GELB, paar ? "start" : "middle") : "";
  if (k.blau === "[") {
    const c = r - 14;
    s += schrift(k.alpha!, c, y, g, ROT) + `<path d="M${c - 12} ${y + 3}h-9v17M${c + 12} ${y + 3}h9v17" fill="none" stroke="${BLAU}" stroke-width="4"/>`;
  } else {
    if (k.alpha) s += schrift(k.alpha, r, y, g, ROT, "end");
    if (k.blau) s += schrift(k.blau, r, y, g, BLAU, "end");
  }
  return s;
}
const PFEILE: [Taste, string, string][] = [
  ["oben", "Pfeil hoch", "M424 788Q504 734 584 788L556 836Q504 806 452 836Z"], ["unten", "Pfeil runter", "M424 926Q504 980 584 926L556 878Q504 908 452 878Z"],
  ["links", "Pfeil links", "M410 797Q350 826 341 857Q350 888 410 917L438 874Q426 857 438 840Z"], ["rechts", "Pfeil rechts", "M598 797Q658 826 667 857Q658 888 598 917L570 874Q582 857 570 840Z"],
];
/** Feste LCD-Symbole der Statuszeile, blass sichtbar auch wenn sie aus sind. */
const SYMBOLE: [keyof Status | "D" | "R" | "G" | "sonne" | "e" | "i" | "w" | "p" | "d", string][] = (() => {
  const y = 313, kasten = (x: number, c: string): string => `<path fill-rule="evenodd" d="M${x - 12} ${y - 14}h24v28h-24z" /><text class="t" x="${x}" y="${y + 10}" font-size="31" text-anchor="middle" fill="#c3cbad">${c}</text>`;
  const t = (x: number, c: string): string => `<text class="t" x="${x}" y="${y + 11}" font-size="33" text-anchor="middle">${c}</text>`;
  return [
    ["shift", kasten(139, "S")], ["alpha", kasten(168, "A")], ["m", t(209, "M")],
    ["sto", `<path d="M236 ${y - 2}h9v-6l9 8l-9 8v-6h-9z"/><path fill="none" stroke="currentColor" stroke-width="3" d="M253 ${y - 12}h13v24h-13"/>`],
    ["math", `<path fill="none" stroke="currentColor" stroke-width="3.4" d="M280 ${y + 2}l5 -3l6 13l5 -24h20M301 ${y - 5}h12v15h-12z"/><path d="M313 ${y + 4}l12 -13l5 5l-12 13z"/>`],
    ["D", kasten(360, "D")], ["R", kasten(389, "R")], ["G", kasten(417, "G")], ["fix", t(466, "FIX")], ["sci", t(518, "SCI")],
    ["e", t(557, "E")], ["i", `<text class="k" x="590" y="${y + 11}" font-size="33" text-anchor="middle">x</text>`], ["w", `<path fill="none" stroke="currentColor" stroke-width="3" d="M634 ${y - 10}L614 ${y + 10}h22"/>`],
    ["links", `<path d="M699 ${y - 11}v22l-15 -11z"/>`], ["unten", `<path d="M708 ${y - 8}h22l-11 16z"/>`], ["oben", `<path d="M736 ${y + 8}h22l-11 -16z"/>`], ["rechts", `<path d="M769 ${y - 11}v22l15 -11z"/>`],
    ["d", `<path fill="none" stroke="currentColor" stroke-width="3" d="M804 ${y - 10}h20v20h-20z"/>`],
    ["sonne", `<circle cx="856" cy="${y}" r="7"/><path stroke="currentColor" stroke-width="3" d="M856 ${y - 14}v28M842 ${y}h28M846 ${y - 10}l20 20M866 ${y - 10}l-20 20"/>`],
  ];
})();

const KORPUS = `M130 34Q500 -14 870 34Q962 48 968 140L988 700Q1000 1300 992 1980Q988 2094 880 2106Q500 2140 120 2106Q12 2094 8 1980Q0 1300 12 700L32 140Q38 48 130 34Z`;
/** Tippflächen des Steuerkreuzes: vier Viertel, die bis an die Nachbartasten reichen und deutlich größer sind als die Pfeile. */
const FLAECHE: Partial<Record<Taste, string>> = { oben: "M504 857L312 722H696Z", unten: "M504 857L312 1000H696Z", links: "M504 857L312 722V1000Z", rechts: "M504 857L696 722V1000Z" };
function gehaeuse(): string {
  const l = (x: number, t: string, f: string): string => schrift(t, x, 719, 35, f);
  return `<svg viewBox="0 0 1000 ${HOCH}" aria-label="Taschenrechner">
<defs>
<linearGradient id="korpus" x1="0" x2="1"><stop offset="0" stop-color="#232426"/><stop offset=".04" stop-color="#48494c"/><stop offset=".5" stop-color="#424346"/><stop offset=".96" stop-color="#3c3d40"/><stop offset="1" stop-color="#1e1f21"/></linearGradient>
<linearGradient id="rahmen" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1d1e20"/><stop offset="1" stop-color="#35363a"/></linearGradient>
<linearGradient id="lcd" x1="0" x2="1" y2="1"><stop offset="0" stop-color="#cbd3b6"/><stop offset="1" stop-color="#bbc4a4"/></linearGradient>
<linearGradient id="solar" x1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a1a14"/><stop offset=".55" stop-color="#46291c"/><stop offset="1" stop-color="#22140f"/></linearGradient>
<linearGradient id="funktionr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6a6b6e"/><stop offset=".25" stop-color="#3a3b3d"/><stop offset="1" stop-color="#1b1b1d"/></linearGradient>
<linearGradient id="funktion" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#434447"/><stop offset="1" stop-color="#363739"/></linearGradient>
<linearGradient id="zahlr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4b4b4e"/><stop offset=".2" stop-color="#19191b"/><stop offset="1" stop-color="#060607"/></linearGradient>
<linearGradient id="zahl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#232326"/><stop offset="1" stop-color="#151517"/></linearGradient>
<linearGradient id="gelbr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffdd73"/><stop offset=".25" stop-color="#e5a013"/><stop offset="1" stop-color="#9a6605"/></linearGradient>
<linearGradient id="gelb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fbbf2b"/><stop offset="1" stop-color="#f1ae15"/></linearGradient>
<linearGradient id="rund" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5b5b5e"/><stop offset="1" stop-color="#101011"/></linearGradient>
<linearGradient id="rund2" x1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b1b1e"/><stop offset=".5" stop-color="#5a5a5d"/><stop offset="1" stop-color="#161618"/></linearGradient>
<linearGradient id="kreuz" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3b3b3e"/><stop offset="1" stop-color="#0f0f10"/></linearGradient>
</defs>
<path d="${KORPUS}" fill="url(#korpus)"/>
<path d="${KORPUS}" fill="none" stroke="#17181a" stroke-width="4"/>
<g><rect x="282" y="44" width="436" height="192" rx="24" fill="#101011"/><rect x="297" y="58" width="406" height="164" rx="13" fill="url(#solar)"/></g>
<path d="M92 252H912Q938 252 936 280L930 606Q928 632 900 632H104Q76 632 74 606L68 280Q66 252 92 252Z" fill="url(#rahmen)" stroke="#55565a" stroke-width="3"/>
<rect x="101" y="288" width="802" height="310" rx="16" fill="url(#lcd)" stroke="#0f100e" stroke-width="5"/>
<g class="symbole">${SYMBOLE.map(([n, s]) => `<g data-s="${n}" fill="currentColor">${s}</g>`).join("")}</g>
${l(116, "SHIFT", GELB)}${l(253, "ALPHA", ROT)}${l(694, "MENU", WEISS)}${l(790, "SETUP", GELB)}${l(887, "ON", WEISS)}
<path d="M326 857C340 806 438 738 504 738C570 738 668 806 682 857C668 908 570 976 504 976C438 976 340 908 326 857Z" fill="#17181a" stroke="#5b5c60" stroke-width="4"/>
<path d="M452 836Q504 806 556 836L570 857L556 878Q504 908 452 878L438 857Z" fill="#46474a"/>
${PFEILE.map(([t, n, d]) => `<g class="taste" data-t="${t}" role="button" aria-label="${n}"><path d="${FLAECHE[t]}" fill="transparent"/><g class="kappe"><path d="${d}" fill="url(#kreuz)" stroke="#060607" stroke-width="4" stroke-linejoin="round"/></g></g>`).join("")}
${TASTEN.map(beschriftung).join("")}${TASTEN.map(taste).join("")}</svg>`;
}

/**
 * Weißes Gehäuse: gleiche Form und Beschriftung, jede dunkle Farbe hat ein helles Gegenstück.
 * Zifferntasten sind hier weiß und Funktionstasten hellgrau, DEL und AC bleiben gelb. Gelb, Rot und Blau
 * der Zweitbelegung sind dunkler, damit sie auf Weiß lesbar sind. Das LCD bleibt, wie es ist.
 */
const HELL: Record<string, string> = {
  "#232426": "#c6c8cb", "#48494c": "#f7f7f5", "#424346": "#f1f1ef", "#3c3d40": "#e9e9e8", "#1e1f21": "#bfc1c5", // Korpus
  "#17181a": "#b0b3b8", "#5b5c60": "#96999f", "#46474a": "#d6d8db", // Ränder
  "#1d1e20": "#b4b7bc", "#35363a": "#d9dbde", "#55565a": "#a2a5aa", "#0f100e": "#54565a", // Displayrahmen
  "#6a6b6e": "#f4f5f6", "#3a3b3d": "#c4c7cb", "#1b1b1d": "#8d9096", "#434447": "#dcdee1", "#363739": "#cfd1d5", // Funktionstasten
  "#4b4b4e": "#ffffff", "#19191b": "#ededec", "#060607": "#9a9da3", "#232326": "#ffffff", "#151517": "#f5f5f4", // Zifferntasten
  "#5b5b5e": "#ffffff", "#101011": "#8a8d93", "#1b1b1e": "#c3c6ca", "#5a5a5d": "#fdfdfd", "#161618": "#bfc2c6", // runde Tasten, Solarrahmen
  "#3b3b3e": "#fbfbfb", "#0f0f10": "#bcbfc4", "#0b0b0c": "#a0a3a9", "#0a0a0b": "#7f8288", // Steuerkreuz, Schatten
  [WEISS]: "#232528", [GELB]: "#7f5a00", [ROT]: "#bb2438", [BLAU]: "#125a96", "#e4626e": "#c53445",
};
const zeichneGehaeuse = (hell: boolean): string => (hell ? gehaeuse().replace(/#[0-9a-f]{6}\b/g, (f) => HELL[f] ?? f) : gehaeuse());

export function baueOriginal(ziel: HTMLElement, g: Geraet, hell: boolean, druecke: (t: Taste) => void, kopiere: () => boolean): Oberflaeche {
  const ende = new AbortController(), signal = ende.signal;
  ziel.innerHTML = `<div class="geraet"><div class="huelle"></div><canvas role="img" aria-label="Display"></canvas></div>`;
  const huelle = ziel.firstElementChild as HTMLElement;
  const flaeche = huelle.querySelector("canvas")!;
  const c = flaeche.getContext("2d")!;
  huelle.querySelector(".huelle")!.innerHTML = zeichneGehaeuse(hell);
  /**
   * Quer gehaltenes Handy: Ein ganzes Gehäuse wäre daumenbreit. Dann steht die obere Hälfte links, die untere rechts,
   * beide zeigen denselben Aufbau durch einen anderen Ausschnitt.
   */
  const SCHNITT = 1022;
  const teile = (quer: boolean): void => {
    if (huelle.classList.contains("quer") === quer) return;
    huelle.classList.toggle("quer", quer);
    huelle.querySelector(".unten")?.remove();
    const oben = huelle.querySelector("svg")!;
    oben.setAttribute("viewBox", quer ? `0 ${2 * SCHNITT - HOCH} 1000 ${HOCH - SCHNITT}` : `0 0 1000 ${HOCH}`);
    if (!quer) return;
    const unten = document.createElement("div");
    unten.className = "huelle unten";
    unten.innerHTML = zeichneGehaeuse(hell).replace(`viewBox="0 0 1000 ${HOCH}"`, `viewBox="0 ${SCHNITT} 1000 ${HOCH - SCHNITT}"`);
    huelle.append(unten);
  };
  const symbole = new Map([...huelle.querySelectorAll<SVGGElement>("[data-s]")].map((e) => [e.dataset.s!, e]));
  let cursorAn = true, blinkt = 0;
  /**
   * Je Bildschirmpunkt einer Achse: der Displaypunkt darunter, wie viel davon er zeigt und wie viel vom nächsten.
   * So sind alle Striche gleich dick, auch wenn ein Displaypunkt keine ganze Zahl von Bildschirmpunkten breit ist.
   */
  interface Achse { nr: Uint8Array; teil: Float32Array; rest: Float32Array }
  let ax!: Achse, ay!: Achse;
  const achse = (n: number, punkt: number): Achse => {
    const l = Math.round(n * punkt), nr = new Uint8Array(l), teil = new Float32Array(l), rest = new Float32Array(l);
    const kante = (i: number): number => (punkt < 4 ? i * (l / n) : Math.round(i * punkt));
    for (let i = 0, k = 0; i < l; i++) {
      while (k < n - 1 && kante(k + 1) <= i) k++;
      nr[i] = k;
      teil[i] = Math.min(1, kante(k + 1) - i);
      rest[i] = k < n - 1 ? 1 - teil[i] : 0;
      if (punkt >= 6 && kante(k + 1) === i + 1) teil[i] = 0.8; // feine Fuge zwischen großen Punkten
    }
    return { nr, teil, rest };
  };

  const male = (): void => {
    const b = g.bild(), s = b.status, p = raster(b.befehle, cursorAn);
    const w = flaeche.width, h = flaeche.height, bild = c.createImageData(w, h), d = new Uint32Array(bild.data.buffer);
    const staerke = 255 * Math.min(1, 1 + 0.15 * b.kontrast), grund = b.an ? Math.max(0, 7 * b.kontrast) : 0;
    for (let y = 0, i = 0; y < h; y++) {
      const z = ay.nr[y] * BREITE, u = ay.rest[y] ? z + BREITE : z, oben = ay.teil[y], unten = ay.rest[y];
      for (let x = 0; x < w; x++, i++) {
        const k = ax.nr[x], n = ax.rest[x] ? k + 1 : k, t = ax.teil[x], r = ax.rest[x];
        const m = oben * (t * p[z + k] + r * p[z + n]) + unten * (t * p[u + k] + r * p[u + n]);
        // Randpunkte eine Spur kräftiger, sonst wirken dünne Striche grau. Farbe #10130c, Bytes in der Folge A B G R.
        const a = m > 0 ? Math.max(grund, staerke * Math.min(1, m * 1.08)) : grund;
        d[i] = ((a << 24) | 0x0c1310) >>> 0;
      }
    }
    c.putImageData(bild, 0, 0);
    const ein: Record<string, boolean> = { ...s, D: s.winkel === "D", R: s.winkel === "R", G: s.winkel === "G", e: s.praefix, sonne: true } as never;
    for (const [n, e] of symbole) e.classList.toggle("ein", b.an && !!ein[n]);
    const hat = b.befehle.some((x) => x.t === "cursor");
    if (hat && !blinkt) blinkt = window.setInterval(() => { cursorAn = !cursorAn; male(); }, 500);
    if (!hat && blinkt) { clearInterval(blinkt); blinkt = 0; cursorAn = true; }
  };
  /** Nach einem Tastendruck steht der Cursor erst einmal sichtbar da. */
  const wach = (): void => { cursorAn = true; clearInterval(blinkt); blinkt = 0; };
  const passe = (): void => {
    teile(ziel.clientWidth > 1.3 * ziel.clientHeight && ziel.clientHeight < 560);
    const b = huelle.querySelector(".huelle")!.clientWidth, d = devicePixelRatio || 1, auf = huelle.classList.contains("quer") ? (HOCH - 2 * SCHNITT) / 1000 : 0;
    const punkt = (b * 0.77 * d) / BREITE;
    ax = achse(BREITE, punkt); ay = achse(HOEHE, punkt);
    flaeche.width = ax.nr.length; flaeche.height = ay.nr.length;
    const w = flaeche.width / d, h = flaeche.height / d;
    Object.assign(flaeche.style, {
      width: `${w}px`, height: `${h}px`,
      left: `${Math.round((b * 0.5 - w / 2) * d) / d}px`, top: `${Math.round((b * (0.459 + auf) - h / 2) * d) / d}px`,
    });
    male();
  };

  verbindeDauerdruck(flaeche, kopiere, signal);
  verbindeTasten(huelle, (t) => { wach(); druecke(t); }, signal);
  const groesse = new ResizeObserver(passe);
  groesse.observe(ziel);
  passe();
  return { male, weg: () => { ende.abort(); groesse.disconnect(); clearInterval(blinkt); } };
}
