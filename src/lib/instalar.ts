// Aviso «Installa TUTOR-ia» (decisión 0031): en iPhone, iPad y Android, cuando la app se usa en el navegador.
// Lógica pura (detección y cuándo se muestra) y captura de `beforeinstallprompt` de Android/Chrome.

export type Plataforma = 'ios' | 'android'

/** iPhone, iPad (también el que se presenta como «Macintosh» con pantalla táctil) o Android; null en ordenador. */
export function detectarPlataforma(ua: string, maxTouchPoints = 0): Plataforma | null {
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios'
  if (/Macintosh/i.test(ua) && maxTouchPoints > 1) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return null
}

/** ¿Ya se abre como app instalada (pantalla de inicio)? */
export function estaInstalada(standaloneMedia: boolean, navigatorStandalone: boolean | undefined): boolean {
  return standaloneMedia || navigatorStandalone === true
}

export const CLAVE_NO_MOSTRAR = 'tutoria-instalar-no-mostrar'

export function avisoInstalarVisible(op: {
  plataforma: Plataforma | null
  instalada: boolean
  /** «Non tornar a mostrar» (localStorage). */
  noMostrar: boolean
  /** «Ara non» en esta apertura. */
  aplazado: boolean
  /** Mòde firma abierto o pantalla de actualización: nunca encima. */
  bloqueado: boolean
}): boolean {
  return !!op.plataforma && !op.instalada && !op.noMostrar && !op.aplazado && !op.bloqueado
}

export function leerNoMostrar(almacen: Pick<Storage, 'getItem'> | null | undefined, clave = CLAVE_NO_MOSTRAR): boolean {
  try { return almacen?.getItem(clave) === '1' } catch { return false }
}
export function guardarNoMostrar(almacen: Pick<Storage, 'setItem'> | null | undefined, clave = CLAVE_NO_MOSTRAR) {
  try { almacen?.setItem(clave, '1') } catch { /* sin almacenamiento: solo hasta la próxima apertura */ }
}

// ── Android: el navegador ofrece instalar con `beforeinstallprompt` (se captura en cuanto carga la app) ──
export interface EventoInstalar extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
let evento: EventoInstalar | null = null
const oyentes = new Set<() => void>()
export const eventoInstalar = () => evento
export function alCambiarEventoInstalar(f: () => void) {
  oyentes.add(f)
  return () => { oyentes.delete(f) }
}
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    evento = e as EventoInstalar
    oyentes.forEach((f) => f())
  })
  window.addEventListener('appinstalled', () => {
    evento = null
    oyentes.forEach((f) => f())
  })
}

/** Abre el diálogo de instalación de Android. Devuelve true si se ha aceptado. */
export async function pedirInstalacion(): Promise<boolean> {
  const e = evento
  if (!e) return false
  evento = null
  oyentes.forEach((f) => f())
  await e.prompt()
  return (await e.userChoice).outcome === 'accepted'
}
