import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { observarNas, olvidarNas, recordarNas } from '../data/db'
import { useStore } from '../data/store'
import { citaProtegida } from '../data/types'
import { useI18n } from '../lib/i18n'
import { carpetasNas, copiarPdf, destinoNas, prepararNas } from '../lib/nas'

type Acceso = FileSystemDirectoryHandle & {
  queryPermission: (opciones: { mode: 'readwrite' }) => Promise<PermissionState>
  requestPermission: (opciones: { mode: 'readwrite' }) => Promise<PermissionState>
}
type Sesion = { raiz: FileSystemDirectoryHandle; incluir: boolean; hechos: Set<string> }
type Estado = { sesion?: Sesion; estado: 'inicio' | 'permiso' | 'memoria' | 'listo' | 'copiando' | 'ok' | 'error' | 'ruta'; pendientes?: number }
const Contexto = createContext<{ valor: Estado; cambiar: React.Dispatch<React.SetStateAction<Estado>> } | null>(null)

export function SesionNas({ children }: { children: ReactNode }) {
  const [valor, cambiar] = useState<Estado>({ estado: 'inicio' })
  useEffect(() => {
    if (!(window as Selector).showDirectoryPicker) return
    return observarNas((preferencia) => {
      if (preferencia) cambiar({ estado: 'copiando', sesion: { ...preferencia, hechos: new Set() } })
      else cambiar((antes) => antes.sesion ? { estado: 'inicio' } : antes)
    }, () => cambiar({ estado: 'memoria' }))
  }, [])
  return <Contexto.Provider value={{ valor, cambiar }}>{children}</Contexto.Provider>
}

// La sesión vive dentro de Cerradura, pero sobre las recargas del almacén al sincronizar.
export function CopiaNas() {
  const { actas, registros, modo } = useStore()
  const { valor: { sesion }, cambiar } = useContext(Contexto)!
  useEffect(() => {
    if (!sesion || modo !== 'propio') return
    const { raiz, incluir, hechos } = sesion
    const citas = new Map(registros.map((r) => [r.id, r]))
    const tareas = actas.flatMap((acta) => {
      const cita = citas.get(acta.registroId)
      if (!cita || (!incluir && citaProtegida(cita))) return []
      const destino = destinoNas(cita.tipo)
      return destino ? [{ acta, destino, titulo: acta.tituloCita ?? cita.titulo, clave: destino + '/' + acta.id + '/' + acta.huella }] : []
    })
    const control = new AbortController()
    let ocupado = false
    const copiar = async () => {
      if (ocupado || control.signal.aborted) return
      const pendientes = tareas.filter(({ clave }) => !hechos.has(clave))
      ocupado = true
      try {
        const permiso = await (raiz as Acceso).queryPermission({ mode: 'readwrite' })
        if (control.signal.aborted) return
        if (permiso !== 'granted') {
          cambiar({ sesion, estado: 'permiso', pendientes: pendientes.length })
          ocupado = false
          return
        }
      } catch {
        if (!control.signal.aborted) cambiar({ sesion, estado: 'error', pendientes: pendientes.length })
        ocupado = false
        return
      }
      if (pendientes.length) cambiar({ sesion, estado: 'copiando', pendientes: pendientes.length })
      let fallos = 0
      for (const { acta, destino, titulo, clave } of pendientes) {
        if (control.signal.aborted) return
        try {
          await copiarPdf(raiz, destino, acta, control.signal, titulo)
          hechos.add(clave)
        } catch (e) {
          if (e instanceof DOMException && e.name === 'NotAllowedError') {
            if (!control.signal.aborted) cambiar({ sesion, estado: 'permiso' })
            ocupado = false
            return
          }
          fallos++
        }
      }
      ocupado = false
      if (!control.signal.aborted) cambiar({ sesion, estado: fallos ? 'error' : 'ok', pendientes: fallos })
    }
    void copiar()
    const reloj = window.setInterval(copiar, 60000)
    window.addEventListener('online', copiar)
    return () => {
      control.abort()
      window.clearInterval(reloj)
      window.removeEventListener('online', copiar)
    }
  }, [sesion, modo, actas, registros, cambiar])
  return null
}

