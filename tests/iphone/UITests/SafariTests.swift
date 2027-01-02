import XCTest

// Schaltet BibBot Plus in Safari ein und liest damit einen
// nachgebauten Artikel in Safari. Die Erweiterung muss installiert sein.
final class SafariTests: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")

  override func setUp() { continueAfterFailure = true }

  func note(_ text: String) { print("PROBE \(text)") }

  // Nur Beschriftungen, damit die Ausgabe lesbar bleibt
  func dump(_ app: XCUIApplication, _ title: String, page: Bool = false) {
    // Ein Abbild auf einmal, einzeln abgefragt ändern sich die Elemente dabei
    let labels = app.debugDescription.components(separatedBy: "\n").compactMap { line -> String? in
      guard let range = line.range(of: "(label|identifier|value): .*", options: .regularExpression) else { return nil }
      if (!page && line.contains("Focused")) || line.contains("scroll bar") || line.contains("SafariWindow") { return nil }
      let kind = line.trimmingCharacters(in: CharacterSet(charactersIn: " →")).components(separatedBy: ",")[0]
      return "\(kind) \(line[range])"
    }
    var seen = Set<String>()
    note("\(title): " + labels.filter { seen.insert($0).inserted }.joined(separator: " | ").prefix(3300))
  }

  // Sucht Knöpfe, Zellen und Schalter, deren Beschriftung den Text enthält
  @discardableResult
  func tap(_ text: String, in app: XCUIApplication, timeout: TimeInterval = 8) -> Bool {
    let item = app.descendants(matching: .any)
      .matching(NSPredicate(format: "label CONTAINS[c] %@ AND elementType IN {9, 40, 48, 54, 75}", text)).firstMatch
    guard item.waitForExistence(timeout: timeout) else {
      dump(app, "Nicht gefunden: \(text)")
      return false
    }
    if item.elementType == .switch {
      item.coordinate(withNormalizedOffset: CGVector(dx: 0.93, dy: 0.5)).tap()
    } else {
      item.tap()
    }
    note("Angetippt: \(text)")
    sleep(2)
    return true
  }

  // Über die Adresszeile, das Öffnen von außen bricht im Simulator oft ab
  func openPaper() -> Bool {
    // Der erste Versuch läuft auf langsamen Rechnern manchmal ins Leere
    XCTExpectFailure("Safari startet langsam", strict: false) {
      for _ in 0..<3 where safari.state != .runningForeground { safari.activate() }
    }
    let address = safari.textFields["TabBarItemTitle"].firstMatch
    guard address.waitForExistence(timeout: 90) else { return false }
    if safari.otherElements["PageFormatMenu"].exists { safari.otherElements["PopoverDismissRegion"].firstMatch.tap() }
    if (address.value as? String ?? "").contains("faz.net") {
      // Solange die Seite lädt, steht dort stattdessen der Knopf zum Anhalten
      let reload = safari.buttons["ReloadButton"].firstMatch
      guard reload.waitForExistence(timeout: 90) else {
        dump(safari, "Seite lädt noch")
        return false
      }
      reload.tap()
      sleep(5)
      return true
    }
    for _ in 0..<5 where !safari.keyboards.firstMatch.exists {
      address.tap()
      _ = safari.keyboards.firstMatch.waitForExistence(timeout: 15)
    }
    guard safari.keyboards.firstMatch.exists else { return false }
    safari.typeText("https://www.faz.net/fluss\n")
    sleep(5)
    return true
  }

  func test1Einschalten() {
    XCTAssertTrue(openPaper())
    let tip = safari.buttons["xmark.circle.fill"]
    if tip.exists { tip.tap() }
    safari.buttons["PageFormatMenuButton"].tap()
    sleep(2)
    dump(safari, "Seitenmenü")
    guard tap("Manage Extensions", in: safari) else { return XCTFail("Seitenmenü") }
    let toggle = safari.switches["BibBot Plus"].firstMatch
    XCTAssertTrue(toggle.waitForExistence(timeout: 10))
    // Die Beschriftung gehört zum Schalter, schalten lässt er sich nur rechts.
    // Danach öffnet BibBot seine Einstellungen in einem neuen Tab.
    toggle.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5)).tap()
    sleep(5)
    let done = safari.buttons["Done"].firstMatch
    if done.exists { done.tap() }
    sleep(2)
    if safari.otherElements["PageFormatMenu"].exists { safari.otherElements["PopoverDismissRegion"].firstMatch.tap() }
    dump(safari, "Einstellungen von BibBot", page: true)
    // Speichern fragt nach dem Zugriff auf Bibliothek und Genios
    if tap("Speichern", in: safari) {
      dump(safari, "Nach dem Speichern")
      allow()
    }
    XCTAssertTrue(openPaper())
    dump(safari, "Zeitung mit BibBot", page: true)
    safari.buttons["PageFormatMenuButton"].firstMatch.tap()
    sleep(2)
    if tap("BibBot", in: safari) {
      dump(safari, "Nach BibBot im Seitenmenü")
      allow()
      // Jetzt liegt das BibBot-Menü über der Zeitung
      if safari.buttons["Done"].firstMatch.waitForExistence(timeout: 10) { safari.buttons["Done"].firstMatch.tap() }
    }
  }

  // Safari fragt erst nach der Dauer, dann nach dem Umfang.
  // Auf ausgelasteten Rechnern kommt die Nachfrage erst nach vielen Sekunden.
  func allow() {
    for text in ["Always Allow", "Every Website"] where tap(text, in: safari, timeout: 30) {
      dump(safari, "Nach \(text)")
    }
  }

  func test2Artikel() {
    note("Zeitung geladen: \(openPaper())")
    let address = safari.textFields["TabBarItemTitle"].firstMatch
    let paper = safari.staticTexts["Wenn der Fluss zurückkommt"].firstMatch
    let text = safari.staticTexts.matching(NSPredicate(format: "label CONTAINS 'Spielplatz'")).firstMatch
    var visible: [String] = []
    let end = Date().addingTimeInterval(180)
    while Date() < end, !text.exists {
      let now = paper.exists ? "Zeitung" : (address.exists ? address.value as? String ?? "" : "?")
      if visible.last != now { visible.append(now) }
      usleep(300_000)
    }
    note("Vorne zu sehen: \(visible.joined(separator: " > "))")
    note("Artikel eingesetzt: \(text.exists)")
    let source = safari.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Gefunden über'")).firstMatch
    note("Quellenangabe: \(source.exists)")
    dump(safari, "Safari", page: true)
    XCTAssertTrue(text.exists)
  }
}
