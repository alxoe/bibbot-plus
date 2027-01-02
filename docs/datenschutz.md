# Datenschutz

BibBot Plus hat keinen eigenen Server, keine Werbung und keine Nutzungsstatistik beim Entwickler. Was die Erweiterung überträgt, braucht sie,
um einen Artikel zu finden:

| Was | Wohin | Wann |
| --- | --- | --- |
| Ausweisnummer oder Nutzername und Passwort | Login-Seite deiner Bibliothek oder der Pressedatenbank | wenn eine Anmeldung nötig ist |
| Suchbegriffe aus dem Artikel, Zeitraum, Name der Zeitung | Pressedatenbank deiner Bibliothek (Genios, Munzinger, Nexis oder WISO) | wenn ein Bezahlartikel gesucht wird |
| Titel, Adresse und Text des Artikels | eine Adresse, die du selbst einträgst | nur wenn du „Später lesen“ eingerichtet hast und anklickst |
| Abfrage der neuesten Version, ohne Nutzerdaten | GitHub | einmal am Tag, abschaltbar. In Firefox und bei Installation aus dem Chrome Web Store prüft der Browser selbst |

GitHub, die Bibliothek und die Datenbank sehen dabei wie bei jedem Seitenaufruf deine IP-Adresse. Für sie gelten deren eigene Datenschutzhinweise.

## Was im Browser liegt

Einstellungen und Zugangsdaten stehen **unverschlüsselt** im Speicher der Erweiterung. Dafür wird der Sync-Speicher des Browsers benutzt: Hast
du die Synchronisierung deines Browsers eingeschaltet, kann der Browser sie an deine anderen Geräte übertragen (Firefox für Android macht das nicht). Die freiwillige Statistik, wie viele
Artikel gefunden wurden, und die Liste der abgeschalteten Zeitungen mit dem Grund liegen ebenfalls nur dort. Ergebnisse aus dem [Testmodus](community-test.md) bleiben auf
diesem Gerät, bis du sie selbst teilst. Beim Entfernen der Erweiterung löscht der Browser ihren Speicher auf diesem Gerät.

Die Daten dienen nur dem Finden und Anzeigen von Artikeln. Sie werden nicht verkauft und nicht für Werbung benutzt. BibBot Plus hält sich dabei an die
Richtlinien des Chrome Web Store für Nutzerdaten, auch an die Anforderungen zur eingeschränkten Nutzung (Limited Use).

Fragen dazu gern in den [Discussions](https://github.com/alxoe/bibbot-plus/discussions).
