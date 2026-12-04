// Brolhon de la página de aportaciones (decisión 0035): lo que se ha tocado en este aparelh, con su momento. Se guarda
// cifrado con la clave del enlace (localStorage) y se manda entero, sellado para el tutor: nada se pierde sin conexión.
import { aB64u } from './enllac'
import type { Aportacio, Nivell, ValorInforme, ValorsAlumne } from './tipus'

export interface Esborrany {
  v: 1
  /** Id de este aparelh para el servidor (una fila por aparelh y enlace). */
  client: string
  alumnes: Aportacio['alumnes']
  /** Momento del último cambio y del último envío aceptado. */
  canviat: number
  enviat: number
}

export const nouEsborrany = (): Esborrany => ({ v: 1, client: aB64u(crypto.getRandomValues(new Uint8Array(12))), alumnes: {}, canviat: 0, enviat: 0 })

export function esEsborrany(x: unknown): x is Esborrany {
  const e = x as Esborrany | null
  return !!e && e.v === 1 && typeof e.client === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(e.client) && typeof e.alumnes === 'object' && !!e.alumnes
}

export function canviar(e: Esborrany, alumne: string, clau: string, v: Nivell | string | null, t: number): Esborrany {
  return { ...e, alumnes: { ...e.alumnes, [alumne]: { ...e.alumnes[alumne], [clau]: [v, t] } }, canviat: Math.max(e.canviat, t) }
}

export const pendent = (e: Esborrany) => e.canviat > e.enviat

export const aportacioDe = (e: Esborrany): Aportacio => ({ v: 1, alumnes: e.alumnes })

/** Valores de un alumno en el formato del formulario. */
export function valorsDe(e: Esborrany, alumne: string): ValorsAlumne {
  const out: Record<string, ValorInforme> = {}
  for (const [clau, [v, t]] of Object.entries(e.alumnes[alumne] ?? {})) out[clau] = { v, t, de: 'jo' }
  return out
}