type Selector = { showDirectoryPicker?: (options: { mode: 'readwrite'; id: string }) => Promise<FileSystemDirectoryHandle> }

export function PanelNas() {
  const ctx = useContext(Contexto)
  const { t } = useI18n()
  const { modo } = useStore()
  const [incluir, elegir] = useState(false)
  const [ocupado, esperar] = useState(false)
  if (!ctx) return null
  const { valor, cambiar } = ctx
  const { sesion, estado, pendientes } = valor
  const seleccionar = async (copiar: boolean) => {
    esperar(true)
    try {
      const base = await (window as Selector).showDirectoryPicker!({ mode: 'readwrite', id: 'amassades' })
      const raiz = await prepararNas(base)
      if (!raiz) cambiar({ estado: 'ruta' })
      else if (copiar) {
        try { await recordarNas(raiz, incluir) }
        catch { cambiar({ estado: 'memoria' }) }
      }
      else cambiar({ estado: 'listo' })
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) cambiar({ estado: 'error' })
    } finally { esperar(false) }
  }
  const permitir = async () => {
    if (!sesion) return
    esperar(true)
    try {
      const permiso = await (sesion.raiz as Acceso).requestPermission({ mode: 'readwrite' })
      if (permiso === 'granted') cambiar((actual) => actual.sesion === sesion
        ? { sesion: { ...sesion }, estado: 'copiando' } : actual)
    } catch { /* El aviso de permiso se mantiene hasta que el navegador lo conceda. */ }
    finally { esperar(false) }
  }
  const detener = async () => {
    esperar(true)
    try {
      await olvidarNas()
      cambiar({ estado: 'inicio' })
      elegir(false)
    } catch { cambiar({ sesion, estado: 'memoria' }) }
    finally { esperar(false) }
  }
  const mensajes = { inicio: '', permiso: t.nasPermiso, memoria: t.nasMemoria, listo: t.nasListo, error: t.nasError, ruta: t.nasRuta, copiando: t.nasCopiando, ok: t.nasOk }
  const boton = 'min-h-11 rounded-xl bg-accent-soft px-3 text-sm font-semibold text-accent disabled:opacity-50'
  return <details className="mt-4 rounded-2xl border border-line bg-surface px-4">
    <summary className="cursor-pointer py-3 font-semibold">{t.nasTitulo}{estado === 'permiso' && ' · ' + t.nasAutorizar}</summary>
    <div className="space-y-3 pb-4 text-sm">
      <p>{carpetasNas.join(' · ')}</p>
      {!(window as Selector).showDirectoryPicker ? <p>{t.nasNavegador}</p> : sesion ? <>
        <p>{sesion.incluir ? t.nasProtegidas : t.nasSinProtegidas}</p>
        {estado === 'permiso' && <button className={boton} disabled={ocupado} onClick={permitir}>{t.nasAutorizar}</button>}
        <button className={boton} disabled={ocupado} onClick={detener}>{t.nasParar}</button>
      </> : <>
        <p>{t.nasRuta}</p>
        <button className={boton} disabled={ocupado} onClick={() => seleccionar(false)}>{t.nasCrear}</button>
        {modo === 'propio' && <div className="space-y-2 border-t border-line pt-3">
          <p>{t.nasAviso}</p>
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={incluir} onChange={(e) => elegir(e.target.checked)} />{t.nasProtegidas}</label>
          <button className={boton} disabled={ocupado} onClick={() => seleccionar(true)}>{t.nasActivar}</button>
        </div>}
      </>}
      <p role="status" className="font-medium">{mensajes[estado]} {!!pendientes && '(' + pendientes + ')'}</p>
    </div>
  </details>
}
