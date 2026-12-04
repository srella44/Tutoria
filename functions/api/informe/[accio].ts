// API del tutor para los enlaces de aportación (decisión 0034), detrás de Cloudflare Access (middleware de /api).
// POST /api/informe/enllac   { accio: 'registrar' | 'revocar' | 'eliminar', hash, iv?, c?, expira? }
// GET  /api/informe/respostes?desde=N   respuestas selladas (solo el tutor las puede abrir)
import { eliminarEnllac, llistarRespostes, prepararTaules, registrarEnllac, revocarEnllac, type BD } from '../../../src/lib/informe/servidor'

interface Env { DB: D1Database }
const json = (cos: unknown, status = 200) => new Response(JSON.stringify(cos), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

export const onRequestPost: PagesFunction<Env, 'accio'> = async ({ request, env, params }) => {
  if (params.accio !== 'enllac') return json({ error: 'ruta' }, 404)
  const cos = await request.json<Record<string, unknown>>().catch(() => null)
  if (!cos || typeof cos !== 'object') return json({ error: 'json' }, 400)
  const db = env.DB as unknown as BD
  await prepararTaules(db)
  const r = cos.accio === 'registrar' ? await registrarEnllac(db, cos, Date.now())
    : cos.accio === 'revocar' ? await revocarEnllac(db, cos)
      : cos.accio === 'eliminar' ? await eliminarEnllac(db, cos)
        : { estat: 400, cos: { error: 'accio' } }
  return json(r.cos, r.estat)
}

export const onRequestGet: PagesFunction<Env, 'accio'> = async ({ request, env, params }) => {
  if (params.accio !== 'respostes') return json({ error: 'ruta' }, 404)
  const db = env.DB as unknown as BD
  await prepararTaules(db)
  const desde = Number(new URL(request.url).searchParams.get('desde') ?? 0)
  const r = await llistarRespostes(db, desde, Date.now())
  return json(r.cos, r.estat)
}
