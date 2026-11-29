import type { Registro } from '../data/types'

type TokenResponse = { access_token?: string; expires_in?: number | string }
type TokenClient = { requestAccessToken: (options: { prompt: string }) => void }
type CodeClient = { requestCode: () => void }
type GoogleWindow = Window & {
  google?: { accounts: { oauth2: {
    initCodeClient: (options: {
      client_id: string
      scope: string
      ux_mode: 'popup'
      select_account?: boolean
      callback: (response: { code?: string; error?: string }) => void
      error_callback: () => void
    }) => CodeClient
    initTokenClient: (options: {
    client_id: string
    scope: string
    callback: (response: TokenResponse) => void
    error_callback: () => void
  }) => TokenClient } } }
}

const ABAST = [
  'https://www.googleapis.com/auth/calendar.events.owned',
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
  'https://www.googleapis.com/auth/calendar.events.readonly',
].join(' ')

export interface EventoGoogle {
  id: string
  summary?: string
  start: { date?: string; dateTime?: string }
  end: { date?: string; dateTime?: string }
  extendedProperties?: { private?: { tutoriaRegistro?: string } }
  /** Nombre del calendario de origen (p. ej. uno compartido por el centro). */
  calendario?: string
}

export const googleConfigurado = Boolean(import.meta.env.VITE_GOOGLE_CALENDAR_CLIENT_ID) && !import.meta.env.VITE_SINGLEFILE
const api = 'https://www.googleapis.com/calendar/v3'
const eventosDe = (calendario: string) => `${api}/calendars/${encodeURIComponent(calendario)}/events`
const base = eventosDe('primary')
const google = () => (window as GoogleWindow).google
let carga: Promise<void> | undefined

export function cargarGoogle() {
  if (google()) return Promise.resolve()
  carga ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => google() ? resolve() : reject(new Error('Google Identity Services'))
    script.onerror = () => reject(new Error('Google Identity Services'))
    document.head.append(script)
  }).catch((error: unknown) => {
    carga = undefined
    throw error
  })
  return carga
}

/** Conexión de una hora solo en el navegador: se usa si el servidor aún no tiene el secreto de Google. */
export function autorizarGoogle() {
  return new Promise<{ token: string; expira: number }>((resolve, reject) => {
    const identidad = google()
    if (!identidad) {
      reject(new Error('Google Identity Services'))
      return
    }
    identidad.accounts.oauth2.initTokenClient({
      client_id: import.meta.env.VITE_GOOGLE_CALENDAR_CLIENT_ID,
      // Escribe solo eventos propios; lee también los calendarios compartidos contigo (p. ej. el del centro).
      scope: ABAST,
      callback: ({ access_token, expires_in }) => {
        if (access_token) resolve({ token: access_token, expira: Date.now() + Number(expires_in ?? 3600) * 1000 })
        else reject(new Error('Google OAuth'))
      },
      error_callback: () => reject(new Error('Google OAuth')),
    }).requestAccessToken({ prompt: 'select_account' })
  })
}

/*
 * Conexión permanente (decisión 0026): Google da un código, el servidor de TUTOR-ia lo cambia por un token de
 * renovación y lo guarda. Después se pide al servidor un token de acceso cuando hace falta.
 */
type Conexion = { token: string; expira: number }
export class SenseServidor extends Error {}

function codiGoogle() {
  return new Promise<string>((resolve, reject) => {
    const identidad = google()
    if (!identidad) { reject(new Error('Google Identity Services')); return }
    identidad.accounts.oauth2.initCodeClient({
      client_id: import.meta.env.VITE_GOOGLE_CALENDAR_CLIENT_ID,
      scope: ABAST,
      ux_mode: 'popup',
      select_account: true,
      callback: ({ code }) => code ? resolve(code) : reject(new Error('Google OAuth')),
      error_callback: () => reject(new Error('Google OAuth')),
    }).requestCode()
  })
}

