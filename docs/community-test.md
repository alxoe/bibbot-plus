# Community-Test

BibBot Plus unterstützt rund 80 Nachrichtenseiten und über 100 Bibliotheken. Welche Kombination klappt, kann niemand allein prüfen, denn dafür
braucht es einen Ausweis der jeweiligen Bibliothek. Deshalb gibt es ab **Version 1.3** einen Testmodus: ein paar Klicks, kein Programmieren.

## In fünf Minuten mitmachen

1. BibBot Plus [installieren](../README.md#download) und die eigene Bibliothek einrichten.
2. Auf das BibBot-Symbol im Browser klicken, dann auf **Hilf testen**. In Firefox für Android steht BibBot Plus im Menü unter **Erweiterungen**.
3. Drei bis fünf Zeitungen testen, am besten die, die du selbst liest. Du kannst einen Beispielartikel nehmen oder den Link zu einem eigenen
   Bezahlartikel einfügen. Aktuelle Artikel sind am aussagekräftigsten.
4. Im neuen Tab die Cookie-Abfrage beantworten und kurz warten. Beim ersten Mal kann die Bibliothek eine
   [Anmeldung oder Bestätigung](anmeldung.md) verlangen.
5. Kurz prüfen, ob der angezeigte Treffer zum Artikel passt. Wenn nicht: **Das ist ein anderer Artikel** anklicken.
6. Auf **Auf GitHub teilen** klicken. Das Formular ist schon ausgefüllt, du musst es nur noch absenden.

<img src="bilder/testmodus.png" alt="Testmodus: eigenen Artikel einfügen oder eine Zeitung aus der Liste testen" width="560">

Auch „kein Treffer“ hilft, und auch ein kurzes „alles klappt“.

## Was ist mit meinem Kontingent?

Viele Bibliotheken erlauben nur eine begrenzte Zahl von Artikeln, manchmal nur wenige je Zeitschrift. Der Testmodus nimmt darauf Rücksicht:

- **Er sucht nur.** BibBot meldet sich an, sucht den Artikel und zeigt den Titel des Treffers. Den Artikel selbst öffnet es nicht.
- **Ganz öffnen nur auf Wunsch.** Wer prüfen möchte, ob der Text richtig in der Zeitungsseite erscheint, kann das einschalten. Das verbraucht je
  Test einen Artikel, deshalb sind höchstens drei am Tag möglich.
- **Nicht nacheinander alles durchklicken.** Ein paar Zeitungen je Person reichen, zusammen decken wir viel ab.

Der Testmodus gilt nur für den Tab, den er selbst geöffnet hat. In allen anderen Tabs arbeitet BibBot wie gewohnt. Wie deine Bibliothek zählt,
wissen wir nicht. Fällt dir auf, dass schon die Suche zählt, sag bitte Bescheid. Kennst du das Kontingent deiner Bibliothek, trag es gern im
Formular ein.

Bei Munzinger zeigt schon die Suche den ganzen Artikel. Dort gibt es deshalb keinen Test ohne Abruf.

## Was wird weitergegeben?

Von allein nichts. Die Ergebnisse liegen nur in deinem Browser. Erst wenn du sie selbst auf GitHub absendest, werden sie öffentlich, und du siehst
und änderst den Text vorher. Darin stehen: Name der Bibliothek, Version, Browser, getestete Zeitungen mit Link zum Artikel und das Ergebnis.
**Ausweisnummer und Passwort sind nie dabei.** Bitte trage sie auch nicht selbst ein, auch nicht in Screenshots.

Ohne GitHub-Konto kannst du die Ergebnisse mit **Text kopieren** jemandem mit Konto schicken.

## Was die Ergebnisse bedeuten

| Ergebnis | Bedeutung |
| --- | --- |
| ✅ Treffer gefunden | Anmeldung und Suche klappen, die Bibliothek hat den Artikel |
| ✅ Artikel geöffnet | Auch der Text wurde geholt (nur mit „Artikel im Test ganz öffnen“) |
| ⚠️ kein Treffer | Der Artikel ist nur online erschienen, heißt gedruckt anders, oder die Bibliothek hat die Zeitung nicht |
| ❌ falscher Artikel | Die Suche findet etwas anderes, die Regel für die Zeitung muss genauer werden |
| ❌ BibBot startet nicht | Die Zeitung hat ihre Seite geändert, oder der Artikel ist frei lesbar |
| ❌ Fehler | Meist hakt es bei der Anmeldung, die Meldung steht dabei. Kommst du dort auch von Hand nicht weiter, klick im Testmodus auf **Die Anmeldung bei der Bibliothek klappt nicht** |

## Stand der Tests

### Bibliotheken

| Bibliothek | Stand | Geprüft mit |
| --- | --- | --- |
| Frankfurt am Main, Stadtbücherei (eBibliotheken Hessen) | ✅ Anmeldung, Suche und Artikel | 1.2 |
| Hanau, Stadtbibliothek (eBibliotheken Hessen) | ✅ [funktioniert laut Rückmeldung](https://github.com/alxoe/bibbot-plus/discussions/1) | nicht angegeben |
| Berlin, VÖBB | ✅ [Artikel von Zeit und Spiegel laut Rückmeldung](https://github.com/alxoe/bibbot-plus/issues/6) | 1.2 |
| Hamburg, Bücherhallen (HÖB) | ✅ [Artikel der Zeit laut Rückmeldung](https://github.com/alxoe/bibbot-plus/discussions/2) | nicht angegeben |
| Alle anderen | noch keine Rückmeldung | |

### Hier hilft ein Test besonders

| Zeitung | Warum |
| --- | --- |
| Kurier, Luzerner Zeitung, Freie Presse, NZZ | Regeln für 1.3 neu oder geändert, bisher nur mit einer nachgebauten Bibliothek geprüft |
| Die Zeit, Süddeutsche, HAZ, LVZ | sperren automatische Tests aus |

Alle Rückmeldungen: [Testergebnisse auf GitHub](https://github.com/alxoe/bibbot-plus/issues?q=label%3Atestergebnis)
