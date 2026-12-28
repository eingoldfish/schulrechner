/** Alle Messwerte vom echten fx-87DE X, Runden 1 bis 9 (27.12.2026). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Rechner, type Setup, type Wert, binomialDichte, binomialKumuliert, dez, dezimal, einVariable,
  normalInvers, normalKumuliert, poissonDichte, poissonKumuliert, zeige,
} from "../src/index.ts";

const D: Partial<Setup> = { winkel: "D" }, R: Partial<Setup> = { winkel: "R" };
const NEST = "sin⁻¹(cos⁻¹(tan⁻¹(tan(cos(sin(9))))))";

const zeilen: [Partial<Setup>, string[], string][] = [
  [R, ["1×10^-12+1−1"], "1×10^-12"],
  [R, ["1×10^-13"], "1×10^-13"],
  [R, ["1×10^-14"], "1×10^-14"],
  [R, ["π−3,141592653"], "5,898×10^-10"],
  [R, [NEST], "0,4247779608"],
  [R, [NEST, "Ans−9"], "-8,575222039"],
  [R, ["11^6÷13"], "156158413/3600π"],
  [R, ["0,333333333333"], "0,3333333333"],
  [R, ["0,3333333333333"], "1/3"],
  [R, ["6÷2(1+2)"], "1"],
  [R, ["√2+√3"], "√3+√2"],
  [R, ["√2+√3+√5"], "5,382332347"],
  [R, ["sin(15)"], "0,6502878402"],
  [R, ["1,0000001^10000000"], "2,718281693"],
  [R, ["1,0000000005×1"], "1,000000001"],
  [D, ["sin(15)"], "(√6-√2)/4"],
  [D, [NEST], "9,000000007"],
  [D, ["1×10^-13+1−1"], "0"],
  [D, ["1×10^-14+1−1"], "0"],
  [D, ["11^6÷13", "Ans−136273,923"], "7,6923×10^-5"],
  [D, ["sin(50)−0,7660444431"], "1,8979×10^-11"],
  [D, ["tan(50)−1,191753592"], "5,9421×10^-10"],
  [D, ["ln(2)−0,6931471805"], "5,9946×10^-11"],
  [D, ["e^2−7,389056098"], "9,3065×10^-10"],
  [D, ["3^0,7−2,157669279"], "9,7459×10^-10"],
  [D, ["1,05^20−653297705"], "-653297702,3"],
  [D, ["1234÷56789"], "1234/56789"],
  [D, ["12345÷67891"], "0,1818355894"],
  [D, ["99×√2"], "99√2"],
  [D, ["100×√2"], "141,4213562"],
  [D, ["√997"], "√997"],
  [D, ["√1001"], "31,63858404"],
  [D, ["1÷(√2+√3)"], "√3-√2"],
  [D, ["cos(36)"], "0,8090169944"],
  [D, ["π÷7"], "1/7π"],
  [D, ["π÷101"], "0,03110487776"],
  [D, ["1,05^20−2,653297705"], "1,4442×10^-10"],
  [D, ["√2÷99"], "√2/99"],
  [D, ["√2÷101"], "0,01400211448"],
  [D, ["100×√2×√3"], "244,9489743"],
  [D, ["π÷9"], "1/9π"],
  [D, ["π÷11"], "0,2855993321"],
  [D, ["100×√2+√3"], "143,153407"],
  // Runde 9: vorab vorhergesagt, alle 12 getroffen.
  [D, ["2^0,5"], "1,414213562"],
  [D, ["√3−1"], "-1+√3"],
  [D, ["1÷(1−√2)"], "-1-√2"],
  [D, ["√2÷2+√3÷3"], "(2√3+3√2)/6"],
  [D, ["1÷10000000"], "1/10000000"],
  [D, ["1000000÷7"], "1000000/7"],
  [D, ["1÷2π"], "0,1591549431"],
  [D, ["tan(15)"], "2-√3"],
  [D, ["0,2×3^4−e^(-0,5)"], "15,59346934"],
  [D, ["√(5^2+7^2)"], "√74"],
  [D, ["sin⁻¹(3÷5)"], "36,86989765"],
  [R, ["sin⁻¹(1)"], "1/2π"],
];
for (const [s, eingaben, soll] of zeilen)
  test(`${s.winkel}: ${eingaben.join(" | ")}`, () => {
    const r = new Rechner(s);
    let e: Wert | undefined;
    for (const z of eingaben) e = r.rechne(z).ergebnis;
    assert.equal(zeige(e!, r.setup).text, soll);
  });

test("Das Gerät ergänzt Klammern: 6÷2(1+2)", () => {
  assert.equal(new Rechner().rechne("6÷2(1+2)").eingabe, "6÷(2(1+2))");
  assert.equal(new Rechner().rechne("1÷2π").eingabe, "1÷(2π)");
});

const vert: [string, () => Wert, string][] = [
  ...([
    [40, 100, "0.4", "0,08121914421"], [50, 100, "0.5", "0,0795892376"], [40, 100, "0.5", "0,01084386661"],
    [1, 100, "0.4", "4,355457489×10^-21"], [99, 100, "0.4", "2,410407066×10^-38"],
    [20, 50, "0.4", "0,1145585551"], [80, 200, "0.4", "0,05750643164"], [20, 80, "0.25", "0,1025425776"],
  ] as const).map(([k, n, p, s]): [string, () => Wert, string] => [`Binomial-Dichte ${k};${n};${p}`, () => binomialDichte(k, n, dez(p)), s]),
  ...([
    [40, 100, "0.4", "0,5432944958"], [39, 100, "0.4", "0,4620753402"], [20, 100, "0.4", "1,641187785×10^-5"],
    [60, 100, "0.4", "0,9999819585"], [6, 20, "0.3", "0,6080098118"], [17, 50, "0.35", "0,5059719956"],
    [52, 150, "0.35", "0,5034258381"], [120, 200, "0.6", "0,5268442886"],
  ] as const).map(([k, n, p, s]): [string, () => Wert, string] => [`Kumul. Binomial ${k};${n};${p}`, () => binomialKumuliert(k, n, dez(p)), s]),
  ...([
    [20, "20", "0,08883531739"], [30, "30", "0,07263452647"], [40, "40", "0,06294703942"],
    [50, "50", "0,05632500633"], [100, "100", "0,0398609967"], [70, "60", "0,02160297553"],
  ] as const).map(([k, m, s]): [string, () => Wert, string] => [`Poisson-Dichte ${k};${m}`, () => poissonDichte(k, dez(m)), s]),
  ["Kumul. Poisson 55;50", () => poissonKumuliert(55, dez("50")), "0,7844704709"],
  ["Kumul. Poisson 20;30", () => poissonKumuliert(20, dez("30")), "0,03528461951"],
  ["Kumul. Normal 0..1", () => normalKumuliert(dez("0"), dez("1"), dez("1"), dez("0")), "0,3413447461"],
  ["Kumul. Normal 90..110", () => normalKumuliert(dez("90"), dez("110"), dez("8"), dez("100")), "0,7887004527"],
  ["Inverse Normal 0,5", () => normalInvers(dez("0.5"), dez("1"), dez("0")), "0"],
  ["Inverse Normal 0,5, μ=100", () => normalInvers(dez("0.5"), dez("1"), dez("100")), "100"],
];
for (const [name, f, soll] of vert) test(name, () => assert.equal(dezimal(f().w), soll));

test("Statistik 1; 2; 4; 7; 11", () => {
  const s = einVariable(["1", "2", "4", "7", "11"].map(dez));
  assert.deepEqual([s.s!, s.n, s.min, s.q1, s.median, s.q3].map((x) => dezimal(x.w)), ["4,062019202", "5", "1", "1,5", "4", "9"]);
});

/** Bekannte Abweichungen. Schlägt einer dieser Tests fehl, hat sich das Verhalten geändert. */
const bekannt: [string, () => string, string, string][] = [
  ["cos(33), versteckte Stellen", () => { const r = new Rechner(); return zeige(r.rechne("cos(33)−0,8386705679").ergebnis).text; }, "4,5424×10^-11", "4,5423×10^-11"],
  ["verschachtelte Winkel, versteckte Stellen", () => { const r = new Rechner(); r.rechne(NEST); return zeige(r.rechne("Ans−9").ergebnis).text; }, "7,33338×10^-9", "7,33337×10^-9"],
  ...([
    ["0.975", "1,959964028", "1,959963985"], ["0.9", "1,281551638", "1,281551566"], ["0.3", "-0,5244004382", "-0,5244005127"],
    ["0.99", "2,326347931", "2,326347874"], ["0.1", "-1,281551638", "-1,281551566"],
  ] as const).map(([p, g, k]): [string, () => string, string, string] => [`Inverse Normal ${p}`, () => dezimal(normalInvers(dez(p), dez("1"), dez("0")).w), g, k]),
  ["Inverse Normal 0.975, σ=10", () => dezimal(normalInvers(dez("0.975"), dez("10"), dez("0")).w), "19,59964028", "19,59963985"],
];
for (const [name, f, geraet, kern] of bekannt)
  test(`BEKANNTE ABWEICHUNG ${name}: Gerät ${geraet}`, () => assert.equal(f(), kern));
