# Entwicklung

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
