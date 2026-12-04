// Servidor de las aportaciones (decisión 0035): lógica de las Pages Functions sobre D1, sin tipos de Cloudflare
// (se prueba con SQLite en memoria). El servidor solo ve el SHA-256 del token, el abast cifrado y respuestas selladas.
import { RE_TOKEN, hashToken } from './enllac'

export interface Sentencia {
  bind(...valors: unknown[]): Sentencia
  first<T = unknown>(): Promise<T | null>
  all<T = unknown>(): Promise<{ results: T[] }>
  run(): Promise<unknown>
}
export interface BD {
  prepare(sql: string): Sentencia
  batch(s: Sentencia[]): Promise<unknown>
}

export const LIMITS = {
  /** Abast cifrado y cada respuesta sellada (caracteres base64/JSON). */
  midaAbast: 200_000,
  midaSegell: 300_000,
  /** Aparatos distintos que pueden responder con un mismo enlace. */
  clients: 6,
  /** Caducidad máxima de un enlace. */
  diesMax: 150,
  /** Peticiones por minuto. */
  obrirPerIp: 30,
  fallsPerIp: 10,
  respondrePerToken: 60,
  respondrePerIp: 120,
} as const

export const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS aportacions_enllacos (hash TEXT PRIMARY KEY, iv TEXT NOT NULL, c TEXT NOT NULL,
    expira INTEGER NOT NULL, revocat INTEGER NOT NULL DEFAULT 0, creat INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS aportacions_respostes (hash TEXT NOT NULL, client TEXT NOT NULL, segell TEXT NOT NULL,
    rebut INTEGER NOT NULL, PRIMARY KEY (hash, client))`,
  'CREATE INDEX IF NOT EXISTS aportacions_respostes_rebut ON aportacions_respostes (rebut)',
  'CREATE TABLE IF NOT EXISTS aportacions_limits (clau TEXT PRIMARY KEY, finestra INTEGER NOT NULL, n INTEGER NOT NULL)',
]

const preparades = new WeakSet<object>()
/** Crea las tablas si faltan (una vez por instancia): no hace falta aplicar la migración a mano. */
export async function prepararTaules(db: BD) {
  if (preparades.has(db)) return
  await db.batch(ESQUEMA.map((q) => db.prepare(q)))
  preparades.add(db)
}

export interface Resposta { estat: number; cos: Record<string, unknown> }
const r = (estat: number, cos: Record<string, unknown>): Resposta => ({ estat, cos })

/** Contador por minuto. Devuelve false si se ha pasado del límite. */
export async function limitar(db: BD, clau: string, max: number, ara: number): Promise<boolean> {
  const finestra = Math.floor(ara / 60_000)
  const fila = await db.prepare(
    `INSERT INTO aportacions_limits (clau, finestra, n) VALUES (?, ?, 1)
     ON CONFLICT (clau) DO UPDATE SET n = CASE WHEN finestra = excluded.finestra THEN n + 1 ELSE 1 END, finestra = excluded.finestra
     RETURNING n`,
  ).bind(clau, finestra).first<{ n: number }>()
  return (fila?.n ?? 1) <= max
}

interface FilaEnllac { hash: string; iv: string; c: string; expira: number; revocat: number }

async function enllacValid(db: BD, token: unknown, ip: string, ara: number): Promise<{ fila: FilaEnllac } | { error: Resposta }> {
  if (typeof token !== 'string' || !RE_TOKEN.test(token)) {
    await limitar(db, `falla:${ip}`, LIMITS.fallsPerIp, ara)
    return { error: r(400, { error: 'enllac' }) }
  }
  const fila = await db.prepare('SELECT hash, iv, c, expira, revocat FROM aportacions_enllacos WHERE hash = ?').bind(await hashToken(token)).first<FilaEnllac>()
  if (!fila) {
    if (!(await limitar(db, `falla:${ip}`, LIMITS.fallsPerIp, ara))) return { error: r(429, { error: 'limit' }) }
    return { error: r(404, { error: 'enllac' }) }
  }
  if (fila.revocat) return { error: r(410, { error: 'revocat' }) }
  if (fila.expira < ara) return { error: r(410, { error: 'caducat' }) }
  return { fila }
}

/** Abre un enlace: devuelve el abast cifrado (la página lo descifra con la clave del fragmento). */
export async function obrir(db: BD, cos: { token?: unknown }, ip: string, ara: number): Promise<Resposta> {
  if (!(await limitar(db, `obrir:${ip}`, LIMITS.obrirPerIp, ara))) return r(429, { error: 'limit' })
  const v = await enllacValid(db, cos.token, ip, ara)
  if ('error' in v) return v.error
  return r(200, { abast: { iv: v.fila.iv, c: v.fila.c }, expira: v.fila.expira })
}

const RE_CLIENT = /^[A-Za-z0-9_-]{8,40}$/

/** Guarda la respuesta sellada de un aparato (sustituye la anterior del mismo aparato). */
export async function respondre(db: BD, cos: { token?: unknown; client?: unknown; segell?: unknown }, ip: string, ara: number): Promise<Resposta> {
  if (!(await limitar(db, `resp-ip:${ip}`, LIMITS.respondrePerIp, ara))) return r(429, { error: 'limit' })
  const v = await enllacValid(db, cos.token, ip, ara)
  if ('error' in v) return v.error
  const { client, segell } = cos
  if (typeof client !== 'string' || !RE_CLIENT.test(client)) return r(400, { error: 'client' })
  if (!segell || typeof segell !== 'object') return r(400, { error: 'segell' })
  const s = segell as Record<string, unknown>
  if (typeof s.iv !== 'string' || typeof s.c !== 'string' || !s.epk || typeof s.epk !== 'object') return r(400, { error: 'segell' })
  const text = JSON.stringify({ epk: s.epk, iv: s.iv, c: s.c })
  if (text.length > LIMITS.midaSegell) return r(413, { error: 'mida' })
  if (!(await limitar(db, `resp:${v.fila.hash}`, LIMITS.respondrePerToken, ara))) return r(429, { error: 'limit' })
  const existent = await db.prepare('SELECT 1 AS si FROM aportacions_respostes WHERE hash = ? AND client = ?').bind(v.fila.hash, client).first()
  if (!existent) {
    const n = await db.prepare('SELECT COUNT(*) AS n FROM aportacions_respostes WHERE hash = ?').bind(v.fila.hash).first<{ n: number }>()
    if ((n?.n ?? 0) >= LIMITS.clients) return r(409, { error: 'aparelhs' })
  }
  await db.prepare(
    `INSERT INTO aportacions_respostes (hash, client, segell, rebut) VALUES (?, ?, ?, ?)
     ON CONFLICT (hash, client) DO UPDATE SET segell = excluded.segell, rebut = excluded.rebut`,
  ).bind(v.fila.hash, client, text, ara).run()
  return r(200, { rebut: ara })
}

// ── Tutor (detrás de Cloudflare Access) ─────────────────────────────────────────────────────────────────────
const RE_HASH = /^[0-9a-f]{64}$/

/** Crea o actualiza un enlace (el tutor manda el hash, nunca el token). */
export async function registrarEnllac(db: BD, cos: { hash?: unknown; iv?: unknown; c?: unknown; expira?: unknown }, ara: number): Promise<Resposta> {
  const { hash, iv, c, expira } = cos
  if (typeof hash !== 'string' || !RE_HASH.test(hash) || typeof iv !== 'string' || typeof c !== 'string') return r(400, { error: 'dades' })
  if (c.length > LIMITS.midaAbast) return r(413, { error: 'mida' })
  if (typeof expira !== 'number' || !Number.isFinite(expira) || expira > ara + LIMITS.diesMax * 86_400_000) return r(400, { error: 'expira' })
  await db.prepare(
    `INSERT INTO aportacions_enllacos (hash, iv, c, expira, revocat, creat) VALUES (?, ?, ?, ?, 0, ?)
     ON CONFLICT (hash) DO UPDATE SET iv = excluded.iv, c = excluded.c, expira = excluded.expira`,
  ).bind(hash, iv, c, Math.floor(expira), ara).run()
  return r(200, { ok: true })
}

export async function revocarEnllac(db: BD, cos: { hash?: unknown }): Promise<Resposta> {
  if (typeof cos.hash !== 'string' || !RE_HASH.test(cos.hash)) return r(400, { error: 'dades' })
  await db.prepare('UPDATE aportacions_enllacos SET revocat = 1 WHERE hash = ?').bind(cos.hash).run()
  return r(200, { ok: true })
}

/** Elimina el enlace y sus respuestas del servidor (después de recogerlas). */
export async function eliminarEnllac(db: BD, cos: { hash?: unknown }): Promise<Resposta> {
  if (typeof cos.hash !== 'string' || !RE_HASH.test(cos.hash)) return r(400, { error: 'dades' })
  await db.batch([
    db.prepare('DELETE FROM aportacions_respostes WHERE hash = ?').bind(cos.hash),
    db.prepare('DELETE FROM aportacions_enllacos WHERE hash = ?').bind(cos.hash),
  ])
  return r(200, { ok: true })
}

/** Respuestas selladas recibidas después de `desde`. Limpia lo caducado hace más de 30 días. */
export async function llistarRespostes(db: BD, desde: number, ara: number): Promise<Resposta> {
  const vell = ara - 30 * 86_400_000
  await db.batch([
    db.prepare('DELETE FROM aportacions_respostes WHERE hash IN (SELECT hash FROM aportacions_enllacos WHERE expira < ?)').bind(vell),
    db.prepare('DELETE FROM aportacions_enllacos WHERE expira < ?').bind(vell),
    db.prepare('DELETE FROM aportacions_limits WHERE finestra < ?').bind(Math.floor(ara / 60_000) - 5),
  ])
  const { results } = await db.prepare('SELECT hash, client, segell, rebut FROM aportacions_respostes WHERE rebut > ? ORDER BY rebut LIMIT 500')
    .bind(Math.max(0, Math.floor(desde) || 0)).all<{ hash: string; client: string; segell: string; rebut: number }>()
  return r(200, { respostes: results.map((x) => ({ ...x, segell: JSON.parse(x.segell) as unknown })), mas: results.length === 500 })
}
