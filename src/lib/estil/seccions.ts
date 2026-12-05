// Claves de estilo de las secciones (decisión 0036). Cada título conocido de los informes antiguos y del informe de
// Tutoria (src/lib/informe/seccions.ts) se convierte en una clave estable; lo desconocido va a «general».
import type { CampText } from '../informe/model'
import type { SeccioInforme } from '../informe/seccions'
import { normTitol } from './text'
import type { FontEstil, VotzEstil } from './tipus'

export interface DefSeccio {
  clau: string
  /** Nombre en la biblioteca. */
  nom: string
  /** Títulos normalizados que la reconocen. */
  titols: string[]
  /** Etiqueta seguida del texto en la misma línea («Sò satisfèt/a damb… …»). */
  prefix?: boolean
  /** Voz fija de la etiqueta (si no, se deduce del texto). */
  votz?: VotzEstil
  font?: FontEstil
}

export const SECCIONS_ESTIL: DefSeccio[] = [
  { clau: 'coma-so', nom: 'Coma sò', titols: ['COMA SO'], votz: 'alumne' },
  { clau: 'adaptacion', nom: 'Adaptacion/tornada', titols: ['ADAPTACION TORNADA', 'ADAPTACION', 'TORNADA'] },
  { clau: 'investigam', nom: 'Investigam e cream', titols: ['INVESTIGAM E CREAM', 'INVESTIGAM'] },
  { clau: 'projecte', nom: 'Projècte', titols: ['PROJECTE', 'PREPAUSES D APRENDISSATGE'] },
  { clau: 'exploramat', nom: 'Exploramat', titols: ['EXPLORAMAT'] },
  { clau: 'scenaris', nom: 'Scenaris', titols: ['SCENARIS'] },
  { clau: 'comunicacion-orau', nom: 'Comunicacion orau', titols: ['COMUNICACION ORAU'] },
  { clau: 'comprenenca-lectora', nom: 'Comprenença lectora', titols: ['COMPRENENCA LECTORA'] },
  { clau: 'expression-escrita', nom: 'Expression escrita', titols: ['EXPRESSION ESCRITA'] },
  { clau: 'ortografia', nom: 'Ortografia', titols: ['ORTOGRAFIA'] },
  { clau: 'lengues-estrangeres', nom: 'Lengües estrangères', titols: ['EXPERTS EN LENGUES ESTRANGERES', 'LENGUES ESTRANGERES'] },
  { clau: 'musica', nom: 'Musica', titols: ['MUSICA'] },
  { clau: 'plastica', nom: 'Plastica', titols: ['PLASTICA'] },
  { clau: 'educacion-fisica', nom: 'Educacion fisica', titols: ['EDUCACION FISICA'] },
  { clau: 'desir', nom: 'Un desir/propòsit', titols: ['UN DESIR PROPOSIT', 'UN DESIR', 'UN PROPOSIT'] },
  { clau: 'satisfaccion', nom: 'Satisfaccion', titols: ['SATISFACCION', 'SO SATISFET A DAMB', 'SO SATISFETA DAMB', 'SO SATISFET DAMB'], prefix: true, font: 'rubrica' },
  { clau: 'milhora', nom: 'Milhora', titols: ['MILHORA', 'ME PREPAUSI MILHORAR', 'PREPAUSI QUE MILHORE'], prefix: true, font: 'rubrica' },
  { clau: 'observacions', nom: 'Observacions', titols: ['OBSERVACIONS', 'OBSERVACIONS GENERAUS', 'COMENTARIS GENERALS', 'COMENTARIS'], prefix: true, votz: 'mestre', font: 'observacions' },
  { clau: 'acta-grop', nom: 'Acta: grop', titols: [], votz: 'mestre', font: 'acta' },
  { clau: 'acta-alumne', nom: 'Acta: alumne', titols: [], votz: 'mestre', font: 'acta' },
  { clau: 'general', nom: 'General', titols: [] },
]

/** Títulos de estructura: delimitan, pero lo que haya debajo va a «general». */
const ESTRUCTURA = ['AMBIT SCIENTIFICOTECNOLOGIC', 'AMBIT LINGUISTIC', 'AMBIT ARTISTIC E BENESTER', 'EXPERTS EN LENGUES', 'COMPETENCIES TRANSVERSALS']
/** Títulos de plantilla, firmas y fechas: delimitan y lo de debajo se descarta. */
const IGNORATS = ['INFORME', 'EDUCACION PRIMARIA', 'MENSAJE DE', 'LA PRESIDENTA', 'DATA', 'SIGNATURA', 'SIGNAT', 'TUTOR TUTRITZ', 'PAIR MAIR',
  'REMERQUES', 'QUALIFICACION', 'DIMENSIONS', 'RESULTATS DE L AVALUACIO', 'DADES DE L ALUMNE', 'NOM I COGNOMS', 'JUSTIFICANT', 'FIRMA']
