# Hilfe zur Anmeldung

BibBot meldet sich mit deinen gespeicherten Zugangsdaten bei deiner Bibliothek an und sucht den Artikel in der Pressedatenbank. Dafür öffnet
er **im Hintergrund einen neuen Tab**. Meist musst du dort nichts tun, der Tab schließt sich von allein, sobald der Artikel gefunden ist.

![BibBot zeigt den aktuellen Schritt und weist auf den Tab im Hintergrund hin](bilder/hinweis-tab.png)

**Beim ersten Mal und immer dann, wenn die Sitzung abgelaufen ist**, kann die Bibliothek eine Anmeldung oder Bestätigung verlangen. Das ist
normal und kommt immer wieder vor. Sobald BibBot es erkennt:

- erscheint auf der Zeitungsseite ein **orangefarbener Kasten**, der sagt, was zu tun ist
- steht am BibBot-Symbol im Browser ein **!** (am Computer, in Firefox für Android gibt es kein Symbol)

![Oranger Kasten mit der Bitte, die Nutzungsbedingungen zu bestätigen](bilder/hinweis-bestaetigen.png)

Klicke auf **Zum geöffneten Tab**, erledige den Schritt dort und lass die Zeitungsseite offen. BibBot macht danach von allein weiter und
wartet bis zu 15 Minuten. Geht es nicht weiter, lade die Zeitungsseite neu.

## Hessen

Gilt für alle Bibliotheken der eBibliotheken Hessen, zum Beispiel Frankfurt, Wiesbaden, Kassel oder Darmstadt.

### 1. Anmeldung

Bibliothek, Ausweisnummer und Passwort trägt BibBot selbst ein, wenn sie in den Einstellungen gespeichert sind.

<img src="bilder/hessen-anmeldung.png" alt="Anmeldeseite der eBibliotheken Hessen" width="380">

Bleibt diese Seite stehen, hat die Anmeldung nicht geklappt. Prüfe in den BibBot-Einstellungen die Bibliothek, die Ausweisnummer und das
Passwort. Es sind dieselben Daten wie auf der Seite deiner Bibliothek. Auch ein abgelaufener Ausweis kann der Grund sein.

### 2. Nutzungsbedingungen bestätigen

Nach der Anmeldung kann diese Seite erscheinen:

<img src="bilder/hessen-bestaetigung.png" alt="Seite: Bestätigung erforderlich, mit zwei Häkchen und dem Knopf Bestätigen und Weiter" width="380">

1. Beide Häkchen setzen.
2. Auf **Bestätigen & Weiter** klicken.
3. Zurück zur Zeitungsseite. BibBot sucht den Artikel jetzt von allein.

BibBot bestätigt diese Seite absichtlich nicht selbst, denn es sind Bedingungen, denen du zustimmst.

## Andere Bibliotheken

Der Ablauf hängt davon ab, wie deine Bibliothek angebunden ist. BibBot füllt die Anmeldung jeweils mit den gespeicherten Daten aus. So ist es im
Programm hinterlegt, **selbst getestet ist bisher nur Frankfurt**. Aus Hanau, Berlin (VÖBB) und
Hamburg (HÖB) wurde gemeldet, dass es klappt:

| Bibliotheken | Was im Tab passiert |
| --- | --- |
| Viele Stadtbibliotheken mit eigenem Genios-Zugang | Anmeldung direkt bei Genios. Die Häkchen für Nutzungsbedingungen und Datenschutz setzt BibBot dort mit |
| Bibliotheksverbünde bei Genios | wie oben, vorher wird deine Bibliothek aus einer Liste gewählt |
| Berlin (VÖBB), München, Nürnberg | Anmeldung auf der Seite der Bibliothek, danach Weiterleitung zur Datenbank |
| Düsseldorf | Anmeldung bei der Bibliothek, gesucht wird in Nexis statt in Genios |
| Hochschulen und Landesbibliotheken | Anmeldung mit dem Konto der Hochschule oder Bibliothek |

Bleibt der Tab stehen oder verlangt etwas, dann melde dich dort von Hand an oder löse die Sicherheitsabfrage (Captcha). Geht es danach nicht weiter,
lade die Zeitungsseite neu.

**Sieht es bei dir anders aus?** [Schreib kurz, was deine Bibliothek verlangt](https://github.com/alxoe/bibbot-plus/issues/new?template=bibliothek.yml),
gern mit Bildschirmfoto. Dann kommt es hier dazu und BibBot kann genauer darauf hinweisen. Bitte vorher Ausweisnummer, Passwort und Namen unkenntlich machen.
