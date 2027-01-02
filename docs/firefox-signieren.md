# Firefox-Paket bei Mozilla signieren

Für den Betreuer des Projekts. Kostenlos, ohne Eintrag im Firefox-Store. Die beiden Dateien erzeugt `sh dist-signieren.sh` im Ordner `dist/`.

Jede Version muss einzeln signiert werden, immer als neue Version desselben Add-ons.

## Automatisch über GitHub

### Einmal einrichten

1. Bei Mozilla [API-Schlüssel erzeugen](https://addons.mozilla.org/developers/addon/api/key/), mit dem Konto, dem BibBot Plus gehört.
2. Bei GitHub zwei Secrets anlegen, mit genau diesen Namen:
   - [Secret anlegen](https://github.com/alxoe/bibbot-plus/settings/secrets/actions/new): `AMO_API_KEY`, Inhalt ist der **JWT issuer** (`user:…`)
   - [Secret anlegen](https://github.com/alxoe/bibbot-plus/settings/secrets/actions/new): `AMO_API_SECRET`, Inhalt ist das **JWT secret**

Die Schlüssel gehören nirgendwo sonst hin, auch nicht in Issues oder Chats. Sind sie doch einmal sichtbar geworden, auf der Seite bei
Mozilla widerrufen und neue erzeugen.

### Für jede Version

1. `version` in `manifest.json` erhöhen und auf main bringen. Jede Nummer geht bei Mozilla nur einmal.
2. [Firefox-Paket signieren](https://github.com/alxoe/bibbot-plus/actions/workflows/firefox-signieren.yml) öffnen, **Run workflow**
   anklicken, main lassen und bestätigen. Der Ablauf reicht Paket und Quellcode ein und wartet bis zu fünf Stunden auf die Freigabe.
3. Dauert es länger, bricht er mit einer Meldung ab. Nach der Mail von Mozilla auf der Seite dieses Laufs **Re-run failed jobs** anklicken.
   Liegt die Version schon bei Mozilla, wird sie nur abgeholt, auch wenn sie von Hand eingereicht wurde.
4. Danach liegt bei den [Releases](https://github.com/alxoe/bibbot-plus/releases) ein Entwurf mit beiden Dateien. Text anpassen und auf
   **Publish release** klicken. Ohne diesen Klick wird nichts veröffentlicht.
   Ist der [Chrome Web Store](chrome-store.md) eingerichtet, geht das Chrome-Paket damit auch dort zur Prüfung.
5. `updates.json` aus dem Download des Laufs erst **nach** dem Release auf main bringen. Ab dann holt sich Firefox die neue Version.

Passt die signierte Datei nicht zum Stand von main, entsteht kein Entwurf. Das passiert, wenn nach dem Einreichen noch etwas auf main kam
und der Ablauf neu gestartet statt wiederholt wurde, oder wenn die Versionsnummer nicht erhöht wurde.

## Von Hand

Falls der Ablauf einmal nicht geht:

1. <https://addons.mozilla.org/developers/addons> öffnen und bei BibBot Plus auf **New Version** klicken.
2. Falls gefragt wird, **On your own** wählen, nicht „On this site“ (öffentlicher Store, dort ist `update_url` nicht erlaubt).
3. `dist/bibbot-plus-firefox.zip` hochladen. Die Warnungen zu `innerHTML` sind bekannt. Als Plattform **Firefox** wählen und dazu
   **Firefox für Android**, sobald die Version auf einem echten Handy getestet ist. Für die Installation aus der Datei ist das nicht nötig,
   Version 1.2 ließ sich ohne diese Auswahl auf Android installieren.
4. Auf die Frage nach dem Quellcode **Yes** antworten und `dist/bibbot-plus-quellcode.zip` hochladen.
5. Nach der Freigabe die signierte `.xpi` per Rechtsklick in `dist/` speichern.
6. `sh firefox-xpi.sh dist/<datei>.xpi` ausführen.
7. Release mit `bibbot-plus-chrome.zip` **und** `bibbot-plus-firefox.xpi` anlegen. Fehlt die `.xpi`, geht der Download-Link für Firefox ins Leere.
8. Erst danach `updates.json` committen und pushen. Ab dann holt sich Firefox die neue Version.

Die Kennung `bibbot-plus@alxoe.github.io` und die Adresse in `update_url` dürfen sich nach der ersten Signatur nicht mehr ändern.
