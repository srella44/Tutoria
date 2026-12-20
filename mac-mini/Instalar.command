#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
base="$HOME/Library/Application Support/TutoriaNAS"
label=app.pretzhet.tutoria.nas
dominio="gui/$(id -u)"
plist="$HOME/Library/LaunchAgents/$label.plist"
trap 'echo "No se completó la instalación. Comprueba los avisos de macOS y Tailscale. Puedes volver a ejecutar este instalador."' ERR
echo "TUTOR-ia · Copia privada de actas"
echo "Elige la carpeta compartida Escola o su subcarpeta amassades. Los PDF se podrán leer sin PIN."
ts=$(command -v tailscale || true)
if [[ -z "$ts" ]]; then ts=/Applications/Tailscale.app/Contents/MacOS/Tailscale; fi
if [[ ! -x "$ts" ]]; then echo "Abre Tailscale y activa su herramienta de línea de comandos."; exit 1; fi
dns=$("$ts" status --json | /usr/bin/plutil -extract Self.DNSName raw -o - - | sed 's/\.$//')
if [[ ! "$dns" =~ ^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$ ]]; then echo "Activa Tailscale y MagicDNS."; exit 1; fi
actual=$("$ts" serve status --json)
if echo "$actual" | grep -q '8443' && [[ ! -f "$base/serve" ]]; then
 echo "Ya se usa el puerto 8443 en Tailscale. No se ha modificado."; exit 1
fi
if echo "$actual" | grep -Eq '8443"[[:space:]]*:[[:space:]]*true'; then
 echo "El puerto está en modo público. No se puede usar."; exit 1
fi
destino=$(/usr/bin/osascript -e 'POSIX path of (choose folder with prompt "Elige Escola o amassades en el Mac mini")')
destino=${destino%/}
case "$(basename "$destino")" in
 Escola|Escòla|Escòla) destino="$destino/amassades" ;;
 amassades) ;;
 *) echo "Solo se acepta Escola o amassades."; exit 1 ;;
esac
mkdir -p "$destino" "$base" "$HOME/Library/LaunchAgents"
chmod 700 "$base"
for nombre in Claustre T’escoti Familhes Auti; do
 [[ ! -L "$destino/$nombre" ]] || exit 1
 mkdir -p "$destino/$nombre"
done
test -w "$destino"
case "$(uname -m)" in
 arm64) programa=./receptor-arm64 ;;
 x86_64) programa=./receptor-amd64 ;;
 *) echo "Este Mac necesita otra arquitectura.";exit 1 ;;
esac
/usr/bin/shasum -a 256 -c SHA256SUMS
clave=$("$programa" clave)
if [[ -f "$base/destino" && "$(cat "$base/destino")" != "$destino" ]]; then
 echo "Hay otra carpeta vinculada. Desinstala primero para cambiar de destino."; exit 1
fi
if launchctl print "$dominio/$label" >/dev/null 2>&1; then launchctl bootout "$dominio/$label"; fi
/usr/bin/install -m 700 "$programa" "$base/receptor.nuevo"
mv "$base/receptor.nuevo" "$base/receptor"
printf '%s\n' "$destino" > "$base/destino"
if [[ ! -s "$base/clave" ]]; then printf '%s\n' "$clave" > "$base/clave"; fi
printf '%s\n' "$ts" > "$base/cli"
tmp=$(/usr/bin/mktemp "$base/agent.XXXXXX")
rm -f "$tmp"
/usr/bin/plutil -create xml1 "$tmp"
/usr/bin/plutil -insert Label -string "$label" "$tmp"
/usr/bin/plutil -insert ProgramArguments -array "$tmp"
/usr/bin/plutil -insert ProgramArguments.0 -string "$base/receptor" "$tmp"
/usr/bin/plutil -insert ProgramArguments.1 -string "$base" "$tmp"
/usr/bin/plutil -insert RunAtLoad -bool YES "$tmp"
/usr/bin/plutil -insert KeepAlive -bool YES "$tmp"
/usr/bin/plutil -insert StandardErrorPath -string "$base/estado.log" "$tmp"
mv "$tmp" "$plist"
launchctl bootstrap "$dominio" "$plist"
sleep 2
pid=$(launchctl print "$dominio/$label" | awk '/^[[:space:]]*pid = /{print $3; exit}')
[[ -n "$pid" ]] && /usr/sbin/lsof -nP -a -p "$pid" -iTCP:18743 -sTCP:LISTEN >/dev/null || { echo "Receptor no disponible. Revisa $base/estado.log"; exit 1; }
echo "Tailscale Serve (solo red privada). Si pide activar HTTPS, sigue su enlace. No actives Funnel."
"$ts" serve --bg --https=8443 http://127.0.0.1:18743
touch "$base/serve"
printf '%s' "$dns|$(cat "$base/clave")" | pbcopy
echo "Receptor iniciado. Código privado copiado al portapapeles del Mac."
echo "En el iPad, abre TUTOR-ia > Amassades > NAS y pega el código en Copia directa al Mac mini."
echo "Si no compartes portapapeles, usa el código que se muestra debajo. No lo compartas con terceros."
printf '\n%s|%s\n\n' "$dns" "$(cat "$base/clave")"
