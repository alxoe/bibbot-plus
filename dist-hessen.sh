#!/bin/sh
# Baut die Pakete des Hessen-Forks:
#   dist/bibbot-hessen-chrome.zip   (Chrome, Edge, Brave ...)
#   dist/bibbot-hessen-firefox.zip  (Firefox ab 128)
set -e
cd "$(dirname "$0")"
npm run build
for browser in chrome firefox; do
  out="dist/bibbot-hessen-$browser"
  rm -rf "$out" "$out.zip"
  mkdir -p "$out"
  cp -R LICENSE README.md assets build icons manifest.json options popup "$out/"
done
# Firefox kennt in Manifest V3 keinen service_worker, sondern background.scripts
node -e '
const fs = require("fs")
const file = "dist/bibbot-hessen-firefox/manifest.json"
const manifest = JSON.parse(fs.readFileSync(file, "utf8"))
manifest.background = { scripts: ["build/background.js"], type: "module" }
manifest.browser_specific_settings.gecko.strict_min_version = "128.0"
fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + "\n")
'
for browser in chrome firefox; do
  (cd "dist/bibbot-hessen-$browser" && zip -qr -X "../bibbot-hessen-$browser.zip" . -x '*.DS_Store')
done
ls -l dist/*.zip