async function servidor(r: Response): Promise<Conexion | null> {
  if (r.status === 501) throw new SenseServidor()
  if (r.status === 404) return null
  if (!r.ok) throw new ErrorGoogle(r.status)
  return r.json()
}
/** Conecta para siempre: pide el código a Google y lo deja al servidor. */
export async function connectarPermanent(): Promise<Conexion> {
  const code = await codiGoogle()
  const c = await servidor(await fetch('/api/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }))
  if (!c) throw new Error('Google OAuth')
  return c
}
/** Token de acceso del servidor; null si no hay conexión guardada. */
export async function tokenServidor(): Promise<Conexion | null> {
  return servidor(await fetch('/api/google', { headers: { accept: 'application/json' } }))
}
export async function desconnectarServidor() {
  await fetch('/api/google', { method: 'DELETE' }).catch(() => undefined)
}

export class ErrorGoogle extends Error {
  readonly status: number

  constructor(status: number) {
    super(`Google Calendar: ${status}`)
    this.status = status
  }
}

async function consultar(token: string, url: URL | string, options: RequestInit = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })
  if (!response.ok) throw new ErrorGoogle(response.status)
  return response
}

async function listar(token: string, filtros: Record<string, string>, signal?: AbortSignal, desde = base) {
  const url = new URL(desde)
  for (const [key, value] of Object.entries(filtros)) url.searchParams.set(key, value)
  const eventos: EventoGoogle[] = []
  let pagina: string | undefined
  do {
    if (pagina) url.searchParams.set('pageToken', pagina)
    const response = await consultar(token, url, { signal })
    const datos: { items?: EventoGoogle[]; nextPageToken?: string } = await response.json()
    eventos.push(...(datos.items ?? []))
    pagina = datos.nextPageToken
  } while (pagina)
  return eventos
}

export type CalendarioGoogle = { id: string; summary?: string; summaryOverride?: string; primary?: boolean; selected?: boolean; hidden?: boolean; backgroundColor?: string }

/*
 * Calendarios que el tutor elige ver en la Agenda. Se guarda en este dispositivo solo una huella de cada id (no el
 * id, que puede ser un correo), así no queda ningún dato personal en localStorage. Sin elección, se usan los que la
 * cuenta tiene marcados en Google Calendar.
 */
const CLAU_TRIATS = 'tutoria-google-calendaris'
const huella = (id: string) => { let h = 5381; for (let i = 0; i < id.length; i++) h = ((h << 5) + h + id.charCodeAt(i)) >>> 0; return h.toString(36) }
function llegirTriats(): Set<string> | undefined {
  try { const v = localStorage.getItem(CLAU_TRIATS); return v ? new Set(JSON.parse(v) as string[]) : undefined } catch { return undefined }
}
export const nomCalendari = (c: CalendarioGoogle) => c.summaryOverride || c.summary || c.id
export const perDefecte = (c: CalendarioGoogle) => Boolean(c.primary || (c.selected && !c.hidden))
export function calendariVisible(c: CalendarioGoogle) {
  const triats = llegirTriats()
  return triats ? triats.has(huella(c.id)) : perDefecte(c)
}
export function guardarTriats(calendaris: CalendarioGoogle[], visibles: Set<string>) {
  try { localStorage.setItem(CLAU_TRIATS, JSON.stringify(calendaris.filter((c) => visibles.has(c.id)).map((c) => huella(c.id)))) } catch { /* sin almacenamiento: se usa la elección por defecto */ }
}

/** Todos los calendarios que la cuenta puede leer (el principal, los propios y los compartidos). */
export async function listarCalendariosGoogle(token: string, signal: AbortSignal): Promise<CalendarioGoogle[]> {
  try {
    const response = await consultar(token, `${api}/users/me/calendarList?minAccessRole=reader`, { signal })
    const datos: { items?: CalendarioGoogle[] } = await response.json()
    const tots = datos.items ?? []
    return tots.length ? tots : [{ id: 'primary', primary: true }]
  } catch (error) {
    if (signal.aborted) throw error
    return [{ id: 'primary', primary: true }]
  }
}

