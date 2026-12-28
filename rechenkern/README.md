# Rechenkern

Rechenteil ohne Oberfläche, in TypeScript, ohne fremde Pakete. Er benutzt keine
`Math`-Funktionen wie `sin` oder `log`, damit er auf jedem Gerät gleich rechnet.

    npm test        # alle Messwerte prüfen (Node ab 22.18)
    npm run typen   # Typprüfung (braucht TypeScript)

## Beispiel

```ts
import { Rechner, zeige } from "./src/index.ts";
const r = new Rechner({ winkel: "D" });
const { ergebnis, eingabe } = r.rechne("6÷2(1+2)");
zeige(ergebnis, r.setup).text; // "1"
eingabe;                       // "6÷(2(1+2))"
```

## Woher die Regeln stammen

| Regel | Beleg |
|---|---|
| 15 Stellen intern, eigenes π und e, Rangfolge, Bruch höchstens 10 Stellen | Casio-Anleitung, S. 9, 10, 12, 17, 49 |
| Ergebnisse werden abgeschnitten, Reste unter 10^-12 werden 0 | Messungen Runde 1, 2, 6, 7 |
| Wurzelform nur bei Vorfaktor und Nenner unter 100 und Radikand unter 1000 | Messungen Runde 6, 7, 8 |
| Binomial und Poisson: Stirling-Näherung ab Γ(52), Abbruch bei 3·10^-7 | Messungen Runde 1 bis 7, Gegenprobe Runde 5 |
| Anzeigeform von Wurzelsummen (`-1+√3`, `(2√3+3√2)/6`) | Messungen Runde 1, 2, 6, Gegenprobe Runde 9 |
| Quartile ohne den Median | Messung Runde 7 |

Annahmen ohne sicheren Beleg: der genaue Abstand für die Bruch- und π-Erkennung,
der π-Nenner 25200, `ln` über den Zehnerlogarithmus, + − × ÷ schneiden ebenfalls ab.

## Bekannte Abweichungen

- Inverse Normalverteilung: rechnet exakt. Das Gerät weicht bei σ=1 um bis zu etwa 10^-7 ab, das Verfahren ist unbekannt.
- `cos(33)` und die verschachtelte Winkelaufgabe: 15. Stelle um 1 daneben, normal nicht sichtbar.

## Weitere Modi (v0.2)

Grundlage ist die Casio-Anleitung (S. 12, 13, 20, 25 bis 29, 37, 38, 41 bis 45). Testrunde 10
am echten Gerät (`test/runde10.test.ts`) hat alle gerechneten Werte
bestätigt. Neu gelernt: Statistiklisten sind 12 Zeichen breit und schneiden Überzähliges ab, und die
Tabellenkalkulation zeigt immer dezimal. Runde 13 (`test/runde13.test.ts`) bestätigt
Wertetabelle, y=a·e^(bx), Rec und ENG. Zellen im Gitter werden abgeschnitten, nicht gerundet (0,36787… als 0,3678),
Rec zeigt immer dezimal. Füllen, Kopieren und vier Regressionsarten sind nur nach Anleitung gebaut.

- `basisn.ts`: Basis-N mit 32 Bit, Logik und Präfixen.
- `regression.ts`: Statistik mit zwei Variablen, sieben Regressionsarten, Schätzwerte.
- `tabelle.ts`: Tabellenkalkulation A1 bis E45 mit Füllen, Kopieren, Ausschneiden und Zirkelbezug.
- `sonstiges.ts`: „Berechn prüf“, Pol und Rec. Grad-Minuten-Sekunden und ENG stehen in `anzeige.ts`.

Annahmen: Statistik wird intern mit 40 Stellen gerechnet und erst am Ende auf 15 gekürzt, das Gerät
könnte in versteckten Stellen abweichen. Die Kurzform im Tabellengitter (0,3333; 1,165) ist noch nicht eingebaut. Bei einem Zirkelbezug bleibt die Tabelle unverändert.
Leere Zellen zählen in Formeln als 0 und werden bei Min, Max, Mean und Sum übergangen.

## Konstanten und Einheiten (v0.3)

`einheiten.ts`: alle 47 Konstanten und alle 164 Umrechnungen von den Menüfotos. Im Ausdruck stehen sie als
`«mp»` und `5«in▶cm»`, die Namen in Menüreihenfolge liefern `KONSTANTEN` und `UMRECHNUNGEN`.
Quellen: CODATA 2010 (Tabelle in SciPy 1.14.1, `scipy/constants/_codata.py`) und NIST SP 811 (2008),
https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8
Beide Ausgaben nennt die Casio-Anleitung auf S. 45 und 46.

Testrunde 11 am Gerät (`test/runde11.test.ts`): 5 von 8 Vorhersagen
stimmten. Berichtigt: hp▶kW ist 0,7457, km/h▶m/s teilt genau durch 3,6, Btu/min▶W ist Btu÷60.
Ergebnisse erscheinen als Bruch, wenn sie passen (5 cm sind 250/127 in).
Noch nicht gemessen: knot (angenommen genau 1852/3600) und die Faktoren, bei denen NIST vom
US-Vermessungsfuß ausgeht (acre, ch, fath). Diese Werte werden nicht weiter
gemessen, sondern in der App offengelegt.

## Hinweise zur Genauigkeit

`ABWEICHUNGEN.md` ist der Text der Hinweisseite in der App. Der Bauschritt der Oberfläche liest genau
diese Datei: nur `## `, Absätze, `- ` und `**fett**`.

## Fehlt noch

Grenzen der
Tabellenkalkulation (10 und 49 Byte je Zelle, freier Speicher), höchste Zeilenzahl der Statistik,
gemischte Brüche und Perioden in der Anzeige.
