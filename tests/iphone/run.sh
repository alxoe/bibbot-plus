#!/bin/bash
# Steuert Safari im Simulator und fasst zusammen, was passiert ist
set -o pipefail
cd "$(dirname "$0")"
out=${RUNNER_TEMP:-/tmp}/iphone
command -v xcodegen > /dev/null || brew install xcodegen > /dev/null 2>&1
xcodegen generate --quiet --project "$out"
# XcodeGen merkt sich die Quellen relativ zu diesem Ordner
xcodebuild test -project "$out/BibBotUITests.xcodeproj" -scheme UITests -destination "id=$(cat "$out/udid")" \
  -derivedDataPath "$out/ui" CODE_SIGNING_ALLOWED=NO > "$out/test.log" 2>&1
code=$?
# GitHub zeigt je Schritt höchstens zehn Hinweise, den Rest gibt show.sh aus
grep '^PROBE' "$out/test.log" > "$out/probe.log"
grep -E 'error:|TEST FAILED|Executed' "$out/test.log" | head -3 | while IFS= read -r line; do echo "::warning title=Test::${line:0:1500}"; done
echo "::notice title=Aufrufe::$(tr '\n' '~' < "$out/server.log" | cut -c1-3000)"
exit $code
