// Conexión permanente con Google Calendar (decisión 0026). La app obtiene un código con Google Identity Services y
// el servidor lo cambia por un token de renovación, que guarda cifrado en D1 (tabla meta, clave «google»). Desde
// entonces la app pide aquí un token de acceso cuando lo necesita, sin volver a conectar, hasta que el tutor
// desconecta (que revoca el permiso en Google). Protegido por Cloudflare Access como el resto de /api.
interface Env {
  DB: D1Database
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
}

const TOKEN = 'https://oauth2.googleapis.com/token'
const json = (datos: unknown, status = 200) => new Response(JSON.stringify(datos), { status, headers: { 'content-type': 'application/json' } })
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b)))
const deB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

// El token de renovación se cifra con una llave derivada del secreto de cliente: quien lea la base no puede usarlo.
async function llave(env: Env) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`tutoria-google:${env.GOOGLE_CLIENT_SECRET}`))
  return crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['encrypt', 'decrypt'])
}
async function xifrar(env: Env, text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const dades = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await llave(env), new TextEncoder().encode(text))
  return JSON.stringify({ iv: b64(iv), dades: b64(dades) })
}
async function desxifrar(env: Env, valor: string) {
  const { iv, dades } = JSON.parse(valor) as { iv: string; dades: string }
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(iv) }, await llave(env), deB64(dades)))
}

const llegir = (env: Env) => env.DB.prepare("SELECT valor FROM meta WHERE clave = 'google'").first<{ valor: string }>()
const esborrar = (env: Env) => env.DB.prepare("DELETE FROM meta WHERE clave = 'google'").run()

async function demanar(env: Env, params: Record<string, string>) {
  const r = await fetch(TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID ?? '', client_secret: env.GOOGLE_CLIENT_SECRET ?? '', ...params }),
  })
  const datos = await r.json<{ access_token?: string; expires_in?: number; refresh_token?: string; error?: string }>()
  return { ok: r.ok, ...datos }
}
const resposta = (d: { access_token?: string; expires_in?: number }) => json({ token: d.access_token, expira: Date.now() + (d.expires_in ?? 3600) * 1000 })

/** Token de acceso nuevo a partir del guardado. 404 si no hay conexión (o Google la ha revocado). */
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return json({ error: 'sense-configurar' }, 501)
  const fila = await llegir(env)
  if (!fila) return json({ error: 'sense-connexio' }, 404)
  const d = await demanar(env, { grant_type: 'refresh_token', refresh_token: await desxifrar(env, fila.valor) })
  if (!d.ok || !d.access_token) {
    if (d.error === 'invalid_grant') await esborrar(env)
    return json({ error: d.error ?? 'google' }, d.error === 'invalid_grant' ? 404 : 502)
  }
  return resposta(d)
}

/** Conectar: cambia el código de autorización por los tokens y guarda el de renovación. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return json({ error: 'sense-configurar' }, 501)
  const { code } = await request.json<{ code?: string }>().catch(() => ({ code: undefined }))
  if (typeof code !== 'string' || code.length > 2048) return json({ error: 'peticio' }, 400)
  const d = await demanar(env, { grant_type: 'authorization_code', code, redirect_uri: 'postmessage' })
  if (!d.ok || !d.access_token) return json({ error: d.error ?? 'google' }, 502)
  if (d.refresh_token) {
    await env.DB.prepare("INSERT INTO meta (clave, valor) VALUES ('google', ?) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor")
      .bind(await xifrar(env, d.refresh_token)).run()
  } else if (!(await llegir(env))) {
    // Google solo da el token de renovación la primera vez que se acepta: si falta, hay que quitar el acceso en la
    // cuenta de Google (Seguridad › Apps de terceros) y volver a conectar.
    return json({ error: 'sense-renovacio' }, 409)
  }
  return resposta(d)
}

/** Desconectar: revoca el permiso en Google y borra el token guardado. */
export const onRequestDelete: PagesFunction<Env> = async ({ env }) => {
  const fila = await llegir(env)
  if (fila && env.GOOGLE_CLIENT_SECRET) {
    const token = await desxifrar(env, fila.valor).catch(() => '')
    if (token) await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: 'POST' }).catch(() => undefined)
  }
  await esborrar(env)
  return new Response(null, { status: 204 })
}
