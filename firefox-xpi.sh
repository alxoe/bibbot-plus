#!/bin/sh
# Übernimmt eine von Mozilla signierte Datei: sh firefox-xpi.sh dist/<datei>.xpi
# Prüft Kennung, Version und Signatur, legt dist/bibbot-plus-firefox.xpi an
# und trägt die Version in updates.json ein (daraus aktualisiert sich Firefox).
set -e
cd "$(dirname "$0")"
unzip -p "$1" META-INF/mozilla.rsa | openssl pkcs7 -inform DER -print_certs -noout | grep -q 'CN *= *bibbot-plus@alxoe.github.io' ||
  { echo "Keine Mozilla-Signatur für BibBot Plus gefunden."; exit 1; }
unzip -p "$1" manifest.json | node -e '
const fs = require("fs")
const crypto = require("crypto")
const { version, browser_specific_settings: { gecko } } = JSON.parse(fs.readFileSync(0, "utf8"))
const expected = JSON.parse(fs.readFileSync("manifest.json", "utf8"))
if (gecko.id !== expected.browser_specific_settings.gecko.id || version !== expected.version) {
  console.error(`Datei passt nicht: ${gecko.id} ${version}, erwartet ${expected.version}`)
  process.exit(1)
}
const hash = crypto.createHash("sha256").update(fs.readFileSync(process.argv[1])).digest("hex")
const updates = { addons: { [gecko.id]: { updates: [{
  version,
  update_link: `https://github.com/alxoe/bibbot-plus/releases/download/${version}/bibbot-plus-firefox.xpi`,
  update_hash: `sha256:${hash}`,
  applications: { gecko: { strict_min_version: gecko.strict_min_version } },
}] } } }
fs.writeFileSync("updates.json", JSON.stringify(updates, null, 2) + "\n")
console.log(`Version ${version} in updates.json eingetragen`)
' "$1"
cp "$1" dist/bibbot-plus-firefox.xpi
