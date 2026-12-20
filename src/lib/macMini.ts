import type { ActaFirmada } from '../data/types'
import { basePdfNas, type CarpetaNas } from './nas'

// Código local generado por el instalador. Solo HTTPS de Tailscale Serve, sin redirecciones.
export async function enviarMac(codigo: string, signal: AbortSignal, copia?: {
  acta: ActaFirmada; destino: CarpetaNas; titulo?: string
}) {
  const partes = /^([a-z0-9-]+\.[a-z0-9-]+\.ts\.net)(:8447)?\|([A-Z2-7]{26,64})$/.exec(codigo)
  if (!partes) throw new Error('NAS')
  const control = new AbortController()
  const abortar = () => control.abort()
  signal.throwIfAborted()
  signal.addEventListener('abort', abortar)
  const reloj = setTimeout(abortar, copia ? 120000 : 15000)
  try {
    let body: string | undefined
    if (copia) {
      const { acta, destino, titulo } = copia
      const nombre = basePdfNas(titulo ?? '', acta.version).replace(/^\.+/, '') ||
        new Date(acta.fecha).toISOString().slice(0, 10) + '-v' + Number(acta.version) + '-' + acta.huella.slice(0, 24)
      body = JSON.stringify({ carpeta: destino, nombre, huella: acta.huella, pdf: acta.pdf })
    }
    const respuesta = await fetch('https://' + partes[1] + (partes[2] ?? ':8443') + '/v1/' + (copia ? 'acta' : 'estado'), {
      method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
      redirect: 'error', signal: control.signal, body,
      headers: { Authorization: 'Bearer ' + partes[3], 'Content-Type': 'application/json' },
    })
    if (!respuesta.ok || await respuesta.text() !== (copia?.acta.huella ?? 'TUTOR-ia/1')) throw new Error('NAS')
  } finally {
    clearTimeout(reloj)
    signal.removeEventListener('abort', abortar)
  }
}
