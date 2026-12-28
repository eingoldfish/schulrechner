/** Einstieg: hält das Gerät, die Einstellungen der App und die gerade gewählte Oberfläche zusammen. */
import { type Oberflaeche, drueckeSichtbar, gefuehl } from "./bedienung.ts";
import { type Einfuegung, tastenAus } from "./einfuegen.ts";
import { Geraet, type Taste } from "./geraet.ts";
import { baueModern } from "./modern.ts";
import { type Foto, HOECHSTZAHL, alle, lege, lies as liesFoto, loesche } from "./fotos.ts";
import { MOTIVE, fototapete, motiv } from "./motive.ts";
import { baueOriginal } from "./original.ts";
import { tapeteSvg } from "./tapete.ts";
import { TASTATUR } from "./tasten.ts";
import { type Ui, vorschau } from "./vorschau.ts";

/** `motiv`: Name eines Motivs oder die Kennung eines eigenen Fotos. */
interface Wahl { ui: Ui; farbe: "system" | "hell" | "dunkel"; touch: boolean; motiv: string; haptik: boolean }
const STAND = "fx87dex", WAHL = "fx87dex-wahl";
const lies = (k: string): string | undefined => { try { return localStorage.getItem(k) ?? undefined; } catch { return undefined; } };
const merke = (k: string, w: string): void => { try { localStorage.setItem(k, w); } catch { /* Speicher gesperrt: läuft ohne Merken weiter. */ } };

const wahl: Wahl = { ui: "original", farbe: "system", touch: true, motiv: "sinus", haptik: true };
const gemerkt = lies(WAHL);
try { Object.assign(wahl, JSON.parse(gemerkt ?? "{}")); } catch { /* beschädigt: Voreinstellung */ }

const g = new Geraet(lies(STAND));
const wurzel = document.documentElement, ziel = document.getElementById("app")!, fenster = document.querySelector<HTMLDialogElement>("#einstellungen")!, hinweise = document.querySelector<HTMLDialogElement>("#hinweise")!, tipps = document.querySelector<HTMLDialogElement>("#tipps")!, start = document.querySelector<HTMLDialogElement>("#start")!;
/** Schmale oder niedrige Fenster: Einstellungen liegen als Blatt am unteren Rand (gleiche Grenze wie in seite.html). */
const BLATT = "(max-width:599px),(max-height:559px)";
const system = matchMedia("(prefers-color-scheme: light)");
let flaeche: Oberflaeche | undefined, warte = 0, ruhe = 0;

const sichere = (): void => merke(STAND, g.sichere());
/** Nach jeder Änderung: verzögert sichern und die Zeit bis „Automat Aus“ neu beginnen. */
const geaendert = (): void => {
  clearTimeout(warte);
  warte = window.setTimeout(sichere, 300);
  stelleUhr();
};
/** „Automat Aus“ zählt nur, solange die App zu sehen ist: Wer kurz in ein Buch oder eine andere App schaut, verliert nichts. */
const stelleUhr = (): void => {
  clearTimeout(ruhe);
  if (!document.hidden) ruhe = window.setTimeout(() => { g.schalteAus(); flaeche?.male(); sichere(); }, g.ausNach * 60_000);
};
document.addEventListener("visibilitychange", () => { stelleUhr(); if (document.hidden) sichere(); });
const ansage = document.getElementById("ansage")!;
const druecke = (t: Taste): void => {
  g.druecke(t);
  flaeche?.male();
  geaendert();
  // Vorleseprogramme erfahren ein neues Ergebnis; Zwischenschritte der Eingabe sagen sie selbst an.
  const text = g.ergebnistext() ?? "";
  if (ansage.textContent !== text) ansage.textContent = text;
};

