// Versión de cada publicación (decisión 0031). Lógica pura, compartida por la app y la API.
//
// - Cada build tiene un id único (`idDeBuild`): va dentro de la app (`__BUILD_ID__`) y en `/version.json`.
// - La app manda `X-Version` en las llamadas a /api/sync; si no coincide con lo publicado, la API
//   responde 409 `{ error: 'VERSION' }` sin tocar nada: una app vieja nunca sube ni baja con lógica vieja.

export const CABECERA_VERSION = 'X-Version'
export const CODIGO_VERSION = 'VERSION'
export const RUTA_VERSION = '/version.json'

const RE_ID = /^[0-9A-Za-z][0-9A-Za-z._-]{0,63}$/
export const idValido = (v: unknown): v is string => typeof v === 'string' && RE_ID.test(v)

/** `2026.12.04-153012-abc1234` (fecha y hora UTC y, si se sabe, el commit corto). */
export function idDeBuild(fecha: Date, commit?: string | null): string {
  const iso = fecha.toISOString()
  const dia = iso.slice(0, 10).replaceAll('-', '.')
  const hora = iso.slice(11, 19).replaceAll(':', '')
  const sha = (commit ?? '').trim().toLowerCase().replace(/[^0-9a-f]/g, '').slice(0, 7)
  return sha ? `${dia}-${hora}-${sha}` : `${dia}-${hora}`
}

/** Cualquier versión publicada distinta (también una vuelta atrás) obliga a actualizar. */
export const hayQueActualizar = (mia: string, publicada: string | null | undefined): boolean =>
  !!publicada && idValido(publicada) && publicada !== mia

/** Contenido de `/version.json` → id (null si no es válido). */
export function leerFicheroVersion(datos: unknown): string | null {
  const v = (datos as { versio?: unknown } | null)?.versio
  return idValido(v) ? v : null
}

/** Espera antes del reintento `n` cuando, tras recargar, sigue llegando la versión vieja (CDN): 2, 4, 8… hasta 60 s. */
export const esperaReintento = (n: number): number => Math.min(60_000, 2_000 * 2 ** Math.max(0, n - 1))

/** Respuesta de la API a una app de otra versión (null si se puede seguir). Sin cabecera o sin versión conocida, se sigue. */
export function rechazoPorVersion(delCliente: string | null, publicada: string | null): { error: typeof CODIGO_VERSION; versio: string } | null {
  if (!publicada || delCliente === null) return null
  if (delCliente.trim() === publicada) return null
  return { error: CODIGO_VERSION, versio: publicada }
}
