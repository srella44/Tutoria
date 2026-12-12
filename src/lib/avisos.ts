// Avisos de Mis pendientes en el iPhone con la app cerrada (Web Push, decisión 0039).
// El servidor solo recibe los momentos de aviso (con el id convertido en huella), nunca el texto.
// El aviso llega sin contenido y el service worker (public/avisos-sw.js) muestra los textos que se dejan aquí.
import { useEffect, useRef } from 'react'
import { useSincronizacion, useStore } from '../data/store'
import { esTarea, momentoEntrega, quehacerAbierto } from '../data/types'
import { diaLocal } from './fechas'
import { useI18n } from './i18n'

export type EstadoAvisos = 'sin-servidor' | 'instalar' | 'no-soportado' | 'denegado' | 'inactivo' | 'activo'

const deB64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0))

const esIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const instalada = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
const soportaPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

async function suscripcionActual() {
  const registro = await navigator.serviceWorker.getRegistration()
  return (await registro?.pushManager.getSubscription()) ?? null
}

export async function estadoAvisos(): Promise<EstadoAvisos> {
  if (import.meta.env.VITE_SINGLEFILE || import.meta.env.DEV) return 'sin-servidor'
  // En el iPhone, los avisos solo existen con la app añadida a la pantalla de inicio.
  if (!soportaPush()) return esIos() && !instalada() ? 'instalar' : 'no-soportado'
  if (Notification.permission === 'denied') return 'denegado'
  return (await suscripcionActual()) ? 'activo' : 'inactivo'
}

/** Textos del aviso en el idioma elegido, para el service worker. */
export async function guardarTextosAviso(textos: { titulo: string; cuerpo: string }) {
  if (!('caches' in window)) return
  const cache = await caches.open('tutoria-avisos')
  await cache.put('/avisos-textos', new Response(JSON.stringify(textos), { headers: { 'content-type': 'application/json' } }))
}

/** Pide permiso y suscribe este aparato. Lanza 'denegado', 'sin-configurar' o 'sin-servidor'. */
export async function activarAvisos(textos: { titulo: string; cuerpo: string }) {
  // El permiso se pide lo primero: en el iPhone tiene que ser justo después del toque.
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') throw new Error('denegado')
  const r = await fetch('/api/avisos')
  if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) throw new Error('sin-servidor')
  const { clave } = (await r.json()) as { clave: string | null }
  if (!clave) throw new Error('sin-configurar')
  const registro = await navigator.serviceWorker.getRegistration()
  if (!registro) throw new Error('sin-servidor')
  const suscripcion = (await registro.pushManager.getSubscription())
    ?? await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64url(clave) })
  await guardarTextosAviso(textos)
  const g = await fetch('/api/avisos', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ suscripcion: suscripcion.toJSON() }),
  })
  if (!g.ok) throw new Error('sin-servidor')
}

export async function desactivarAvisos() {
  const suscripcion = await suscripcionActual()
  if (!suscripcion) return
  await fetch('/api/avisos', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: suscripcion.endpoint }) })
    .catch(() => undefined)
  await suscripcion.unsubscribe()
}

/** Envía ahora un aviso de prueba a este aparato. */
export async function probarAviso() {
  const suscripcion = await suscripcionActual()
  if (!suscripcion) throw new Error('inactivo')
  const r = await fetch('/api/avisos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prueba: suscripcion.endpoint }) })
  if (r.status === 501) throw new Error('sin-configurar')
  if (!r.ok) throw new Error('sin-servidor')
  const { enviados } = (await r.json()) as { enviados: number }
  if (!enviados) throw new Error('sin-entrega')
}

async function huella(id: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`tutoria-aviso:${id}`))
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, '0')).join('')
}

let ultimaLista = ''
/**
 * Mantiene en el servidor la lista de momentos de aviso: los encargos con fecha de entrega (a su hora o a las 9:00)
 * y lo del cole con fecha y hora.
 * Solo la monta la app Ahèrs (decisión 0040): es la que recibe los avisos y la única que sube la lista entera.
 * Solo con la sincronización activa.
 */
export function useProgramarAvisos() {
  const { quehaceres, ahers } = useStore()
  const { estado } = useSincronizacion()
  const { t } = useI18n()
  const espera = useRef<number>(undefined)

  // Textos del aviso al día con el idioma.
  useEffect(() => {
    if (soportaPush() && Notification.permission === 'granted') {
      void guardarTextosAviso({ titulo: t.avisoTitulo, cuerpo: t.avisoCuerpo }).catch(() => undefined)
    }
  }, [t])

  useEffect(() => {
    if (estado !== 'ok' || import.meta.env.VITE_SINGLEFILE) return
    const desde = Date.now() - 12 * 3600_000
    const momentos = [
      ...quehaceres.filter((q) => q.aviso && quehacerAbierto(q)).map((q) => ({ id: q.id, cuando: momentoEntrega(q.aviso!).getTime() })),
      ...ahers.filter((a) => esTarea(a) && !a.responsable && !a.completado && a.fecha && a.hora)
        .map((a) => ({ id: a.id, cuando: new Date(`${diaLocal(a.fecha!)}T${a.hora}`).getTime() })),
    ].filter((m) => Number.isFinite(m.cuando) && m.cuando > desde).sort((a, b) => a.id.localeCompare(b.id))
    const clave = JSON.stringify(momentos)
    if (clave === ultimaLista) return
    window.clearTimeout(espera.current)
    espera.current = window.setTimeout(() => {
      void (async () => {
        const avisos = await Promise.all(momentos.map(async (m) => ({ id: await huella(m.id), cuando: m.cuando })))
        const r = await fetch('/api/avisos', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ avisos }) })
        if (r.ok) ultimaLista = clave
      })().catch(() => undefined)
    }, 1500)
    return () => window.clearTimeout(espera.current)
  }, [quehaceres, ahers, estado])
}
