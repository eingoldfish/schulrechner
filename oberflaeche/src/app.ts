/** Einstieg: hält das Gerät, die Einstellungen der App und die gerade gewählte Oberfläche zusammen. */
import type { Oberflaeche } from "./bedienung.ts";
import { Geraet, type Taste } from "./geraet.ts";
import { baueModern } from "./modern.ts";
import { type Foto, HOECHSTZAHL, alle, lege, lies as liesFoto, loesche } from "./fotos.ts";
import { MOTIVE, fototapete, motiv } from "./motive.ts";
import { baueOriginal } from "./original.ts";
import { tapeteSvg } from "./tapete.ts";
import { TASTATUR } from "./tasten.ts";

/** `motiv`: Name eines Motivs oder die Kennung eines eigenen Fotos. */
interface Wahl { ui: "original" | "modern" | "glas"; farbe: "system" | "hell" | "dunkel"; touch: boolean; motiv: string }
const STAND = "fx87dex", WAHL = "fx87dex-wahl";
const lies = (k: string): string | undefined => { try { return localStorage.getItem(k) ?? undefined; } catch { return undefined; } };
const merke = (k: string, w: string): void => { try { localStorage.setItem(k, w); } catch { /* Speicher gesperrt: läuft ohne Merken weiter. */ } };

const wahl: Wahl = { ui: "original", farbe: "system", touch: true, motiv: "sinus" };
const gemerkt = lies(WAHL);
try { Object.assign(wahl, JSON.parse(gemerkt ?? "{}")); } catch { /* beschädigt: Voreinstellung */ }

const g = new Geraet(lies(STAND));
const wurzel = document.documentElement, ziel = document.getElementById("app")!, fenster = document.querySelector<HTMLDialogElement>("#einstellungen")!, hinweise = document.querySelector<HTMLDialogElement>("#hinweise")!, start = document.querySelector<HTMLDialogElement>("#start")!;
const system = matchMedia("(prefers-color-scheme: light)");
let flaeche: Oberflaeche | undefined, warte = 0, ruhe = 0;

const sichere = (): void => merke(STAND, g.sichere());
/** Nach jeder Änderung: verzögert sichern und die Zeit bis „Automat Aus“ neu beginnen. */
const geaendert = (): void => {
  clearTimeout(warte);
  warte = window.setTimeout(sichere, 300);
  clearTimeout(ruhe);
  ruhe = window.setTimeout(() => { g.schalteAus(); flaeche?.male(); sichere(); }, g.ausNach * 60_000);
};
const druecke = (t: Taste): void => { g.druecke(t); flaeche?.male(); geaendert(); };

// --- Eigene Fotos --------------------------------------------------------------------------------------------
let fotos: Foto[] = [], bild: { id: string; img: HTMLImageElement } | undefined;
const adressen = new Map<string, string>();
const adresse = (f: Foto): string => adressen.get(f.id) ?? adressen.set(f.id, URL.createObjectURL(f.klein)).get(f.id)!;
/** Lädt das gewählte Foto fertig, bevor es gezeigt wird; das vorige gibt seinen Speicher frei. */
async function holeBild(): Promise<void> {
  const f = fotos.find((q) => q.id === wahl.motiv);
  if (bild?.id === f?.id) return;
  const alt = bild?.img.src, img = new Image();
  if (f) { img.src = URL.createObjectURL(f.bild); await img.decode(); }
  if (f?.id !== fotos.find((q) => q.id === wahl.motiv)?.id) { URL.revokeObjectURL(img.src); return; } // inzwischen anders gewählt
  bild = f && { id: f.id, img };
  zeige();
  if (alt) URL.revokeObjectURL(alt);
}
const melde = (t: string): void => { fenster.querySelector("#fotomeldung")!.textContent = t; };
async function nimmFoto(datei: File): Promise<void> {
  melde("Bild wird vorbereitet …");
  let f: Foto;
  try { f = await liesFoto(datei); } catch { melde("Dieses Bild lässt sich nicht öffnen. Versuch es mit einem Foto im Format JPG oder PNG."); return; }
  const bleibt = await lege(f);
  fotos.push(f);
  waehle({ motiv: f.id });
  melde(bleibt ? "" : "Das Bild lässt sich hier nicht dauerhaft speichern und bleibt nur, bis du die App schließt.");
}
async function entferne(id: string): Promise<void> {
  fotos = fotos.filter((f) => f.id !== id);
  await loesche(id);
  if (wahl.motiv === id) waehle({ motiv: MOTIVE[0].id }); else zeige();
  const u = adressen.get(id);
  if (u) { URL.revokeObjectURL(u); adressen.delete(id); }
  melde("");
}

