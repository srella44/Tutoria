// Avisos (decisiones 0039 y 0041): el servidor crea sus claves VAPID una sola vez, firma bien y envía lo debido.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clavesVapid, enviarDebidos, type EnvPush } from '../../servidor/webpush'

/** D1 mínima en memoria: solo lo que usa servidor/webpush.ts. */
function d1() {
  const meta = new Map<string, string>()
  const avisos = new Map<string, { cuando: number; enviado: number }>()
  const suscripciones = new Set<string>()
  const sentencias: string[] = []
  const preparar = (sql: string) => {
    let args: unknown[] = []
    const st = {
      bind: (...a: unknown[]) => { args = a; return st },
      run: async () => {
        sentencias.push(sql)
        if (sql.includes('INSERT OR IGNORE INTO meta') && !meta.has('vapid')) meta.set('vapid', args[0] as string)
        if (sql.startsWith('UPDATE avisos')) avisos.get(args[0] as string)!.enviado = 1
        if (sql.startsWith('DELETE FROM suscripciones')) suscripciones.delete(args[0] as string)
        return {}
      },
      first: async () => (sql.includes("clave = 'vapid'") && meta.has('vapid') ? { valor: meta.get('vapid') } : null),
      all: async () => ({
        results: sql.includes('FROM suscripciones') ? [...suscripciones].map((endpoint) => ({ endpoint }))
          : [...avisos].filter(([, a]) => !a.enviado && a.cuando <= (args[0] as number)).map(([id, a]) => ({ id, cuando: a.cuando })),
      }),
    }
    return st
  }
  const DB = { prepare: preparar, batch: async (ss: { run: () => Promise<unknown> }[]) => Promise.all(ss.map((s) => s.run())) }
  return { env: { DB } as unknown as EnvPush, meta, avisos, suscripciones, sentencias }
}

const deB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0))

afterEach(() => vi.unstubAllGlobals())

describe('avisos sin configurar nada a mano', () => {
  it('crea las tablas y las claves la primera vez y después usa las mismas', async () => {
    const { env, meta, avisos, suscripciones, sentencias } = d1()
    const peticiones: { url: string; auth: string }[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      peticiones.push({ url, auth: (init.headers as Record<string, string>).Authorization })
      return new Response(null, { status: 201 })
    }))
    suscripciones.add('https://web.push.apple.com/abc')
    avisos.set('a'.repeat(64), { cuando: Date.now() - 1000, enviado: 0 })

    expect(await enviarDebidos(env)).toBe(1)
    expect(sentencias.some((s) => s.startsWith('CREATE TABLE IF NOT EXISTS avisos'))).toBe(true)
    expect(avisos.get('a'.repeat(64))!.enviado).toBe(1)
    const claves = JSON.parse(meta.get('vapid')!) as { publica: string; privada: string }
    expect(deB64url(claves.publica)).toHaveLength(65)
    expect(await clavesVapid(env)).toEqual(claves)

    // La firma del JWT se comprueba con la clave pública que se da a los aparatos.
    const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(peticiones[0].auth)!
    expect(k).toBe(claves.publica)
    const [h, p, firma] = jwt.split('.')
    const llave = await crypto.subtle.importKey('raw', deB64url(claves.publica), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, llave, deB64url(firma), new TextEncoder().encode(`${h}.${p}`))).toBe(true)
    expect(JSON.parse(new TextDecoder().decode(deB64url(p))).aud).toBe('https://web.push.apple.com')
  })
})
