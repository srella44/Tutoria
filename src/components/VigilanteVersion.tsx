// Vigila si hay otra versión publicada y registra el service worker (decisión 0031).
import { useEffect } from 'react'
import { actualizador } from '../lib/actualizadorApp'
import { PantallaActualizacion } from './PantallaActualizacion'

/** La vista previa de una sola página (sin servidor) y el desarrollo no miran nada. */
export function VigilanteVersion() {
  useEffect(() => {
    if (import.meta.env.VITE_SINGLEFILE || import.meta.env.DEV) return
    const parar = actualizador.iniciar()
    // Lo que se escribe en cualquier campo aplaza la pantalla; al soltar el campo se vuelve a mirar.
    const escritura = () => actualizador.escritura()
    const revisar = () => setTimeout(() => actualizador.revisar(), 0)
    document.addEventListener('input', escritura, true)
    document.addEventListener('focusout', revisar, true)
    let vivo = true
    import('virtual:pwa-register').then(({ registerSW }) => {
      if (!vivo) return
      registerSW({
        immediate: true,
        // Un service worker nuevo en espera: hay otra versión aunque `/version.json` aún no lo diga.
        onNeedRefresh: () => actualizador.avisar(null),
        onRegisteredSW: (_url, registro) => {
          if (!registro) return
          const mirar = () => { registro.update().catch(() => {}) }
          setInterval(mirar, 5 * 60_000)
          document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') mirar() })
        },
      })
    }).catch(() => {})
    return () => {
      vivo = false
      parar()
      document.removeEventListener('input', escritura, true)
      document.removeEventListener('focusout', revisar, true)
    }
  }, [])
  return <PantallaActualizacion />
}
