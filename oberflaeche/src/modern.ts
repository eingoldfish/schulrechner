/** Oberflächen „Modern“ und „Glas“: flache Tasten, Display in voller Auflösung, auf Wunsch direkt berührbar. */
import { type Oberflaeche, verbindeDauerdruck, verbindeTasten } from "./bedienung.ts";
import { type Ort, eintragHtml, formelHtml, textHtml } from "./formel.ts";
import type { Feldsicht, Geraet, Sicht, Taste } from "./geraet.ts";
import { MODI } from "./menues.ts";
import { type Tapete, tapeteSvg, weichesBild } from "./tapete.ts";
import { type Feld, TASTEN } from "./tasten.ts";
import { AB, AUF, REGLER, ZEICHEN, ZURUECK, kaestchen } from "./zeichen.ts";

export interface ModernWahl { hell: boolean; touch: boolean; glas?: Tapete }

// --- Beschriftung der Tasten ---------------------------------------------------------------------------------
function beschriftung(t: string, zweit = true): string {
  if (t.startsWith("@")) return ZEICHEN[t.slice(1)];
  const kursiv = t.startsWith("*"), [grund, oben] = (kursiv ? t.slice(1) : t).split("^");
  // „x!“: nur der Buchstabe ist kursiv.
  const g = kursiv ? `<i>${grund[0]}</i>${grund.slice(1)}` : grund;
  return g + (oben ? (oben === "#" ? kaestchen(zweit) : `<sup>${oben.replace("-", "−")}</sup>`) : "");
}
const PFEIL: [Taste, string, number, number, string][] = [
  ["oben", "Pfeil hoch", 38, 0, "M8 13V3M4 7l4-4 4 4"], ["links", "Pfeil links", 0, 38, "M13 8H3M7 4L3 8l4 4"],
  ["rechts", "Pfeil rechts", 76, 38, "M3 8h10M9 4l4 4-4 4"], ["unten", "Pfeil runter", 38, 76, "M8 3v10M4 9l4 4 4-4"],
];
function taste(k: Feld): string {
  const rund = { shift: "SHIFT", alpha: "ALPHA", menu: "MENU", on: "ON" }[k.t as string], zahl = k.art === "zahl" || k.art === "gelb";
  const shift = k.t === "menu" ? "SETUP" : k.shift, wort = rund ?? (["optn", "calc"].includes(k.t) ? k.text : undefined);
  const art = wort ? "wort" : !zahl ? "fn" : /^(del|ac|ans|exp)$/.test(k.t) ? "zahl kl" : "zahl";
  const oben = [shift && `<span class="sh">${beschriftung(shift)}</span>`, k.alpha && `<span class="al${k.blau === "[" ? " hex" : ""}">${beschriftung(k.alpha)}</span>`,
    k.blau && k.blau !== "[" && `<span class="bn">${k.blau}</span>`].filter(Boolean).join("");
  const haupt = wort ?? beschriftung(k.text, false);
  return `<div class="platz p-${k.t}"><div class="oben">${oben}</div><button type="button" tabindex="-1" class="taste ${art} ${k.art === "gelb" ? "gelb" : ""} t-${k.t}${shift ? " hs" : ""}${k.alpha ? " ha" : ""}" data-t="${k.t}" aria-label="${k.name}">` +
    `<span class="h">${haupt}</span>${shift ? `<span class="zs" aria-hidden="true">${beschriftung(shift)}</span>` : ""}${k.alpha ? `<span class="za" aria-hidden="true">${beschriftung(k.alpha)}</span>` : ""}</button></div>`;
}
const pfeile = `<div class="kreuz">${PFEIL.map(([t, n, x, y, d]) => `<button type="button" tabindex="-1" class="taste pfeil" style="left:${x}px;top:calc(var(--kh)*${y / 38})" data-t="${t}" aria-label="${n}"><svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg></button>`).join("")}</div>`;
const STEUER = TASTEN.filter((k) => k.art === "rund" || (k.art === "funktion" && k.y < 1000)), FUNKTION = TASTEN.filter((k) => k.art === "funktion" && k.y > 1000), ZAHL = TASTEN.filter((k) => k.art === "zahl" || k.art === "gelb");

