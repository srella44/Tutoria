// Envío de notificaciones Web Push sin contenido (RFC 8030 + VAPID, RFC 8292), con WebCrypto.
// Sin contenido: el aviso no lleva ningún texto del tutor; el service worker muestra uno genérico.
// Lo usan la API de Pages (functions/api/avisos.ts, aviso de prueba) y el Worker con cron (workers/avisos).
// Las claves VAPID las crea el propio servidor la primera vez y las guarda en D1 (decisión 0041): nadie tiene que
// generarlas ni copiar la privada. Si se ponen VAPID_PUBLICA y VAPID_PRIVADA en la configuración, se usan esas.

export interface EnvPush {
  DB: D1Database
  /** Opcional: clave pública VAPID (base64url, 65 bytes sin comprimir). Sin ella, se usa la guardada en D1. */
  VAPID_PUBLICA?: string
  /** Opcional: clave privada VAPID (base64url, el valor «d» de 32 bytes). Secreto. */
  VAPID_PRIVADA?: string
  /** Contacto para los servicios de push: «mailto:…» o «https://…». */
  VAPID_SUJETO?: string
}

const aB64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const deB64url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0))
const texto = (o: unknown) => aB64url(new TextEncoder().encode(JSON.stringify(o)))

// Tablas de los avisos (las mismas que migrations/0004_avisos.sql): se crean solas si aún no existen.
const TABLAS = [
  'CREATE TABLE IF NOT EXISTS avisos (id TEXT PRIMARY KEY, cuando INTEGER NOT NULL, enviado INTEGER NOT NULL DEFAULT 0)',
  'CREATE INDEX IF NOT EXISTS avisos_cuando ON avisos (enviado, cuando)',
  'CREATE TABLE IF NOT EXISTS suscripciones (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, creada INTEGER NOT NULL)',
]
let tablasListas: Promise<unknown> | undefined
/** Crea las tablas de los avisos si faltan (una vez por instancia). */
export function asegurarTablas(env: EnvPush) {
  tablasListas ??= env.DB.batch(TABLAS.map((s) => env.DB.prepare(s))).catch((e) => { tablasListas = undefined; throw e })
  return tablasListas
}

export interface ClavesVapid { publica: string; privada: string }
let clavesCache: Promise<ClavesVapid> | undefined
/** Claves VAPID: las de la configuración o, si no hay, las de D1 (se crean la primera vez). */
export function clavesVapid(env: EnvPush): Promise<ClavesVapid> {
  if (env.VAPID_PUBLICA && env.VAPID_PRIVADA) return Promise.resolve({ publica: env.VAPID_PUBLICA, privada: env.VAPID_PRIVADA })
  clavesCache ??= (async () => {
    const leer = () => env.DB.prepare("SELECT valor FROM meta WHERE clave = 'vapid'").first<{ valor: string }>()
    let fila = await leer()
    if (!fila) {
      const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair
      const jwk = await crypto.subtle.exportKey('jwk', par.privateKey) as JsonWebKey
      const publica = aB64url(await crypto.subtle.exportKey('raw', par.publicKey) as ArrayBuffer)
      // Si dos peticiones llegan a la vez, gana la primera y las dos usan la misma.
      await env.DB.prepare("INSERT OR IGNORE INTO meta (clave, valor) VALUES ('vapid', ?)")
        .bind(JSON.stringify({ publica, privada: jwk.d })).run()
      fila = await leer()
    }
    return JSON.parse(fila!.valor) as ClavesVapid
  })().catch((e) => { clavesCache = undefined; throw e })
  return clavesCache
}

let llaveCache: { clave: string; llave: CryptoKey } | undefined
async function llaveFirma({ publica, privada }: ClavesVapid) {
  if (llaveCache?.clave === publica) return llaveCache.llave
  const p = deB64url(publica)
  if (p.length !== 65 || p[0] !== 4) throw new Error('VAPID_PUBLICA no válida')
  const jwk: JsonWebKey = { kty: 'EC', crv: 'P-256', d: privada, x: aB64url(p.slice(1, 33)), y: aB64url(p.slice(33)), ext: false }
  const llave = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  llaveCache = { clave: publica, llave }
  return llave
}

/** Cabecera Authorization de VAPID para el origen del servicio de push. */
async function vapid(env: EnvPush, claves: ClavesVapid, endpoint: string) {
  const datos = `${texto({ typ: 'JWT', alg: 'ES256' })}.${texto({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: env.VAPID_SUJETO || 'https://tutoria.pretzhet.app',
  })}`
  // WebCrypto devuelve la firma ECDSA como r‖s (64 bytes), que es el formato de JWT.
  const firma = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await llaveFirma(claves), new TextEncoder().encode(datos))
  return `vapid t=${datos}.${aB64url(firma)}, k=${claves.publica}`
}

/** Envía un aviso a todos los aparatos suscritos. Borra las suscripciones caducadas. Devuelve cuántos lo recibieron. */
export async function avisarATodos(env: EnvPush, soloEndpoint?: string) {
  await asegurarTablas(env)
  const claves = await clavesVapid(env)
  const { results } = soloEndpoint
    ? await env.DB.prepare('SELECT endpoint FROM suscripciones WHERE endpoint = ?').bind(soloEndpoint).all<{ endpoint: string }>()
    : await env.DB.prepare('SELECT endpoint FROM suscripciones').all<{ endpoint: string }>()
  let enviados = 0
  for (const { endpoint } of results) {
    try {
      const r = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: await vapid(env, claves, endpoint), TTL: '86400', Urgency: 'high', 'Content-Length': '0' },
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
  await asegurarTablas(env)
  const { results } = await env.DB.prepare('SELECT id, cuando FROM avisos WHERE enviado = 0 AND cuando <= ?')
    .bind(ahora + 30_000).all<{ id: string; cuando: number }>()
  if (!results.length) return 0
  const recientes = results.filter((a) => a.cuando > ahora - 12 * 3600_000)
  const enviados = recientes.length ? await avisarATodos(env) : 0
  await env.DB.batch(results.map((a) => env.DB.prepare('UPDATE avisos SET enviado = 1 WHERE id = ? AND cuando = ?').bind(a.id, a.cuando)))
  return enviados
}