// --- Kurze Meldung und Zwischenablage ------------------------------------------------------------------------
const meldung = document.getElementById("meldung")!;
let meldezeit = 0;
/** Ein offenes Fenster sperrt alles außerhalb. Damit der Knopf der Meldung geht, hängt sie immer im obersten Fenster. */
function haenge(): void { ([...document.querySelectorAll("dialog[open]")].pop() ?? document.body).append(meldung); meldung.showPopover(); }
/** Meldung am oberen Rand, wo keine Tasten liegen, auch über offenen Fenstern; auf Wunsch mit einem Knopf, der etwas zurücknimmt. */
function zeigeMeldung(text: string, knopf?: { name: string; tun: () => void }): void {
  clearTimeout(meldezeit);
  if (meldung.matches(":popover-open")) meldung.hidePopover();
  meldung.replaceChildren(text);
  if (knopf) {
    const k = document.createElement("button");
    k.type = "button"; k.textContent = knopf.name;
    k.addEventListener("click", () => { meldung.hidePopover(); knopf.tun(); });
    meldung.append(k);
  }
  haenge();
  meldezeit = window.setTimeout(() => meldung.hidePopover(), knopf ? 6000 : 1800);
}
const kopiere = (): boolean => {
  const t = g.ergebnistext();
  if (!t) {
    if (g.sicht().art !== "rechnung") return false;
    zeigeMeldung("Noch kein Ergebnis zum Kopieren");
    return true;
  }
  const gut = (): void => zeigeMeldung(`${t.length > 24 ? "Ergebnis" : t} kopiert`), schlecht = (): void => zeigeMeldung("Kopieren ist hier nicht erlaubt");
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(gut, schlecht); else schlecht();
  return true;
};
/** Eingefügter Text wird getippt, soweit es die Zeichen auf den Tasten gibt. */
function fuegeEin(t: string): void {
  const art = g.nimmtText;
  if (!art) { zeigeMeldung("Hier lässt sich nichts einfügen"); return; }
  const e: Einfuegung | undefined = tastenAus(t, art);
  if (!e) { zeigeMeldung(t.trim() ? "Das ist keine Rechnung, die sich einfügen lässt" : "Die Zwischenablage enthält keinen Text"); return; }
  for (const [taste, zweit] of e.tasten) { g.belege(zweit); g.druecke(taste); }
  if (e.hinweis) zeigeMeldung(e.hinweis);
  flaeche?.male();
  geaendert();
}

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
  if (f) blende();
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
  const stelle = fotos.findIndex((f) => f.id === id), weg = fotos[stelle], gewaehlt = wahl.motiv === id;
  if (!weg) return;
  fotos = fotos.filter((f) => f.id !== id);
  await loesche(id);
  if (wahl.motiv === id) waehle({ motiv: MOTIVE[0].id }); else zeige();
  const u = adressen.get(id);
  if (u) { URL.revokeObjectURL(u); adressen.delete(id); }
  melde("");
  zeigeMeldung("Bild entfernt", { name: "Rückgängig", tun: () => {
    fotos.splice(stelle, 0, weg);
    void lege(weg);
    if (gewaehlt) waehle({ motiv: id }); else zeige();
  } });
}

// --- Anzeigen und Einstellen ---------------------------------------------------------------------------------
/** Wechsel von Aussehen oder Helligkeit: weich überblenden, Tippen bleibt dabei möglich. */
function blende(): void {
  if (!document.startViewTransition || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) { zeige(); return; }
  const w = document.startViewTransition(zeige);
  for (const p of [w.ready, w.finished]) p.catch(() => { /* von einem neueren Wechsel abgelöst */ });
}
function zeige(): void {
  flaeche?.weg();
  const orig = wahl.ui === "original", hell = wahl.farbe === "system" ? system.matches : wahl.farbe === "hell";
  const tapete = wahl.ui !== "glas" ? undefined : bild && bild.id === wahl.motiv ? fototapete(bild.img, hell) : motiv(wahl.motiv, hell);
  wurzel.className = `ui-${wahl.ui}${hell ? " hell" : ""}`;
  document.querySelector('meta[name="theme-color"]')!.setAttribute("content", tapete?.farben[0] ?? (orig ? (hell ? "#dfe1e5" : "#1a1b1e") : hell ? "#E9ECEF" : "#111316"));
  flaeche = orig ? baueOriginal(ziel, g, hell, druecke, kopiere) : baueModern(ziel, g, { hell, touch: wahl.touch, glas: tapete }, druecke, geaendert, oeffne, kopiere);
  gefuehl.an = wahl.haptik;
  fuelle(hell);
}

let gezeigt = "", bilder = "";
/** Überträgt die Wahl in die Einstellungen; Motive werden in der gerade sichtbaren Helligkeit gezeigt. */
function fuelle(hell: boolean): void {
  const kachel = wahl.ui === "glas" && !fotos.some((f) => f.id === wahl.motiv) ? wahl.motiv : MOTIVE[0].id;
  if (bilder !== `${hell} ${kachel}`) {
    bilder = `${hell} ${kachel}`;
    for (const e of document.querySelectorAll<HTMLElement>("[data-vorschau]")) e.innerHTML = vorschau(e.dataset.vorschau as Ui, hell, motiv(kachel, hell));
  }
  const stand = `${hell} ${fotos.map((f) => f.id)}`;
  if (stand !== gezeigt) {
    gezeigt = stand;
    const hoch = fenster.querySelector<HTMLElement>("#hochladen")!, motive = fenster.querySelector("#motive")!;
    motive.innerHTML =
      MOTIVE.map((m) => `<div><label><input type="radio" name="motiv" value="${m.id}"><span class="kachelbild">${tapeteSvg(motiv(m.id, hell))}</span><span>${m.name}</span></label></div>`).join("") +
      fotos.map((f, i) => `<div><label><input type="radio" name="motiv" value="${f.id}"><span class="kachelbild"><img src="${adresse(f)}" alt=""></span><span>Bild ${i + 1}</span></label><button type="button" class="weg" data-weg="${f.id}" aria-label="Bild ${i + 1} entfernen"><svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1l8 8M9 1L1 9"/></svg></button></div>`).join("");
    motive.append(hoch); // immer die letzte Kachel
    hoch.hidden = fotos.length >= HOECHSTZAHL;
  }
  for (const e of document.querySelectorAll<HTMLInputElement>("dialog input[name]")) {
    const w = wahl[e.name as keyof Wahl];
    e.checked = e.type === "checkbox" ? !!w : e.value === w;
  }
}
function waehle(neu: Partial<Wahl>): void {
  Object.assign(wahl, neu);
  merke(WAHL, JSON.stringify(wahl));
  if ("haptik" in neu) { gefuehl.an = wahl.haptik; return; }
  if ("touch" in neu) zeige(); else blende();
  void holeBild();
}
function oeffne(): void {
  melde("");
  fenster.showModal(); fenster.querySelector("section")!.scrollTop = 0;
}
// Der Knopf von vorher kann mit einer anderen Oberfläche verschwunden sein.
fenster.addEventListener("close", () => document.querySelector<HTMLElement>(wahl.ui === "original" ? "#zahnrad" : ".regler")?.focus());