// --- Display -------------------------------------------------------------------------------------------------
const ico = (b: string): string => `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">${b}</svg>`;
const KACHEL = [
  ico('<path d="M6 6l6 6M12 6l-6 6M19 9h7M5 22h8M9 18v8M19 22h7"/><circle cx="22.5" cy="4.8" r=".7"/><circle cx="22.5" cy="13.2" r=".7"/>'),
  '<span class="zahlen"><span>2</span><span>8</span><span>10</span><span>16</span></span>',
  ico('<path d="M4 26h22M7 26v-7h4v7M13 26V7h4v19M19 26V13h4v13"/>'), ico('<path d="M3 25h24M4 23c6 0 6-16 11-16s5 16 11 16M15 7v18"/>'),
  ico('<rect x="4" y="5" width="22" height="20" rx="1.5"/><path d="M4 11.5h22M4 18h22M11 5v20M18.5 5v20"/>'),
  ico('<rect x="5" y="4" width="20" height="22" rx="1.5"/><path d="M5 11h20M14 4v22M8 15.5h3M8 20.5h3M17.5 15.5h4M17.5 20.5h4"/>'),
  ico('<path d="M15 5v20M10 25h10M6 9l18-3M6 9l-3 9h6zM24 6l-3 9h6zM3 18a3 2.5 0 0 0 6 0M21 15a3 2.5 0 0 0 6 0"/>'),
];
const MENUEZEICHEN = [..."123456789ABCDEFM", "𝑥"];
const balken = (seite: number, n: number): string => (n > 1 ? `<span class="balken"><span style="top:${(seite * 100) / n}%;height:${100 / n}%"></span></span>` : "");
/** Lage des Ausschnitts in einer längeren Tabelle. */
const lage = (erste: number, sicht: number, n: number): string => (n > sicht ? `<span class="balken lage"><span style="top:${(Math.min(erste, n - sicht) * 100) / n}%;height:max(16px,${(sicht * 100) / n}%)"></span></span>` : "");
const PLATZ = 178;

