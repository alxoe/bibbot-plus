#!/bin/bash
# Gibt die Beobachtungen ab Zeile $1 als Hinweise am Lauf aus
sed -n "$1,$(($1 + 8))p" "${RUNNER_TEMP:-/tmp}/iphone/probe.log" |
  while IFS= read -r line; do echo "::notice title=Simulator::${line:0:3500}"; done