// --- Anzeigen und Einstellen ---------------------------------------------------------------------------------
function zeige(): void {
  flaeche?.weg();
  const orig = wahl.ui === "original", hell = wahl.farbe === "system" ? system.matches : wahl.farbe === "hell";
  const tapete = wahl.ui !== "glas" ? undefined : bild && bild.id === wahl.motiv ? fototapete(bild.img, hell) : motiv(wahl.motiv, hell);
  wurzel.className = `ui-${wahl.ui}${hell ? " hell" : ""}`;
  document.querySelector('meta[name="theme-color"]')!.setAttribute("content", tapete?.farben[0] ?? (orig ? (hell ? "#dfe1e5" : "#1a1b1e") : hell ? "#E9ECEF" : "#111316"));
  flaeche = orig ? baueOriginal(ziel, g, hell, druecke) : baueModern(ziel, g, { hell, touch: wahl.touch, glas: tapete }, druecke, geaendert, oeffne);
  fuelle(hell);
}

let gezeigt = "";
/** Überträgt die Wahl in die Einstellungen; Motive werden in der gerade sichtbaren Helligkeit gezeigt. */
function fuelle(hell: boolean): void {
  const stand = `${hell} ${fotos.map((f) => f.id)}`;
  if (stand !== gezeigt) {
    gezeigt = stand;
    fenster.querySelector("#motive")!.innerHTML =
      MOTIVE.map((m) => `<div><label><input type="radio" name="motiv" value="${m.id}">${tapeteSvg(motiv(m.id, hell))}<span>${m.name}</span></label></div>`).join("") +
      fotos.map((f, i) => `<div><label><input type="radio" name="motiv" value="${f.id}"><img src="${adresse(f)}" alt=""><span>Bild ${i + 1}</span></label><button type="button" class="weg" data-weg="${f.id}" aria-label="Bild ${i + 1} entfernen"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg></button></div>`).join("");
    fenster.querySelector<HTMLElement>("#hochladen")!.hidden = fotos.length >= HOECHSTZAHL;
  }
  for (const e of document.querySelectorAll<HTMLInputElement>("dialog input[name]")) {
    const w = wahl[e.name as keyof Wahl];
    e.checked = e.type === "checkbox" ? !!w : e.value === w;
  }
}
function waehle(neu: Partial<Wahl>): void {
  Object.assign(wahl, neu);
  merke(WAHL, JSON.stringify(wahl));
  zeige();
  void holeBild();
}
function oeffne(): void { melde(""); fenster.showModal(); fenster.querySelector("section")!.scrollTop = 0; }

for (const d of [fenster, start]) d.addEventListener("change", (e) => {
  const q = e.target as HTMLInputElement;
  if (q.type === "file") { if (q.files?.[0]) void nimmFoto(q.files[0]); q.value = ""; return; }
  waehle({ [q.name]: q.type === "checkbox" ? q.checked : q.value });
});
for (const d of [fenster, hinweise]) d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
fenster.addEventListener("click", (e) => { const k = (e.target as Element).closest<HTMLElement>("[data-weg]"); if (k) void entferne(k.dataset.weg!); });
fenster.querySelector("#zuhinweisen")!.addEventListener("click", () => { hinweise.showModal(); hinweise.querySelector("section")!.scrollTop = 0; });
document.querySelector("#zahnrad")!.addEventListener("click", oeffne);
start.addEventListener("close", () => merke(WAHL, JSON.stringify(wahl)));
system.addEventListener("change", () => { if (wahl.farbe === "system") zeige(); });

window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey && e.key.length > 1 || fenster.open || start.open) return;
  // Enter und Leertaste gehören einem Knopf, der gerade den Fokus hat.
  if ((e.key === "Enter" || e.key === " ") && document.activeElement?.matches("#zahnrad:focus-visible,.regler:focus-visible")) return;
  if (e.key === "Shift") return; // Shift gehört am Computer zu Zeichen wie ( und *.
  const k = TASTATUR[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!k || (e.repeat && !e.key.startsWith("Arrow") && e.key !== "Backspace")) return;
  e.preventDefault();
  if (k[1]) g.druecke(k[1]);
  druecke(k[0]);
  const el = ziel.querySelector(`[data-t="${k[0]}"]`);
  el?.classList.add("gedrueckt");
  setTimeout(() => el?.classList.remove("gedrueckt"), 110);
});
window.addEventListener("pagehide", sichere);
zeige();
geaendert();
void alle().then((f) => { if (f.length) { fotos = f; zeige(); void holeBild(); } });
if (!gemerkt) start.showModal();