function displayHtml(g: Geraet, s: Sicht, orte: Ort[]): string {
  const st = g.bild().status, chip = (t: string): string => `<span class="chip">${t}</span>`;
  const zusatz = [st.m && "M", st.sto && "STO", st.fix && "FIX", st.sci && "SCI", st.praefix && "E"].filter(Boolean).map((t) => `<span>${t}</span>`).join("");
  const status = `<div class="status">${st.winkel ? chip(st.winkel) : ""}${zusatz}<span class="hz">${st.shift ? '<span class="chip s">S</span>' : st.alpha ? '<span class="chip a">A</span>' : ""}${st.oben ? AUF : ""}${st.unten ? AB : ""}</span></div>`;
  const feld = (f: Feldsicht): string => formelHtml(f.zeile, f.cur ? orte : undefined, f.cur);
  switch (s.art) {
    case "aus": return '<div class="aus">Ausgeschaltet<small>Mit ON einschalten</small></div>';
    case "haupt":
      return `${status}<div class="kacheln">${MODI.map((m, i) => `<div class="kachel${i === s.wahl ? " da" : ""}" data-z="${i}" role="button" aria-label="${i + 1}: ${m}">${KACHEL[i]}<small>${i + 1}</small></div>`).join("")}</div><div class="fuss">${s.wahl + 1}:${MODI[s.wahl]}</div>`;
    case "menue": {
      const kopf = s.kopf ? `<div class="mz">${s.kopf}</div>` : "";
      const seite = (p: string[], u: number): string => {
        // Auf der letzten Seite von „Berechn prüf“ stehen lange Namen einspaltig.
        const sp = p.some((t) => t.length > 9 && !t.startsWith("«")) ? 1 : s.spalten;
        return `<div class="seite">${kopf}<div style="display:grid;grid-template-columns:repeat(${sp},minmax(0,1fr))">${p.map((t, i) => `<div class="mz${s.klein ? " kl" : ""}${/^y=|\(𝑥\)/.test(t) ? " m" : ""}"${u === s.seite ? ` data-z="${i}" role="button"` : ""}><span class="nr">${textHtml(MENUEZEICHEN[i])}:</span><span>${eintragHtml(t)}</span></div>`).join("")}</div>${s.fuss ? `<div class="mz">${s.fuss}</div>` : ""}</div>`;
      };
      return `<div class="fenster"><div class="streifen" style="transform:translateY(${-PLATZ * s.seite}px)">${s.seiten.map(seite).join("")}</div></div>${st.links ? '<button type="button" tabindex="-1" class="zurueck" data-zurueck aria-label="Zurück">' + ZURUECK + '</button>' : ""}${balken(s.seite, s.seiten.length)}`;
    }
    case "text": {
      let n = 0;
      return s.zeilen.map((z) => {
        const m = /^(\[.*?\](?:\[.*?\])?)\s*:(.*)$/.exec(z);
        return m ? `<div class="mz" data-z="${n++}" role="button"><span class="tn">${m[1].replace("►", "▶").replace("◄", "◀")}</span>:${m[2]}</div>` : `<div class="mz">${textHtml(z.trim())}</div>`;
      }).join("");
    }
    case "kontrast": return `${status}<div class="mz">Kontrast</div><div class="hd"><div data-z="0" role="button"><span>Hell</span><span>◀</span></div><div data-z="1" role="button"><span>Dunkel</span><span>▶</span></div></div>`;
    case "speicher": return `<div class="speicher">${s.werte.map((w) => `<div>${textHtml(w.name!)}=${feld(w)}</div>`).join("")}</div>`;
    case "formular":
      return `${status}<div class="ft">${s.titel}</div>${s.felder.slice(s.erste, s.erste + 3).map((f, i) => `<div class="fz${s.erste + i === s.wahl ? " da" : ""}" data-z="${i}"><span class="name">${textHtml(f.name!)}</span><span>:</span><span class="roll">${feld(f)}</span></div>`).join("")}${lage(s.erste, 3, s.felder.length)}`;
    case "rechnung": {
      const ein = `<div class="ein${s.linear ? " lin" : ""} roll">${s.vor ? textHtml(s.vor) : ""}${formelHtml(s.ein.zeile, s.abfrage ? undefined : orte, s.ein.cur)}</div>`;
      const unten = s.abfrage ? `<div class="abfrage roll">${textHtml(s.abfrage.name!)}=${feld(s.abfrage)}</div>`
        : s.ergebnis ? `<div class="erg roll${/class="(bruch|wurzel)"/.test(formelHtml(s.ergebnis)) ? " hoch" : s.ergebnis.length > 8 ? " lang" : ""}"><span>${formelHtml(s.ergebnis)}</span></div>` : s.hinweis ? `<div class="leise">${s.hinweis.map(textHtml).join("<br>")}</div>` : "";
      return `${status}${s.kopf ? `<div class="kopf">${s.kopf}</div>` : ""}${ein}${unten}`;
    }
    case "werte": return `${status}${s.kopf ? `<div class="wk">${textHtml(s.kopf.replace(/[xy]/g, (c) => (c === "x" ? "𝑥" : "𝑦")))}</div>` : ""}${s.werte.map((w) => `<div class="wz"><span>${eintragHtml("§" + w.name)}</span><span>= ${feld(w)}</span></div>`).join("")}${st.links ? '<button type="button" tabindex="-1" class="zurueck" data-zurueck aria-label="Zurück">' + ZURUECK + '</button>' : ""}${balken(s.seite, s.seiten)}`;
    case "gitter": {
      const n = s.spalten.length, leer = Math.max(0, 3 - n), breit = (s.titel ? 1 : leer) as number;
      const tab = `<div class="gitter" style="grid-template-columns:${s.blatt ? 26 : 36}px repeat(${n + (s.titel ? 0 : breit)},minmax(0,1fr))"><div class="gk"></div>${s.spalten.map((k, i) => `<div class="gk${i === s.s ? " an" : ""}">${s.blatt ? k : textHtml(k.replace(/^[xy]$/, (c) => (c === "x" ? "𝑥" : "𝑦")))}</div>`).join("")}${s.titel ? "" : '<div class="gk"></div>'.repeat(breit)}` +
        s.zeilen.map((z, r) => `<div class="gk${r === s.z ? " an" : ""}">${z.nr}</div>${z.zellen.map((w, c) => `<div class="gz${r === s.z && c === s.s ? " da" : ""}" data-z="${r * n + c}">${w ? formelHtml(w) : ""}</div>`).join("")}${s.titel ? "" : '<div class="gz"></div>'.repeat(breit)}`).join("") + "</div>";
      const fuss = s.hinweis ? `<div class="gf links" data-z="${4 * n}" role="button">${s.hinweis}</div>` : `<div class="gf roll${s.unten?.cur || (s.blatt && s.unten?.zeile.some((k) => "c" in k && k.c === "=")) ? " links" : ""}">${s.unten ? `<span>${feld(s.unten)}</span>` : ""}</div>`;
      return `${status}${s.titel ? `<div class="mt">${tab}<div>${s.titel.map(textHtml).join("<br>")}</div></div>` : tab}${fuss}${lage(s.erste, 4, s.anzahl)}`;
    }
  }
}

