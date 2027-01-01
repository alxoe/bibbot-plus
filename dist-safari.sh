#!/bin/sh
# Baut die Erweiterung für Safari (iPhone, iPad, Mac):
#   dist/bibbot-plus-safari/      Ordner für Apples safari-web-extension-packager
#   dist/bibbot-plus-safari.zip   zum Ausprobieren in Safari am Mac oder für App Store Connect
set -e
cd "$(dirname "$0")"
npm run build
out=dist/bibbot-plus-safari
rm -rf "$out" "$out.zip"
mkdir -p "$out"
cp -R LICENSE assets build icons manifest.json options popup testmode "$out/"
# Auf dem iPhone beendet das System einen service_worker mitunter dauerhaft,
# mit scripts startet Safari das Hintergrundskript bei Bedarf neu:
# https://developer.apple.com/forums/thread/758346
node -e '
const fs = require("fs")
const file = process.argv[1]
const manifest = JSON.parse(fs.readFileSync(file, "utf8"))
manifest.background = { scripts: ["build/background.js"], persistent: false }
manifest.browser_specific_settings = { safari: { strict_min_version: "18.0" } }
fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + "\n")
' "$out/manifest.json"
(cd "$out" && zip -qr -X ../bibbot-plus-safari.zip . -x '*.DS_Store')
ls -l "$out.zip"
