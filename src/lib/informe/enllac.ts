// Enlaces privados de aportación (decisión 0035). Lógica pura con WebCrypto (navegador y Node).
//
// URL: https://tutoria.pretzhet.app/aportar/#<token>.<clau>
// - Todo va en el fragmento (#), que el navegador nunca manda al servidor.
// - token (128 bits): identifica el enlace; el servidor solo guarda su SHA-256 (revocar, caducar, limitar).
// - clau (256 bits): AES-GCM que cifra el «abast» (alumnos, partes, clave pública del tutor). El servidor guarda el
//   abast cifrado y no puede leerlo.
// - Las respuestas se cifran con la clave pública ECDH (P-256) del tutor (ECDH efímero + HKDF + AES-GCM): ni el
//   servidor ni quien encuentre el enlace después puede leer lo ya enviado.
import type { Abast, Aportacio } from './tipus'

type Bytes = Uint8Array<ArrayBuffer>
const enc = new TextEncoder()
const dec = new TextDecoder()
const aleatori = (n: number) => crypto.getRandomValues(new Uint8Array(n)) as Bytes

export function aB64u(b: ArrayBuffer | Uint8Array): string {
  const bytes = b instanceof Uint8Array ? b : new Uint8Array(b)
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
export function deB64u(s: string): Bytes {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '='))
  return Uint8Array.from(b, (c) => c.charCodeAt(0)) as Bytes
}

export const RE_TOKEN = /^[A-Za-z0-9_-]{22}$/
const RE_CLAU = /^[A-Za-z0-9_-]{43}$/

export const nouToken = () => aB64u(aleatori(16))
export const novaClau = () => aB64u(aleatori(32))

export async function hashToken(token: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(`tutoria-aportar:${token}`)))
  return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join('')
}

export const urlEnllac = (origen: string, token: string, clau: string) => `${origen.replace(/\/$/, '')}/aportar/#${token}.${clau}`

/** Lee el fragmento («#token.clau»). */
export function llegirFragment(hash: string): { token: string; clau: string } | null {
  const [token, clau] = hash.replace(/^#/, '').split('.')
  return token && clau && RE_TOKEN.test(token) && RE_CLAU.test(clau) ? { token, clau } : null
}

export interface Xifrat { iv: string; c: string }

async function llaveSimetrica(clau: string) {
  return crypto.subtle.importKey('raw', deB64u(clau), 'AES-GCM', false, ['encrypt', 'decrypt'])
}
async function xifrarAmb(llave: CryptoKey, context: string, valor: unknown): Promise<Xifrat> {
  const iv = aleatori(12)
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(context) }, llave, enc.encode(JSON.stringify(valor)))
  return { iv: aB64u(iv), c: aB64u(c) }
}
async function desxifrarAmb<T>(llave: CryptoKey, context: string, x: Xifrat): Promise<T> {
  const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64u(x.iv), additionalData: enc.encode(context) }, llave, deB64u(x.c))
  return JSON.parse(dec.decode(p)) as T
}

export const xifrarAbast = async (clau: string, abast: Abast) => xifrarAmb(await llaveSimetrica(clau), 'tutoria-abast-v1', abast)
export const desxifrarAbast = async (clau: string, x: Xifrat) => desxifrarAmb<Abast>(await llaveSimetrica(clau), 'tutoria-abast-v1', x)

/** Copia local de lo escrito en el aparato del que aporta (cifrada con la clave del enlace). */
export const xifrarEsborrany = async (clau: string, v: unknown) => xifrarAmb(await llaveSimetrica(clau), 'tutoria-esborrany-v1', v)
export const desxifrarEsborrany = async <T>(clau: string, x: Xifrat) => desxifrarAmb<T>(await llaveSimetrica(clau), 'tutoria-esborrany-v1', x)

// ── Clave del tutor y respuestas selladas ────────────────────────────────────────────────────────────────────
const ECDH = { name: 'ECDH', namedCurve: 'P-256' } as const

export async function novaParellaClaus(): Promise<{ publica: JsonWebKey; privada: JsonWebKey }> {
  const p = await crypto.subtle.generateKey(ECDH, true, ['deriveBits']) as CryptoKeyPair
  return { publica: await crypto.subtle.exportKey('jwk', p.publicKey) as JsonWebKey, privada: await crypto.subtle.exportKey('jwk', p.privateKey) as JsonWebKey }
}

export interface Segell extends Xifrat { epk: JsonWebKey }

/** Contexto ligado a cada respuesta: no se puede mover a otro enlace ni a otro aparato. */
export const contexteSegell = (hash: string, client: string) => `tutoria-aportacio-v1|${hash}|${client}`

async function llaveCompartida(privada: CryptoKey, publica: CryptoKey, context: string) {
  // (Los tipos de Workers llaman `$public` a `public`: se pasa como parámetro genérico.)
  const params = { name: 'ECDH', public: publica } as unknown as Parameters<typeof crypto.subtle.deriveBits>[0]
  const bits = await crypto.subtle.deriveBits(params, privada, 256)
  const base = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode(context) },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export async function segellar(publicaTutor: JsonWebKey, context: string, aportacio: Aportacio): Promise<Segell> {
  const efimera = await crypto.subtle.generateKey(ECDH, true, ['deriveBits']) as CryptoKeyPair
  const publica = await crypto.subtle.importKey('jwk', publicaTutor, ECDH, false, [])
  const llave = await llaveCompartida(efimera.privateKey, publica, context)
  return { epk: await crypto.subtle.exportKey('jwk', efimera.publicKey) as JsonWebKey, ...(await xifrarAmb(llave, context, aportacio)) }
}

export async function obrirSegell(privadaTutor: JsonWebKey, context: string, s: Segell): Promise<Aportacio> {
  const privada = await crypto.subtle.importKey('jwk', privadaTutor, ECDH, false, ['deriveBits'])
  const epk = await crypto.subtle.importKey('jwk', { kty: s.epk.kty, crv: s.epk.crv, x: s.epk.x, y: s.epk.y }, ECDH, false, [])
  return desxifrarAmb<Aportacio>(await llaveCompartida(privada, epk, context), context, s)
}