const PREFIX_IGNORATS = ['SIGNATURA', 'TUTOR TUTRITZ', 'NOM I COGNOMS', 'REMERQUES', 'QUALIFICACION GLOBAU', 'JUSTIFICANT', 'SI HO DESITGEU']
const TRIMESTRE = /^(1ER|2AU|3AU|1R|2N|3R|PRUMER|SEGON|TERC[EÈ]R)\s+TRIMESTRE$/

export const defSeccio = (clau: string) => SECCIONS_ESTIL.find((s) => s.clau === clau) ?? SECCIONS_ESTIL[SECCIONS_ESTIL.length - 1]
export const nomSeccio = (clau: string) => defSeccio(clau).nom

export type Capçalera = { tipus: 'seccio'; def: DefSeccio; titol: string; resta: string } | { tipus: 'estructura' } | { tipus: 'ignorat' }

/**
 * ¿Es esta línea un título? Devuelve la sección (y, en las etiquetas con prefijo, el texto que sigue en la misma
 * línea), un título de estructura o uno de plantilla. `null` = texto normal.
 */
export function capçalera(linia: string): Capçalera | null {
  const n = normTitol(linia)
  if (!n || n.length > 60) return null
  for (const def of SECCIONS_ESTIL) if (def.titols.includes(n)) return { tipus: 'seccio', def, titol: n, resta: '' }
  if (ESTRUCTURA.includes(n)) return { tipus: 'estructura' }
  if (IGNORATS.includes(n) || TRIMESTRE.test(n)) return { tipus: 'ignorat' }
  // Etiqueta al principio de la línea, seguida de «:», «…» o del texto.
  for (const def of SECCIONS_ESTIL.filter((d) => d.prefix)) {
    for (const t of def.titols) {
      if (!n.startsWith(`${t} `)) continue
      const resta = restaDespresDe(linia, t)
      if (resta !== null) return { tipus: 'seccio', def, titol: t, resta }
    }
  }
  if (PREFIX_IGNORATS.some((t) => n.startsWith(`${t} `))) return { tipus: 'ignorat' }
  return null
}

/** Texto original que sigue a una etiqueta normalizada (cuenta las palabras de la etiqueta). */
function restaDespresDe(linia: string, etiqueta: string): string | null {
  const nParaules = etiqueta.split(' ').length
  const m = linia.match(new RegExp(`^\\s*(?:[^\\p{L}\\p{N}]*[\\p{L}\\p{N}]+){${nParaules}}`, 'u'))
  if (!m) return null
  const resta = linia.slice(m[0].length).replace(/^[\s.:…\-–—)/]+/, '').trim()
  // Solo si la etiqueta acaba con signo («SATISFACCION:») o, en las etiquetas largas («Sò satisfèt/a damb»), si el resto
  // sigue en minúscula: «Milhora fòrça…» es una frase normal, no una etiqueta.
  const separador = /^[\s]*[.:…\-–—]/.test(linia.slice(m[0].length))
  return separador || (nParaules >= 3 && /^\p{Ll}/u.test(resta)) ? resta : null
}

/** Clave de estilo de un título libre (sección renombrada o añadida por el tutor). */
export function clauDeTitol(titol: string): string {
  const n = normTitol(titol)
  for (const def of SECCIONS_ESTIL) if (def.titols.includes(n)) return def.clau
  for (const def of SECCIONS_ESTIL) if (def.titols.some((t) => t.length >= 5 && (n.startsWith(t) || n.includes(` ${t}`)))) return def.clau
  return 'general'
}

/** Clave y voz de un campo de texto del informe (sección cualitativa o caja Satisfaccion/Milhora). */
export function clauDeCamp(c: Pick<CampText, 'seccio' | 'caixa' | 'grop'>): { seccio: string; votz: VotzEstil } {
  const votz: VotzEstil = c.grop === 'alumnat' ? 'alumne' : 'mestre'
  if (c.caixa) return { seccio: c.caixa.tipus, votz }
  return { seccio: c.seccio ? clauDeSeccio(c.seccio) : 'general', votz }
}

export const clauDeSeccio = (s: Pick<SeccioInforme, 'titol'>) => clauDeTitol(s.titol)

/** Tipo de documento de una sección. */
export const fontDeSeccio = (clau: string): FontEstil => defSeccio(clau).font ?? 'qualitatiu'
