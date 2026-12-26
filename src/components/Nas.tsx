import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { enviarMac } from '../lib/macMini'
import { recordarMac, type PreferenciaNas, observarNas, olvidarNas, recordarNas } from '../data/db'
import { useStore } from '../data/store'
import { citaProtegida, type Registro } from '../data/types'
import { useI18n } from '../lib/i18n'
import { carpetasNas, copiarPdf, destinoNas, prepararNas } from '../lib/nas'

type Acceso = FileSystemDirectoryHandle & {
  queryPermission: (opciones: { mode: 'readwrite' }) => Promise<PermissionState>
  requestPermission: (opciones: { mode: 'readwrite' }) => Promise<PermissionState>
}
type Sesion = PreferenciaNas & { hechos: Set<string> }
type Estado = { sesion?: Sesion; estado: 'inicio' | 'conexion' | 'permiso' | 'memoria' | 'listo' | 'copiando' | 'ok' | 'error' | 'ruta'; pendientes?: number }
const Contexto = createContext<{ valor: Estado; cambiar: React.Dispatch<React.SetStateAction<Estado>> } | null>(null)

export function SesionNas({ children }: { children: ReactNode }) {
  const [valor, cambiar] = useState<Estado>({ estado: 'inicio' })
  useEffect(() => {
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
      if (sesion.codigo) pendientes.reverse()
      ocupado = true
      try {
        if (sesion.codigo !== undefined) {
          if (pendientes.length) await enviarMac(sesion.codigo, control.signal)
        } else {
          const permiso = await (raiz as Acceso).queryPermission({ mode: 'readwrite' })
          if (control.signal.aborted) return
          if (permiso !== 'granted') {
            cambiar({ sesion, estado: 'permiso', pendientes: pendientes.length })
            ocupado = false
            return
          }
        }
      } catch {
        if (!control.signal.aborted) cambiar({ sesion, estado: 'error', pendientes: pendientes.length })
        ocupado = false
        return
      }
      if (control.signal.aborted) return
      if (pendientes.length) cambiar({ sesion, estado: 'copiando', pendientes: pendientes.length })
      let fallos = 0
      for (const { acta, destino, titulo, clave } of pendientes) {
        if (control.signal.aborted) return
        try {
          if (sesion.codigo !== undefined) await enviarMac(sesion.codigo, control.signal, { acta, destino, titulo })
          else await copiarPdf(sesion.raiz, destino, acta, control.signal, titulo)
          if (control.signal.aborted) return
          hechos.add(clave)
          cambiar({ sesion, estado: 'copiando' })
        } catch (e) {
          if (raiz && e instanceof DOMException && e.name === 'NotAllowedError') {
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
    const volver = () => { if (document.visibilityState === 'visible') void copiar() }
    document.addEventListener('visibilitychange', volver)
    window.addEventListener('online', copiar)
    return () => {
      control.abort()
      window.clearInterval(reloj)
      document.removeEventListener('visibilitychange', volver)
      window.removeEventListener('online', copiar)
    }
  }, [sesion, modo, actas, registros, cambiar])
  return null
}

type Selector = { showDirectoryPicker?: (options: { mode: 'readwrite'; id: string }) => Promise<FileSystemDirectoryHandle> }

function AccesoNas({ vincular }: { vincular: (codigo: string) => void }) {
  const { t } = useI18n()
  const [nombre, escribirNombre] = useState('')
  const [activo, abrir] = useState(false)
  const marco = useRef<HTMLIFrameElement>(null)
  const dns = nombre.trim().toLowerCase()
  const valido = /^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/.test(dns)
  const origen = 'https://' + dns + ':8447'
  useEffect(() => {
    if (!activo || !valido) return
    const recibir = (e: MessageEvent) => {
      if (!marco.current?.contentWindow || e.source !== marco.current.contentWindow || e.origin !== origen) return
      const permiso = e.data?.tutoriaNas
      if (typeof permiso !== 'string' || !/^[A-Z2-7]{26}$/.test(permiso)) return
      abrir(false)
      vincular(dns + ':8447|' + permiso)
    }
    window.addEventListener('message', recibir)
    return () => window.removeEventListener('message', recibir)
  }, [activo, valido, origen, dns, vincular])
  return <>
    <p>{t.nasAcceso}</p>
    <label className="block">{t.nasServidor}
      <input className="mt-1 min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-base"
        autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="nas.example.ts.net"
        value={nombre} onChange={e => { abrir(false); escribirNombre(e.target.value) }} />
    </label>
    {activo && valido
      ? <iframe ref={marco} title={t.nasEntrar} src={origen + '/v1/acceso'} referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-forms" className="h-80 w-full rounded-xl bg-white" />
      : <button type="button" className="min-h-11 rounded-xl bg-accent px-4 font-semibold text-white disabled:opacity-50"
          disabled={!valido} onClick={() => abrir(true)}>{t.nasEntrar}</button>}
  </>
}

export function PanelNas() {
  const ctx = useContext(Contexto)
  const { t } = useI18n()
  const { modo } = useStore()
  const [incluir, elegir] = useState(false)
  const [ocupado, esperar] = useState(false)
  const [codigo, escribir] = useState('')
  const selector = (window as Selector).showDirectoryPicker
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
  const conectar = async (valor: string) => {
    esperar(true)
    try {
      await enviarMac(valor, new AbortController().signal)
      await recordarMac(valor, incluir)
      escribir('')
    } catch { cambiar({ estado: 'conexion' }) }
    finally { esperar(false) }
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
  const mensajes = { inicio: '', conexion: t.macError, permiso: t.nasPermiso, memoria: t.nasMemoria, listo: t.nasListo, error: sesion?.codigo ? t.macPendiente : t.nasError, ruta: t.nasRuta, copiando: t.nasCopiando, ok: t.nasOk }
  const boton = 'min-h-11 rounded-xl bg-accent-soft px-3 text-sm font-semibold text-accent disabled:opacity-50'
  return <details className="mt-4 rounded-2xl border border-line bg-surface px-4">
    <summary className="cursor-pointer py-3 font-semibold">{t.nasTitulo}{estado === 'permiso' && ' · ' + t.nasAutorizar}</summary>
    <div className="space-y-3 pb-4 text-sm">
      <p>{carpetasNas.join(' · ')}</p>
      {sesion ? <>
        {sesion.codigo && <p>{t.macVinculado}</p>}
        <p>{sesion.incluir ? t.nasProtegidas : t.nasSinProtegidas}</p>
        {estado === 'permiso' && <button className={boton} disabled={ocupado} onClick={permitir}>{t.nasAutorizar}</button>}
        <button className={boton} disabled={ocupado} onClick={detener}>{t.nasParar}</button>
      </> : <>
        {selector && <>
        <p>{t.nasRuta}</p>
        <button className={boton} disabled={ocupado} onClick={() => seleccionar(false)}>{t.nasCrear}</button>
        </>}
        {modo === 'propio' && <div className="space-y-2 border-t border-line pt-3">
          <p>{t.nasAviso}</p>
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={incluir} onChange={(e) => elegir(e.target.checked)} />{t.nasProtegidas}</label>
          {selector && <button className={boton} disabled={ocupado} onClick={() => seleccionar(true)}>{t.nasActivar}</button>}
          <div className="space-y-2 pt-2">
            <p className="font-semibold">{t.macTitulo}</p>
            {!ocupado && <AccesoNas vincular={conectar} />}
            <details><summary className="cursor-pointer py-3">{t.macCodigo}</summary>
            <p>{t.macAyuda}</p>
            <input className="min-h-11 w-full rounded-xl border border-line bg-bg px-3" type="password"
              autoComplete="off" autoCapitalize="none" spellCheck={false} aria-label={t.macCodigo}
              placeholder={t.macCodigo} value={codigo} onChange={(e) => escribir(e.target.value)} />
            <button type="button" className={boton} disabled={ocupado || !codigo.trim()} onClick={() => conectar(codigo.trim())}>{t.macConectar}</button>
            </details>
          </div>
        </div>}
      </>}
      <p role="status" className="font-medium">{mensajes[estado]} {!!pendientes && '(' + pendientes + ')'}</p>
    </div>
  </details>
}

/** Estado de la última versión verificada, tanto por Tailscale como por carpeta local. */
export function EstadoMac({ cita, compacto = false }: { cita: Registro; compacto?: boolean }) {
  const ctx = useContext(Contexto)
  const { actas, modo } = useStore()
  const { t } = useI18n()
  if (!ctx || modo !== 'propio') return null
  const { sesion, estado } = ctx.valor
  const ultima = actas.filter((a) => a.registroId === cita.id).sort((a, b) => b.version - a.version)[0]
  const destino = destinoNas(cita.tipo)
  if (!ultima || !destino) return null
  const clave = destino + '/' + ultima.id + '/' + ultima.huella
  const excluida = citaProtegida(cita) && !sesion?.incluir
  const guardada = sesion?.hechos.has(clave)
  const texto = excluida ? t.nasActaExcluida
    : guardada ? t.nasActaGuardada
    : !sesion ? t.nasActaSinConfigurar
    : estado === 'permiso' ? t.nasAutorizar
    : estado === 'error' || estado === 'memoria' ? t.nasActaPendiente
    : t.nasActaEnviando
  const clase = compacto ? 'block text-xs font-medium' : 'block rounded-xl bg-accent-soft p-3 text-sm font-medium'
  return <span role={compacto ? undefined : 'status'} className={clase + (guardada ? ' text-accent' : ' text-muted')}>{texto}</span>
}
