import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { ErrorGoogle, autorizarGoogle } from './googleCalendar'

interface Conexion {
  token: string
  expira: number
}

interface GoogleCalendarContext {
  conexion: Conexion | null
  /** Ya se conectó antes en este dispositivo: el botón reconecta sin volver a elegir cuenta. */
  conectadoAntes: boolean
  conectar: () => Promise<void>
  desconectar: () => void
  revisarError: (error: unknown) => void
}

const Contexto = createContext<GoogleCalendarContext | null>(null)

/*
 * La autorización de Google dura una hora. Se guarda en sessionStorage (no en localStorage) para que recargar la
 * página no desconecte: se borra al cerrar la pestaña o la app. En localStorage solo queda la marca «ya conectado»,
 * sin ningún dato personal, para reconectar con un toque (decisión 0025).
 */
const CLAU_SESSIO = 'tutoria-google-sessio'
const CLAU_ABANS = 'tutoria-google-conectat'
const MARGE = 60_000

function llegirSessio(): Conexion | null {
  try {
    const c = JSON.parse(sessionStorage.getItem(CLAU_SESSIO) ?? 'null') as Conexion | null
    return c && c.expira - MARGE > Date.now() ? c : null
  } catch { return null }
}
function guardarSessio(c: Conexion | null) {
  try {
    if (c) { sessionStorage.setItem(CLAU_SESSIO, JSON.stringify(c)); localStorage.setItem(CLAU_ABANS, '1') }
    else sessionStorage.removeItem(CLAU_SESSIO)
  } catch { /* sin almacenamiento: la conexión dura lo que la página */ }
}
const llegirAbans = () => { try { return localStorage.getItem(CLAU_ABANS) === '1' } catch { return false } }

export function GoogleCalendarProvider({ children }: { children: ReactNode }) {
  const [conexion, setConexionEstat] = useState<Conexion | null>(llegirSessio)
  const [conectadoAntes, setConectadoAntes] = useState(llegirAbans)
  const setConexion = useCallback((c: Conexion | null) => { guardarSessio(c); setConexionEstat(c) }, [])

  const revisarError = useCallback((error: unknown) => {
    if (error instanceof ErrorGoogle && error.status === 401) setConexion(null)
  }, [setConexion])

  return <Contexto.Provider value={{
    conexion,
    conectadoAntes,
    conectar: async () => { setConexion(await autorizarGoogle(conectadoAntes)); setConectadoAntes(true) },
    desconectar: () => {
      setConexion(null)
      // Desconectar a mano olvida también la marca: la próxima vez se vuelve a elegir cuenta.
      try { localStorage.removeItem(CLAU_ABANS) } catch { /* nada */ }
      setConectadoAntes(false)
    },
    revisarError,
  }}>{children}</Contexto.Provider>
}

export function useGoogleCalendar() {
  const contexto = useContext(Contexto)
  if (!contexto) throw new Error('GoogleCalendarProvider')
  return contexto
}
