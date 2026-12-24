#!/bin/sh
# Baut die Pakete von BibBot Plus:
#   dist/bibbot-plus-chrome.zip   (Chrome, Edge, Brave ...)
#   dist/bibbot-plus-firefox.zip  (unsigniert, nur für den Upload bei Mozilla)
set -e
cd "$(dirname "$0")"
npm run build
for browser in chrome firefox; do
  out="dist/bibbot-plus-$browser"
  rm -rf "$out" "$out.zip"
  mkdir -p "$out"
  cp -R LICENSE README.md assets build icons manifest.json options popup testmode "$out/"
done
# Firefox kennt in Manifest V3 keinen service_worker, sondern background.scripts
node -e '
const fs = require("fs")
const file = "dist/bibbot-plus-firefox/manifest.json"
const manifest = JSON.parse(fs.readFileSync(file, "utf8"))
manifest.background = { scripts: ["build/background.js"], type: "module" }
fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + "\n")
'
for browser in chrome firefox; do
  (cd "dist/bibbot-plus-$browser" && zip -qr -X "../bibbot-plus-$browser.zip" . -x '*.DS_Store')
done
ls -l dist/*.zip
