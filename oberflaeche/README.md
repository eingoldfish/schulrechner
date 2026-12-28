# Oberfläche

Web-App ohne Framework. `npm install`, dann `npm run bauen`: alles landet in `dist/index.html`.
Der Rechenkern wird aus `../rechenkern/` eingebunden und hier nicht verändert.

| Datei | Aufgabe |
|---|---|
| `src/geraet.ts` | Gerätelogik: Tasten hinein, Bildbeschreibung heraus. `bild()` für Original (Punktraster), `sicht()` für Modern und Glas (Inhalt ohne Layout) |
| `src/app.ts` | Einstieg: Gerät, gewählte Oberfläche, Einstellungen, Tastatur, Sichern, Automat Aus |
| `src/bedienung.ts` | Tastendruck, Dauerdruck, Vorlesehilfe für alle Oberflächen; Schnittstelle `Oberflaeche` |
| `src/modern.ts`, `src/modern.css` | Modern und Glas: Tastenfeld, Display, Berühren, Größenanpassung |
| `src/formel.ts` | Formeln als HTML |
| `src/zeichen.ts`, `src/vorschau.ts` | Gezeichnete Tastensymbole für Modern und Glas; kleine Bilder der drei Oberflächen für die Auswahl |
| `src/klartext.ts`, `src/einfuegen.ts` | Ergebnis als Text zum Kopieren; eingefügter Text als Tastenfolge |
| `src/motive.ts` | Fünf Hintergründe für Glas und die Tapete aus einem eigenen Foto |
| `src/tapete.ts` | Hintergrund als SVG und als weichgezeichnetes Bild |
| `src/fotos.ts` | Eigene Hintergrundbilder: verkleinern und lokal in der IndexedDB speichern |
| `src/menues.ts`, `src/eingabe.ts` | Alle Menüs mit ihren Seiten; Editor der Eingabezeile |
| `src/ausdruck.ts`, `src/satz.ts` | Eingabe als Baum, Satz von Brüchen, Wurzeln, Hochzahlen im 192 × 63-Raster |
| `src/schrift.ts` | Zeichen, von den Gerätefotos abgelesen; `VORLAEUFIG` nennt die ergänzten |
| `src/raster.ts` | Bildbeschreibung in Punkte |
| `src/original.ts`, `src/tasten.ts` | Gehäuse, Tasten, Bedienung |

Die moderne Variante braucht nur `new Geraet()`, `druecke(taste)` und `bild()`; die Kästen in `bild().befehle`
lassen sich auch mit einer normalen Schrift in voller Auflösung zeichnen.

### Touch (Schalter in der modernen Variante)

Dieselbe Klasse `Geraet`, zusätzlich mit Berührung im Display. Das Original nutzt das nicht. Alle Maße sind Rasterpunkte (192 × 63).

| Aufruf | Wirkung |
|---|---|
| `ziele()` | Flächen, die sich gerade wählen lassen: Modus, Menüpunkt, Zeile, Zelle, Taste (Ja, Abbrechen, Einfügen …), je mit Name und Lage |
| `beruehre(nr)` | wählt ein Ziel; für Oberflächen mit eigenem Layout |
| `setzeCursor(x, y)` | setzt den Cursor an die nächste Stelle der Eingabe, auch in Brüchen und Wurzeln und nach einem Ergebnis |
| `tippeAuf(x, y)` | Tippen im Raster: erst Cursor, sonst Ziel |
| `schritt()`, `scrolle(dx, dy)` | Wischen: Weg je Schritt und Verschieben um ganze Schritte |

Der Zurück-Pfeil in Untermenüs bleibt die Taste `links`, sichtbar an `status.links`.

`npm test` prüft Tastenfolgen gegen das, was auf den Gerätefotos steht, und tippt zufällige Tasten.

## Vorlage

Alle Menüs folgen den 204 Fotos in `../Fotos Menüs/` (Zuordnung in `Übersicht.md` dort).

## Vorläufig, weil ein Foto fehlt

- Statistik, Rechenseite: Untermenüs von Addition, Variable, Minimum/Maximum und Regression, bei 2 Variablen auch die Seiten 1 und 2.
- Voreinstellung des Bruchergebnisses (hier d/c).
- Annahmen: Ein Bruch übernimmt die Zahl links vom Cursor als Zähler; Darstellung von ÷R; Wege des Cursors in Σ und Π.

QR bleibt eine Hinweisseite. Verlauf, Listen, Zellen und angefangene Formulare überstehen einen Neustart der App (`arbeit` in `Geraet.sichere()`), nicht aber OFF und ON.

## Farben

Das Gehäuse gibt es dunkel (wie das Gerät) und weiß. `HELL` in `src/original.ts` ordnet jeder dunklen Farbe eine helle zu.
Hell, dunkel oder wie das System steht in den App-Einstellungen (Knopf oben rechts) und gilt für alle Oberflächen.
Dort steht auch „Bekannte Abweichungen“: `bauen.mjs` setzt den Text aus `../rechenkern/ABWEICHUNGEN.md` und `ABWEICHUNGEN.md` zusammen.

## Oberflächen und Einstellungen
Drei Oberflächen (`original`, `modern`, `glas`), umschaltbar ohne Neuladen, das Gerät läuft dabei weiter. Es wird immer nur die gewählte aufgebaut. Gespeichert in localStorage: `fx87dex` (Gerät), `fx87dex-wahl` (Oberfläche, hell/dunkel, Touch, Motiv). Fehlt `fx87dex-wahl`, fragt die App beim Start nach der Oberfläche. Der Touch-Schalter gilt für Modern und Glas.
In niedrigen Fenstern werden zuerst die Tasten flacher (48 bis 36 px), danach wird alles verkleinert.

Marken (Hersteller, Modellname) stehen nirgends auf den Oberflächen, nur im Beschreibungstext unter „Hinweise“.
