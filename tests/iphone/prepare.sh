#!/bin/bash
# Nachgebaute Seiten starten, Simulator hochfahren, App installieren
set -e -o pipefail
cd "$(dirname "$0")"
out=${RUNNER_TEMP:-/tmp}/iphone
hosts="www.faz.net login.ebibliotheken-hessen.de bib-hessen.genios.de"
echo "127.0.0.1 $hosts" | sudo tee -a /etc/hosts > /dev/null
openssl req -x509 -newkey rsa:2048 -nodes -days 30 -keyout "$out/key.pem" -out "$out/cert.pem" -subj "/CN=BibBot Test" \
  -addext "subjectAltName=DNS:${hosts// /,DNS:}" -addext "extendedKeyUsage=serverAuth" 2> /dev/null
: > "$out/server.log"
sudo nohup "$(command -v node)" server.mjs "$out/key.pem" "$out/cert.pem" "$out/server.log" > "$out/server.err" 2>&1 &
udid=$(xcrun simctl list devices available -j | python3 -c '
import json, sys
found = [d["udid"] for r, ds in sorted(json.load(sys.stdin)["devices"].items()) if "iOS" in r for d in ds if d["name"].startswith("iPhone")]
print(found[-1])')
echo "$udid" > "$out/udid"
xcrun simctl boot "$udid"
xcrun simctl bootstatus "$udid" -b > /dev/null
xcrun simctl keychain "$udid" add-root-cert "$out/cert.pem"
xcrun simctl install "$udid" "$(find "$out/app/Build/Products" -name '*.app' -maxdepth 2 | head -1)"
xcrun simctl launch "$udid" io.github.alxoe.bibbotplus || true
curl -sk -o /dev/null -w '::notice title=Server::%{http_code}\n' https://www.faz.net/fluss || echo "::warning title=Server::$(cat "$out/server.err")"
# Der erste Start dauert auf den Rechnern von GitHub über eine Minute
xcrun simctl openurl "$udid" https://www.faz.net/fluss
for _ in $(seq 60); do grep -q GET "$out/server.log" && [ "$(grep -c GET "$out/server.log")" -gt 1 ] && break; sleep 2; done
# Nach dem Hochfahren rechnet der Simulator noch eine Weile
for _ in $(seq 24); do
  load=$(sysctl -n vm.loadavg | awk '{print int($2)}')
  [ "$load" -lt 8 ] && break
  sleep 10
done
echo "::notice title=Last::$(sysctl -n vm.loadavg)"
