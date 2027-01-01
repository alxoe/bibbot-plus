# Firefox-Paket bei Mozilla signieren

Für den Betreuer des Projekts. Kostenlos, ohne Eintrag im Firefox-Store. Die beiden Dateien erzeugt `sh dist-signieren.sh` im Ordner `dist/`.

Jede Version muss einzeln signiert werden, immer als neue Version desselben Add-ons:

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
