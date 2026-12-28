/** Tasten auf dem Bildschirm: Druck, Dauerdruck bei Pfeilen und DEL, Tastgefühl, Vorlesehilfen. Für alle Oberflächen gleich. */
import type { Taste } from "./geraet.ts";
const WIEDERHOLT = ["links", "rechts", "oben", "unten", "del"];
/** So lange bleibt eine Taste mindestens gedrückt zu sehen, sonst verschluckt ein kurzer Tipp das Bild dazu. */
const SICHTBAR = 90;

/** Eine der Oberflächen: zeichnet das Gerät und räumt beim Wechsel hinter sich auf. */
export interface Oberflaeche { male(): void; weg(): void }

declare global { interface Window { /** Setzt die Android-Hülle: das Tastgefühl des Handys statt eines festen Vibrierens. */ tippgefuehl?: (lang?: boolean) => void } }
export const gefuehl = { an: true };
/** Kurzer Stoß beim Tippen; `lang` für ausgelöste Dauerdrücke. */
export function fuehle(lang = false): void {
  if (!gefuehl.an) return;
  if (window.tippgefuehl) window.tippgefuehl(lang); else navigator.vibrate?.(lang ? 18 : 8);
}

export function drueckeSichtbar(k: Element): () => void {
  // Dieselbe Taste noch einmal, während sie noch unten ist: kurz loslassen, damit man beide Drücke sieht.
  if (k.classList.contains("gedrueckt")) { k.classList.remove("gedrueckt"); k.getBoundingClientRect(); }
  const seit = performance.now(), nr = String(seit);
  k.classList.add("gedrueckt");
  k.setAttribute("data-druck", nr);
  return () => { setTimeout(() => { if (k.getAttribute("data-druck") === nr) k.classList.remove("gedrueckt"); }, Math.max(0, SICHTBAR - (performance.now() - seit))); };
}

export function verbindeTasten(huelle: HTMLElement, druecke: (t: Taste) => void, ende: AbortSignal): void {
  let halten = 0;
  const finger = new Map<number, () => void>();
  const ruhe = (): void => { clearTimeout(halten); clearInterval(halten); };
  huelle.addEventListener("pointerdown", (e) => {
    const k = (e.target as Element).closest<HTMLElement>("[data-t]");
    if (!k || e.button > 0) return;
    e.preventDefault();
    ruhe();
    finger.get(e.pointerId)?.();
    finger.set(e.pointerId, drueckeSichtbar(k));
    if (e.pointerType === "touch") fuehle();
    const t = k.dataset.t as Taste;
    druecke(t);
    if (WIEDERHOLT.includes(t)) halten = window.setTimeout(() => { halten = window.setInterval(() => druecke(t), 90); }, 420);
  }, { signal: ende });
  // Vorleseprogramme lösen nur „click“ aus, ohne Zeiger davor.
  huelle.addEventListener("click", (e) => {
    const k = (e.target as Element).closest<HTMLElement>("[data-t]");
    if (k && e.detail === 0) druecke(k.dataset.t as Taste);
  }, { signal: ende });
  for (const n of ["pointerup", "pointercancel"] as const) window.addEventListener(n, (e) => { ruhe(); finger.get(e.pointerId)?.(); finger.delete(e.pointerId); }, { signal: ende });
  window.addEventListener("blur", () => { ruhe(); finger.forEach((los) => los()); finger.clear(); }, { signal: ende });
  ende.addEventListener("abort", ruhe);
  huelle.addEventListener("contextmenu", (e) => e.preventDefault(), { signal: ende });
}

/** Langer Druck auf das Display kopiert das Ergebnis. Wer den Finger bewegt, will wischen oder den Cursor ziehen. */
export function verbindeDauerdruck(e: HTMLElement, tun: () => boolean, ende: AbortSignal): void {
  let uhr = 0, x = 0, y = 0;
  const los = (): void => clearTimeout(uhr);
  e.addEventListener("pointerdown", (p) => {
    if (p.button > 0) return;
    los();
    x = p.clientX; y = p.clientY;
    uhr = window.setTimeout(() => { if (tun()) { fuehle(true); e.dispatchEvent(new PointerEvent("pointercancel", { pointerId: p.pointerId })); } }, 480);
  }, { signal: ende });
  e.addEventListener("pointermove", (p) => { if (Math.hypot(p.clientX - x, p.clientY - y) > 8) los(); }, { signal: ende });
  for (const n of ["pointerup", "pointercancel", "pointerleave"]) e.addEventListener(n, los, { signal: ende });
  e.addEventListener("contextmenu", (p) => p.preventDefault(), { signal: ende });
  ende.addEventListener("abort", los);
}
