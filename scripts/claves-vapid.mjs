// Genera el par de claves VAPID para los avisos (decisión 0039). Se ejecuta una sola vez:
//   node scripts/claves-vapid.mjs
// La pública va en wrangler.toml (Pages y workers/avisos); la privada solo como secreto en Cloudflare.
// No la guardes en el repositorio.
import { webcrypto as crypto } from 'node:crypto'

const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
const jwk = await crypto.subtle.exportKey('jwk', par.privateKey)
const publica = Buffer.from(await crypto.subtle.exportKey('raw', par.publicKey)).toString('base64url')
console.log(`VAPID_PUBLICA = "${publica}"`)
console.log(`VAPID_PRIVADA (secreto) = ${jwk.d}`)
