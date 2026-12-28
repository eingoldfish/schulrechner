/** Tastenfolgen, deren Anzeige auf Gerätefotos (Runden 1 bis 10) zu sehen ist, und Bedienung. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Geraet, type Taste } from "../src/geraet.ts";
import { EXPONENT, GROSS, KLEIN, SCHMAL, TIEF } from "../src/schrift.ts";
import { punkte, tippe } from "./tippen.ts";

/** Zeichen des Bilds, unten rechts beginnt das Ergebnis; zeilenweise nach Lage geordnet. */
const lies = (g: Geraet, ab = 0): string => {
  const b = g.bild().befehle;
  const leer = b.findLastIndex((x) => x.t === "leer" && x.b === 192);
  return b.slice(ab ? leer + 1 : 0, ab || leer < 0 ? undefined : leer).filter((x) => x.t === "z").map((x) => x.c).join("");
};
const FAELLE: [string, string, string, string][] = [
  ["26629", "sin 15 zu gleich", "sin(15)", "6−24"],
  ["26618", "R 11 hoch 6 rechts durch 13 gleich", "116÷13", "1561584133600π"],
  ["26621", "6 durch 2 auf 1 plus 2 zu gleich", "6÷(2(1+2))", "1"],
  ["26622", "wurzel 2 rechts plus wurzel 3 gleich", "2+3", "3+2"],
  ["26623", "wurzel 2 rechts plus wurzel 3 rechts plus wurzel 5 gleich", "2+3+5", "5,382332347"],
  ["26612", "1 mal 10 hoch vz 13 gleich", "1×10-13", "1×₁₀-13"],
  ["26672", "3 hoch 0,7 rechts minus 2,157669279 gleich", "30,7−2,157669279", "9,7459×₁₀-10"],
  ["26706", "wurzel 2 rechts durch 2 plus wurzel 3 rechts durch 3 gleich", "2÷2+3÷3", "23+326"],
  ["26712", "wurzel 5 quadrat plus 7 quadrat gleich", "52+72", "74"],
  ["26714", "R S-sin 1 zu gleich", "sin⁻¹(1)", "12π"],
  ["26734", "1 grad 0 grad 0 grad durch 7 gleich", "1°0°0°÷7", "0°8'34,29\""],
  ["26735", "S-plus 3 S-zu 4 zu gleich", "Pol(3;4)", "r=5;θ=53,13010235"],
];
for (const [foto, folge, oben, unten] of FAELLE) test(`Foto IMG_${foto}: ${oben} = ${unten}`, () => {
  const g = new Geraet();
  if (folge.startsWith("R ")) g.r.setup.winkel = "R";
  tippe(folge.replace(/^R /, ""), g);
  assert.equal(lies(g), oben);
  assert.equal(lies(g, 1), unten);
});
test("Fehlermeldung wie auf IMG_26717", () => {
  const g = tippe("1 durch 0 gleich");
  assert.equal(lies(g).replace(/ /g, ""), "Mathem.Fehler[AC]:Abbrechen[◄][►]:Gehezu");
  tippe("links", g);
  assert.equal(lies(g), "1÷0");
});
test("Verteilung wie auf IMG_26641 und 26642", () => {
  const g = tippe("menu 4 unten 1 2 6 gleich 20 gleich 0,3 gleich gleich");
  assert.equal(lies(g), "P=");
  assert.equal(lies(g, 1), "0,6080098118");
});
test("lange Ergebnisse scrollen wie auf IMG_26736 und 26737", () => {
  const g = tippe("S-plus minus 5 S-zu minus 12 zu gleich"), vorher = punkte(g);
  tippe("rechts", g);
  assert.notDeepEqual(punkte(g), vorher);
  assert.ok(g.bild().befehle.some((b) => b.t === "z" && b.c === "◂"));
  tippe("links", g);
  assert.deepEqual(punkte(g), vorher);
});
test("Speicher, Verlauf, S⇔D, CALC, UNDO, RESET, OFF", () => {
  assert.equal(lies(tippe("7 sto vz ac A-vz mal 2 gleich"), 1), "14");
  assert.equal(lies(tippe("1 plus 1 gleich ac 5 gleich oben")), "1+1");
  assert.equal(lies(tippe("1 durch 3 gleich sd sd"), 1), "0,3333333333");
  assert.equal(lies(tippe("x quadrat plus 1 calc 5 gleich"), 1), "26");
  assert.equal(lies(tippe("1 2 3 A-del")), "12");
  assert.equal(lies(tippe("5 mplus S-9 2 gleich S-exp ac A-mplus gleich"), 1), "0");
  assert.equal(tippe("S-ac").bild().an, false);
  assert.equal(tippe("S-ac on").bild().an, true);
  assert.equal(lies(tippe("5 gleich plus 3 gleich"), 1), "8");
});
test("ON setzt zurück wie aus- und wieder einschalten", () => {
  assert.equal(tippe("7 gleich on").bild().status.oben, false); // kein Verlauf mehr
  assert.equal(lies(tippe("7 gleich 5 sto vz on ans plus A-vz gleich"), 1), "10"); // Ans (5) und A bleiben
  const g = tippe("menu 3 1 4 gleich 8 gleich on 1").sicht();
  assert.ok(g.art === "gitter" && g.zeilen[0].zellen.every((z) => !z || !z.length)); // Statistikliste leer
});
test("Stand übersteht einen Neustart", () => {
  const g = tippe("1 durch 3 sto vz S-menu 2 2");
  const h = new Geraet(g.sichere());
  assert.equal(h.bild().status.winkel, "R");
  assert.equal(lies(tippe("A-vz gleich", h), 1), "13");
});
const alles = (g: Geraet): string => g.bild().befehle.filter((x) => x.t === "z").map((x) => x.c).join("");
test("Menüs wie auf den Fotos 26741 bis 26906", () => {
  const M: [string, string][] = [
    ["menu unten rechts", "6:Tabellen"], ["S-menu unten unten unten", "1:Automat Aus2:Kontrast"],
    ["S-menu 4", "Dezimalpräfixe?1:Ein2:Aus"], ["optn 3", "1:m2:μ3:n4:p5:f6:k7:M8:G9:TA:PB:E"], ["S-7 unten 1", "1:g2:atm3:RK-904:KJ-90"],
    ["S-8 1 unten unten", "1:fath▶m2:m▶fath"], ["S-9", "Zurücksetzen?1:Setupdaten2:Speicher3:Alle initialis."], ["menu 2 optn unten", "1:d2:h3:b4:o"],
    ["menu 3 2 optn unten", "1:Statistik−Rechn"], ["menu 4 4", "1:Liste2:Variable"],
    ["5 S-8 1 2 gleich", "250127"], ["5 S-8 1 2 gleich sd sd", "1,968503937"],
    ["1 S-8 unten unten unten 1 1 gleich", "745710000"], ["1 S-8 unten unten unten 1 1 gleich sd", "0,7457"],
    ["menu 3 2 optn 4", "Mathem. Fehler[AC]   :Abbrechen[◄][►]:Gehe zu"],
    ["menu 3 2 1 gleich 2 gleich 3 gleich rechts oben oben oben 2 gleich 3 gleich 4 gleich optn 4", "y=a+bxa=1b=1r=1"],
    ["menu 3 1 optn 4", "Statistik1 Variable"], ["menu 3 1 optn 4 optn", "1:Typ auswählen2:1−Variab−Berech3:Daten"],
    ["menu 3 1 optn 4 optn unten", "1:Addition2:Variable3:Minimum/Maximum"], ["menu 3 1 optn 4 optn 3", "x1234"],
    ["S-menu 3 2", "1:Fix2:Sci3:NormSci:0~9 wählen"], ["S-9 3", "Zurücksetzen OK?Alle initialis.[=]   :Ja[AC]  :Abbrechen"],
    ["S-menu 3 1 0 1234567 mal 2 gleich", "2469134,"], ["1234567 mal 2 gleich", "2469134"],
    ["menu 5 optn unten", "1:Ausschn.&Einf.2:Kopier.&Einfüg3:Alles löschen4:Neu berechnen"],
    ["menu 5 1 optn", "1:$2:Zell−Auswahl"], ["menu 5 optn 4", "1700 Bytes frei"], ["menu 7", "Berechn prüf"],
  ];
  for (const [folge, erwartet] of M) assert.ok(alles(tippe(folge)).endsWith(erwartet), `${folge}: ${alles(tippe(folge))}`);
  assert.equal(alles(tippe("menu 5 1 optn unten unten unten")), alles(tippe("menu 5 1 optn unten unten")), "beim Bearbeiten nur drei Seiten");
});
const DATEN = "1,5 gleich 2,7 gleich 4,2 gleich 6,1 gleich 8,8 gleich rechts oben oben oben oben oben 2,3 gleich 4,1 gleich 5,2 gleich 9,8 gleich 11,4 gleich";
test("Modi wie in Runde 7 und 10", () => {
  assert.match(alles(tippe("menu 2 vz 7 durch 2 gleich")), /-7÷2.*-3$/);
  assert.match(alles(tippe("menu 2 hoch optn 2 vz 5 zu gleich")), /\[Hex\]FFFFFF5A$/);
  assert.equal(alles(tippe(`menu 3 3 ${DATEN} optn 4`)), "y=a+bx+cx²a=-0,605382301b=1,859293486c=-0,052842323");
  assert.match(alles(tippe(`menu 3 2 ${DATEN} optn 3 unten`)), /^sx=2,883227358n=5ȳ=6,56/);
  assert.match(alles(tippe("menu 3 1 1 gleich 2 gleich 4 gleich 7 gleich 11 gleich optn 3 unten")), /n=5min\(x\)=1Q1=1,5Med=4Q3=9$/);
  const blatt = "menu 5 1 durch 3 gleich wurzel 2 zu gleich S-calc A-vz 1 plus A-vz 2 gleich S-calc optn unten 3 A-vz 1 S-x A-vz 3 zu gleich";
  assert.match(alles(tippe(`S-menu unten 3 2 2 ${blatt} oben`)), /1,165031264$/);
  assert.match(alles(tippe(`${blatt} oben`)), /=Mean\(A1:A3\)$/);
  assert.match(alles(tippe("menu 7 0,1 plus 0,2 S-calc 0,3 gleich")), /Wahr$/);
  assert.match(alles(tippe("menu 7 1 durch 3 S-calc 0,3333333333 gleich")), /Falsch$/);
  assert.match(alles(tippe("menu 6 5 gleich gleich gleich gleich unten unten unten")), /4$/);
});
test("Kreisbezug, Bereich zu groß und Konstanten", () => {
  assert.match(alles(tippe("menu 5 S-calc A-vz 1 gleich")), /^Zirkelbezug/);
  assert.match(alles(tippe("menu 6 x gleich 1 gleich 99 gleich 1 gleich gleich")), /^Bereichsfehler/);
  assert.match(alles(tippe("S-7 1 3 gleich")), /299792458$/);
  assert.equal(lies(tippe("1 durch 7 gleich sd sd"), 1), "0,1428571429");
});
test("Tabellenzellen schneiden ab wie auf IMG_26974", () => {
  const e = alles(tippe("menu 6 S-ln x gleich vz 1 gleich 1 gleich 1 gleich gleich"));
  assert.match(e, /0,3678(?!7)/); assert.match(e, /2,7182(?!8)/);
  assert.match(alles(tippe("menu 6 x mal 100 gleich 1 gleich 2 gleich 1 gleich gleich")), /100.*200/);
  assert.match(alles(tippe("menu 6 0,5020428603 mal x gleich 1 gleich 1 gleich 1 gleich gleich")), /0,502(?!0)/);
});
test("Berühren: Modus, Menü, Cursor, Zellen und Scrollen", () => {
  const tippe2 = (g: Geraet, name: string): Geraet => { const z = g.ziele().find((q) => q.name === name); assert.ok(z, `${name} fehlt`); assert.ok(g.tippeAuf(z.x + 3, z.y + 3)); return g; };
  const g = tippe2(tippe("menu"), "Statistik");
  assert.equal(alles(tippe2(g, "y=a+bx")), alles(tippe("menu 3 2")));
  tippe("4", tippe2(g, "y 1"));
  assert.match(alles(tippe2(g, "x 1")), /4/, "angefangene Eingabe wird übernommen");
  g.druecke("optn"); g.scrolle(0, 1);
  assert.equal(alles(tippe2(g, "Statistik−Rechn")), alles(tippe("menu 3 2 optn unten 1")));
  // 12+34: links neben die 3 tippen und eine 9 einfügen; nach dem Ergebnis geht es genauso.
  for (const f of ["12 plus 34", "12 plus 34 gleich"]) { const h = tippe(f); assert.ok(h.setzeCursor(34, 6)); assert.equal(lies(tippe("9 gleich", h), 0), "12+934"); }
  // Nenner eines Bruchs antippen.
  const b = tippe("1 bruch 2 rechts plus 3"), n = b.bild().befehle.find((x) => x.t === "z" && x.c === "2") as { x: number; y: number };
  b.setzeCursor(n.x + 10, n.y + 5);
  assert.equal(lies(tippe("5 gleich", b), 1), lies(tippe("1 bruch 25 rechts plus 3 gleich"), 1));
  const t = tippe("menu 5 7 gleich S-calc");
  tippe("mal 2 gleich", tippe2(t, "A1"));
  assert.match(alles(tippe("oben", t)), /=A1×2$/);
  t.scrolle(0, 100);
  assert.ok(t.ziele().some((z) => z.name === "A45"));
  const r = tippe("1 durch 97 gleich sd"), vorher = punkte(r);
  assert.ok(r.schritt().x > 0); r.scrolle(3, 0); assert.notDeepEqual(punkte(r), vorher);
});
test("zufälliges Tippen führt nie zum Absturz und immer zu bekannten Zeichen", () => {
  const T = "shift alpha oben unten links rechts menu on optn calc summe x bruch wurzel quadrat hoch logb ln vz grad invers sin cos tan sto eng auf zu sd mplus 0 1 2 3 4 5 6 7 8 9 del ac mal durch plus minus komma exp ans gleich".split(" ") as Taste[];
  let s = 42;
  const z = (n: number): number => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 65536) % n; };
  for (let l = 0; l < 800; l++) {
    const g = new Geraet(), weg: Taste[] = [];
    if (l % 8) tippe(`menu ${l % 8}`, g);
    for (let i = 0; i < 40; i++) {
      const t = T[z(T.length)];
      weg.push(t);
      try {
        g.druecke(t);
        for (const b of g.bild().befehle) if (b.t === "z" && b.c !== "×₁₀" && !{ gross: GROSS, klein: KLEIN, exponent: EXPONENT, tief: TIEF, schmal: SCHMAL }[b.s][b.c]) throw new Error(`Zeichen fehlt: ${b.c}`);
        punkte(g);
      } catch (e) { throw new Error(`${weg.join(" ")}: ${(e as Error).message}`); }
    }
  }
});
test("angefangene Arbeit geht nach einem Neustart genau dort weiter", () => {
  const neu = (g: Geraet): Geraet => new Geraet(g.sichere());
  for (const f of [
    "1 bruch 2 rechts plus wurzel 3", "1 plus 1 gleich 2 plus 2 gleich", "1 plus 1 gleich 2 plus 2 gleich oben", "1 durch 97 gleich sd", "menu 2 hoch 2 5 5 gleich",
    "menu 3 1 1 gleich 2 gleich 4 gleich", "menu 3 1 1 gleich 2 gleich ac 5 plus 3", `menu 3 3 ${DATEN} optn 4`.replace(" optn 4", ""),
    "menu 5 1 gleich 2 gleich S-calc A-vz 1 plus A-vz 2 gleich", "menu 5 1 gleich 2 5", "menu 6 x quadrat gleich", "menu 6 x quadrat plus 1", "S-menu 1 3 1 plus 2",
  ]) { const g = tippe(f), h = neu(g); assert.equal(alles(h), alles(g), f); assert.equal(h.sichere(), neu(h).sichere(), f); }
  assert.equal(alles(neu(tippe("menu 6 x quadrat gleich 1 gleich 3 gleich 1 gleich gleich"))), alles(tippe("menu 6 x quadrat gleich 1 gleich 3 gleich 1 gleich gleich")));
  assert.equal(lies(tippe("oben oben", neu(tippe("1 plus 1 gleich 2 plus 2 gleich ac")))), "1+1"); // Verlauf
  assert.equal(alles(neu(tippe("1 plus 2 optn"))), alles(tippe("1 plus 2"))); // Menüs schließen sich
  const aus = neu(tippe("menu 3 1 1 gleich 2 gleich S-ac"));
  assert.match(alles(aus), /1 Variable/); // nach OFF sind die Listen leer wie am Gerät
  assert.equal(new Geraet('{"modus":"statistik","arbeit":{"stat":5}}').modusname, "Statistik");
});
test("Ergebnis als Text zum Kopieren", () => {
  for (const [f, t] of [["wurzel 2 rechts durch 3 plus sin 60 zu gleich", "(3√3+2√2)/6"], ["2 hoch 100 gleich", "1,2676506×10^30"], ["1 durch 3 gleich", "1/3"], ["1 durch 3 gleich sd sd", "0,3333333333"], ["1 durch 3 gleich sd", "0,(3)"], ["vz 5 gleich", "-5"]])
    assert.equal(tippe(f).ergebnistext(), t, f);
  assert.equal(tippe("1 plus 2").ergebnistext(), undefined);
});
test("Gehe zu setzt den Cursor an die fehlerhafte Stelle", () => {
  const nach = (t: string): string => { const g = tippe(t + " gleich"); tippe("links", g); tippe("del", g); return lies(g); };
  assert.equal(nach("1 4 durch 0 mal 2"), "14÷×2");
  assert.equal(nach("5 plus mal 3 plus 1"), "5×3+1");
});
test("Werte einer Verteilung, Tabellenbereich und Abfrage bei CALC überstehen einen Neustart", () => {
  const neu = (g: Geraet): Geraet => new Geraet(g.sichere());
  let g = neu(tippe("menu 4 1 3 gleich 2 gleich 5"));
  assert.match(lies(g), /5/);
  tippe("gleich gleich", g);
  assert.match(lies(g), /^p=/);
  g = neu(tippe("menu 4 4 1 1 gleich 2 gleich gleich 5 gleich 0 komma 5 gleich", undefined));
  assert.equal((g.sicht() as { art: string }).art, "formular");
  g = neu(tippe("x plus 1 calc 7"));
  tippe("gleich", g);
  assert.equal(g.ergebnistext(), "8");
});
