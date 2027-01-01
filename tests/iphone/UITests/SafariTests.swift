import XCTest

// Schaltet BibBot Plus in Safari ein und liest damit einen
// nachgebauten Artikel in Safari. Die Erweiterung muss installiert sein.
final class SafariTests: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")

  override func setUp() { continueAfterFailure = false }

  func note(_ text: String) { print("PROBE \(text)") }

  // Nur Beschriftungen, damit die Ausgabe lesbar bleibt
  func dump(_ app: XCUIApplication, _ title: String) {
    // Ein Abbild auf einmal, einzeln abgefragt ändern sich die Elemente dabei
    let labels = app.debugDescription.components(separatedBy: "\n").compactMap { line -> String? in
      guard let range = line.range(of: "(label|identifier|value): .*", options: .regularExpression) else { return nil }
      if line.contains("Focused") || line.contains("scroll bar") || line.contains("SafariWindow") { return nil }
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
    note("Angetippt: \(item.exists ? item.label : text)")
    sleep(2)
    return true
  }

  // prepare.sh hat die Zeitung schon geöffnet, hier wird sie nur neu geladen
  func openPaper() -> Bool {
    safari.activate()
    let reload = safari.buttons["ReloadButton"].firstMatch
    guard reload.waitForExistence(timeout: 90) else { return false }
    let address = safari.textFields["TabBarItemTitle"].firstMatch
    guard (address.value as? String ?? "").contains("faz.net") else { return false }
    reload.tap()
    sleep(4)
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
    // Die Beschriftung gehört zum Schalter, schalten lässt er sich nur rechts
    for x in [0.9, 0.5] where toggle.value as? String != "1" {
      toggle.coordinate(withNormalizedOffset: CGVector(dx: x, dy: 0.5)).tap()
      sleep(2)
    }
    note("Schalter: \(toggle.value ?? "")")
    dump(safari, "Nach dem Einschalten")
    safari.buttons["Done"].firstMatch.tap()
    sleep(2)
    XCTAssertTrue(openPaper())
    sleep(3)
    dump(safari, "Zeitung mit BibBot")
    safari.buttons["PageFormatMenuButton"].tap()
    sleep(2)
    dump(safari, "Seitenmenü mit BibBot")
    for step in ["BibBot", "Always Allow", "Every Website"] {
      if !tap(step, in: safari) { break }
      dump(safari, "Nach \(step)")
    }
  }

  func test2Artikel() {
    note("Zeitung geladen: \(openPaper())")
    let paper = safari.staticTexts["Wenn der Fluss zurückkommt"].firstMatch
    let text = safari.staticTexts.matching(NSPredicate(format: "label CONTAINS 'Spielplatz'")).firstMatch
    var visible: [String] = []
    let end = Date().addingTimeInterval(60)
    while Date() < end, !text.exists {
      let now = paper.exists ? "Zeitung" : "anderer Tab"
      if visible.last != now { visible.append(now) }
      usleep(300_000)
    }
    note("Vorne zu sehen: \(visible.joined(separator: " > "))")
    note("Artikel eingesetzt: \(text.exists)")
    dump(safari, "Safari")
    XCTAssertTrue(text.exists)
  }
}
