# BibBot Plus

**Zeitungsartikel hinter der Paywall über die eigene Bibliothek lesen, mit Login für alle 139 Bibliotheken der
eBibliotheken Hessen** (Frankfurt, Wiesbaden, Kassel, Darmstadt, Offenbach, Hanau, Gießen, Marburg, Fulda und viele mehr).

![So funktioniert es: 1. Artikel mit Bezahlschranke, 2. BibBot fragt deine Bibliothek, 3. Artikel lesen](docs/bilder/ablauf.png)

BibBot ist eine Browser-Erweiterung für Chrome und Firefox. Sie sucht einen Bezahlartikel in der Pressedatenbank Genios, zu der
deine Bibliothek Zugang hat, und setzt den Text in die Zeitungsseite ein. Du brauchst nur einen gültigen Bibliotheksausweis.

**[Herunterladen](#download)** | **[Einrichten](#einrichtung)** | **[Zeitungen](#zeitungen)** | **[Mitmachen](#mitmachen)**

⭐ **Hilft dir BibBot Plus? Dann gib dem Projekt oben rechts einen Stern.** So finden es auch andere Leser und Bibliotheken.

> Inoffizielle Variante von [BibBot](https://github.com/stefanw/bibbot) von Stefan Wehrmeyer mit Schwerpunkt Hessen.
> Der Hessen-Login ist dem Originalprojekt als [PR 761](https://github.com/stefanw/bibbot/pull/761) angeboten.
> Alle Bibliotheken außerhalb Hessens aus dem Original sind weiterhin enthalten.

*English: browser extension that reads paywalled German news articles through your public library's Genios press database.
This variant adds the shared login of the 139 libraries in Hesse, Germany, that take part in eBibliotheken Hessen, including Frankfurt.*

## Download

| Browser | Paket |
| --- | --- |
| Chrome, Edge, Brave, Vivaldi | [bibbot-plus-chrome.zip](https://github.com/alxoe/bibbot-plus/releases/latest/download/bibbot-plus-chrome.zip) |
| Firefox ab Version 140 | [bibbot-plus-firefox.xpi](https://github.com/alxoe/bibbot-plus/releases/latest/download/bibbot-plus-firefox.xpi) (von Mozilla signiert) |

Alle Versionen stehen unter [Releases](https://github.com/alxoe/bibbot-plus/releases).
Ist das originale BibBot installiert, dieses vorher deaktivieren, sonst arbeiten beide gleichzeitig.

### Installation in Chrome, Edge und Brave

1. `bibbot-plus-chrome.zip` herunterladen und in einen Ordner entpacken, der dort liegen bleibt.
2. `chrome://extensions` öffnen (Edge: `edge://extensions`) und oben rechts den **Entwicklermodus** einschalten.
3. **Entpackte Erweiterung laden** anklicken und den Ordner auswählen.

### Installation in Firefox

1. [bibbot-plus-firefox.xpi](https://github.com/alxoe/bibbot-plus/releases/latest/download/bibbot-plus-firefox.xpi) **in Firefox** anklicken.
2. Der Installation zustimmen.

Das Paket ist von Mozilla signiert. Firefox auf Android läuft im Emulator, auf echten Handys suchen wir Tester:
[Anleitung für Android](docs/firefox.md#firefox-auf-android). Falls Firefox die Datei nur herunterlädt oder nichts passiert: [Anleitung für Firefox](docs/firefox.md)

### Updates

**Neueste Version herunterladen:**
[Chrome, Edge, Brave, Vivaldi](https://github.com/alxoe/bibbot-plus/releases/latest/download/bibbot-plus-chrome.zip) |
[Firefox](https://github.com/alxoe/bibbot-plus/releases/latest/download/bibbot-plus-firefox.xpi) |
[Was ist neu?](https://github.com/alxoe/bibbot-plus/releases/latest)

- **Chrome, Edge, Brave, Vivaldi:** ZIP in denselben Ordner entpacken wie bisher (vorhandene Dateien ersetzen) und auf
  `chrome://extensions` bei BibBot Plus auf den Neu-laden-Pfeil klicken. Die Einstellungen bleiben erhalten.
- **Firefox:** nichts zu tun, neue Versionen installiert Firefox von selbst.

In Chrome und verwandten Browsern sieht die Erweiterung einmal am Tag von selbst bei GitHub nach. Gibt es eine neue Version, erscheint eine rote **1** am BibBot-Symbol, ein
Klick darauf zeigt den Knopf **Aktualisieren**. Einspielen muss man sie von Hand, abschalten kann man die Prüfung in den Einstellungen.

Die installierte Version steht oben in den Einstellungen der Erweiterung, die neueste unter
[Releases](https://github.com/alxoe/bibbot-plus/releases/latest). Wer ein GitHub-Konto hat, kann sich benachrichtigen lassen: hier
oben auf **Watch**, dann **Custom** und **Releases**.

### Einrichtung

1. In den Einstellungen der Erweiterung den Ort eintippen und die eigene Bibliothek aus der Liste wählen.
2. Ausweisnummer und Passwort eintragen.
3. Auf **Speichern** klicken und die Berechtigung für die Login-Seite erlauben.

<img src="docs/bilder/bibliothek-suchen.png" alt="Bibliothek suchen: Schon nach wenigen Buchstaben erscheinen die passenden Orte" width="560">

Beim ersten Artikel und immer wieder, wenn die Sitzung abgelaufen ist, kann die Bibliothek eine Anmeldung oder Bestätigung verlangen. BibBot zeigt
dann auf der Zeitungsseite einen orangen Hinweis mit Knopf zum geöffneten Tab. **[Hilfe zur Anmeldung mit Bildern](docs/anmeldung.md)**

<img src="docs/bilder/hinweis-bestaetigen.png" alt="Oranger Hinweis auf der Zeitungsseite mit dem Knopf Zum geöffneten Tab" width="560">

Soll BibBot nicht jeden Bezahlartikel automatisch suchen, schalte unter **Weitere Einstellungen** die Suche von Hand ein. Dann steht im Artikel
ein Knopf, und gesucht wird erst nach einem Klick darauf.

Hast du bei einer Zeitung ein Abo, oder macht BibBot dort Probleme? Klicke auf der Zeitungsseite auf das BibBot-Symbol und dann auf
**Auf dieser Seite deaktivieren**. Alle abgeschalteten Seiten stehen unter **Weitere Einstellungen** und lassen sich dort wieder einschalten.

Die Zugangsdaten liegen unverschlüsselt im Speicher des Browsers und werden nur auf der Login-Seite der Bibliothek oder der Pressedatenbank
eingetragen. Ist die Synchronisierung des Browsers eingeschaltet, kann er sie an deine anderen Geräte übertragen. Mehr dazu: [Datenschutz](docs/datenschutz.md)

## Mitmachen

BibBot Plus lebt davon, dass Menschen mit verschiedenen Ausweisen und Zeitungen es ausprobieren. Programmieren muss man dafür nicht können:

| Was hilft | So geht es |
| --- | --- |
| ⭐ **Stern geben** | oben rechts auf der Projektseite auf **Star** klicken, damit andere das Projekt finden |
| 🧪 **Zeitungen testen** | [Beim Community-Test mitmachen](docs/community-test.md) (ab Version 1.3): ein paar Klicks, ohne Artikel aus deinem Kontingent abzurufen |
| 📚 **Bibliothek testen** | [Kurz schreiben, ob es mit deiner Bibliothek klappt](https://github.com/alxoe/bibbot-plus/issues/new?template=bibliothek.yml), auch wenn alles läuft. Bestätigt sind bisher Frankfurt, Hanau, Berlin (VÖBB) und Hamburg (HÖB) |
| 📰 **Zeitung vorschlagen** | [Link zu einem Bezahlartikel schicken](https://github.com/alxoe/bibbot-plus/issues/new?template=zeitung.yml). Die Zeitung muss in Genios stehen |
| 🐞 **Problem melden** | [Fehler beschreiben](https://github.com/alxoe/bibbot-plus/issues/new?template=fehler.yml), am besten mit Link zum Artikel |
| 💬 **Fragen und Ideen** | [In den Discussions schreiben](https://github.com/alxoe/bibbot-plus/discussions) |
| 📣 **Weitersagen** | Freunden, im Kollegenkreis oder in deiner Bibliothek davon erzählen |

Du arbeitest in einer Bibliothek und möchtest, dass euer Zugang unterstützt wird? Melde dich gern, ein Hinweis zum Anmeldeweg reicht für den Anfang.
Änderungen am Code sind als Pull Request willkommen, der Aufbau steht unter [Development](#development).

Bitte nie Ausweisnummer oder Passwort mitschicken, alles dort ist öffentlich.

## Bibliotheken in Hessen

Der Login läuft über [login.ebibliotheken-hessen.de](https://login.ebibliotheken-hessen.de/). Mit einem echten Ausweis getestet ist bisher
**Frankfurt**, aus **Hanau** wurde gemeldet, dass es klappt. Bei den anderen ist geprüft, dass die Erweiterung auf der Login-Seite die richtige Bibliothek auswählt. Welche Zeitungen
verfügbar sind, hängt vom Genios-Paket ab (Stand der Liste: 23.12.2026).

<details>
<summary><b>Alle 139 Bibliotheken anzeigen</b></summary>

- **Alsbach-Hähnlein:** Gemeindebüchereien Alsbach und Hähnlein
- **Alsfeld:** Stadtbücherei Alsfeld
- **Babenhausen:** Stadtbücherei Babenhausen
- **Bad Arolsen:** Christine-Brückner-Bücherei
- **Bad Camberg:** Stadtbücherei Bad Camberg
- **Bad Hersfeld:** Bad Hersfeld, Konrad-Duden-Stadtbibliothek
- **Bad Homburg:** Stadtbibliothek Bad Homburg
- **Bad Nauheim:** Stadtbücherei Bad Nauheim
- **Bad Schwalbach:** Rheingau-Taunus-Kreis, Stadtbücherei Bad Schwalbach
- **Bad Soden am Taunus:** Stadtbücherei Bad Soden am Taunus
- **Bad Vilbel:** Stadtbibliothek Bad Vilbel
- **Bad Wildungen:** Stadtbücherei Bad Wildungen
- **Baunatal:** Stadtbücherei Baunatal
- **Bensheim:** Stadtbibliothek Bensheim
- **Bickenbach:** Gemeindebücherei Bickenbach
- **Bischofsheim:** Bücherei Bischofsheim
- **Borken:** Schwalm-Eder-West
- **Bruchköbel:** Stadtbibliothek Bruchköbel
- **Büdingen:** Stadtbücherei Büdingen
- **Darmstadt:** Darmstadt, Campus Marienhöhe gGmbH/Schulmediothek, Stadtbibliothek Darmstadt
- **Dieburg:** Stadtbibliothek Dieburg
- **Dietzenbach:** Stadtbücherei Dietzenbach
- **Dillenburg:** Stadtbücherei Dillenburg
- **Dreieich:** Dreieich, Stadtbücherei
- **Echzell:** Gemeindebücherei Echzell
- **Egelsbach:** Egelsbach, Gemeindebücherei
- **Eltville:** Mediathek Eltville
- **Erbach:** Kath. öffentliche Bücherei St. Sophia Erbach, Stadtbücherei Erbach
- **Erlensee:** Stadtbücherei Erlensee
- **Erzhausen:** Erzhausen, Gemeindebücherei
- **Eschborn:** Stadtbücherei Eschborn
- **Eschwege:** Rolf-Hochhuth-Stadtbibliothek Eschwege
- **Espenau:** Gemeindebücherei Espenau
- **Felsberg:** Felsberg
- **Flörsheim am Main:** Stadtbücherei Flörsheim
- **Frankenberg:** Stadtbücherei Frankenberg
- **Frankfurt am Main:** Frankfurt, Stadtbücherei
- **Friedberg:** Friedberg, Bibliothekszentrum Klosterbau
- **Friedrichsdorf:** Stadtbücherei Friedrichsdorf
- **Fulda:** Fulda, Hochschul-, Landes- und Stadtbibliothek
- **Fuldatal:** Gemeindebücherei Fuldatal-Ihringshausen
- **Geisenheim:** Stadtbücherei Geisenheim
- **Gelnhausen:** Stadtbücherei Gelnhausen
- **Gernsheim:** Stadtücherei der Schöfferstadt Gernsheim
- **Gießen:** Stadtbibliothek Gießen
- **Griesheim:** Stadtbücherei Griesheim
- **Groß-Gerau:** Stadtbücherei Groß-Gerau
- **Groß-Umstadt:** UmStadtBücherei Groß-Umstadt
- **Groß-Zimmern:** Gemeindebücherei Groß-Zimmern
- **Großkrotzenburg:** Gemeindebücherei Großkrotzenburg
- **Gudensberg:** Mediothek Gudensberg
- **Haiger:** Stadtbücherei Haiger
- **Hanau:** Hanau, Stadtbibliothek
- **Hattersheim:** Stadtbücherei Hattersheim
- **Heppenheim:** Stadtbücherei Heppenheim
- **Herborn:** Herborn, Stadtbücherei
- **Heusenstamm:** Stadtbücherei Heusenstamm
- **Hofgeismar:** Stadtbücherei Hofgeismar
- **Hofheim:** Stadtbücherei Hofheim
- **Homberg/Efze:** Stadtbücherei Homberg
- **Hünfeld:** Stadtbibliothek Hünfeld
- **Hungen:** Stadtbücherei Hungen
- **Hünstetten-Wallrabenstein:** Gemeinde- und Schulbücherei Wallrabenstein
- **Idstein:** Stadtbücherei Idstein
- **Karben:** Stadtbücherei Karben
- **Kassel:** Bücherei Kirchditmold e. V., Kassel, Stadtbibliothek, Kassel, Universitätsbibliothek, Landesbibliothek und Murhardsche Bibliothek der Stadt Kassel, Kassel-Landkreis
- **Kelkheim:** Stadtbücherei Kelkheim
- **Kelsterbach:** Stadt- und Schulbibliothek Kelsterbach
- **Kiedrich:** Gemeindebücherei Kiedrich
- **Korbach:** Korbach, Stadtbücherei
- **Kriftel:** Gemeindebücherei Kriftel
- **Kronberg im Taunus:** Stadtbücherei Kronberg
- **Langen:** Stadtbücherei Langen
- **Lauterbach:** Lauterbach, Stadtbücherei
- **Liederbach:** Bücherei Liederbach
- **Lohfelden:** Gemeinde- und Schulbücherei Lohfelden
- **Lollar:** Stadt- und Schulmediothek Clemens-Brentano-Europaschule Lollar/Staufenberg
- **Maintal:** Bücherei Bischofsheim (Maintal)
- **Marburg:** Stadtbücherei Marburg
- **Melsungen:** Stadtbücherei Melsungen
- **Mörfelden-Walldorf:** Stadtbücherei Mörfelden
- **Mühlheim am Main:** Stadtbücherei Mühlheim
- **Münster:** Bücherei Münster
- **Nauheim:** Bücherei Nauheim
- **Neu-Anspach:** Stadtbücherei Neu-Anspach
- **Neu-Isenburg:** Stadtbibliothek Neu-Isenburg
- **Neustadt (Hessen):** Stadtbücherei Neustadt
- **Nidda:** Nidda, Stadtbibliothek
- **Niddatal:** Stadtbücherei Niddatal
- **Nidderau:** Stadtbücherei Nidderau
- **Niestetal:** Gemeindebücherei Niestetal
- **Ober-Ramstadt:** Stadtbücherei Ober-Ramstadt
- **Obertshausen:** Stadtbücherei Obertshausen
- **Oberursel:** Stadtbücherei Oberursel
- **Offenbach am Main:** Stadtbibliothek Offenbach
- **Petersberg:** Petersberg, Rathausbücherei
- **Pfungstadt:** Stadtbibliothek Pfungstadt
- **Pohlheim:** Stadtbücherei Pohlheim
- **Raunheim:** Stadt Raunheim - Mediathek
- **Reinheim:** Stadtbücherei Reinheim
- **Riedstadt:** Georg-Büchner-Bücherei Riedstadt
- **Rodenbach:** Medientreff Gemeindebücherei Rodenbach
- **Rödermark:** Stadtbücherei Rödermark
- **Rodgau:** Stadtbücherei Rodgau
- **Rosbach v.d. Höhe:** Stadtbücherei Rosbach
- **Roßdorf:** Gemeindebücherei Roßdorf
- **Rotenburg/Fulda:** Medienzentrum Hersfeld-Rotenburg
- **Rüsselsheim:** Stadtbücherei Rüsselsheim
- **Schlitz:** Stadtbücherei Schlitz
- **Schlüchtern:** Schlüchtern, Weitzelbücherei
- **Schöneck:** Ortsteilbücherei Kilianstädten
- **Schotten:** Stadtbibliothek Schotten
- **Schwalbach a. Ts.:** Stadtbücherei Schwalbach a. Ts.
- **Schwalmstadt:** Schwalmstadt, Stadtbücherei
- **Seeheim-Jugenheim:** Seeheim-Jugenheim, Mediathek
- **Seligenstadt:** Stadtbücherei Seligenstadt
- **Stadtallendorf:** Stadtbücherei Stadtallendorf
- **Steinbach:** Stadtbücherei Steinbach
- **Sulzbach im Taunus:** Evangelische Öffentliche Bücherei Sulzbach im Taunus
- **Taunusstein:** Stadtbücherei Taunusstein
- **Trebur:** Bücherei Trebur
- **Usingen:** Stadtbücherei Usingen
- **Vellmar:** Stadtbücherei Vellmar
- **Viernheim:** Stadtbibliothek Viernheim
- **Walluf:** Bücherei Walluf
- **Weilburg:** Kreis- und Stadtbücherei Weilburg
- **Weiterstadt:** Stadtbücherei Weiterstadt
- **Wetzlar:** IMeNS-Zentrale, Wetzlar, Stadtbibliothek
- **Wiesbaden:** Hochschul-und Landesbibliothek RheinMain, Wiesbaden, Stadtbibliotheken Wiesbaden
- **Witzenhausen:** Stadtbücherei Witzenhausen
- **Zwingenberg:** Stadtbücherei Zwingenberg

</details>

## Zeitungen

79 Nachrichtenseiten, darunter aus Hessen das Darmstädter Echo (echo-online.de) und die F.A.Z. (faz.net).

<details>
<summary><b>Alle Seiten anzeigen</b></summary>

aachener-zeitung.de, aargauerzeitung.ch, abendblatt.de, abendzeitung-muenchen.de, aerztezeitung.de, appenzellerzeitung.ch, augsburger-allgemeine.de, berliner-zeitung.de, bernerzeitung.ch, businessinsider.de, capital.de, derbund.ch, diepresse.com, dnn.de, echo-online.de, falter.at, faz.net, freiepresse.de, freizeit.at, ga.de, geo.de, handelsblatt.com, haz.de, heise.de, idowa.de, insuedthueringen.de, iz.de, kleinezeitung.at, ksta.de, kurier.at, landbote.ch, lr-online.de, luzernerzeitung.ch, lvz.de, mainpost.de, manager-magazin.de, maz-online.de, mittelbayerische.de, mopo.de, morgenpost.de, moz.de, mz.de, nachrichten.at, nn.de, nordkurier.de, noz.de, nwzonline.de, nzz.ch, ostsee-zeitung.de, otz.de, rp-online.de, ruhrnachrichten.de, rundschau-online.de, saarbruecker-zeitung.de, saechsische.de, shz.de, sn.at, spiegel.de, stern.de, stimme.de, stuttgarter-nachrichten.de, stuttgarter-zeitung.de, sueddeutsche.de, swp.de, sz-magazin.sueddeutsche.de, tagblatt.ch, tagblatt.de, tagesanzeiger.ch, tagesspiegel.de, thueringer-allgemeine.de, thurgauerzeitung.ch, toggenburgertagblatt.ch, waz.de, welt.de, wilerzeitung.ch, wiwo.de, zeit.de, zofingertagblatt.ch, zugerzeitung.ch

</details>

### Noch nicht dabei

Diese Zeitungen wurden gewünscht, BibBot Plus kann sie aber noch nicht. Die Nummern führen zu den Anfragen im Original-BibBot
(Stand: 02.01.2027).

**Lässt sich ergänzen**

| Zeitung | Warum | Anfrage |
| --- | --- | --- |
| Automobilwoche | steht in Genios, Regel für die Seite fehlt | [411](https://github.com/stefanw/bibbot/issues/411) |
| Badische Neueste Nachrichten (bnn.de) | steht in Genios, aber der Vorspann weicht von der Druckfassung ab, so findet die Suche nichts | [741](https://github.com/stefanw/bibbot/issues/741) |
| Börsen-Zeitung | steht in Genios, Regel für die Seite fehlt | [736](https://github.com/stefanw/bibbot/issues/736) |
| Braunschweiger Zeitung | steht in Genios, Regel für die Seite fehlt | [172](https://github.com/stefanw/bibbot/issues/172), [361](https://github.com/stefanw/bibbot/issues/361) |
| Cicero | steht in Genios, Regel für die Seite fehlt | [414](https://github.com/stefanw/bibbot/issues/414) |
| Die Glocke | steht in Genios, Regel für die Seite fehlt | [279](https://github.com/stefanw/bibbot/issues/279) |
| Kieler Nachrichten, Segeberger Zeitung | stehen in Genios, Regel für die Seite fehlt | [148](https://github.com/stefanw/bibbot/issues/148) |
| Kreiszeitung | steht in Genios, kostenpflichtig ist laut Anfrage aber nur das E-Paper | [552](https://github.com/stefanw/bibbot/issues/552) |
| Neue Westfälische | steht in Genios, Regel für die Seite fehlt | [441](https://github.com/stefanw/bibbot/issues/441), [483](https://github.com/stefanw/bibbot/issues/483) |
| Rhein-Zeitung | steht in Genios, Regel für die Seite fehlt | [94](https://github.com/stefanw/bibbot/issues/94) |
| Stiftung Warentest (test.de) | steht in Genios, Regel für die Seite fehlt | [500](https://github.com/stefanw/bibbot/issues/500), [601](https://github.com/stefanw/bibbot/issues/601), [602](https://github.com/stefanw/bibbot/issues/602), [693](https://github.com/stefanw/bibbot/issues/693) |
| Südkurier | steht in Genios, Regel für die Seite fehlt | [136](https://github.com/stefanw/bibbot/issues/136) |
| Thüringische Landeszeitung | steht in Genios, Regel für die Seite fehlt | [272](https://github.com/stefanw/bibbot/issues/272) |
| Vorarlberger Nachrichten (vn.at) | steht in Genios, Regel für die Seite fehlt | – |

**Geht derzeit nicht**

| Zeitung | Warum | Anfrage |
| --- | --- | --- |
| Badische Zeitung | Regel vorhanden, aber Genios liefert keine Artikel mehr | [160](https://github.com/stefanw/bibbot/issues/160), [430](https://github.com/stefanw/bibbot/issues/430) |
| Die Harke | nicht in Genios | [553](https://github.com/stefanw/bibbot/issues/553) |
| Financial Times, The Economist | nicht in Genios | [190](https://github.com/stefanw/bibbot/issues/190), [508](https://github.com/stefanw/bibbot/issues/508) |
| Haaretz | nicht in Genios, laut Anfrage nur bei PressReader, das BibBot nicht unterstützt | [420](https://github.com/stefanw/bibbot/issues/420) |
| Landeszeitung Lüneburg | nicht in Genios | [388](https://github.com/stefanw/bibbot/issues/388) |
| Lippische Landes-Zeitung | nicht in Genios | [483](https://github.com/stefanw/bibbot/issues/483) |
| Ludwigsburger Kreiszeitung | nicht in Genios | [201](https://github.com/stefanw/bibbot/issues/201) |
| RiffReporter | nicht in Genios, hat laut Anfrage eine eigene Anmeldung für Bibliotheken | [511](https://github.com/stefanw/bibbot/issues/511), [682](https://github.com/stefanw/bibbot/issues/682) |
| Siegener Zeitung | nicht in Genios | [435](https://github.com/stefanw/bibbot/issues/435) |

**Gemeldete Lücken bei unterstützten Seiten**

| Seite | Was fehlt | Anfrage |
| --- | --- | --- |
| Handelsblatt | Links auf app.handelsblatt.com und nachrichten.handelsblatt.com werden nicht erkannt | [168](https://github.com/stefanw/bibbot/issues/168), [306](https://github.com/stefanw/bibbot/issues/306) |
| heise+ | bei mehrseitigen Artikeln kommt laut Meldung nur die erste Seite | [467](https://github.com/stefanw/bibbot/issues/467) |

Deine Zeitung fehlt? [Zeitung vorschlagen](https://github.com/alxoe/bibbot-plus/issues/new?template=zeitung.yml)

### Neu gegenüber dem Original

Gegenüber dem Original (0.40.8) neu oder repariert:

- **Neu:** Main-Post, Abendzeitung München, inSüdthüringen, faz.net, echo-online.de, otz.de sowie Schweizer Regionalzeitungen (u. a. Berner Zeitung, Der Bund, Tagblatt, Luzerner Zeitung)
- **Repariert:** Spiegel, WAZ, Stuttgarter Zeitung, Stuttgarter Nachrichten, NZZ, Wirtschaftswoche, shz.de, lr-online.de, manager magazin, Stern u. a.
- **Bessere Trefferauswahl bei Genios:** Bei Spiegel, F.A.Z. und den Stuttgarter Zeitungen wird der gefundene Artikel mit dem gesuchten verglichen

Die Korrekturen stammen aus offenen Pull Requests im Original (533, 541, 576, 577, 690, 716, 726, 731, 733, 739, 742, 745, 749, 752, 753, 755, 756, 757, 758) und aus
den Forks von derJacobi und [RideMyByte](https://github.com/RideMyByte/bibbot). Danke an alle, die sie geschrieben haben.

## Development

`./dist-plus.sh` builds both packages into `dist/`.

This uses rollup to build the extension files. Install and run like this:

```sh
npm install

# Run this during development
npm start
```

## Extension overview

The extension has four different entry points:

- The content script in `src/content.ts` runs on the news article page, communicates with background script
- the background script in `src/background.ts` which opens new tabs, navigates them around and scrapes the content
- the options page in `src/options.ts` is the options page for the extension
- the test mode page in `testmode/` lets users try newspapers with their own library, see `docs/community-test.md`
- the popup in `popup/` is opened when the extension icon in the toolbar is clicked

These are the relevant players:

- `src/providers.ts` contains libraries that you authenticate against and that grant access
- `src/sources.ts` contains databases that you can get access to through providers
- `src/sites.ts` contains news sites, how to extract their meta data and which source could provide access

For details on how to construct any of these entities, have a look at `src/types.ts`

Additionally user data like credentials and chosen provider is stored via `browser.storage.sync`.


## Tests

There is a test setup for sites using [Playwright](https://playwright.dev/) that can be run with:

```bash
# install dependencies
npm ci
# Run linting and type checking
npm run lint
npm run check-types
# Always run build before tests, as test uses build files!
npm run build
# Run tests
npm run test
# Run only the tests that need neither news sites nor a library account,
# these also run on GitHub for every pull request (needs openssl)
npm run test-offline
# Run tests with actual browser window for one domain
npm run test -- --headed -g "zeit.de"
```

Add testing data to site objects like this:

```javascript
// ...
  'www.example.com': {
    examples: [
      {
        url: 'http://example.com/article.html',
        selectors: {
          query: 'The string resulting from query selector'
        }
      }
    ],
    // optional setup async function
    testSetup: async (page) => {
        // page is playwright page
        // use this for initial page setup
    },
// ...
```


## Release

1. Raise `version` in `manifest.json`, run `./dist-plus.sh`
2. Create a release with the plain version as tag, for example `1.2`, and attach `bibbot-plus-chrome.zip` and the signed
   `bibbot-plus-firefox.xpi` (see `docs/firefox-signieren.md`). The extension reads the tag when it checks for updates.
3. Publishing the release also submits the Chrome package to the Chrome Web Store, once that is set up (see `docs/chrome-store.md`).

## Herkunft und Lizenz

Das Projekt hieß bis Version 0.40.8.5 „BibBot Hessen“.

GPL-3.0, wie das Original. Der Quellcode basiert auf stefanw/bibbot 0.40.8. Die Geschichte bis Version 0.40.8.3 mit allen einzelnen Beiträgen und
ihren Urhebern steht im archivierten Fork [alxoe/bibbot](https://github.com/alxoe/bibbot/commits/main).
