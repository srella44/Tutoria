// Cliente de la ayuda de IA (decisión 0028). Solo envía texto ya anonimizado y revisado.
export type TascaIA = 'corregir' | 'redactar' | 'informe' | 'resumir' | 'revisar' | 'punts' | 'ordre'

export class ErrorIA extends Error {
  codi: string
  constructor(codi: string) { super(codi); this.codi = codi }
}

export async function demanarIA(tasca: TascaIA, text: string, context = ''): Promise<string> {
  let r: Response
  try {
    r = await fetch('/api/ia', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tasca, text, context }) })
  } catch {
    throw new ErrorIA('xarxa')
  }
  const d = await r.json().catch(() => ({})) as { text?: string; error?: string }
  if (!r.ok || !d.text) throw new ErrorIA(d.error ?? (r.status === 404 ? 'sense-ia' : 'ia'))
  return d.text
}
