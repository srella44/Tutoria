// Actualización obligatoria (decisión 0031).
//
// - Mira `/version.json` (sin caché) al arrancar, al volver a la app (focus, visibilitychange, online; como
//   mucho cada 10 s) y cada 5 minutos. El service worker nuevo (`onNeedRefresh`) y la API (409 VERSION) también avisan.
// - Con otra versión publicada, pantalla completa «Ia ua version naua dera aplicacion» + «Actualizar ara», sin cerrar.
// - Pero nunca en mal momento: se APLAZA mientras haya una retención (Mòde firma, una amassada abierta, un
//   formulario con cambios), mientras se escribe en un campo o si se ha escrito hace menos de 90 s. En cuanto
//   se llega a un punto seguro, la pantalla sale sola.
// - «Actualizar ara»: espera a que acaben las escrituras en IndexedDB y prueba a subir la cola (lo que no suba
//   se queda en la cola del aparelh), activa el service worker nuevo y recarga.
// - Sin bucles: antes de recargar se apunta en sessionStorage a qué versión se iba; si tras recargar aún llega
//   otra (propagación de la CDN), «Actualizant…» y otro intento con espera creciente.
//
// Todo lo del navegador se inyecta: así se prueba sin DOM.
import { esperaReintento, hayQueActualizar, leerFicheroVersion, RUTA_VERSION } from './version'

export const INTERVALO_MS = 5 * 60_000
const MIN_ENTRE_COMPROBACIONES = 10_000
/** Tras escribir en un campo, se espera este tiempo sin escribir antes de enseñar la pantalla. */
export const PAUSA_ESCRITURA_MS = 90_000

export type Fase = 'al-dia' | 'nova' | 'actualizant'
export interface Estado {
  fase: Fase
  /** Versión publicada ('?' si se sabe que hay otra pero no cuál). */
  publicada: string | null
  /** Hay otra versión pero aún no es buen momento (firma, amassada, formulario o escritura reciente). */
  aplazada: boolean
  /** Tras recargar sigue llegando la versión vieja: se reintenta solo dentro de `espera` ms. */
  espera: number | null
  /** Acabando de enregistrar antes de recargar. */
  enregistrant: boolean
}

/** ¿Hay que aplazar la pantalla? (función pura) */
export function hayQueAplazar(op: { retenciones: ReadonlySet<string>; ultimaEscritura: number; ahora: number; editando: boolean }): boolean {
  return op.retenciones.size > 0 || op.editando || op.ahora - op.ultimaEscritura < PAUSA_ESCRITURA_MS
}

/** ¿Se enseña la pantalla? Una vez tocado «Actualizar ara» ya no se aplaza. */
export const pantallaVisible = (e: Estado): boolean => e.fase === 'actualizant' || (e.fase === 'nova' && !e.aplazada)

