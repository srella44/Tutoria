// Elección de ejemplos de estilo para un borrador (decisión 0036): misma sección y voz, más recientes y aceptados
// primero, parecidos a las notas y evidencias del alumno (similitud léxica simple, sin embeddings de pago) y variados
// (perfiles y documentos distintos). Todo en el dispositivo.
import { plegar } from './text'
import type { ExempleEstil, FontEstil, VotzEstil } from './tipus'

export interface Consulta {
  /** Clave de estilo de la sección; «informe» = informe general del alumno (cualquier texto del maestro). */
  seccio: string
  votz: VotzEstil
  /** Notas, material de apoyo y evidencias del alumno (para la similitud). */
  text: string
  font?: FontEstil
  /** Cuántos como mucho (3–6). */
  k?: number
  /** Caracteres como mucho entre todos los ejemplos (presupuesto del prompt). */
  max?: number
  /** Caracteres como mucho por ejemplo (se corta en una frase). */
  maxUn?: number
  ara?: number
}

const BUIDES = new Set(('aguest aguesta aguesti aguestes damb entad dempus abans tanben totun mes forca plan molt cada quan quauque coma encara '
  + 'eth era deth dera des ath ara enes ena trimestre alumne alumna alumnes classa sua sues sons tot tota toti totes auem auie aue '
  + 'pendent durant tant tostemp soent viatges hèr hesque tamben cors nom alumne').split(/\s+/).map(plegar))

/** Palabras con contenido (plegadas, ≥ 4 letras, sin las vacías). Raíz simple: las 6 primeras letras. */
export function mots(text: string): Set<string> {
  const out = new Set<string>()
  for (const w of plegar(text).split(/[^a-z]+/)) if (w.length >= 4 && !BUIDES.has(w)) out.add(w.slice(0, 6))
  return out
}

/** Similitud de coseno entre conjuntos de palabras (0–1). */
export function semblanca(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0
  let c = 0
  for (const x of a) if (b.has(x)) c++
  return c / Math.sqrt(a.size * b.size)
}

/** Secciones afines: si faltan ejemplos de la misma sección, se usan estas (con menos puntos). */
const AFINS: Record<string, string[]> = {
  satisfaccion: ['milhora'], milhora: ['satisfaccion'],
  'comunicacion-orau': ['comprenenca-lectora', 'expression-escrita', 'ortografia', 'lengues-estrangeres'],
  'comprenenca-lectora': ['expression-escrita', 'comunicacion-orau', 'ortografia'], 'expression-escrita': ['ortografia', 'comprenenca-lectora', 'comunicacion-orau'],
  ortografia: ['expression-escrita', 'comprenenca-lectora'], 'lengues-estrangeres': ['comunicacion-orau'],
  investigam: ['projecte', 'exploramat'], projecte: ['investigam', 'exploramat'], exploramat: ['investigam', 'projecte'],
  musica: ['plastica', 'educacion-fisica'], plastica: ['musica'], 'educacion-fisica': ['musica'],
  'acta-alumne': ['observacions', 'acta-grop'], 'acta-grop': ['acta-alumne'], observacions: ['acta-alumne', 'general'],
  'coma-so': ['desir'], desir: ['coma-so'], adaptacion: ['general'], scenaris: ['projecte'],
}

const anyDe = (curs?: string) => (curs ? Number(curs.slice(0, 4)) : NaN)

/** Corta un ejemplo largo en la última frase que cabe. */
export function retallar(text: string, max: number): string {
  if (text.length <= max) return text
  const tall = text.slice(0, max)
  const fi = Math.max(tall.lastIndexOf('. '), tall.lastIndexOf('.\n'), tall.lastIndexOf('! '), tall.lastIndexOf('? '))
  return (fi > max * 0.5 ? tall.slice(0, fi + 1) : tall.replace(/\s+\S*$/, '') + '…').trim()
}

export function puntuar(e: ExempleEstil, q: Consulta, motsQ: Set<string>, any: number): number {
  let p: number
  if (q.seccio === 'informe') p = e.votz === 'mestre' ? (['observacions', 'acta-alumne', 'general'].includes(e.seccio) ? 1 : 0.6) : -1
  else if (e.seccio === q.seccio) p = 1
  else if (AFINS[q.seccio]?.includes(e.seccio)) p = 0.45
  else return -1
  if (q.seccio !== 'informe' && e.votz !== q.votz) return -1
  if (q.font && e.font === q.font) p += 0.1
  const a = anyDe(e.curs)
  p += Number.isFinite(a) ? 0.3 / (1 + Math.max(0, any - a)) : 0.1
  if (e.origen !== 'importat') p += 0.35
  p += 0.8 * semblanca(motsQ, mots(e.text))
  return p
}

/** Ejemplos para el prompt: los mejores, variados y dentro del presupuesto. */
export function triarExemples(exemples: ExempleEstil[], q: Consulta): ExempleEstil[] {
  const k = Math.max(1, Math.min(q.k ?? 4, 6))
  const max = q.max ?? 2400
  const maxUn = q.maxUn ?? 600
  const ara = new Date(q.ara ?? Date.now())
  const any = ara.getMonth() >= 7 ? ara.getFullYear() : ara.getFullYear() - 1
  const motsQ = mots(q.text)
  const candidats = exemples
    .map((e) => ({ e, p: puntuar(e, q, motsQ, any), m: mots(e.text) }))
    .filter((x) => x.p > 0 && x.e.text.trim().length >= 10)
    .sort((a, b) => b.p - a.p || b.e.t - a.e.t)
  const triats: typeof candidats = []
  let total = 0
  while (triats.length < k && candidats.length) {
    // MMR: se resta el parecido con los ya elegidos, el mismo perfil y el mismo documento.
    let millor = -1
    let pMillor = -Infinity
    candidats.forEach((c, i) => {
      let p = c.p
      for (const t of triats) {
        p -= 0.5 * semblanca(c.m, t.m)
        if (t.e.perfil === c.e.perfil) p -= 0.15
        if (c.e.doc && t.e.doc === c.e.doc) p -= 0.3
      }
      if (p > pMillor) { pMillor = p; millor = i }
    })
    const [c] = candidats.splice(millor, 1)
    const llargada = Math.min(c.e.text.length, maxUn)
    if (total + llargada > max) { if (triats.length) continue; }
    triats.push(c)
    total += llargada
  }
  return triats.map((x) => ({ ...x.e, text: retallar(x.e.text, maxUn) }))
}
