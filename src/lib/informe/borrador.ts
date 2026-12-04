// Texto y contexto que se envían a «Ajuda IA» para redactar una sección o una caja del informe (decisión 0035).
// Pasan por el mismo camino de siempre (AjudaIA): anonimizar, revisar lo que se envía y revisar lo que vuelve.
import type { SeccioInforme } from './seccions'

export interface PeticioSeccio {
  /** Título de la sección o de la caja («MUSICA», «Satisfaccion (Mèstres)»…). */
  titol: string
  /** Quién habla en el texto: el alumno en primera persona, el maestro en tercera. */
  persona: 'alumne' | 'mestre'
  /** Notas del maestro (lo que se reescribe). */
  notes: string
  /** Material de apoyo: indicadores del área, evidencias de Scenaris, observaciones… */
  suport?: string[]
  /** Ejemplos de estilo de la sección (hook para «aprender mi estilo»): solo el tono, nunca el contenido. */
  exemplesEstil?: string[]
  format?: SeccioInforme['format']
}

export function peticioSeccio(p: PeticioSeccio): { text: string; context: string } {
  const linies = [
    `Seccion der informe: ${p.titol}.`,
    p.persona === 'alumne' ? 'Escriu er alumne, en prumèra persona.' : 'Escriu eth mèstre o era mèstra, en tèrça persona, entara familha.',
    p.format === 'columna' ? 'Format: frases cortes en majuscules, ua per linha.' : p.format === 'destacat' ? 'Format: ua sola frasa corta de motivacion entar alumne, en majuscules.' : 'Format: un paragraf en prosa, sense listes.',
  ]
  if (p.suport?.length) linies.push('', 'Material de supòrt (sonque çò que i ei):', ...p.suport.map((x) => `• ${x}`))
  const exemples = (p.exemplesEstil ?? []).map((x) => x.trim()).filter(Boolean)
  if (exemples.length) linies.push('', 'Exemples d’estil (sonque entà imitar eth to; non copies eth contengut):', ...exemples.map((x, i) => `${i + 1}. ${x}`))
  return { text: p.notes.trim(), context: linies.join('\n') }
}
