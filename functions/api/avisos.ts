// Avisos en el iPhone (decisión 0039). Protegido por Cloudflare Access como el resto de /api.
// GET    → { clave } clave pública VAPID para suscribirse (el servidor la crea la primera vez, decisión 0041).
// PUT    → { avisos: [{ id, cuando }] } sustituye la lista de momentos de aviso (sin textos).
// POST   → { suscripcion } guarda la suscripción Web Push de este aparato · { prueba: endpoint } envía un aviso de prueba.
// DELETE → { endpoint } quita la suscripción de este aparato.
// Los avisos los envía el Worker con cron (workers/avisos), que lee las mismas tablas.
import { asegurarTablas, avisarATodos, clavesVapid, type EnvPush } from '../../servidor/webpush'

const MAX_AVISOS = 2000
const peticionNoValida = () => new Response('Petición no válida', { status: 400 })
const esEndpoint = (e: unknown): e is string => typeof e === 'string' && e.startsWith('https://') && e.length < 1024

export const onRequestGet: PagesFunction<EnvPush> = async ({ env }) => {
  await asegurarTablas(env)
  return Response.json({ clave: (await clavesVapid(env)).publica })
}

export const onRequestPut: PagesFunction<EnvPush> = async ({ request, env }) => {
  const { avisos } = await request.json<{ avisos?: { id: string; cuando: number }[] }>().catch(() => ({ avisos: undefined }))
  if (!Array.isArray(avisos) || avisos.length > MAX_AVISOS) return peticionNoValida()
  const validos = avisos.filter((a) => typeof a.id === 'string' && /^[0-9a-f]{64}$/.test(a.id) && Number.isFinite(a.cuando))
  const ahora = Date.now()
  await asegurarTablas(env)
  // Un aviso que llega con su momento ya pasado (más de 2 minutos) se da por enviado: no se avisa tarde.
  const sentencias = [
    env.DB.prepare('DELETE FROM avisos WHERE id NOT IN (SELECT value FROM json_each(?))').bind(JSON.stringify(validos.map((a) => a.id))),
    ...validos.map((a) => env.DB.prepare(
      `INSERT INTO avisos (id, cuando, enviado) VALUES (?1, ?2, CASE WHEN ?2 < ?3 THEN 1 ELSE 0 END)
       ON CONFLICT (id) DO UPDATE SET cuando = excluded.cuando,
         enviado = CASE WHEN avisos.cuando = excluded.cuando THEN avisos.enviado ELSE excluded.enviado END`,
    ).bind(a.id, Math.round(a.cuando), ahora - 120_000)),
  ]
  await env.DB.batch(sentencias)
  return new Response(null, { status: 204 })
}

export const onRequestPost: PagesFunction<EnvPush> = async ({ request, env }) => {
  const cuerpo = await request.json<{ suscripcion?: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }; prueba?: unknown }>()
    .catch(() => ({} as { suscripcion?: undefined; prueba?: undefined }))
  if (cuerpo.prueba !== undefined) {
    if (!esEndpoint(cuerpo.prueba)) return peticionNoValida()
    return Response.json({ enviados: await avisarATodos(env, cuerpo.prueba) })
  }
  const s = cuerpo.suscripcion
  const { p256dh, auth } = s?.keys ?? {}
  if (!s || !esEndpoint(s.endpoint) || typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length > 200 || auth.length > 100) {
    return peticionNoValida()
  }
  await asegurarTablas(env)
  await env.DB.prepare(
    `INSERT INTO suscripciones (endpoint, p256dh, auth, creada) VALUES (?, ?, ?, ?)
     ON CONFLICT (endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth`,
  ).bind(s.endpoint, p256dh, auth, Date.now()).run()
  return new Response(null, { status: 204 })
}

export const onRequestDelete: PagesFunction<EnvPush> = async ({ request, env }) => {
  const { endpoint } = await request.json<{ endpoint?: unknown }>().catch(() => ({ endpoint: undefined }))
  if (!esEndpoint(endpoint)) return peticionNoValida()
  await asegurarTablas(env)
  await env.DB.prepare('DELETE FROM suscripciones WHERE endpoint = ?').bind(endpoint).run()
  return new Response(null, { status: 204 })
}
