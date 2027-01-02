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
2. Ort oder Namen deiner Bibliothek eintippen und auswählen. Fragt Firefox nach dem Zugriff auf die Login-Seite, auf **Erlauben** klicken.
3. Zugangsdaten eintragen und auf **Speichern** klicken. Die Daten im Bild sind erfunden.

   <img src="bilder/einstellungen.png" alt="Einstellungen: Bibliothek auswählen, Ausweisnummer und Passwort eintragen, Speichern" width="480">

4. Einen Bezahlartikel öffnen. Dort erscheint der Kasten von BibBot Plus.

**Es erscheint kein Kasten?** Öffne `about:addons`, dann **BibBot Plus** und den Reiter **Berechtigungen**. Dort muss der Zugriff auf die
Zeitungsseite und auf `genios.de` eingeschaltet sein. Danach die Zeitungsseite neu laden.

## Updates

Neue Versionen installiert Firefox von selbst, normalerweise innerhalb eines Tages. Sofort geht es unter `about:addons` über das Zahnrad und
**Auf Updates überprüfen** (englisch: *Check for Updates*).

## Firefox auf Android

> **Im Emulator getestet, noch nicht auf einem echten Handy.** Mit Firefox 162 auf Android 12 klappten Installation, Einrichtung, Anmeldung,
> Suche und das Einsetzen des Artikels, aber nur mit nachgebauten Seiten. Ob echte Zeitungen und Bibliotheken auf dem Handy mitspielen,
> wissen wir erst mit [deiner Rückmeldung](#hilf-uns-beim-testen). Für das Handy angepasst ist BibBot Plus ab Version 1.3.

Du brauchst Firefox 142 oder neuer. Auf iPhone und iPad geht es nicht, Firefox kann dort keine Erweiterungen installieren.

### Installieren

BibBot Plus steht nicht im Firefox-Store, deshalb wird die Datei von Hand installiert:

1. In Firefox auf dem Handy [bibbot-plus-firefox.xpi](https://github.com/alxoe/bibbot-plus/releases/latest/download/bibbot-plus-firefox.xpi)
   antippen und **Herunterladen** wählen. Anders als am Computer installiert Firefox die Datei dabei noch nicht.
2. Im Firefox-Menü **Einstellungen** öffnen, ganz unten **Über Firefox** antippen und dort **fünfmal schnell auf das Firefox-Logo** tippen,
   bis „Debug-Menü aktiviert“ erscheint.
3. Zurück in die **Einstellungen**. Dort steht jetzt **Erweiterung aus Datei installieren** (englisch: *Install extension from file*).
   Fehlt der Eintrag später wieder, Schritt 2 wiederholen.

   <img src="bilder/android-installieren-1.png" alt="Schritt 2: unter Über Firefox fünfmal auf das Logo tippen. Schritt 3: in den Einstellungen Erweiterung aus Datei installieren antippen" width="520">

4. Die heruntergeladene `.xpi` auswählen. Siehst du sie nicht, tippe oben links auf das Menü und dann auf **Downloads**.
5. Auf **Hinzufügen** tippen.

   <img src="bilder/android-installieren-2.png" alt="Schritt 4: die Datei bibbot-plus-firefox.xpi auswählen. Schritt 5: auf Hinzufügen tippen" width="520">

BibBot Plus bleibt auch nach einem Neustart von Firefox installiert. Neue Versionen findet Firefox auf Android über dieselbe Adresse wie am
Computer. Ob es sie zuverlässig von selbst installiert, ist noch nicht geprüft.

### Einrichten und benutzen

1. Im Firefox-Menü (drei Punkte) **Erweiterungen** antippen, dann das **Zahnrad** neben **BibBot Plus**.
2. Bibliothek suchen und auswählen. Firefox fragt nach dem Zugriff auf die Login-Seite: **Erlauben**.
3. Zugangsdaten eintragen und **Speichern**. Das ist auch nötig, wenn BibBot am Computer schon eingerichtet ist, denn Firefox für Android
   gleicht die Einstellungen von Erweiterungen nicht ab.

<img src="bilder/android-einrichten.png" alt="1. Zahnrad neben BibBot Plus antippen, 2. Zugriff auf die Login-Seite erlauben, 3. Zugangsdaten eintragen und speichern" width="780">

Gut zu wissen:

- **BibBot öffnen:** Auf dem Handy gibt es kein BibBot-Symbol neben der Adresszeile. Öffne das Firefox-Menü, dann **Erweiterungen** und
  **BibBot Plus**.
- **Anmeldung:** Verlangt die Bibliothek eine Eingabe, tippe im orangen Kasten auf **Zum geöffneten Tab**. Danach kommt der Artikel von allein
  wieder nach vorn, sobald der Text gefunden ist.
- **Firefox offen lassen**, bis der Artikel da ist. Wechselst du in eine andere App oder ist der Speicher knapp, kann Android die Suche
  abbrechen. Dann die Zeitungsseite neu laden.
- **Private Tabs:** Dort läuft BibBot nur, wenn du es unter Firefox-Menü, **Erweiterungen**, **Erweiterungen verwalten**, **BibBot Plus** erlaubst.

### Hilf uns beim Testen

Das dauert etwa zehn Minuten:

1. Wie oben installieren und einrichten. Erlaube dabei den Zugriff auf die Login-Seite deiner Bibliothek.
2. Im Firefox-Menü **Erweiterungen**, **BibBot Plus** und dann **Hilf testen** antippen und zwei oder drei Zeitungen testen.
   Der [Testmodus](community-test.md) ruft dabei keine Artikel aus deinem Kontingent ab.
3. Einen Bezahlartikel normal öffnen und warten, bis der Text erscheint.
4. Einmal während der Suche kurz in eine andere App wechseln und zurückkommen.

[Schreib uns](https://github.com/alxoe/bibbot-plus/discussions/12), wie weit du gekommen bist, auch wenn alles klappt. Uns helfen: Handy,
Android-Version, Firefox-Version, Bibliothek, Zeitung, und bei welchem Schritt es hakte. Bitte nie Ausweisnummer oder Passwort mitschicken,
auch nicht auf Screenshots.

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
