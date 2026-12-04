// API pública de las aportaciones (decisión 0035): /aportar/api/obrir y /aportar/api/respondre.
// Fuera de /api: no pasa por el middleware de Cloudflare Access (esta ruta tiene una política «Bypass» en Access).
// Solo trata con el SHA-256 del token, el abast cifrado y respuestas selladas para el tutor: nunca ve texto en claro.
import { obrir, prepararTaules, respondre, type BD } from '../../../src/lib/informe/servidor'

interface Env { DB: D1Database }

const MAX_COS = 400_000
const capcaleres = { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }

async function ipXifrada(request: Request) {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local'
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`tutoria-ip:${ip}`)))
  return Array.from(h.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('')
}

export const onRequestPost: PagesFunction<Env, 'accio'> = async ({ request, env, params }) => {
  const accio = params.accio
  if (accio !== 'obrir' && accio !== 'respondre') return new Response(JSON.stringify({ error: 'ruta' }), { status: 404, headers: capcaleres })
  const mida = Number(request.headers.get('content-length') ?? 0)
  if (mida > MAX_COS) return new Response(JSON.stringify({ error: 'mida' }), { status: 413, headers: capcaleres })
  const text = await request.text()
  if (text.length > MAX_COS) return new Response(JSON.stringify({ error: 'mida' }), { status: 413, headers: capcaleres })
  let cos: Record<string, unknown>
  try { cos = JSON.parse(text) as Record<string, unknown> } catch { return new Response(JSON.stringify({ error: 'json' }), { status: 400, headers: capcaleres }) }
  if (!cos || typeof cos !== 'object') return new Response(JSON.stringify({ error: 'json' }), { status: 400, headers: capcaleres })
  const db = env.DB as unknown as BD
  await prepararTaules(db)
  const ip = await ipXifrada(request)
  const r = accio === 'obrir' ? await obrir(db, cos, ip, Date.now()) : await respondre(db, cos, ip, Date.now())
  return new Response(JSON.stringify(r.cos), { status: r.estat, headers: capcaleres })
}

export const onRequest: PagesFunction<Env> = async () => new Response(JSON.stringify({ error: 'metode' }), { status: 405, headers: capcaleres })
