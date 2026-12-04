// Texto y contexto del borrador de informe trimestral (decisión 0028 y 0032). Lo usan el borrador de un alumno y los
// borradores de toda la clase: los dos envían exactamente lo mismo a la IA (anonimizado y revisado antes).
import type { FraseFrecuente, Registro } from '../data/types'
import { anonimizar, type Anonimizat, type Persona } from './anonimizar'
import type { EvidenciaScenaris } from './scenaris'

export function textBorrador(o: {
  titol: string
  nombre: string
  trimestre: string
  observacions: { texto: string; fecha: string }[]
  scenaris: EvidenciaScenaris[]
  propersPassos: string
  data: (iso: string) => string
}) {
  return [
    [o.titol, o.nombre, o.trimestre.trim()].filter(Boolean).join(' · '),
    o.observacions.map((r) => `• ${r.texto.trim()} (${o.data(r.fecha)})`).join('\n'),
    o.scenaris.map((e) => `• ${e.text}`).join('\n'),
    `${o.propersPassos}:\n`,
  ].filter(Boolean).join('\n\n')
}

/** Contexto: informes anteriores (sin copiarlos) y frases de referencia del tutor (pocas: cada palabra gasta cuota). */
export function contextInforme(anteriors: Pick<Registro, 'fecha' | 'texto'>[], frases: Pick<FraseFrecuente, 'texto'>[], maxFrases = 40) {
  return [
    anteriors.length ? `Avaloracions e informes anteriors (sonque coma context, non los copies):\n${anteriors.map((r) => `- ${r.fecha.slice(0, 10)}: ${r.texto.replace(/\s+/g, ' ').slice(0, 500)}`).join('\n')}` : '',
    frases.length ? `Frases de referéncia deth mèstre:\n${frases.slice(0, maxFrases).map((f) => `- ${f.texto}`).join('\n')}` : '',
  ].filter(Boolean).join('\n\n')
}

/** Texto y contexto anonimizados JUNTOS (mismas marcas) y separados después, como en AjudaIA. */
export function anonimizarEnviament(text: string, context: string, persones: Persona[], secrets: string[]): Anonimizat & { context: string } {
  const sep = '\n␞\n'
  const a = anonimizar(context ? `${text}${sep}${context}` : text, persones, secrets)
  const [tx, cx = ''] = a.text.split(sep)
  return { text: tx, context: cx, mapa: a.mapa }
}
