# BibBot Plus im Chrome Web Store

Für den Betreuer des Projekts. Nach der einmaligen Einrichtung genügt der Klick auf **Publish release** bei GitHub: Der Ablauf
[Chrome Web Store](https://github.com/alxoe/bibbot-plus/actions/workflows/chrome-store.yml) lädt `bibbot-plus-chrome.zip` aus dem Release hoch
und reicht es ein. Google prüft jede Version, meist einige Tage, und veröffentlicht sie danach von selbst.

Solange die Variablen aus Schritt 3 fehlen, passiert nach einem Release nichts.

## Einmal einrichten

### 1. Erste Version von Hand einreichen

Das verlangt Google so, neue Einträge lassen sich nicht automatisch anlegen.

1. Im [Developer Dashboard](https://chrome.google.com/webstore/devconsole) anmelden und die einmalige Gebühr bezahlen (zuletzt 5 US-Dollar). Das
   Google-Konto braucht die Bestätigung in zwei Schritten. Die E-Mail-Adresse des Kontos lässt sich später nicht ändern.
2. Unter **Account** den Anzeigenamen eintragen und die Kontakt-Adresse bestätigen.
3. **Add new item** anklicken und `bibbot-plus-chrome.zip` aus dem [neuesten Release](https://github.com/alxoe/bibbot-plus/releases/latest) hochladen.
4. Die Angaben [von unten](#angaben-für-den-eintrag) eintragen und auf **Submit for review** klicken.

### 2. Zugang für GitHub anlegen

GitHub meldet sich ohne gespeichertes Passwort bei Google an. Das darf nur dieses Projekt, nur von main und von Releases aus.

1. Die [Google Cloud Shell](https://shell.cloud.google.com) öffnen, mit demselben Google-Konto, und die Bedingungen annehmen. Das kostet nichts.
2. Diese Zeile einfügen und mit Enter bestätigen:

   ```sh
   curl -fsSL https://raw.githubusercontent.com/alxoe/bibbot-plus/main/chrome-einrichten.sh | bash
   ```

3. Am Ende stehen zwei Werte da, die kommen in Schritt 3 zu GitHub.
4. Die E-Mail-Adresse unter `CHROME_SERVICE_ACCOUNT` außerdem im [Developer Dashboard](https://chrome.google.com/webstore/devconsole) unter **Account** als
   Dienstkonto (Service account) eintragen.

### 3. Vier Variablen bei GitHub anlegen

Jeweils über [New repository variable](https://github.com/alxoe/bibbot-plus/settings/variables/actions/new). Keiner der Werte ist geheim.

| Name | Wert |
| --- | --- |
| `CHROME_SERVICE_ACCOUNT` | aus Schritt 2 |
| `CHROME_IDENTITY_PROVIDER` | aus Schritt 2, beginnt mit `projects/` |
| `CHROME_PUBLISHER_ID` | Publisher ID, im Dashboard unter **Account** |
| `CHROME_ITEM_ID` | die 32 Buchstaben der Erweiterung, im Dashboard beim Eintrag |

### 4. Probelauf

Den [Ablauf](https://github.com/alxoe/bibbot-plus/actions/workflows/chrome-store.yml) öffnen und **Run workflow** anklicken. Ist die Version schon
eingereicht, meldet er nur ihren Stand.

## Wenn etwas hängt

- **Stand ansehen:** den Ablauf noch einmal starten, er reicht nichts doppelt ein.
- **Google lehnt ab:** Der Grund steht in der Mail und im Dashboard. Danach die Versionsnummer erhöhen und ein neues Release veröffentlichen, oder die
  Version im Dashboard von Hand noch einmal einreichen, wenn nur Angaben im Eintrag fehlten.
- **Neues Release, während Google noch das alte prüft:** Die alte Version wird zurückgezogen und durch die neue ersetzt.
- **Notausgang:** Das Paket lässt sich im Dashboard jederzeit von Hand hochladen.

## Angaben für den Eintrag

**Kategorie:** News & Weather. **Sprache:** Deutsch.

**Beschreibung**

> BibBot Plus hilft dir, Zeitungsartikel mit deinem Bibliotheksausweis zu lesen.
>
> Viele öffentliche Bibliotheken bieten ihren Mitgliedern Zugang zu Pressedatenbanken wie Genios. Öffnest du auf einer unterstützten Nachrichtenseite
> einen Bezahlartikel, meldet sich BibBot Plus mit deinen eigenen Zugangsdaten bei deiner Bibliothek an, sucht den Artikel in der Pressedatenbank und
> zeigt ihn dir an.
>
> Du brauchst einen gültigen Ausweis einer Bibliothek mit Zugang zu einer Pressedatenbank. Dabei sind alle 139 Bibliotheken der eBibliotheken Hessen und
> viele weitere in Deutschland und Österreich. Nicht jeder Artikel steht in der Datenbank.
>
> Keine Werbung, kein eigener Server, keine Nutzungsstatistik beim Entwickler. Der Quellcode ist offen.
>
> BibBot Plus ist eine inoffizielle Variante von BibBot von Stefan Wehrmeyer und gehört zu keiner Zeitung, Bibliothek oder Datenbank.

**Single purpose**

> Zeigt Artikel von Nachrichtenseiten über den Zugang an, den die eigene Bibliothek ihren Mitgliedern zu Pressedatenbanken bietet.

**Begründung der Berechtigungen**

| Berechtigung | Begründung |
| --- | --- |
| `activeTab` | Das Menü der Erweiterung zeigt, ob BibBot Plus auf der geöffneten Nachrichtenseite eingeschaltet ist. |
| `alarms` | Regelmäßige Prüfung auf neue Versionen bei Installation außerhalb des Stores. |
| `tabs` | Öffnet die Pressedatenbank der Bibliothek in einem Tab, erkennt, wann die Seite geladen ist, und schließt ihn wieder. |
| `storage` | Speichert die gewählte Bibliothek, die Zugangsdaten und die Einstellungen im Browser. |
| `scripting` | Füllt in diesem Tab die Anmeldung der Bibliothek und die Suche aus und liest den gefundenen Artikel. |
| Host-Berechtigungen | Die Nachrichtenseiten, auf denen der Artikel angezeigt wird, und die Pressedatenbank Genios. Die Login-Seite der eigenen Bibliothek wird erst nach der Auswahl angefragt. |

**Remote code:** nein.

**Data usage:** **Authentication information** (Zugangsdaten der Bibliothek) und **Website content** (Titel und Stichworte des Artikels für die Suche)
ankreuzen, dazu die drei Bestätigungen darunter.

**Datenschutzerklärung:** `https://github.com/alxoe/bibbot-plus/blob/main/docs/datenschutz.md`

**Test instructions:** Ohne Bibliotheksausweis zeigt BibBot Plus keinen Artikel an. Das in einem Satz dazuschreiben und auf
`https://github.com/alxoe/bibbot-plus#readme` verweisen. Keine echten Zugangsdaten eintragen.
