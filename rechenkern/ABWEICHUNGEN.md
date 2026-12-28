## Kein Produkt von Casio

Diese App ist ein privater Nachbau zum Üben. Casio veröffentlicht nicht, wie der Taschenrechner intern rechnet. Die Rechenweise stammt aus der Anleitung und aus Testaufgaben an einem echten fx-87DE X. **In der Prüfung zählt, was dein eigenes Gerät anzeigt.**

## Inverse Normalverteilung

Die App rechnet hier genauer als das Gerät. Die Ergebnisse unterscheiden sich etwa ab der 8. Stelle.

- Beispiel: Fläche 0,975 mit σ=1 und μ=0
- **Gerät:** 1,959964028
- **App:** 1,959963985

## Einheiten umrechnen (CONV)

Die Faktoren stammen aus der Tabelle, die auch die Casio-Anleitung nennt (NIST SP 811 von 2008). Nur einige sind am Gerät geprüft. Die übrigen können leicht abweichen, meist erst ab der 6. oder 7. Stelle.

- **Geprüft:** cm▶in, hp▶kW, Btu/min▶W, kg▶lb, r▶rad und km/h▶m/s
- Beispiel: 1 hp▶kW ergibt auf dem Gerät und in der App 0,7457. In der Tabelle steht genauer 0,7456999.

## Konstanten (CONST)

Die Werte sind die amtlichen von 2010 (CODATA), wie in der Casio-Anleitung angegeben. Neuere Formelsammlungen können andere letzte Stellen haben.

- **Geprüft:** ε0 und R
- Beispiel: R ist auf dem Gerät und in der App 8,3144621.

## Versteckte Stellen

Das Gerät rechnet mit 15 Stellen und zeigt höchstens 10 davon. In der 15. Stelle kann die App um 1 danebenliegen. Das siehst du nur, wenn du fast gleiche Zahlen voneinander abziehst.

- Beispiel: cos(33) zeigt auf dem Gerät und in der App dasselbe. Erst wenn du das angezeigte Ergebnis wieder abziehst, kann die letzte Ziffer des Rests anders sein.

## Statistik

Am Gerät geprüft sind die Kennzahlen sowie die Regressionen y=a+bx+cx², y=a·x^b und y=a·e^(bx). Die anderen vier Regressionen folgen den Formeln der Anleitung.

## Nur nach der Anleitung gebaut

Diese Teile sind nicht am Gerät nachgemessen:

- Füllen und Kopieren in der Tabellenkalkulation
- die Art der Fehlermeldung in seltenen Fällen, zum Beispiel bei RndFix mit mehr als 9 Stellen