/** Calendarios que se muestran en la Agenda: los que ha elegido el tutor. */
async function calendariosVisibles(token: string, signal: AbortSignal): Promise<CalendarioGoogle[]> {
  return (await listarCalendariosGoogle(token, signal)).filter(calendariVisible)
}

export async function listarMesGoogle(token: string, mes: Date, signal: AbortSignal) {
  const siguiente = new Date(mes.getFullYear(), mes.getMonth() + 1, 1)
  const filtros = { timeMin: mes.toISOString(), timeMax: siguiente.toISOString(), singleEvents: 'true', orderBy: 'startTime' }
  const calendarios = await calendariosVisibles(token, signal)
  const listas = await Promise.all(calendarios.map(async (c) => {
    const eventos = await listar(token, filtros, signal, c.primary ? base : eventosDe(c.id)).catch((error: unknown) => {
      if (c.primary || signal.aborted) throw error
      return [] as EventoGoogle[]
    })
    return eventos.map((e) => c.primary ? e : { ...e, id: `${c.id}:${e.id}`, calendario: c.summaryOverride || c.summary })
  }))
  return listas.flat().sort((a, b) => (a.start.dateTime ?? a.start.date ?? '').localeCompare(b.start.dateTime ?? b.start.date ?? ''))
}

function eventosDeCita(token: string, id: string, signal?: AbortSignal) {
  return listar(token, { privateExtendedProperty: `tutoriaRegistro=${id}`, showDeleted: 'false' }, signal)
}

export async function estaEnGoogle(token: string, id: string, signal: AbortSignal) {
  return (await eventosDeCita(token, id, signal)).length > 0
}

/** Color «Salvia» de Google Calendar para todas las citas de Tutoria. */
const COLOR_SALVIA = '2'

export async function reflejarCitaGoogle(token: string, r: Registro, titulo: string, incluir: boolean) {
  const existentes = await eventosDeCita(token, r.id)
  if (!incluir) {
    for (const evento of existentes) {
      try {
        await consultar(token, `${base}/${encodeURIComponent(evento.id)}`, { method: 'DELETE' })
      } catch (error) {
        if (!(error instanceof ErrorGoogle && [404, 410].includes(error.status))) throw error
      }
    }
    return
  }
  const evento = existentes[0]
  const body = JSON.stringify({
    summary: titulo,
    start: { dateTime: new Date(r.fecha).toISOString() },
    end: { dateTime: new Date(Date.parse(r.fecha) + 30 * 60_000).toISOString() },
    visibility: 'private',
    colorId: COLOR_SALVIA,
    extendedProperties: { private: { tutoriaRegistro: r.id } },
  })
  await consultar(token, evento ? `${base}/${encodeURIComponent(evento.id)}` : base, {
    method: evento ? 'PATCH' : 'POST',
    body,
  })
}

/*
 * Citas ya enviadas desde este dispositivo (decisión 0027): id de la cita → firma (fecha + título del evento).
 * Los ids son aleatorios y el título es genérico («Amassada de Tutoria», «Claustre»…): no hay datos personales.
 */
const CLAU_ENVIADES = 'tutoria.google.enviades'
export function citesEnviades(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(CLAU_ENVIADES) ?? '{}') as Record<string, string> } catch { return {} }
}
export function marcarEnviada(id: string, firma: string | null) {
  const m = citesEnviades()
  if (firma) m[id] = firma
  else delete m[id]
  try { localStorage.setItem(CLAU_ENVIADES, JSON.stringify(m)) } catch { /* sin almacenamiento: se reintenta */ }
}
export const firmaCita = (r: Pick<Registro, 'fecha'>, titulo: string) => `${r.fecha}|${titulo}|c${COLOR_SALVIA}`