interface Almacen { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
interface Oyentes { addEventListener(t: string, f: () => void): void; removeEventListener(t: string, f: () => void): void }
interface Registro { objetivo: string; intentos: number }

export interface Opciones {
  version: string
  /** Fichero de versión (por defecto `/version.json`; la página de aportaciones usa `/aportar/version.json`). */
  ruta?: string
  pedir?: (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>
  almacen?: Almacen | null
  ventana?: Oyentes | null
  documento?: (Oyentes & { visibilityState?: string }) | null
  /** ¿Hay un campo de texto con el foco? */
  editando?: () => boolean
  /** Antes de recargar: acabar escrituras y subir la cola (con su propio límite de tiempo). */
  antesDeRecargar?: () => Promise<unknown>
  /** Activa el service worker nuevo. */
  activarServiceWorker?: () => Promise<unknown>
  recargar?: () => void
  ahora?: () => number
  temporizador?: { poner(f: () => void, ms: number): unknown; quitar(id: unknown): void }
  intervaloMs?: number
}

export interface Actualizador {
  readonly version: string
  estado(): Estado
  suscribir(f: () => void): () => void
  iniciar(): () => void
  comprobar(): Promise<void>
  /** Otro canal (service worker, API) dice que hay otra versión. */
  avisar(publicada?: string | null): void
  actualizar(): Promise<void>
  /** Retiene (o suelta) la pantalla: Mòde firma, amassada, formulario con cambios… */
  retener(clave: string, si: boolean): void
  /** ¿Está puesta esta retención? (p. ej. 'firma': el Mòde firma está abierto). */
  retenido(clave: string): boolean
  /** Se acaba de escribir en un campo. */
  escritura(): void
  /** Vuelve a mirar si ya es buen momento (al perder el foco un campo, cada pocos segundos). */
  revisar(): void
}

const CLAVE = 'tutoria-actualizacion'

export function crearActualizador(op: Opciones): Actualizador {
  const ahora = op.ahora ?? (() => Date.now())
  const pedir = op.pedir ?? ((u: string) => fetch(u, { cache: 'no-store', credentials: 'same-origin', headers: { accept: 'application/json' } }))
  const almacen = op.almacen === undefined ? sesion() : op.almacen
  const ventana = op.ventana === undefined ? (typeof window === 'undefined' ? null : window) : op.ventana
  const documento = op.documento === undefined ? (typeof document === 'undefined' ? null : document) : op.documento
  const editando = op.editando ?? (() => false)
  const t = op.temporizador ?? { poner: (f: () => void, ms: number) => setTimeout(f, ms), quitar: (id: unknown) => clearTimeout(id as number) }

  const retenciones = new Set<string>()
  const oyentes = new Set<() => void>()
  let ultimaEscritura = -Infinity
  let estado: Estado = { fase: 'al-dia', publicada: null, aplazada: false, espera: null, enregistrant: false }
  let enCurso: Promise<void> | null = null
  let ultima = -Infinity
  let reintento: unknown = null
  let revision: unknown = null
  let actualizando = false

  const aplazar = () => hayQueAplazar({ retenciones, ultimaEscritura, ahora: ahora(), editando: editando() })
  const fijar = (cambios: Partial<Estado>) => {
    const nuevo = { ...estado, ...cambios }
    if ((Object.keys(nuevo) as (keyof Estado)[]).every((k) => nuevo[k] === estado[k])) return
    estado = nuevo
    oyentes.forEach((f) => f())
  }
  // Mientras está aplazada, se vuelve a mirar cada 5 s (la pausa tras escribir acaba sola).
  const programarRevision = () => {
    if (revision !== null || estado.fase !== 'nova' || !estado.aplazada) return
    revision = t.poner(() => { revision = null; a.revisar() }, 5_000)
  }

  const leer = (): Registro | null => {
    try {
      const r = JSON.parse(almacen?.getItem(CLAVE) ?? 'null') as Partial<Registro> | null
      return r && typeof r.objetivo === 'string' && typeof r.intentos === 'number' && r.intentos >= 1 ? { objetivo: r.objetivo, intentos: Math.floor(r.intentos) } : null
    } catch { return null }
  }
  const escribir = (r: Registro | null) => {
    try { if (r) almacen?.setItem(CLAVE, JSON.stringify(r)); else almacen?.removeItem(CLAVE) } catch { /* sin almacenamiento */ }
  }

  function alDia() {
    escribir(null)
    if (reintento !== null) { t.quitar(reintento); reintento = null }
    if (!actualizando) fijar({ fase: 'al-dia', publicada: null, aplazada: false, espera: null })
  }

  function distinta(publicada: string) {
    if (actualizando) return
    const r = leer()
    if (r) {
      // Ya se recargó para actualizar y aún llega otra versión: reintento solo, con espera creciente.
      const espera = esperaReintento(r.intentos)
      fijar({ fase: 'actualizant', publicada, espera, aplazada: false })
      if (reintento === null) reintento = t.poner(() => { reintento = null; void a.actualizar() }, espera)
      return
    }
    fijar({ fase: 'nova', publicada: estado.publicada && estado.publicada !== '?' && publicada === '?' ? estado.publicada : publicada, aplazada: aplazar() })
    programarRevision()
  }

  const a: Actualizador = {
    version: op.version,
    estado: () => estado,
    suscribir(f) { oyentes.add(f); return () => { oyentes.delete(f) } },

    comprobar() {
      if (enCurso) return enCurso
      ultima = ahora()
      enCurso = (async () => {
        try {
          const r = await pedir(`${op.ruta ?? RUTA_VERSION}?t=${ultima}`)
          if (!r.ok) return
          const v = leerFicheroVersion(await r.json())
          if (!v) return
          if (hayQueActualizar(op.version, v)) distinta(v)
          else if (estado.publicada !== '?') alDia()
        } catch {
          /* sin conexión o sesión de Access caducada: ya se mirará */
        } finally {
          enCurso = null
        }
      })()
      return enCurso
    },

    avisar(publicada) {
      distinta(publicada && hayQueActualizar(op.version, publicada) ? publicada : '?')
    },

    async actualizar() {
      if (actualizando) return
      actualizando = true
      if (reintento !== null) { t.quitar(reintento); reintento = null }
      const previo = leer()
      escribir({ objetivo: estado.publicada ?? '?', intentos: (previo?.intentos ?? 0) + 1 })
      fijar({ fase: 'actualizant', espera: null, aplazada: false, enregistrant: true })
      try { await op.antesDeRecargar?.() } catch { /* lo que no suba se queda en la cola del aparelh */ }
      fijar({ enregistrant: false })
      try { await op.activarServiceWorker?.() } catch { /* la recarga basta */ }
      ;(op.recargar ?? (() => location.reload()))()
    },

    retener(clave, si) {
      if (si) retenciones.add(clave)
      else retenciones.delete(clave)
      oyentes.forEach((f) => f())
      a.revisar()
    },

    retenido: (clave) => retenciones.has(clave),

    escritura() {
      ultimaEscritura = ahora()
      if (estado.fase === 'nova' && !estado.aplazada) fijar({ aplazada: true })
      programarRevision()
    },

    revisar() {
      if (estado.fase !== 'nova') return
      fijar({ aplazada: aplazar() })
      programarRevision()
    },

    iniciar() {
      const quizas = () => { if (ahora() - ultima >= MIN_ENTRE_COMPROBACIONES) void a.comprobar() }
      const alVer = () => { if (!documento || documento.visibilityState !== 'hidden') quizas() }
      ventana?.addEventListener('focus', quizas)
      ventana?.addEventListener('online', quizas)
      documento?.addEventListener('visibilitychange', alVer)
      const id = setInterval(quizas, op.intervaloMs ?? INTERVALO_MS)
      void a.comprobar()
      return () => {
        ventana?.removeEventListener('focus', quizas)
        ventana?.removeEventListener('online', quizas)
        documento?.removeEventListener('visibilitychange', alVer)
        clearInterval(id)
        if (reintento !== null) { t.quitar(reintento); reintento = null }
        if (revision !== null) { t.quitar(revision); revision = null }
      }
    },
  }
  return a
}

function sesion(): Almacen | null {
  try { return typeof sessionStorage === 'undefined' ? null : sessionStorage } catch { return null }
}

/** Espera una promesa como mucho `ms` (luego sigue igualmente). */
export function conLimite<T>(p: Promise<T>, ms: number): Promise<T | undefined> {
  return Promise.race([p, new Promise<undefined>((r) => setTimeout(() => r(undefined), ms))])
}

/** ¿El foco está en un campo donde se escribe? */
export function hayCampoActivo(doc: Document = document): boolean {
  const el = doc.activeElement as HTMLElement | null
  if (!el) return false
  if (el.isContentEditable || el.tagName === 'TEXTAREA') return true
  if (el.tagName !== 'INPUT') return false
  const tipo = (el as HTMLInputElement).type
  return !['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'color', 'file', 'image', 'hidden'].includes(tipo)
}
