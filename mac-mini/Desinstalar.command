#!/bin/bash
set -eu
base="$HOME/Library/Application Support/TutoriaNAS"
label=app.pretzhet.tutoria.nas
if [[ ! -d "$base" ]]; then echo "No hay instalación para este usuario."; exit 0; fi
launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
rm -f "$HOME/Library/LaunchAgents/$label.plist" "$base/clave" "$base/receptor" "$base/destino"
if [[ -f "$base/serve" ]]; then
 ts=$(cat "$base/cli")
 if "$ts" serve status --json | grep -q '127.0.0.1:18743'; then
   "$ts" serve --https=8443 off
 fi
 rm -f "$base/serve"
fi
echo "Receptor retirado. Se conservan las carpetas y los PDF. Desvincula el Mac en TUTOR-ia."
