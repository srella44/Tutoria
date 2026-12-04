// Campos del informe, quién rellena qué, progreso y fusión de aportaciones (decisión 0034). Lógica pura.
import { MAPA } from './mapa'
import type { Abast, Aportacio, BlocMapa, CaixaMapa, Grop, IndicadorMapa, MapaPlantilla, Materia, ModeInforme, Nivell, PartId, ValorInforme, ValorsAlumne } from './tipus'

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
  /** Texto cualitativo de un bloque (modo cualitativo). */
  bloc?: BlocMapa
  grop: Grop
  materia: Materia | null
  parts: PartId[]
}
export type Camp = CampNivell | CampText

export const MAX_TEXT = 1500

export const clauNivell = (indicador: string, grop: Grop, materia: Materia | null) => `n|${indicador}|${grop}|${materia ?? '-'}`
export const clauCaixa = (caixa: string) => `c|${caixa}`
export const clauQualitativa = (bloc: string, grop: Grop, materia: Materia | null) => `q|${bloc}|${grop}|${materia ?? '-'}`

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

/** Todos los campos de la plantilla en un modo, en el orden del PDF. */
export function totsElsCamps(mode: ModeInforme, mapa: MapaPlantilla = MAPA): Camp[] {
  const camps: Camp[] = []
  for (let pagina = 1; pagina <= mapa.pagines; pagina++) {
    for (const bloc of mapa.blocs.filter((b) => b.pagina === pagina)) {
      for (const grop of Object.keys(bloc.grops) as Grop[]) {
        for (const materia of materiesDe(bloc)) {
          const part = partDe(bloc, materia)
          if (mode === 'qualitatiu') {
            camps.push({ tipus: 'text', clau: clauQualitativa(bloc.id, grop, materia), bloc, grop, materia, parts: [part] })
            continue
          }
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

/** Campos que puede rellenar un enlace (o el tutor, con todos los grupos y partes). */
export function campsDe(mode: ModeInforme, grops: Grop[], parts: PartId[], mapa: MapaPlantilla = MAPA): Camp[] {
  return totsElsCamps(mode, mapa).filter((c) => grops.includes(c.grop) && partsDeCamp(c).some((p) => parts.includes(p)))
}

/** ¿Este valor es válido para este campo? */
export function valorValid(camp: Camp, v: unknown): v is Nivell | string | null {
  if (v === null) return true
  if (camp.tipus === 'nivell') return v === 0 || v === 1 || v === 2 || v === 3
  return typeof v === 'string' && v.length <= MAX_TEXT
}

const ple = (v: ValorInforme | undefined) => v !== undefined && v.v !== null && v.v !== ''

/** Columnas de la cuadrícula de progreso: Alumnat, Familhes y cada área de MÈSTRES. */
export type ColumnaProgres = 'alumnat' | 'familhes' | PartId
export const COLUMNES_PROGRES: ColumnaProgres[] = ['alumnat', 'familhes', ...(['transversal', 'aranes', 'catalan', 'castelhan', 'frances', 'angles', 'entorn', 'matematiques', 'musica', 'plastica', 'fisica'] as PartId[])]

export function campsDeColumna(mode: ModeInforme, col: ColumnaProgres, partsAlumnat: PartId[], mapa: MapaPlantilla = MAPA): Camp[] {
  if (col === 'alumnat') return campsDe(mode, ['alumnat'], partsAlumnat, mapa)
  if (col === 'familhes') return campsDe(mode, ['familhes'], ['transversal'], mapa)
  return campsDe(mode, ['mestres'], [col], mapa)
}

export interface Progres { fets: number; total: number }
export function progres(camps: Camp[], valors: ValorsAlumne | undefined): Progres {
  return { fets: camps.filter((c) => ple(valors?.[c.clau])).length, total: camps.length }
}

/** Abast → claves permitidas (para validar lo que llega de un enlace). */
export function clausPermeses(abast: Pick<Abast, 'mode' | 'grops' | 'parts'>, mapa: MapaPlantilla = MAPA): Map<string, Camp> {
  return new Map(campsDe(abast.mode, abast.grops, abast.parts, mapa).map((c) => [c.clau, c]))
}

export interface ResultatFusio {
  /** Valores nuevos por alumno (solo los que cambian). */
  canvis: Record<string, ValorsAlumne>
  aplicats: number
  rebutjats: number
}

/**
 * Fusiona una aportación descifrada. Solo entra lo que el enlace puede rellenar (alumnos y campos de su abast) y con
 * un valor válido; por campo gana el cambio más reciente. El momento del aparato no puede pasar del de llegada al
 * servidor (`rebut`): un reloj adelantado no gana a las correcciones del tutor. Idempotente.
 */
export function fusionar(
  actuals: Record<string, ValorsAlumne | undefined>,
  aportacio: Aportacio,
  abast: Pick<Abast, 'mode' | 'grops' | 'parts' | 'alumnes'>,
  de: string,
  rebut: number,
  mapa: MapaPlantilla = MAPA,
): ResultatFusio {
  const permeses = clausPermeses(abast, mapa)
  const alumnes = new Set(abast.alumnes.map((a) => a.id))
  const canvis: Record<string, ValorsAlumne> = {}
  let aplicats = 0
  let rebutjats = 0
  if (aportacio?.v !== 1 || typeof aportacio.alumnes !== 'object' || !aportacio.alumnes) return { canvis, aplicats, rebutjats: 1 }
  for (const [alumneId, camps] of Object.entries(aportacio.alumnes)) {
    if (!alumnes.has(alumneId) || typeof camps !== 'object' || !camps) { rebutjats++; continue }
    for (const [clau, parella] of Object.entries(camps)) {
      const camp = permeses.get(clau)
      if (!camp || !Array.isArray(parella) || !valorValid(camp, parella[0]) || !Number.isFinite(parella[1])) { rebutjats++; continue }
      const t = Math.min(parella[1], rebut)
      const actual = canvis[alumneId]?.[clau] ?? actuals[alumneId]?.[clau]
      if (actual && (actual.t > t || (actual.t === t && actual.v === parella[0]))) continue
      const v = typeof parella[0] === 'string' ? parella[0].normalize('NFC') : parella[0]
      ;(canvis[alumneId] ??= {})[clau] = { v, t, de }
      aplicats++
    }
  }
  return { canvis, aplicats, rebutjats }
}

/** Nombre de cada nivel (para la interfaz y las pruebas). */
export const NOMS_NIVELL = ['Pòc', 'A viatges', 'Soent', 'Tostemp'] as const
