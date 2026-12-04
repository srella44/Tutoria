// El actualizador de la app (decisión 0031): uno solo, compartido por la pantalla, el Mòde firma,
// los formularios y la sincronización (que manda `X-Version` y avisa de un 409 VERSION).
import { useEffect, useSyncExternalStore } from 'react'
import { conLimite, crearActualizador, hayCampoActivo, type Estado } from './actualizacion'
import { CABECERA_VERSION } from './version'

export const actualizador = crearActualizador({
  version: __BUILD_ID__,
  editando: () => typeof document !== 'undefined' && hayCampoActivo(document),
  // Que acaben las escrituras en IndexedDB (cifradas, con su cola). Subirlas no hace falta: tras publicar,
  // la API rechaza esta versión, y la cola sigue en el aparelh para la versión nueva.
  antesDeRecargar: async () => {
    const { esperarEscrituras } = await import('../data/db')
    await conLimite(esperarEscrituras(), 8_000)
  },
  activarServiceWorker,
})

export const cabecerasVersion = (): Record<string, string> => ({ [CABECERA_VERSION]: actualizador.version })

export function useActualizacion(): Estado {
  return useSyncExternalStore(actualizador.suscribir, actualizador.estado, actualizador.estado)
}

/** Mientras `activo`, la pantalla de actualización espera (Mòde firma, amassada, formulario con cambios…). */
export function useRetencion(clave: string, activo = true) {
  useEffect(() => {
    if (!activo) return
    actualizador.retener(clave, true)
    return () => actualizador.retener(clave, false)
  }, [clave, activo])
}

/** Pasa a activo el service worker nuevo (si lo hay) antes de recargar: si no, la recarga traería la copia vieja. */
async function activarServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  const reg = await sw.getRegistration()
  if (!reg) return
  await conLimite(reg.update().catch(() => undefined), 10_000)
  const instalando = reg.installing
  if (instalando && !reg.waiting) {
    await conLimite(new Promise<void>((listo) => {
      const mirar = () => { if (instalando.state !== 'installing') listo() }
      instalando.addEventListener('statechange', mirar)
      mirar()
    }), 20_000)
  }
  const enEspera = reg.waiting
  if (!enEspera) return
  const cambio = new Promise<void>((listo) => sw.addEventListener('controllerchange', () => listo(), { once: true }))
  enEspera.postMessage({ type: 'SKIP_WAITING' })
  await conLimite(cambio, 5_000)
}
