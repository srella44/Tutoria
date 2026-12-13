// Texto y contexto que se envían a «Ajuda IA» para redactar una sección del informe, el acta de la sesión de
// evaluación o la guía de estilo (decisiones 0035 y 0036). Pasan por el camino de siempre (AjudaIA): anonimizar,
// revisar lo que se envía y revisar lo que vuelve. Los ejemplos de estilo ya están anonimizados.
import { nomSeccio } from '../estil/seccions'
import { retallar } from '../estil/recuperar'
import { treireSalut } from '../estil/salut'
import type { ExempleEstil } from '../estil/tipus'
import type { SeccioInforme } from './seccions'

/** Cabecera del bloque de ejemplos (el servidor la busca para dar menos ejemplos a Workers AI). */
export const CAP_EXEMPLES = 'Exemples der estil deth tutor (non còpies eth contengut):'
export const CAP_GUIA = 'Guida d’estil deth tutor:'

/** Bloque de estilo del contexto: guía y ejemplos numerados, uno por línea. */
export function blocEstil(exemples: string[], guia?: string): string[] {
  const out: string[] = []
  if (guia?.trim()) out.push('', CAP_GUIA, retallar(guia.trim(), 1500))
  const ex = exemples.map((x) => x.replace(/\s*\n+\s*/g, ' / ').trim()).filter(Boolean)
  // Validación «deixar-ne un fòra» (decisión 0036): sin esta pista, los borradores salían más cortos que los del tutor.
  if (ex.length) out.push('', 'Imita eth to, era estructura e era longitud des exemples, mès damb es fets des nòtes.', CAP_EXEMPLES, ...ex.map((x, i) => `${i + 1}. ${x}`))
  return out
}

/** Quita las frases de salud del material de apoyo (nunca van a la IA). */
export const suportSenseSalut = (suport: string[]) => suport.map((x) => treireSalut(x).text).filter((x) => x.trim())

export interface PeticioSeccio {
  /** Título de la sección o de la caja («MUSICA», «Satisfaccion (Mèstres)»…). */
  titol: string
  /** Quién habla en el texto: el alumno en primera persona, el maestro en tercera. */
  persona: 'alumne' | 'mestre'
  /** Notas del maestro (lo que se reescribe). */
  notes: string
  /** Material de apoyo: evidencias de Scenaris, observaciones, textos del trimestre anterior… */
  suport?: string[]
  /** Ejemplos de estilo (anonimizados): solo el tono, nunca el contenido. */
  exemplesEstil?: string[]
  guiaEstil?: string
  /** Clase actual («5au B»): el nivel de este curso. */
  classa?: string
  format?: SeccioInforme['format']
}

/** Texto que se envía cuando todavía no hay notas (la IA redacta solo a partir del material). */
export const SENSE_NOTES = '(Sense nòtes: redacta sonque a partir deth material de supòrt.)'

export function peticioSeccio(p: PeticioSeccio): { text: string; context: string } {
  const linies = [
    `Seccion der informe: ${p.titol}.${p.classa ? ` Cors: ${p.classa}.` : ''}`,
    p.persona === 'alumne' ? 'Escriu er alumne, en prumèra persona.' : 'Escriu eth mèstre o era mèstra, en tèrça persona, entara familha.',
    p.format === 'columna' ? 'Format: frases cortes en majuscules, ua per linha.' : p.format === 'destacat' ? 'Format: ua sola frasa corta de motivacion entar alumne, en majuscules.' : 'Format: un paragraf en prosa, sense listes.',
  ]
  const suport = suportSenseSalut(p.suport ?? [])
  if (suport.length) linies.push('', 'Material de supòrt (sonque çò que i ei):', ...suport.map((x) => `• ${x}`))
  linies.push(...blocEstil(p.exemplesEstil ?? [], p.guiaEstil))
  return { text: treireSalut(p.notes.trim()).text || SENSE_NOTES, context: linies.join('\n') }
}

/** Acta de la sesión de evaluación: párrafo del grupo o la observación de un alumno. */
export function peticioActa(p: { tipus: 'grop' | 'alumne'; notes: string; suport: string[]; exemplesEstil?: string[]; guiaEstil?: string; classa?: string; trimestre: 1 | 2 | 3 }): { text: string; context: string } {
  const linies = [
    `Acta dera session d'avaloracion deth ${p.trimestre}${p.trimestre === 1 ? 'èr' : 'au'} trimèstre${p.classa ? `, ${p.classa}` : ''}.`,
    p.tipus === 'grop' ? 'Escriu eth paragraf «OBSERVACIONS» deth grop (classa en generau, sense noms d\'alumnes).' : 'Escriu era observacion de [ALUMNE] entara acta: 2-4 frases.',
  ]
  const suport = suportSenseSalut(p.suport)
  if (suport.length) linies.push('', 'Material de supòrt (sonque çò que i ei):', ...suport.map((x) => `• ${x}`))
  linies.push(...blocEstil(p.exemplesEstil ?? [], p.guiaEstil))
  return { text: treireSalut(p.notes.trim()).text || SENSE_NOTES, context: linies.join('\n') }
}

/** Muestra para «Analizar eth mèn estil»: ejemplos variados por sección y longitudes medias (cabe en 6000 caracteres). */
export function mostraGuia(exemples: ExempleEstil[], max = 5600): string {
  const perSeccio = new Map<string, ExempleEstil[]>()
  for (const e of [...exemples].sort((a, b) => (b.curs ?? '').localeCompare(a.curs ?? '') || b.t - a.t)) {
    const k = `${e.seccio}|${e.votz}`
    perSeccio.set(k, [...(perSeccio.get(k) ?? []), e])
  }
  const mitjanes = [...perSeccio].map(([k, es]) => {
    const [seccio, votz] = k.split('|')
    const paraules = Math.round(es.reduce((s, e) => s + e.text.split(/\s+/).length, 0) / es.length)
    return `- ${nomSeccio(seccio)} (${votz === 'alumne' ? 'alumne' : 'mèstre'}): ${es.length} exemples, ~${paraules} paraules`
  })
  const cap = `Longitud mejana per seccion:\n${mitjanes.join('\n')}\n\nExemples:`
  const linies: string[] = []
  let total = cap.length
  // Por turnos: un ejemplo de cada sección, después el segundo… hasta llenar.
  for (let i = 0; i < 6; i++) {
    for (const [k, es] of perSeccio) {
      const e = es[i]
      if (!e) continue
      const l = `[${nomSeccio(k.split('|')[0])}] ${retallar(e.text.replace(/\s*\n+\s*/g, ' / '), 450)}`
      if (total + l.length + 1 > max) return `${cap}\n${linies.join('\n')}`
      linies.push(l)
      total += l.length + 1
    }
  }
  return `${cap}\n${linies.join('\n')}`
}