for (const d of [fenster, start]) d.addEventListener("change", (e) => {
  const q = e.target as HTMLInputElement;
  if (q.type === "file") { if (q.files?.[0]) void nimmFoto(q.files[0]); q.value = ""; return; }
  waehle({ [q.name]: q.type === "checkbox" ? q.checked : q.value });
});
for (const d of [fenster, hinweise, tipps]) { d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); zieheZu(d); }
/** Am Kopf nach unten ziehen schließt ein Fenster, das am unteren Rand liegt. */
function zieheZu(d: HTMLDialogElement): void {
  const kopf = d.querySelector("header")!;
  let y = 0, t = 0, weg = 0, nr = -1;
  kopf.addEventListener("pointerdown", (e) => {
    if ((e.target as Element).closest("button") || !matchMedia(BLATT).matches) return;
    nr = e.pointerId; y = e.clientY; t = e.timeStamp; weg = 0;
    kopf.setPointerCapture(nr);
    d.style.transition = "none";
  });
  kopf.addEventListener("pointermove", (e) => { if (e.pointerId === nr) d.style.translate = `0 ${(weg = Math.max(0, e.clientY - y))}px`; });
  const los = (e: PointerEvent): void => {
    if (e.pointerId !== nr) return;
    nr = -1;
    d.style.transition = "";
    d.getBoundingClientRect(); // die Bewegung beginnt dort, wo der Finger losgelassen hat
    d.style.translate = "";
    if (e.type === "pointerup" && (weg > 110 || (weg > 24 && weg / (e.timeStamp - t) > 0.5))) d.close();
  };
  kopf.addEventListener("pointerup", los);
  kopf.addEventListener("pointercancel", los);
}
fenster.addEventListener("click", (e) => { const k = (e.target as Element).closest<HTMLElement>("[data-weg]"); if (k) void entferne(k.dataset.weg!); });
for (const [knopf, d] of [["#zuhinweisen", hinweise], ["#zutipps", tipps]] as const) fenster.querySelector(knopf)!.addEventListener("click", () => { d.showModal(); d.querySelector("section")!.scrollTop = 0; });
document.querySelector("#zahnrad")!.addEventListener("click", oeffne);
for (const d of [fenster, hinweise, tipps, start]) d.addEventListener("close", () => { if (d.contains(meldung) && meldung.matches(":popover-open")) haenge(); });
start.addEventListener("close", () => merke(WAHL, JSON.stringify(wahl)));
system.addEventListener("change", () => { if (wahl.farbe === "system") blende(); });

window.addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c" && !getSelection()?.toString()) { if (kopiere()) e.preventDefault(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey && e.key.length > 1) return;
  // Enter und Leertaste gehören einem Knopf, der gerade den Fokus hat.
  if ((e.key === "Enter" || e.key === " ") && document.activeElement?.matches("#zahnrad:focus-visible,.regler:focus-visible")) return;
  if (e.key === "Shift") return; // Shift gehört am Computer zu Zeichen wie ( und *.
  const k = TASTATUR[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!k || (e.repeat && !e.key.startsWith("Arrow") && e.key !== "Backspace")) return;
  e.preventDefault();
  if (k[1]) g.belege(k[1]);
  druecke(k[0]);
  const el = ziel.querySelector(`[data-t="${k[0]}"]`);
  if (el) drueckeSichtbar(el)();
});
window.addEventListener("paste", (e) => { if (!document.querySelector("dialog[open]")) { e.preventDefault(); fuegeEin(e.clipboardData?.getData("text") ?? ""); } });
window.addEventListener("pagehide", sichere);
zeige();
geaendert();
void alle().then((f) => { if (f.length) { fotos = f; zeige(); void holeBild(); } });
if (!gemerkt) start.showModal();
