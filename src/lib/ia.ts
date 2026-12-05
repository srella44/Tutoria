// Cliente de la ayuda de IA (decisiones 0028 y 0033). Solo envía texto ya anonimizado y revisado.
export type TascaIA = 'corregir' | 'redactar' | 'informe' | 'resumir' | 'revisar' | 'punts' | 'ordre' | 'seccio' | 'acta' | 'adaptar' | 'estil' | 'notes'

/** Quién ha respondido (lo dice el servidor): Gemini o, de reserva, Workers AI de Cloudflare. */
export interface FontIA { proveidor: 'gemini' | 'cloudflare'; model: string; gemini?: 'quota' | 'error' }
export interface RespostaIA { text: string; font?: FontIA }

export class ErrorIA extends Error {
  codi: string
  constructor(codi: string) { super(codi); this.codi = codi }
}

export async function demanarIADetall(tasca: TascaIA, text: string, context = ''): Promise<RespostaIA> {
  let r: Response
  try {
    r = await fetch('/api/ia', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tasca, text, context }) })
  } catch {
    throw new ErrorIA('xarxa')
  }
  const d = await r.json().catch(() => ({})) as { text?: string; error?: string; font?: FontIA }
  if (!r.ok || !d.text) throw new ErrorIA(d.error ?? (r.status === 404 ? 'sense-ia' : 'ia'))
  return { text: d.text, font: d.font }
}

export const demanarIA = (tasca: TascaIA, text: string, context = '') => demanarIADetall(tasca, text, context).then((r) => r.text)

/** Nota discreta bajo la propuesta: «Gemini», «Cloudflare (Gemini sense quòta aué)»… */
export function notaFont(f: FontIA | undefined, t: { iaFontQuota: string; iaFontError: string }) {
  if (!f) return ''
  if (f.proveidor === 'gemini') return 'Gemini'
  return f.gemini === 'quota' ? `Cloudflare (${t.iaFontQuota})` : f.gemini === 'error' ? `Cloudflare (${t.iaFontError})` : 'Cloudflare'
}
