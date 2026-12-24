#!/bin/sh
# Baut das Firefox-Paket und dazu den Quellcode für Mozillas Prüfung (letzter Commit)
set -e
cd "$(dirname "$0")"
test -z "$(git status --porcelain)" || { echo "Erst alles committen, sonst passt der Quellcode nicht zum Paket."; exit 1; }
sh dist-plus.sh
rm -f dist/bibbot-plus-quellcode.zip
git archive --format=zip -o dist/bibbot-plus-quellcode.zip HEAD
ls -l dist/*.zip
