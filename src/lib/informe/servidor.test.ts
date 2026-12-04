/// <reference types="node" />
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { hashToken, nouToken } from './enllac'
import { eliminarEnllac, LIMITS, llistarRespostes, obrir, prepararTaules, registrarEnllac, respondre, revocarEnllac, type BD, type Sentencia } from './servidor'

/** D1 de mentira sobre SQLite en memoria (mismas sentencias SQL). */
function bd(): BD {
  const db = new DatabaseSync(':memory:')
  const sentencia = (sql: string, params: unknown[] = []): Sentencia => ({
    bind: (...v: unknown[]) => sentencia(sql, v),
    first: async <T,>() => (db.prepare(sql).get(...(params as never[])) ?? null) as T | null,
    all: async <T,>() => ({ results: db.prepare(sql).all(...(params as never[])) as T[] }),
    run: async () => db.prepare(sql).run(...(params as never[])),
  })
  return { prepare: (sql) => sentencia(sql), batch: async (s) => { for (const x of s) await x.run() } }
}

const DIA = 86_400_000
const segell = { epk: { kty: 'EC', crv: 'P-256', x: 'x', y: 'y' }, iv: 'aaaa', c: 'bbbb' }

async function preparat() {
  const db = bd()
  await prepararTaules(db)
  const token = nouToken()
  const hash = await hashToken(token)
  const ara = 1_800_000_000_000
  expect((await registrarEnllac(db, { hash, iv: 'iv', c: 'abast-xifrat', expira: ara + 20 * DIA }, ara)).estat).toBe(200)
  return { db, token, hash, ara }
}

describe('servidor de aportaciones', () => {
  it('abrir devuelve solo el abast cifrado; un token desconocido o mal formado no', async () => {
    const { db, token, ara } = await preparat()
    expect(await obrir(db, { token }, 'ip1', ara)).toEqual({ estat: 200, cos: { abast: { iv: 'iv', c: 'abast-xifrat' }, expira: ara + 20 * DIA } })
    expect((await obrir(db, { token: nouToken() }, 'ip1', ara)).estat).toBe(404)
    expect((await obrir(db, { token: 'x' }, 'ip1', ara)).estat).toBe(400)
  })

  it('responder guarda la respuesta sellada por aparato y el tutor la recoge', async () => {
    const { db, token, hash, ara } = await preparat()
    expect((await respondre(db, { token, client: 'aparelh-0001', segell }, 'ip1', ara)).estat).toBe(200)
    expect((await respondre(db, { token, client: 'aparelh-0001', segell: { ...segell, c: 'cccc' } }, 'ip1', ara + 1)).estat).toBe(200)
    const l = await llistarRespostes(db, 0, ara + 2)
    expect(l.cos.respostes).toEqual([{ hash, client: 'aparelh-0001', segell: { ...segell, c: 'cccc' }, rebut: ara + 1 }])
    expect((await llistarRespostes(db, ara + 1, ara + 2)).cos.respostes).toEqual([])
  })

  it('revocar y caducar cierran el enlace; eliminar borra también las respuestas', async () => {
    const { db, token, hash, ara } = await preparat()
    await respondre(db, { token, client: 'aparelh-0001', segell }, 'ip1', ara)
    expect((await obrir(db, { token }, 'ip1', ara + 21 * DIA)).cos).toEqual({ error: 'caducat' })
    await revocarEnllac(db, { hash })
    expect((await obrir(db, { token }, 'ip1', ara)).estat).toBe(410)
    expect((await respondre(db, { token, client: 'aparelh-0001', segell }, 'ip1', ara)).cos).toEqual({ error: 'revocat' })
    await eliminarEnllac(db, { hash })
    expect((await obrir(db, { token }, 'ip2', ara)).estat).toBe(404)
    expect((await llistarRespostes(db, 0, ara)).cos.respostes).toEqual([])
  })

  it('límites: tamaño, número de aparatos, peticiones por minuto y caducidad máxima', async () => {
    const { db, token, hash, ara } = await preparat()
    expect((await respondre(db, { token, client: 'aparelh-0001', segell: { ...segell, c: 'x'.repeat(LIMITS.midaSegell) } }, 'ip1', ara)).estat).toBe(413)
    for (let i = 0; i < LIMITS.clients; i++) expect((await respondre(db, { token, client: `aparelh-000${i}`, segell }, `ip${i}`, ara)).estat).toBe(200)
    expect((await respondre(db, { token, client: 'aparelh-nou1', segell }, 'ipX', ara)).cos).toEqual({ error: 'aparelhs' })
    expect((await respondre(db, { token, client: 'curt', segell }, 'ipY', ara)).cos).toEqual({ error: 'client' })
    // Por token y minuto
    let darrer = 0
    for (let i = 0; i < LIMITS.respondrePerToken + 2; i++) darrer = (await respondre(db, { token, client: 'aparelh-0000', segell }, `ip-${i}`, ara + 60_000)).estat
    expect(darrer).toBe(429)
    // Probar tokens: tras unos fallos por minuto, 429
    const estats = []
    for (let i = 0; i < LIMITS.fallsPerIp + 2; i++) estats.push((await obrir(db, { token: nouToken() }, 'atacant', ara)).estat)
    expect(estats.at(-1)).toBe(429)
    expect((await registrarEnllac(db, { hash, iv: 'iv', c: 'c', expira: ara + 400 * DIA }, ara)).estat).toBe(400)
    expect((await registrarEnllac(db, { hash: 'nohex', iv: 'iv', c: 'c', expira: ara }, ara)).estat).toBe(400)
  })
})
