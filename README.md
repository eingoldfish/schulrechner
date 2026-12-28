# Schulrechner

Ein wissenschaftlicher Schultaschenrechner zum Üben, als Web-App und Android-App. Er läuft vollständig offline.

Die App orientiert sich an Rechenweise und Menüs des Casio fx-87DE X. Sie ist ein privates Übungsprojekt, kein Produkt
von Casio und nicht mit Casio verbunden. In der Prüfung zählt, was das echte Gerät anzeigt.

## Oberflächen

- **Original:** Tasten und Pixel-Display nah am Gerät
- **Modern:** gleiche Anordnung, flach, volle Auflösung, vier runde Pfeiltasten
- **Glas:** wie Modern in Glas-Optik, auch mit eigenem Hintergrundbild

Alle drei gibt es hell, dunkel oder passend zum System.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `rechenkern/` | Rechenteil in TypeScript, ohne fremde Pakete und ohne `Math.sin` und Ähnliches |
| `oberflaeche/` | Gerätelogik, Menüs und die drei Oberflächen, gebaut als eine einzige HTML-Datei |
| `app/` | Installierbare Web-App und Android-Projekt (Capacitor) |

## Bauen

Nötig ist Node ab Version 22.18.

```sh
cd oberflaeche && npm ci && npm run bauen
cd ../app && npm ci && npm run web
```

Danach liegt die Web-App in `app/web/`. Für Android braucht es Node ab Version 24 und das Android-SDK:

```sh
cd app && npx cap sync android && cd android && ./gradlew assembleRelease
```

Ohne `app/android/signatur.properties` wird mit dem lokalen Debug-Schlüssel signiert. Die Vorlage für einen eigenen
Schlüssel ist `app/android/signatur.properties.beispiel`. Schlüssel und Passwörter gehören nicht ins Repo.

## Tests

`npm test` in `rechenkern/`, `oberflaeche/` und `app/`. Die Tests in `app/` brauchen Chrome (Pfad über `CHROME`) und
eine gebaute Web-App. Die Sollwerte des Rechenkerns stammen von einem echten Gerät.

## Bekannte Abweichungen

Siehe [Rechenkern](rechenkern/ABWEICHUNGEN.md) und [Oberfläche](oberflaeche/ABWEICHUNGEN.md).

## Schriften

Eingebettet sind Auszüge aus Rajdhani, STIX Two und IBM Plex, jeweils unter der SIL Open Font License 1.1.
Die Lizenztexte liegen in [oberflaeche/schrift/lizenzen](oberflaeche/schrift/lizenzen).
