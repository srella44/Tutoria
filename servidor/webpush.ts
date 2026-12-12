// Envío de notificaciones Web Push sin contenido (RFC 8030 + VAPID, RFC 8292), con WebCrypto.
// Sin contenido: el aviso no lleva ningún texto del tutor; el service worker muestra uno genérico.
// Lo usan la API de Pages (functions/api/avisos.ts, aviso de prueba) y el Worker con cron (workers/avisos).

export interface EnvPush {
  DB: D1Database
  /** Clave pública VAPID (base64url, 65 bytes sin comprimir). No es secreta. */
  VAPID_PUBLICA?: string
  /** Clave privada VAPID (base64url, el valor «d» de 32 bytes). Secreto. */
  VAPID_PRIVADA?: string
  /** Contacto para los servicios de push: «mailto:…» o «https://…». */
  VAPID_SUJETO?: string
}

const aB64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const deB64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0))
const texto = (o: unknown) => aB64url(new TextEncoder().encode(JSON.stringify(o)))

export const pushConfigurado = (env: EnvPush) => Boolean(env.VAPID_PUBLICA && env.VAPID_PRIVADA)

let llaveCache: { clave: string; llave: CryptoKey } | undefined
async function llaveFirma(env: EnvPush) {
  const publica = env.VAPID_PUBLICA!
  if (llaveCache?.clave === publica) return llaveCache.llave
  const p = deB64url(publica)
  if (p.length !== 65 || p[0] !== 4) throw new Error('VAPID_PUBLICA no válida')
  const jwk: JsonWebKey = { kty: 'EC', crv: 'P-256', d: env.VAPID_PRIVADA, x: aB64url(p.slice(1, 33)), y: aB64url(p.slice(33)), ext: false }
  const llave = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  llaveCache = { clave: publica, llave }
  return llave
}

/** Cabecera Authorization de VAPID para el origen del servicio de push. */
async function vapid(env: EnvPush, endpoint: string) {
  const datos = `${texto({ typ: 'JWT', alg: 'ES256' })}.${texto({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: env.VAPID_SUJETO || 'https://tutoria.pretzhet.app',
  })}`
  // WebCrypto devuelve la firma ECDSA como r‖s (64 bytes), que es el formato de JWT.
  const firma = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await llaveFirma(env), new TextEncoder().encode(datos))
  return `vapid t=${datos}.${aB64url(firma)}, k=${env.VAPID_PUBLICA}`
}

/** Envía un aviso a todos los aparatos suscritos. Borra las suscripciones caducadas. Devuelve cuántos lo recibieron. */
export async function avisarATodos(env: EnvPush, soloEndpoint?: string) {
  const { results } = soloEndpoint
    ? await env.DB.prepare('SELECT endpoint FROM suscripciones WHERE endpoint = ?').bind(soloEndpoint).all<{ endpoint: string }>()
    : await env.DB.prepare('SELECT endpoint FROM suscripciones').all<{ endpoint: string }>()
  let enviados = 0
  for (const { endpoint } of results) {
    try {
      const r = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: await vapid(env, endpoint), TTL: '86400', Urgency: 'high', 'Content-Length': '0' },
      })
      if (r.status === 404 || r.status === 410) {
        await env.DB.prepare('DELETE FROM suscripciones WHERE endpoint = ?').bind(endpoint).run()
      } else if (r.ok) {
        enviados++
      } else {
        console.warn('push', r.status, new URL(endpoint).host, await r.text().catch(() => ''))
      }
    } catch (error) {
      console.warn('push', new URL(endpoint).host, error)
    }
  }
  return enviados
}

/** Avisos cuyo momento ha llegado: se envía un aviso y se marcan como enviados. Los de hace más de 12 h no se envían. */
export async function enviarDebidos(env: EnvPush, ahora = Date.now()) {
  const { results } = await env.DB.prepare('SELECT id, cuando FROM avisos WHERE enviado = 0 AND cuando <= ?')
    .bind(ahora + 30_000).all<{ id: string; cuando: number }>()
  if (!results.length) return 0
  const recientes = results.filter((a) => a.cuando > ahora - 12 * 3600_000)
  const enviados = recientes.length ? await avisarATodos(env) : 0
  await env.DB.batch(results.map((a) => env.DB.prepare('UPDATE avisos SET enviado = 1 WHERE id = ? AND cuando = ?').bind(a.id, a.cuando)))
  return enviados
}
