import XCTest

// Schaltet BibBot Plus in den Einstellungen ein und liest damit einen
// nachgebauten Artikel in Safari. Die Erweiterung muss installiert sein.
final class SafariTests: XCTestCase {
  let settings = XCUIApplication(bundleIdentifier: "com.apple.Preferences")
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")

  override func setUp() { continueAfterFailure = false }

  func note(_ text: String) { print("PROBE \(text)") }

  // Nur Beschriftungen, damit die Ausgabe lesbar bleibt
  func dump(_ app: XCUIApplication, _ title: String) {
    // Ein Abbild auf einmal, einzeln abgefragt ändern sich die Elemente dabei
    let labels = app.debugDescription.components(separatedBy: "\n").compactMap { line -> String? in
      guard let range = line.range(of: "(label|identifier|value): .*", options: .regularExpression) else { return nil }
      let kind = line.trimmingCharacters(in: CharacterSet(charactersIn: " →")).components(separatedBy: ",")[0]
      return "\(kind) \(line[range])"
    }
    var seen = Set<String>()
    note("\(title): " + labels.filter { seen.insert($0).inserted }.joined(separator: " | ").prefix(3300))
  }

  func open(_ label: String) {
    let item = settings.descendants(matching: .any)
      .matching(NSPredicate(format: "label == %@ AND (elementType == 9 OR elementType == 75 OR elementType == 48)", label)).firstMatch
    for _ in 0..<12 where !(item.waitForExistence(timeout: 2) && item.isHittable) { settings.swipeUp() }
    if !item.exists { dump(settings, "Nicht gefunden: \(label)") }
    XCTAssertTrue(item.exists, label)
    item.tap()
    note("Geöffnet: \(label)")
  }

  func test1Einschalten() {
    settings.launch()
    open("Apps")
    open("Safari")
    open("Extensions")
    dump(settings, "Erweiterungen")
    let row = settings.descendants(matching: .any)
      .matching(NSPredicate(format: "label BEGINSWITH 'BibBot'")).firstMatch
    XCTAssertTrue(row.waitForExistence(timeout: 10))
    row.tap()
    sleep(1)
    dump(settings, "BibBot")
    let toggle = settings.switches.firstMatch
    if toggle.waitForExistence(timeout: 5), toggle.value as? String == "0" {
      toggle.coordinate(withNormalizedOffset: CGVector(dx: 0.93, dy: 0.5)).tap()
      sleep(1)
    }
    note("Schalter: \(String(describing: toggle.value))")
    for _ in 0..<6 {
      let ask = settings.descendants(matching: .any)
        .matching(NSPredicate(format: "(label CONTAINS 'Ask' OR value CONTAINS 'Ask') AND (elementType == 9 OR elementType == 75)")).firstMatch
      guard ask.waitForExistence(timeout: 2) else { break }
      note("Erlauben: \(ask.label)")
      ask.tap()
      let allow = settings.descendants(matching: .any)
        .matching(NSPredicate(format: "label == 'Allow' AND (elementType == 9 OR elementType == 75)")).firstMatch
      guard allow.waitForExistence(timeout: 3) else { dump(settings, "Kein Allow"); break }
      allow.tap()
      sleep(1)
      let back = settings.navigationBars.buttons.firstMatch
      if !settings.switches.firstMatch.exists, back.exists { back.tap() }
    }
    dump(settings, "BibBot danach")
  }

  func test2Artikel() {
    XCUIDevice.shared.system.open(URL(string: "https://www.faz.net/fluss")!)
    XCTAssertTrue(safari.wait(for: .runningForeground, timeout: 20))
    let paper = safari.staticTexts["Wenn der Fluss zurückkommt"].firstMatch
    note("Zeitung geladen: \(paper.waitForExistence(timeout: 30))")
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
