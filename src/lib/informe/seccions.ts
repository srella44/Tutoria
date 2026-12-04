// Secciones del informe cualitativo (decisión 0035): una lista de datos por trimestre que el tutor puede renombrar,
// ampliar, quitar u ordenar. Cada sección tiene un responsable: el tutor, el alumnado («Coma sò»), las familias o un
// área de especialista. Solo títulos y estructura; ningún texto real.
import type { PartId } from './tipus'

export type Propietari = 'tutor' | 'alumnat' | 'familhes' | PartId

export interface SeccioInforme {
  id: string
  titol: string
  /** 1 = ámbito (banda de color), 2 = apartado, 3 = subapartado. */
  nivell: 1 | 2 | 3
  /** ¿Tiene texto propio? (un ámbito puede ser solo título). */
  text: boolean
  propietari: Propietari
  /** «columna»: frases cortas en mayúsculas en una columna lateral (Coma sò); «destacat»: frase final en mayúsculas. */
  format?: 'columna' | 'destacat'
  /** Se puede rellenar a partir de Scenaris o de las faltas de asistencia. */
  prefill?: 'scenaris' | 'assistencia'
  /** Ejemplos de estilo para la IA (vacío por ahora: hook para «aprender mi estilo»). */
  exemplesEstil?: string[]
}

let n = 0
const s = (titol: string, nivell: 1 | 2 | 3, propietari: Propietari, extra: Partial<SeccioInforme> = {}): SeccioInforme =>
  ({ id: `s${++n}`, titol, nivell, text: true, propietari, ...extra })

/** Estructura por defecto del informe cualitativo (T2), según el modelo del centro. */
export const SECCIONS_QUALITATIU: SeccioInforme[] = [
  s('COMA SÒ', 1, 'alumnat', { format: 'columna' }),
  s('ADAPTACION/TORNADA', 1, 'tutor', { prefill: 'assistencia' }),
  s('AMBIT SCIENTIFICOTECNOLOGIC', 1, 'tutor', { text: false }),
  s('INVESTIGAM E CREAM', 2, 'entorn'),
  s('PROJÈCTE', 2, 'tutor'),
  s('EXPLORAMAT', 2, 'matematiques'),
  s('AMBIT LINGÜISTIC', 1, 'tutor', { text: false }),
  s('SCENARIS', 2, 'tutor', { prefill: 'scenaris' }),
  s('EXPÈRTS EN LENGÜES', 2, 'tutor', { text: false }),
  s('COMUNICACION ORAU', 3, 'tutor'),
  s('COMPRENENÇA LECTORA', 3, 'tutor'),
  s('EXPRESSION ESCRITA', 3, 'tutor'),
  s('ORTOGRAFIA', 3, 'tutor'),
  s('EXPÈRTS EN LENGÜES ESTRANGÈRES', 2, 'angles'),
  s('AMBIT ARTISTIC E BENÈSTER', 1, 'tutor', { text: false }),
  s('MUSICA', 2, 'musica'),
  s('PLASTICA', 2, 'plastica'),
  s('EDUCACION FISICA', 2, 'fisica'),
  s('UN DESIR/PROPÒSIT…', 1, 'tutor', { format: 'destacat' }),
]

export const novaSeccio = (): SeccioInforme => ({ id: `s-${crypto.randomUUID().slice(0, 8)}`, titol: 'SECCION NAUA', nivell: 2, text: true, propietari: 'tutor' })

/** Frase de asistencia para «Adaptacion/Tornada» (las faltas las escribe el tutor: Tutoria no lleva la asistencia). */
export const frasaAssistencia = (faltes: number) =>
  faltes <= 0 ? 'Era assisténcia ei regulara: non a hèt cap falta.' : `Era assisténcia ei regulara, a ${faltes} ${faltes === 1 ? 'falta' : 'faltes'}.`

/** Nombre del trimestre para la portada: «1ÈR TRIMÈSTRE», «2AU TRIMÈSTRE»… */
export const titolTrimestre = (t: 1 | 2 | 3) => `${['1ÈR', '2AU', '3AU'][t - 1]} TRIMÈSTRE`

/** Texto de Scenaris para la sección «SCENARIS»: los escenarios del trimestre (el tutor lo completa). */
export function textScenaris(escenaris: { nom: string }[]): string {
  const noms = [...new Set(escenaris.map((e) => e.nom).filter((x) => x && x !== '—'))]
  if (!noms.length) return ''
  return `Aguest trimèstre auem trabalhat es scenaris ${noms.length === 1 ? noms[0] : `${noms.slice(0, -1).join(', ')} e ${noms[noms.length - 1]}`}.`
}
