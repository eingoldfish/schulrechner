/** Eigene Hintergrundbilder für Glas. Sie bleiben auf dem Gerät: verkleinert in der IndexedDB des Browsers, ohne Speicher nur bis zum Schließen. */
export interface Foto { id: string; bild: Blob; klein: Blob }
const LAGER = "fotos", KANTE = 1700, KANTE_KLEIN = 320;
export const HOECHSTZAHL = 12;

const warte = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ja, nein) => { r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); });
let bank: Promise<IDBDatabase> | undefined;
const lager = async (art: IDBTransactionMode): Promise<IDBObjectStore> => {
  bank ??= (async () => {
    const r = indexedDB.open("fx87dex", 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LAGER, { keyPath: "id" });
    return warte(r);
  })();
  return (await bank).transaction(LAGER, art).objectStore(LAGER);
};

async function verkleinert(q: ImageBitmap, kante: number): Promise<Blob> {
  const f = Math.min(1, kante / Math.max(q.width, q.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(q.width * f)); c.height = Math.max(1, Math.round(q.height * f));
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff"; // durchsichtige Bilder auf Weiß
  x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = "high";
  x.drawImage(q, 0, 0, c.width, c.height);
  return new Promise((ja, nein) => c.toBlob((b) => (b ? ja(b) : nein(new Error("Bild zu groß"))), "image/jpeg", 0.86));
}

/** Liest eine Bilddatei ein. Wirft, wenn der Browser das Format nicht öffnen kann. */
export async function lies(datei: Blob): Promise<Foto> {
  const q = await createImageBitmap(datei);
  try { return { id: `foto-${Date.now().toString(36)}`, bild: await verkleinert(q, KANTE), klein: await verkleinert(q, KANTE_KLEIN) }; } finally { q.close(); }
}
export async function alle(): Promise<Foto[]> { try { return await warte((await lager("readonly")).getAll()) as Foto[]; } catch { return []; } }
/** Meldet, ob das Bild dauerhaft gespeichert ist. */
export async function lege(f: Foto): Promise<boolean> { try { await warte((await lager("readwrite")).put(f)); return true; } catch { return false; } }
export async function loesche(id: string): Promise<void> { try { await warte((await lager("readwrite")).delete(id)); } catch { /* war nicht gespeichert */ } }
