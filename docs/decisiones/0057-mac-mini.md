# 0057 · Envío directo de actas por la red privada

Un receptor local de Go escucha en la interfaz de bucle local del Mac mini. El usuario configura Tailscale Serve en el puerto HTTPS 8443 mediante el instalador. No hay un intermediario nuevo de pago. La aplicación admite un destino por perfil y cifra el código de vinculación en sus metadatos locales. Las actas protegidas quedan fuera por defecto. El receptor valida origen, autorización, destino limitado a cuatro carpetas, tamaño, cabecera y huella. Solo permite enviar y confirmar, sin lectura remota ni borrado.

Las actas ya guardadas en el cuaderno cifrado permiten reconstruir los envíos al volver a desbloquear. El servidor comprueba duplicados y publica los PDF mediante un enlace físico desde un temporal en el mismo directorio. Requiere una cuenta de macOS iniciada, un volumen compatible y la app del dispositivo emisor activa durante la entrega. Las copias del NAS se leen sin PIN.

Para construir el receptor, en mac-mini con Go 1.25 o superior ejecuta go test ./... y genera receptor-arm64 y receptor-amd64 con CGO_ENABLED=0 GOOS=darwin GOARCH=arm64 o amd64, go build -trimpath -ldflags="-s -w". Incluye ambos archivos en el paquete con sus sumas SHA256SUMS, los dos scripts y LEEME.txt.

En Ubuntu, si 8443 ya está ocupado, el instalador alternativo incluye el sufijo :8447 en el nombre del servidor del código. El cliente acepta únicamente esa alternativa y nunca reintenta con la clave en otro puerto.
