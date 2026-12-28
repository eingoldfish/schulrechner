/** Malt Displaybilder zum Ansehen: node test/bilder.ts ziel.png folgen.json */
import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { tippe, punkte } from "./tippen.ts";
const F: Record<string, string> = JSON.parse(readFileSync(process.argv[3], "utf8"));
const ks = Object.keys(F), K = 4, W = 192 * K, H = 63 * K, sp = 3, zl = Math.ceil(ks.length / sp);
const B = sp * (W + 12), HH = zl * (H + 12), px = Buffer.alloc((B + 1) * HH, 90);
ks.forEach((k, n) => {
  const p = punkte(tippe(F[k])), ox = (n % sp) * (W + 12), oy = Math.floor(n / sp) * (H + 12);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px[(oy + y) * (B + 1) + 1 + ox + x] = p[Math.floor(y / K) * 192 + Math.floor(x / K)] ? (x % K && y % K ? 20 : 60) : 205;
});
for (let y = 0; y < HH; y++) px[y * (B + 1)] = 0;
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const chunk = (t: string, d: Buffer): Buffer => { const a = Buffer.concat([Buffer.from(t), d]); let c = 0xffffffff; for (const x of a) c = crcT[(c ^ x) & 255] ^ (c >>> 8); const l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(d.length); e.writeUInt32BE((c ^ 0xffffffff) >>> 0); return Buffer.concat([l, a, e]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(B, 0); ih.writeUInt32BE(HH, 4); ih[8] = 8; ih[9] = 0;
writeFileSync(process.argv[2], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(px)), chunk("IEND", Buffer.alloc(0))]));