export function baueModern(ziel: HTMLElement, g: Geraet, wahl: ModernWahl, druecke: (t: Taste) => void, geaendert: () => void, einstellungen: () => void, kopiere: () => boolean): Oberflaeche {
  const ende = new AbortController(), signal = ende.signal, glas = wahl.glas;
  ziel.innerHTML = `${glas ? `<div class="tapete" aria-hidden="true">${glas.foto ? `<img src="${glas.foto.bild.src}" alt="" decoding="sync"><span style="background:${glas.foto.schleier}"></span>` : tapeteSvg(glas)}</div>` : ""}<div class="modern${glas ? " glas" : ""}${glas?.foto ? " foto" : ""}">${glas ? `<div class="linse"><img alt="" decoding="sync"></div>` : ""}<div class="kopfzeile"><span></span><button type="button" class="regler" aria-label="App-Einstellungen">${REGLER}</button></div>` +
    `<div class="display${wahl.touch ? " touch" : ""}" aria-live="off"></div><div class="tastenfeld"><div class="steuer">${STEUER.map(taste).join("")}${pfeile}</div><div class="tasten2"><div class="sechs">${FUNKTION.map(taste).join("")}</div><div class="fuenf">${ZAHL.map(taste).join("")}</div></div></div></div>`;
  const m = ziel.querySelector<HTMLElement>(".modern")!, display = m.querySelector<HTMLElement>(".display")!, titel = m.querySelector(".kopfzeile span")!;
  m.querySelector(".regler")!.addEventListener("click", einstellungen, { signal });
  let orte: Ort[] = [], griff = false, vorher: { schluessel: string; seite: number; nr: number } = { schluessel: "", seite: 0, nr: -1 };
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)");

  const male = (): void => {
    const s = g.sicht(), b = g.bild();
    orte = [];
    display.innerHTML = displayHtml(g, s, orte);
    // Kontrast: heller blendet alles etwas ab, dunkler kräftigt Striche und graue Schrift.
    display.style.opacity = b.an ? `${Math.min(1, 1 + 0.09 * b.kontrast)}` : "1";
    display.style.setProperty("--kk", `${b.an ? Math.max(0, b.kontrast) : 0}`);
    display.dataset.art = s.art;
    display.classList.toggle("griff", griff);
    display.classList.toggle("kleinschrift", g.kleineSchrift);
    m.classList.toggle("shift", b.status.shift);
    m.classList.toggle("alpha", b.status.alpha);
    const t = s.art === "aus" ? "" : s.art === "haupt" ? "Hauptmenü" : g.modusname;
    if (titel.textContent !== t) titel.textContent = t;
    // Lange Ergebnisse erst verkleinern, dann verschiebbar lassen.
    const erg = display.querySelector<HTMLElement>(".erg, .gf:not(.links)"), innen = erg?.firstElementChild as HTMLElement | null;
    display.classList.remove("mehr", "davor");
    if (erg && innen) {
      const passt = Math.min(1, erg.clientWidth / innen.offsetWidth, erg.classList.contains("erg") ? hoehe(erg) / innen.offsetHeight : 1);
      if (passt < 1) erg.style.fontSize = `${parseFloat(getComputedStyle(erg).fontSize) * Math.max(s.art === "rechnung" && s.kopf ? 0.36 : 0.55, passt * 0.985)}px`;
      if (g.rolle >= 0) erg.scrollLeft = g.rolle * (erg.scrollWidth - erg.clientWidth);
      display.classList.toggle("mehr", erg.scrollLeft < erg.scrollWidth - erg.clientWidth - 2);
      display.classList.toggle("davor", erg.scrollLeft > 2);
    }
    const c = display.querySelector<HTMLElement>(".cursor"), roll = c?.closest<HTMLElement>(".roll");
    if (c && roll) {
      const r = roll.getBoundingClientRect(), q = c.getBoundingClientRect(), f = r.width / roll.offsetWidth || 1;
      if (q.right > r.right - 6) roll.scrollLeft += (q.right - r.right) / f + 30;
      // Einfache Zeilen rollen um ganze Zeilen, sonst stünde oben eine angeschnittene.
      const zeile = roll.classList.contains("lin") ? parseFloat(getComputedStyle(roll).lineHeight) : 1, um = (px: number): number => Math.sign(px) * Math.ceil(Math.abs(px) / zeile) * zeile;
      if (q.bottom > r.bottom) roll.scrollTop += um((q.bottom - r.bottom) / f + (zeile > 1 ? 0 : 4));
      if (q.top < r.top) roll.scrollTop += um((q.top - r.top) / f - (zeile > 1 ? 0 : 4));
    }
    if (c && griff) {
      // Der Griff liegt über dem Display, damit ihn die Zeile nicht abschneidet.
      const q = c.getBoundingClientRect(), d = display.getBoundingClientRect(), f = d.width / display.offsetWidth || 1, k = document.createElement("span");
      k.className = "griffpunkt";
      k.style.translate = `${(q.left + q.width / 2 - d.left) / f - 9}px ${Math.min((q.bottom - d.top) / f - 1, display.clientHeight - 20)}px`;
      display.append(k);
    }
    for (const e of display.querySelectorAll<HTMLElement>(".roll")) {
      e.classList.toggle("weiter-l", e.scrollLeft > 2);
      e.classList.toggle("weiter-r", e.scrollLeft < e.scrollWidth - e.clientWidth - 2);
      e.classList.toggle("weiter-o", e.scrollTop > 2);
      e.classList.toggle("weiter-u", e.scrollTop < e.scrollHeight - e.clientHeight - 5);
    }
    if (s.art === "menue") {
      const schluessel = JSON.stringify(s.seiten), streifen = display.querySelector<HTMLElement>(".streifen")!;
      if (schluessel === vorher.schluessel && s.seite !== vorher.seite && wahl.touch && !ruhig.matches)
        streifen.animate([{ transform: `translateY(${-PLATZ * vorher.seite + zug}px)` }, { transform: `translateY(${-PLATZ * s.seite}px)` }], { duration: 200, easing: "ease-out" });
      vorher = { schluessel, seite: s.seite, nr: -1 };
    } else {
      const nr = s.art === "rechnung" && s.ergebnis ? s.ergebnisNr : -1;
      if (glas && nr >= 0 && nr !== vorher.nr && !ruhig.matches) erg?.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,.8,.3,1)" });
      vorher = { schluessel: "", seite: 0, nr };
    }
  };
  const hoehe = (e: HTMLElement): number => display.clientHeight - 10 - Math.max(26, (e.previousElementSibling as HTMLElement).offsetTop + Math.min((e.previousElementSibling as HTMLElement).offsetHeight, 40));

  // --- Berühren ------------------------------------------------------------------------------------------------
  let start: { x: number; y: number; nr: number } | undefined, zieht: "" | "cursor" | "hoch" | "quer" | "rolle" = "", rollt: { e: HTMLElement; x: number; y: number } | undefined, zug = 0, rest = 0;
  const cursorZu = (x: number, y: number): boolean => {
    let nah: Ort | undefined, weit = Infinity;
    for (const e of display.querySelectorAll<HTMLElement>("[data-i]")) {
      const o = orte[Number(e.dataset.i)];
      if (!o) continue;
      const r = e.getBoundingClientRect(), dy = Math.max(r.top - y, y - r.bottom, 0) * 2;
      // Kleine Kästen gewinnen gegen die Vorlage, in der sie stecken.
      for (const [rand, d] of [[r.left, 0], [r.right, o.zeile.length ? 1 : 0]] as const) {
        const w = Math.abs(rand - x) + dy + r.height * 0.02;
        if (w < weit) { weit = w; nah = { zeile: o.zeile, i: o.i + d }; }
      }
    }
    return !!nah && g.setzeCursorAn(nah.zeile, nah.i);
  };
  /** Steht schon ein Ergebnis da, zählt nur ein Tipp auf die Rechnung selbst: Sonst wäre es nach einem Tipp daneben weg. */
  const nahe = (x: number, y: number): boolean => {
    const e = display.querySelector<HTMLElement>(".ein"), alle = e && display.querySelector(".erg") ? [...e.children].map((q) => q.getBoundingClientRect()) : [];
    if (!e || !alle.length) return true;
    const r = e.getBoundingClientRect(), rand = 24;
    return y > r.top - rand && y < r.bottom + rand / 2 && x < Math.max(...alle.map((q) => q.right)) + 2 * rand;
  };
  const fertig = (): void => { male(); geaendert(); };
  if (wahl.touch) {
    display.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || start) return;
      e.preventDefault();
      display.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY, nr: e.pointerId };
      zieht = ""; zug = rest = 0;
      (e.target as Element).closest("[data-z]")?.classList.add("an-getippt");
    }, { signal });
    display.addEventListener("pointermove", (e) => {
      if (!start || start.nr !== e.pointerId) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y, mass = display.getBoundingClientRect().width / display.offsetWidth, sch = g.schritt();
      if (!zieht) {
        if (Math.hypot(dx, dy) < 8) return;
        display.querySelector(".an-getippt")?.classList.remove("an-getippt");
        const quer = Math.abs(dx) > Math.abs(dy), ein = (e.target as Element === display ? document.elementsFromPoint(start.x, start.y) : [e.target as Element]).map((q) => q.closest<HTMLElement>(".ein")).find(Boolean);
        zieht = quer ? (display.querySelector(".cursor") ? "cursor" : "quer") : "hoch";
        // Eine lange Rechnung über dem Ergebnis lässt sich unter dem Finger verschieben.
        if (ein && zieht !== "cursor" && (quer ? ein.scrollWidth - ein.clientWidth > 2 : ein.scrollHeight - ein.clientHeight > 5)) { zieht = "rolle"; rollt = { e: ein, x: ein.scrollLeft, y: ein.scrollTop }; }
      }
      if (zieht === "rolle" && rollt) {
        const q = rollt.e;
        q.scrollTo(rollt.x - dx / mass, rollt.y - dy / mass);
        q.classList.toggle("weiter-l", q.scrollLeft > 2);
        q.classList.toggle("weiter-r", q.scrollLeft < q.scrollWidth - q.clientWidth - 2);
        q.classList.toggle("weiter-o", q.scrollTop > 2);
        q.classList.toggle("weiter-u", q.scrollTop < q.scrollHeight - q.clientHeight - 5);
        return;
      }
      if (zieht === "cursor") { griff = true; if (cursorZu(e.clientX, start.y)) male(); return; }
      const menue = display.querySelector<HTMLElement>(".streifen");
      if (zieht === "hoch" && menue) {
        const s = g.sicht();
        if (s.art !== "menue") return;
        zug = dy / mass;
        if ((s.seite === 0 && zug > 0) || (s.seite === s.seiten.length - 1 && zug < 0)) zug *= 0.25;
        menue.style.transform = `translateY(${-PLATZ * s.seite + zug}px)`;
        return;
      }
      const weg = ((zieht === "hoch" ? dy : dx) / mass) - rest, je = zieht === "hoch" ? (sch.y >= 30 ? 60 : 24) : display.dataset.art === "gitter" ? 60 : 16, n = -Math.trunc(weg / je);
      if (!n || !(zieht === "hoch" ? sch.y : sch.x)) return;
      rest -= n * je;
      g.scrolle(zieht === "quer" ? n : 0, zieht === "hoch" ? n : 0);
      fertig();
    }, { signal });
    const los = (e: PointerEvent): void => {
      if (!start || start.nr !== e.pointerId) return;
      start = undefined;
      const art = zieht;
      if (art === "rolle") return;
      if (art === "hoch" && display.querySelector(".streifen")) {
        if (Math.abs(zug) > 36) g.scrolle(0, zug < 0 ? 1 : -1);
        fertig(); zug = 0;
        return;
      }
      if (art || e.type === "pointercancel") { fertig(); return; }
      const ziele = document.elementsFromPoint(e.clientX, e.clientY).filter((q) => display.contains(q));
      if (ziele.some((q) => q.closest("[data-zurueck]"))) { druecke("links"); return; }
      const z = ziele.map((q) => q.closest<HTMLElement>("[data-z]")).find(Boolean), ergebnis = ziele.some((q) => q.closest(".erg"));
      const aktiv = z?.classList.contains("fz") && z.classList.contains("da") && z.querySelector(".cursor");
      if (z && !aktiv) g.beruehre(Number(z.dataset.z));
      else if (!ergebnis && nahe(e.clientX, e.clientY) && cursorZu(e.clientX, e.clientY)) griff = true;
      else if (g.ziele().length === 1) g.beruehre(0);
      fertig();
    };
    display.addEventListener("pointerup", los, { signal });
    display.addEventListener("pointercancel", los, { signal });
    let rad = 0;
    display.addEventListener("wheel", (e) => {
      e.preventDefault();
      rad += e.deltaY;
      const n = Math.trunc(rad / 60);
      if (!n || !g.schritt().y) return;
      rad = 0; zug = 0;
      g.scrolle(0, Math.sign(n));
      fertig();
    }, { signal, passive: false });
  }
  verbindeDauerdruck(display, kopiere, signal);
  verbindeTasten(m.querySelector(".tastenfeld")!, (t) => { griff = false; druecke(t); }, signal);

  // --- Größe: erst die Tastenhöhe anpassen, dann alles verkleinern ------------------------------------------------
  const linse = m.querySelector<HTMLElement>(".linse");
  let bildmass = "";
  const passe = (): void => {
    // Am quer gehaltenen Handy stehen Display und Steuertasten links, die übrigen Reihen rechts daneben.
    const b = ziel.clientWidth, h = ziel.clientHeight, quer = b > 1.3 * h && h < 560, breite = quer ? 756 : 390;
    const reihen = quer ? 7 : 9, fest = quer ? 26 : 274, voll = Math.min(b / breite, 1.45);
    const th = Math.max(quer ? 31 : 36, Math.min(48, Math.floor((h / voll - fest) / reihen) - 15)), noetig = fest + reihen * (15 + th), f = Math.min(voll, h / noetig);
    const mehr = quer ? noetig - 60 - 2 * (15 + th) - 196 : Math.max(0, Math.min(70, h / f - noetig));
    m.classList.toggle("quer", quer);
    m.style.setProperty("--th", `${th}px`);
    m.style.setProperty("--kl", `${Math.max(11, Math.min(12.5, 10 / f))}px`); // Zweitbelegung auf kleinen Handys nicht mitschrumpfen lassen
    m.style.setProperty("--kh", `${th - 6}px`); // Abstand der runden Pfeile, damit sie in zwei Tastenreihen passen
    m.style.setProperty("--dh", `${196 + mehr}px`);
    m.style.height = `${quer ? noetig : noetig + mehr}px`;
    m.style.transform = `translate(-50%,-50%) scale(${f})`;
    if (linse && glas) {
      // Glas: weichgezeichnetes, leicht versetztes Abbild des Hintergrunds, auf die Tasten zugeschnitten. Einmal gezeichnet, daher schnell.
      const r0 = m.getBoundingClientRect(), z = ziel.firstElementChild!.getBoundingClientRect(), t = linse.firstElementChild as HTMLImageElement;
      const form = [...m.querySelectorAll<HTMLElement>(".taste, .regler")].map((e) => {
        const r = e.getBoundingClientRect(), rund = e.classList.contains("regler"), i = rund ? 4 : 0;
        const x = (r.left - r0.left) / f + i, y = (r.top - r0.top) / f + i, w = r.width / f - 2 * i, k = r.height / f - 2 * i, q = e.classList.contains("pfeil") || rund ? w / 2 : 6;
        return `M${x + q} ${y}h${w - 2 * q}a${q} ${q} 0 0 1 ${q} ${q}v${k - 2 * q}a${q} ${q} 0 0 1-${q} ${q}h${2 * q - w}a${q} ${q} 0 0 1-${q}-${q}v${2 * q - k}a${q} ${q} 0 0 1 ${q}-${q}z`;
      }).join("");
      linse.style.clipPath = `path("${form}")`;
      const bw = Math.max(1, Math.round(z.width / f / 4)), bh = Math.max(1, Math.round(z.height / f / 4));
      if (bildmass !== `${bw}x${bh}`) { bildmass = `${bw}x${bh}`; t.src = weichesBild(glas, bw, bh).toDataURL(); } // Als Bild statt als canvas: Ein canvas bekäme samt allem darüber eigene Ebenen.
      Object.assign(t.style, { left: `${(z.left - r0.left) / f - 12}px`, top: `${(z.top - r0.top) / f - 12}px`, width: `${z.width / f}px`, height: `${z.height / f}px` });
    }
    male();
  };
  const groesse = new ResizeObserver(passe);
  groesse.observe(ziel);
  passe();
  document.fonts?.ready.then(() => { if (!signal.aborted) male(); });
  return { male, weg: () => { ende.abort(); groesse.disconnect(); } };
}
