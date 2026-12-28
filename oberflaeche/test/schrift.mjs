import { GROSS, KLEIN, EXPONENT } from "../src/schrift.ts";
for (const [n, s, b] of [["gross", GROSS, 9], ["klein", KLEIN, 5], ["exp", EXPONENT, 8]])
  for (const [k, g] of Object.entries(s)) g.z.forEach((z, i) => { if (z.length !== b) console.log(n, k, i, z.length); });
