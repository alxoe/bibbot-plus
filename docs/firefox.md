# BibBot Plus in Firefox installieren

Du brauchst Firefox 140 oder neuer am Computer. Für das Handy gibt es [unten einen eigenen Abschnitt](#firefox-auf-android). Das Paket ist von Mozilla signiert, läuft also im normalen Firefox und bleibt auch nach einem Neustart.

1. Diesen Link **in Firefox** anklicken:
   [bibbot-plus-firefox.xpi](https://github.com/alxoe/bibbot-plus/releases/latest/download/bibbot-plus-firefox.xpi)
2. Fragt Firefox nach, ob GitHub ein Add-on installieren darf, zustimmen.
3. Die angezeigten Berechtigungen lesen und auf **Hinzufügen** klicken (englisch: *Add*).

**Firefox lädt die Datei nur herunter?** Dann `about:addons` öffnen, oben auf das **Zahnrad** klicken, **Add-on aus Datei installieren…** wählen
(englisch: *Install Add-on From File…*) und die heruntergeladene `.xpi` auswählen.

Hattest du BibBot Plus vorher als ZIP geladen, trägst du die Zugangsdaten möglicherweise einmal neu ein.

## Danach: Einrichten

1. Auf das Puzzleteil in der Symbolleiste klicken, dann auf **BibBot Plus** und **Einstellungen**.
2. Bibliothek suchen, Zugangsdaten eintragen, auf **Speichern** klicken und die Berechtigung für die Login-Seite erlauben.
3. Einen Bezahlartikel öffnen. Dort erscheint der Kasten von BibBot Plus.

**Es erscheint kein Kasten?** Öffne `about:addons`, dann **BibBot Plus** und den Reiter **Berechtigungen**. Dort muss der Zugriff auf die
Zeitungsseite und auf `genios.de` eingeschaltet sein. Danach die Zeitungsseite neu laden.

## Updates

Neue Versionen installiert Firefox von selbst, normalerweise innerhalb eines Tages. Sofort geht es unter `about:addons` über das Zahnrad und
**Auf Updates überprüfen** (englisch: *Check for Updates*).

## Firefox auf Android

> **Noch nicht auf einem echten Gerät getestet.** Code und Seiten sind für Android vorbereitet, aber ob alles klappt, wissen wir erst mit
> Rückmeldungen. Das gilt ab Version 1.3, ältere sind nicht für das Handy angepasst.

Du brauchst Firefox 142 oder neuer. Auf iPhone und iPad geht es nicht, Firefox kann dort keine Erweiterungen installieren.

### Installieren

BibBot Plus steht nicht im Firefox-Store, deshalb wird die Datei von Hand installiert:

1. In Firefox auf dem Handy [bibbot-plus-firefox.xpi](https://github.com/alxoe/bibbot-plus/releases/latest/download/bibbot-plus-firefox.xpi)
   herunterladen. Bietet Firefox gleich die Installation an, zustimmen und weiter bei „Einrichten“.
2. Im Firefox-Menü **Einstellungen** öffnen, ganz unten **Über Firefox** antippen und dort **fünfmal schnell auf das Firefox-Logo** tippen,
   bis „Debug-Menü aktiviert“ erscheint.
3. Zurück in die **Einstellungen**. Dort steht jetzt **Erweiterung aus Datei installieren** (englisch: *Install extension from file*).
   Fehlt der Eintrag später wieder, Schritt 2 wiederholen.
4. Die heruntergeladene `.xpi` auswählen und der Installation zustimmen.

### Einrichten und benutzen

- **BibBot öffnen:** Auf dem Handy gibt es kein BibBot-Symbol neben der Adresszeile. Öffne das Firefox-Menü, dann **Erweiterungen** und
  **BibBot Plus**. Dort stehen auch die **Einstellungen**.
- **Zugangsdaten** auf dem Handy neu eintragen. Firefox für Android gleicht die Einstellungen von Erweiterungen nicht mit dem Computer ab.
- **Anmeldung:** Verlangt die Bibliothek eine Eingabe, tippe im orangen Kasten auf **Zum geöffneten Tab**. Danach kommt der Artikel von allein
  wieder nach vorn, sobald der Text gefunden ist.
- **Firefox offen lassen**, bis der Artikel da ist. Wechselst du in eine andere App oder ist der Speicher knapp, kann Android die Suche
  abbrechen. Dann die Zeitungsseite neu laden.
- **Private Tabs:** Dort läuft BibBot nur, wenn du es unter Firefox-Menü, **Erweiterungen**, **Erweiterungen verwalten**, **BibBot Plus** erlaubst.

### Verbindungsfehler im Tab der Bibliothek

Meldet Firefox „Verbindung fehlgeschlagen“ oder „Server nicht gefunden“, liegt es meist am Handy oder am Netz und nicht an BibBot:

1. Öffne die Login-Seite deiner Bibliothek von Hand in einem neuen Tab. Kommt derselbe Fehler, hat BibBot damit nichts zu tun.
2. Zwischen WLAN und mobilen Daten wechseln.
3. VPN, Werbeblocker und **Privates DNS** (Android-Einstellungen, Netzwerk) probeweise ausschalten.

Geht die Seite von Hand, aber nicht mit BibBot, [schreib uns bitte](https://github.com/alxoe/bibbot-plus/issues/new?template=fehler.yml) mit
Handy, Firefox-Version und Bibliothek.

## Meldung „nicht verifiziert“

Diese Meldung (*has not been verified*) kommt bei den alten ZIP-Dateien bis Version 1.2. Nimm stattdessen die `.xpi` von oben.

Klappt etwas nicht? [Schreib uns kurz](https://github.com/alxoe/bibbot-plus/issues/new?template=fehler.yml), am besten mit deiner Firefox-Version.
