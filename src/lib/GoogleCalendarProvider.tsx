import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ErrorGoogle, SenseServidor, autorizarGoogle, connectarPermanent, desconnectarServidor, tokenServidor } from './googleCalendar'

interface Conexion {
  token: string
  expira: number
}

interface GoogleCalendarContext {
  conexion: Conexion | null
  conectar: () => Promise<void>
  desconectar: () => void
  revisarError: (error: unknown) => void
}

const Contexto = createContext<GoogleCalendarContext | null>(null)
const MARGE = 2 * 60_000

/*
 * Conexión permanente (decisión 0026): el servidor de TUTOR-ia guarda el permiso de Google y da un token de acceso
 * nuevo cuando hace falta. Al abrir la app se pide; se renueva solo antes de caducar y al volver a la app.
 * Queda conectada hasta que el tutor pulsa «Desconnectar». Si el servidor aún no está configurado, se usa la
 * conexión de una hora en el navegador (como antes).
 */
export function GoogleCalendarProvider({ children }: { children: ReactNode }) {
  const [conexion, setConexion] = useState<Conexion | null>(null)
  const ambServidor = useRef(true)

  const renovar = useCallback(async () => {
    if (!ambServidor.current) return
    try {
      setConexion(await tokenServidor())
    } catch (error) {
      if (error instanceof SenseServidor) ambServidor.current = false
      // Sin red: se mantiene la conexión que hubiera; se reintenta al volver a la app.
    }
  }, [])

  // Al abrir la app y al volver a ella.
  useEffect(() => {
    void renovar()
    const tornar = () => { if (document.visibilityState === 'visible') void renovar() }
    document.addEventListener('visibilitychange', tornar)
    return () => document.removeEventListener('visibilitychange', tornar)
  }, [renovar])

  // Antes de que caduque el token, se pide otro.
  useEffect(() => {
    if (!conexion || !ambServidor.current) return
    const id = window.setTimeout(() => void renovar(), Math.max(10_000, conexion.expira - Date.now() - MARGE))
    return () => window.clearTimeout(id)
  }, [conexion, renovar])

  const revisarError = useCallback((error: unknown) => {
    if (error instanceof ErrorGoogle && error.status === 401) {
      if (ambServidor.current) void renovar()
      else setConexion(null)
    }
  }, [renovar])

  return <Contexto.Provider value={{
    conexion,
    conectar: async () => {
      if (ambServidor.current) {
        try { setConexion(await connectarPermanent()); return } catch (error) {
          if (!(error instanceof SenseServidor)) throw error
          ambServidor.current = false
        }
      }
      setConexion(await autorizarGoogle())
    },
    desconectar: () => {
      setConexion(null)
      if (ambServidor.current) void desconnectarServidor()
    },
    revisarError,
  }}>{children}</Contexto.Provider>
}

export function useGoogleCalendar() {
  const contexto = useContext(Contexto)
  if (!contexto) throw new Error('GoogleCalendarProvider')
  return contexto
}
