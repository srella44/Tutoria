// Campos del informe (decisiones 0035 y 0036). Lógica pura.
import { MAPA } from './mapa'
import { SECCIONS_QUALITATIU, type SeccioInforme } from './seccions'
import type { BlocMapa, CaixaMapa, Grop, IndicadorMapa, MapaPlantilla, Materia, ModeInforme, PartId, ValorInforme, ValorsAlumne } from './tipus'

export interface CampNivell {
  tipus: 'nivell'
  clau: string
  bloc: BlocMapa
  indicador: IndicadorMapa
  grop: Grop
  materia: Materia | null
  part: PartId
}
export interface CampText {
  tipus: 'text'
  clau: string
  /** Caja Satisfaccion/Milhora de la plantilla. */
  caixa?: CaixaMapa
  /** Sección del informe cualitativo. */
  seccio?: SeccioInforme
  grop: Grop
  materia: Materia | null
  parts: PartId[]
}
export type Camp = CampNivell | CampText

export const MAX_TEXT = 1500

export const clauNivell = (indicador: string, grop: Grop, materia: Materia | null) => `n|${indicador}|${grop}|${materia ?? '-'}`
export const clauCaixa = (caixa: string) => `c|${caixa}`
export const clauSeccio = (seccio: string) => `s|${seccio}`

/** Grupo y partes de una sección cualitativa según su responsable (las del tutor no tienen parte: solo el tutor). */
export function grupDeSeccio(s: SeccioInforme): { grop: Grop; parts: PartId[] } {
  if (s.propietari === 'alumnat') return { grop: 'alumnat', parts: ['transversal'] }
  if (s.propietari === 'familhes') return { grop: 'familhes', parts: ['transversal'] }
  if (s.propietari === 'tutor') return { grop: 'mestres', parts: [] }
  return { grop: 'mestres', parts: [s.propietari] }
}

/** Parte (área asignable) de una columna: la materia o, si el bloque tiene una sola, su sección. */
export function partDe(bloc: BlocMapa, materia: Materia | null): PartId {
  if (materia) return materia
  if (bloc.seccio === 'linguistic' || bloc.seccio === 'lengues' || bloc.seccio === 'artistic') throw new Error(`bloc ${bloc.id} sense materia`)
  return bloc.seccio
}

/** Partes de una caja: la de su materia o las de todas las columnas de los bloques de su página. */
export function partsDeCaixa(caixa: CaixaMapa, mapa: MapaPlantilla = MAPA): PartId[] {
  if (caixa.materia) return [caixa.materia]
  const blocs = mapa.blocs.filter((b) => b.pagina === caixa.pagina)
  return [...new Set(blocs.flatMap((b) => (b.materies.length ? b.materies.map((m) => partDe(b, m)) : [partDe(b, null)])))]
}

const materiesDe = (b: BlocMapa): (Materia | null)[] => (b.materies.length ? b.materies : [null])

/**
 * Todos los campos de un modo, en el orden del documento. Escala: niveles de la plantilla y cajas Satisfaccion/Milhora.
 * Cualitativo: un texto por sección con texto propio.
 */
export function totsElsCamps(mode: ModeInforme, mapa: MapaPlantilla = MAPA, seccions: SeccioInforme[] = SECCIONS_QUALITATIU): Camp[] {
  if (mode === 'qualitatiu') {
    return seccions.filter((s) => s.text).map((seccio) => ({ tipus: 'text' as const, clau: clauSeccio(seccio.id), seccio, materia: null, ...grupDeSeccio(seccio) }))
  }
  const camps: Camp[] = []
  for (let pagina = 1; pagina <= mapa.pagines; pagina++) {
    for (const bloc of mapa.blocs.filter((b) => b.pagina === pagina)) {
      for (const grop of Object.keys(bloc.grops) as Grop[]) {
        for (const materia of materiesDe(bloc)) {
          const part = partDe(bloc, materia)
          for (const indicador of bloc.indicadors) {
            const fila = indicador.files[grop]
            if (!fila || fila[2]) continue
            camps.push({ tipus: 'nivell', clau: clauNivell(indicador.id, grop, materia), bloc, indicador, grop, materia, part })
          }
        }
      }
    }
    for (const caixa of mapa.caixes.filter((c) => c.pagina === pagina)) {
      camps.push({ tipus: 'text', clau: clauCaixa(caixa.id), caixa, grop: caixa.grop, materia: caixa.materia, parts: partsDeCaixa(caixa, mapa) })
    }
  }
  return camps
}

const partsDeCamp = (c: Camp) => (c.tipus === 'nivell' ? [c.part] : c.parts)

/** Campos de unos grupos y áreas (`'tot'` = todas). */
export function campsDe(mode: ModeInforme, grops: Grop[], parts: PartId[] | 'tot', seccions?: SeccioInforme[], mapa: MapaPlantilla = MAPA): Camp[] {
  return totsElsCamps(mode, mapa, seccions).filter((c) => grops.includes(c.grop) && (parts === 'tot' || partsDeCamp(c).some((p) => parts.includes(p))))
}

const ple = (v: ValorInforme | undefined) => v !== undefined && v.v !== null && v.v !== ''

/** ¿Tiene texto este campo? */
export const ambText = (valors: ValorsAlumne | undefined, clau: string) => ple(valors?.[clau])

/** Nombre de cada nivel (para la interfaz y las pruebas). */
export const NOMS_NIVELL = ['Pòc', 'A viatges', 'Soent', 'Tostemp'] as const
