#!/bin/bash
# Erzeugt aus dist/bibbot-plus-safari die App und baut sie ohne Entwicklerkonto
set -e -o pipefail
out=${RUNNER_TEMP:-/tmp}/iphone
mkdir -p "$out"
echo "::notice title=Xcode::$(xcodebuild -version | tr '\n' ' ') $(xcrun simctl list runtimes | grep iOS | tr '\n' ' ')"
xcrun safari-web-extension-packager dist/bibbot-plus-safari --project-location "$out" \
  --app-name "BibBot Plus" --bundle-identifier io.github.alxoe.bibbotplus \
  --swift --ios-only --copy-resources --no-open --no-prompt --force 2>&1 | tee "$out/packager.log"
echo "::notice title=Packager::$(tr '\n' '~' < "$out/packager.log" | cut -c1-3000)"
project=$(find "$out" -name '*.xcodeproj' -maxdepth 3 | head -1)
# Das Werkzeug leitet die Kennung der App vom Namen ab, die Erweiterung muss aber darunter liegen
id=io.github.alxoe.bibbotplus
sed -i '' -E "s/(PRODUCT_BUNDLE_IDENTIFIER = ).*Extension\"?;/\1$id.Extension;/; t
s/(PRODUCT_BUNDLE_IDENTIFIER = ).*;/\1$id;/" "$project/project.pbxproj"
scheme=$(xcodebuild -list -json -project "$project" | python3 -c 'import json,sys; print(json.load(sys.stdin)["project"]["schemes"][0])')
xcodebuild -project "$project" -scheme "$scheme" -sdk iphonesimulator -configuration Debug \
  -derivedDataPath "$out/app" CODE_SIGNING_ALLOWED=NO build > "$out/build.log" 2>&1 ||
  { echo "::error title=Build::$(grep -E 'error:|FAILED' "$out/build.log" | head -20 | tr '\n' '~')"; exit 1; }
echo "::notice title=App::$(find "$out/app/Build/Products" -name '*.app' -maxdepth 2 | tr '\n' ' ')"
