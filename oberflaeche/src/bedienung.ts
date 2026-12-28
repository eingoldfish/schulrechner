/** Tasten auf dem Bildschirm: Druck, Dauerdruck bei Pfeilen und DEL, Vorlesehilfen. Für alle Oberflächen gleich. */
import type { Taste } from "./geraet.ts";
const WIEDERHOLT = ["links", "rechts", "oben", "unten", "del"];

/** Eine der Oberflächen: zeichnet das Gerät und räumt beim Wechsel hinter sich auf. */
export interface Oberflaeche { male(): void; weg(): void }

export function verbindeTasten(huelle: HTMLElement, druecke: (t: Taste) => void, ende: AbortSignal): void {
  let halten = 0;
  const los = (): void => { clearTimeout(halten); clearInterval(halten); huelle.querySelectorAll(".gedrueckt").forEach((e) => e.classList.remove("gedrueckt")); };
  huelle.addEventListener("pointerdown", (e) => {
    const k = (e.target as Element).closest<HTMLElement>("[data-t]");
    if (!k || e.button > 0) return;
    e.preventDefault();
    los();
    k.classList.add("gedrueckt");
    if (e.pointerType === "touch") navigator.vibrate?.(8);
    const t = k.dataset.t as Taste;
    druecke(t);
    if (WIEDERHOLT.includes(t)) halten = window.setTimeout(() => { halten = window.setInterval(() => druecke(t), 90); }, 420);
  }, { signal: ende });
  // Vorleseprogramme lösen nur „click“ aus, ohne Zeiger davor.
  huelle.addEventListener("click", (e) => {
    const k = (e.target as Element).closest<HTMLElement>("[data-t]");
    if (k && e.detail === 0) druecke(k.dataset.t as Taste);
  }, { signal: ende });
  for (const n of ["pointerup", "pointercancel", "blur"]) window.addEventListener(n, los, { signal: ende });
  huelle.addEventListener("contextmenu", (e) => e.preventDefault(), { signal: ende });
}
