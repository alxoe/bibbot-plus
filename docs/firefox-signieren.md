# Firefox-Paket bei Mozilla signieren

Für den Betreuer des Projekts. Kostenlos, ohne Eintrag im Firefox-Store. Die beiden Dateien erzeugt `sh dist-signieren.sh` im Ordner `dist/`.

1. <https://addons.mozilla.org/developers/> öffnen und mit einem Mozilla-Konto anmelden oder eins anlegen.
2. **Submit a New Add-on** anklicken. Mozillas Vereinbarung lesen und, wenn sie passt, zustimmen.
3. Bei der Verteilung **On your own** wählen. Wichtig: nicht „On this site“, das wäre der öffentliche Store.
4. `dist/bibbot-plus-firefox.zip` hochladen. Warnungen zu `innerHTML` sind bekannt und kein Hindernis.
5. Als Plattform nur **Firefox** wählen, nicht Android.
6. Auf die Frage nach dem Quellcode **Yes** antworten und `dist/bibbot-plus-quellcode.zip` hochladen.
7. Auf die Mail von Mozilla warten. Danach unter **My Add-ons** die Version öffnen und die signierte Datei (`.xpi`) speichern.

Danach die `.xpi` als `bibbot-plus-firefox.xpi` an das Release hängen und in `updates.json` eintragen. Ab der nächsten Version aktualisiert sich
Firefox damit von selbst. Jede weitere Version muss ebenfalls signiert werden, immer als neue Version desselben Add-ons.

Die Kennung `bibbot-plus@alxoe.github.io` und die Adresse in `update_url` dürfen sich nach der ersten Signatur nicht mehr ändern.
