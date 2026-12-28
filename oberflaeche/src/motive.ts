/** Hintergründe für Glas aus dem Design (glas-hintergruende.json): vier Pfade im Feld 390 × 844, dazu Farben (Grund, Form 1 bis 4). */
import type { Tapete } from "./tapete.ts";
interface Motiv { id: string; name: string; pfade: string[]; dunkel: string[]; hell: string[] }
const SINUS = [
  "M0 844L0 268 10 274 20 279 30 284 40 288 50 292 60 294 70 295 80 296 90 296 100 294 110 292 120 288 130 284 140 279 150 274 160 268 170 262 180 255 190 248 200 242 210 235 220 229 230 223 240 218 250 214 260 210 270 207 280 205 290 204 300 204 310 205 320 207 330 210 340 214 350 218 360 223 370 229 380 235 390 242L390 844z",
  "M0 844L0 447 10 440 20 432 30 424 40 414 50 404 60 394 70 384 80 375 90 366 100 358 110 352 120 347 130 344 140 342 150 342 160 344 170 348 180 353 190 360 200 368 210 376 220 386 230 396 240 406 250 416 260 425 270 434 280 442 290 448 300 453 310 456 320 458 330 458 340 456 350 452 360 447 370 440 380 432 390 424L390 844z",
  "M0 844L0 512 10 511 20 510 30 511 40 512 50 515 60 519 70 524 80 529 90 536 100 543 110 550 120 558 130 565 140 573 150 580 160 587 170 593 180 598 190 603 200 606 210 609 220 610 230 610 240 609 250 606 260 603 270 599 280 593 290 587 300 581 310 574 320 566 330 558 340 551 350 543 360 536 370 530 380 524 390 519L390 844z",
  "M0 844L0 742 10 748 20 752 30 754 40 754 50 752 60 749 70 744 80 737 90 730 100 721 110 711 120 701 130 691 140 682 150 673 160 665 170 658 180 652 190 648 200 646 210 646 220 648 230 651 240 656 250 663 260 670 270 679 280 689 290 699 300 709 310 718 320 727 330 735 340 742 350 748 360 752 370 754 380 754 390 752L390 844z",
];
const PARABELN = [
  "M0 844L0 512 10 488 20 464 30 442 40 420 50 400 60 380 70 362 80 344 90 328 100 312 110 298 120 284 130 272 140 260 150 250 160 240 170 232 180 224 190 218 200 212 210 208 220 204 230 202 240 200 250 200 260 200 270 202 280 204 290 208 300 212 310 218 320 224 330 232 340 240 350 250 360 260 370 272 380 284 390 298L390 844z",
  "M0 844L0 378 10 368 20 359 30 351 40 345 50 339 60 335 70 332 80 331 90 330 100 331 110 332 120 335 130 339 140 345 150 351 160 359 170 368 180 378 190 389 200 401 210 415 220 429 230 445 240 462 250 481 260 500 270 521 280 542 290 565 300 589 310 615 320 641 330 669 340 698 350 728 360 759 370 791 380 825 390 844L390 844z",
  "M0 844L0 844 10 844 20 844 30 844 40 844 50 844 60 823 70 798 80 775 90 752 100 731 110 710 120 691 130 672 140 655 150 638 160 623 170 609 180 596 190 584 200 573 210 563 220 554 230 546 240 539 250 533 260 528 270 525 280 522 290 521 300 520 310 521 320 522 330 525 340 528 350 533 360 539 370 546 380 554 390 563L390 844z",
  "M0 844L0 755 10 745 20 735 30 727 40 718 50 711 60 705 70 699 80 694 90 690 100 686 110 683 120 682 130 680 140 680 150 680 160 682 170 683 180 686 190 690 200 694 210 699 220 705 230 711 240 718 250 727 260 735 270 745 280 755 290 767 300 778 310 791 320 805 330 819 340 834 350 844 360 844 370 844 380 844 390 844L390 844z",
];
const KREISE = [
  "M140 330a190 190 0 1 1 380 0a190 190 0 1 1 -380 0z",
  "M-110 470a170 170 0 1 1 340 0a170 170 0 1 1 -340 0z",
  "M120 640a180 180 0 1 1 360 0a180 180 0 1 1 -360 0z",
  "M-110 800a190 190 0 1 1 380 0a190 190 0 1 1 -380 0z",
];
const GLOCKE = [
  "M0 844L0 376 10 365 20 352 30 337 40 321 50 305 60 288 70 273 80 259 90 247 100 238 110 232 120 230 130 232 140 238 150 247 160 259 170 273 180 288 190 305 200 321 210 337 220 352 230 365 240 376 250 386 260 394 270 401 280 406 290 410 300 413 310 415 320 417 330 418 340 419 350 419 360 419 370 420 380 420 390 420L390 844z",
  "M0 844L0 560 10 560 20 560 30 560 40 560 50 560 60 560 70 560 80 560 90 559 100 559 110 558 120 556 130 554 140 551 150 547 160 541 170 533 180 523 190 510 200 495 210 478 220 459 230 439 240 419 250 400 260 384 270 371 280 363 290 360 300 363 310 371 320 384 330 400 340 419 350 439 360 459 370 478 380 495 390 510L390 844z",
  "M0 844L0 655 10 642 20 627 30 611 40 594 50 576 60 559 70 543 80 529 90 519 100 512 110 510 120 512 130 519 140 529 150 543 160 559 170 576 180 594 190 611 200 627 210 642 220 655 230 665 240 674 250 681 260 687 270 691 280 694 290 696 300 697 310 698 320 699 330 699 340 700 350 700 360 700 370 700 380 700 390 700L390 844z",
  "M0 844L0 800 10 800 20 799 30 799 40 799 50 798 60 797 70 796 80 794 90 792 100 789 110 785 120 780 130 774 140 767 150 758 160 749 170 738 180 727 190 715 200 703 210 691 220 680 230 670 240 662 250 655 260 651 270 650 280 651 290 655 300 662 310 670 320 680 330 691 340 703 350 715 360 727 370 738 380 749 390 758L390 844z",
];
export const MOTIVE: Motiv[] = [
  { id: "sinus", name: "Sinus", pfade: SINUS, dunkel: ["#0A1420", "#11314A", "#0E5460", "#5E3050", "#6E3419"], hell: ["#EDF3F7", "#C3DFEE", "#A3D8D2", "#E6C9E2", "#FBCB9C"] },
  { id: "abend", name: "Abend", pfade: SINUS, dunkel: ["#150D1D", "#3A1B40", "#64233D", "#7A3326", "#654512"], hell: ["#FBF1EE", "#F8D3CC", "#F3BFCA", "#DCC4EC", "#BFCDF2"] },
  { id: "parabeln", name: "Parabeln", pfade: PARABELN, dunkel: ["#0A1511", "#143629", "#235241", "#3A5324", "#544E1B"], hell: ["#F0F5F0", "#CDE7D6", "#B2DCC4", "#D8E4AA", "#F3E3A0"] },
  { id: "kreise", name: "Kreise", pfade: KREISE, dunkel: ["#0C1024", "#232C68", "#412F7C", "#125A6C", "#6B2C5B"], hell: ["#F0F2FB", "#CAD3F8", "#DCCAF6", "#B6E2EC", "#F6CBE1"] },
  { id: "glocke", name: "Glocken", pfade: GLOCKE, dunkel: ["#0F1215", "#1F252B", "#2B333B", "#37414A", "#434D57"], hell: ["#F1F3F5", "#E0E5E9", "#D2D9DF", "#C3CCD4", "#B5C0CA"] },
];
/** Ein Motiv als Tapete, die erste Farbe ist der Grund. */
export function motiv(id: string, hell: boolean): Tapete {
  const m = MOTIVE.find((q) => q.id === id) ?? MOTIVE[0];
  return { farben: hell ? m.hell : m.dunkel, pfade: m.pfade };
}
/** So dicht muss der Schleier sein, damit Schrift auch über den hellsten (oder im hellen Aussehen dunkelsten) Stellen des Fotos lesbar bleibt. */
function deckung(bild: HTMLImageElement, hell: boolean): number {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!, n = 16;
  c.canvas.width = c.canvas.height = n;
  c.drawImage(bild, 0, 0, n, n);
  const d = c.getImageData(0, 0, n, n).data, linear = (w: number): number => ((w /= 255) <= 0.04045 ? w / 12.92 : ((w + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = hell ? [255, 255, 255] : [10, 16, 24], taste = hell ? 0 : 0.17; // im Dunkeln hellt die Zifferntaste den Grund noch auf
  const leucht = (i: number, a: number): number => [r, g, b].reduce((s, f, k) => s + [0.2126, 0.7152, 0.0722][k] * linear((d[i + k] * (1 - a) + f * a) * (1 - taste) + 255 * taste), 0);
  for (let a = hell ? 0.62 : 0.58; a < 0.84; a += 0.02) {
    const l = Array.from({ length: n * n }, (_, i) => leucht(4 * i, a)).sort((p, q) => p - q);
    // Weiße Schrift braucht höchstens 0,18 Leuchtdichte für 4,5 : 1, die graue im Hellen mindestens 0,42.
    if (hell ? l[Math.floor(n * n * 0.08)] >= 0.42 : l[Math.floor(n * n * 0.92)] <= 0.18) return Math.round(a * 100) / 100;
  }
  return 0.84;
}
/** Ein eigenes Foto als Tapete. Der Grund, auch für die Statusleiste des Handys, ist die mittlere Farbe am oberen Rand. */
export function fototapete(bild: HTMLImageElement, hell: boolean): Tapete {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!, schleier = `rgba(${hell ? "255,255,255" : "10,16,24"},${deckung(bild, hell)})`;
  c.canvas.width = c.canvas.height = 8;
  c.drawImage(bild, 0, 0, bild.naturalWidth, bild.naturalHeight / 12, 0, 0, 8, 8);
  c.fillStyle = schleier;
  c.fillRect(0, 0, 8, 8);
  const d = c.getImageData(0, 0, 8, 8).data, mittel = [0, 1, 2].map((k) => Math.round(d.reduce((s, w, i) => (i % 4 === k ? s + w : s), 0) / 64));
  return { farben: [`#${mittel.map((w) => w.toString(16).padStart(2, "0")).join("")}`], pfade: [], foto: { bild, schleier } };
}
