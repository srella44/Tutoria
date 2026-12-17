import { useEffect, useState } from 'react'

/** Actualiza al cambiar de minuto y al volver del bloqueo, aunque iOS haya suspendido la app. */
export function useAhora() {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    let timer: number
    const programar = () => {
      timer = window.setTimeout(actualizar, 60_000 - Date.now() % 60_000)
    }
    const actualizar = () => {
      window.clearTimeout(timer)
      if (document.hidden) return
      setAhora(new Date())
      programar()
    }
    programar()
    document.addEventListener('visibilitychange', actualizar)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', actualizar)
    }
  }, [])
  return ahora
}
