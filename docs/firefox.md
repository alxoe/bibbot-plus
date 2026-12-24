# BibBot Plus in Firefox installieren

**Kurz gesagt:** Im normalen Firefox läuft BibBot Plus zurzeit nur bis zum nächsten Neustart. Dauerhaft geht es in Firefox ESR, der
Developer Edition und Nightly.

## „Das Add-on konnte nicht installiert werden, weil es nicht verifiziert wurde“

<img src="bilder/firefox-nicht-verifiziert.png" alt="Firefox: This add-on could not be installed because it has not been verified" width="402">

Diese Meldung ist kein Defekt des Pakets. Das normale Firefox installiert über `about:addons` nur Erweiterungen, die Mozilla signiert hat, und
BibBot Plus ist noch nicht signiert. Nimm stattdessen einen der beiden Wege hier.

## Weg 1: Normales Firefox, bis zum nächsten Neustart

![Skizze: Adresse eingeben, Temporäres Add-on laden anklicken, BibBot Plus erscheint in der Liste](bilder/firefox-laden.png)

1. [bibbot-plus-firefox.zip](https://github.com/alxoe/bibbot-plus/releases/latest/download/bibbot-plus-firefox.zip) herunterladen und **nicht** entpacken.
2. `about:debugging#/runtime/this-firefox` in die Adresszeile eingeben und die Eingabetaste drücken.
3. **Temporäres Add-on laden…** anklicken (englisch: *Load Temporary Add-on…*) und die ZIP auswählen.
4. BibBot Plus steht jetzt unter „Temporäre Erweiterungen“. Weiter bei [Einrichten](#danach-einrichten).

Nach einem Neustart von Firefox ist die Erweiterung wieder weg, dann die Schritte 2 und 3 wiederholen. Prüfe dabei auch die Einstellungen.

## Weg 2: Dauerhaft in Firefox ESR, Developer Edition oder Nightly

Nur diese Ausgaben erlauben Erweiterungen ohne Signatur.

> Die Einstellung schaltet die Signaturprüfung für **alle** Erweiterungen in diesem Firefox ab. Installiere dort nur, was du kennst.

1. `about:config` öffnen und den Warnhinweis bestätigen.
2. Nach `xpinstall.signatures.required` suchen und den Wert auf `false` stellen.
3. `about:addons` öffnen, oben auf das **Zahnrad** klicken und **Add-on aus Datei installieren…** wählen (englisch: *Install Add-on From File…*).
4. `bibbot-plus-firefox.zip` auswählen und die Installation bestätigen.

Im normalen Firefox hat dieser Wert keine Wirkung.

## Danach: Einrichten

1. Auf das Puzzleteil in der Symbolleiste klicken, dann auf **BibBot Plus** und **Einstellungen**.
2. Bibliothek suchen, Zugangsdaten eintragen, auf **Speichern** klicken und die Berechtigung für die Login-Seite erlauben.
3. Einen Bezahlartikel öffnen. Dort erscheint der Kasten von BibBot Plus.

**Es erscheint kein Kasten?** Öffne `about:addons`, dann **BibBot Plus** und den Reiter **Berechtigungen**. Dort muss der Zugriff auf die
Zeitungsseite und auf `genios.de` eingeschaltet sein. Danach die Zeitungsseite neu laden.

## Noch nicht bestätigt

Das Paket besteht Mozillas Prüfwerkzeug ohne Fehler, ein vollständiger Durchlauf in Firefox steht aber noch aus. Klappt es bei dir oder hakt es?
[Schreib uns kurz](https://github.com/alxoe/bibbot-plus/issues/new?template=fehler.yml), am besten mit deiner Firefox-Version.
