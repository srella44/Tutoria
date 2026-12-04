// Tipos del «Informe trimestrau» de Primaria (decisión 0035). Lógica pura: la usan la app, la página de
// aportaciones (/aportar) y las pruebas.
import type { SeccioInforme } from './seccions'

export type Grop = 'alumnat' | 'mestres' | 'familhes'
export const GROPS: Grop[] = ['alumnat', 'mestres', 'familhes']

export type Materia = 'aranes' | 'catalan' | 'castelhan' | 'frances' | 'angles' | 'musica' | 'plastica'
export type Seccio = 'transversal' | 'linguistic' | 'lengues' | 'entorn' | 'matematiques' | 'artistic' | 'fisica'

/** Lo que se asigna a un especialista (columnas MÈSTRES de un área o materia). */
export type PartId = 'transversal' | 'aranes' | 'catalan' | 'castelhan' | 'frances' | 'angles' | 'entorn' | 'matematiques' | 'musica' | 'plastica' | 'fisica'
export const PARTS: PartId[] = ['transversal', 'aranes', 'catalan', 'castelhan', 'frances', 'angles', 'entorn', 'matematiques', 'musica', 'plastica', 'fisica']

/** Nivel: 0 Pòc · 1 A viatges · 2 Soent · 3 Tostemp. */
export type Nivell = 0 | 1 | 2 | 3
export const NIVELLS: Nivell[] = [0, 1, 2, 3]

/** Escala (rúbrica sobre la plantilla, p. ej. T1) o cualitativo (secciones de texto, p. ej. T2). Configurable por trimestre. */
export type ModeInforme = 'escala' | 'qualitatiu'

/** [y0, y1] de la fila en coordenadas PDF; un tercer valor 1 = celda gris (no se aplica). */
export type FilaMapa = [number, number] | [number, number, 1]

export interface IndicadorMapa {
  id: string
  text: string
  files: Partial<Record<Grop, FilaMapa>>
}

export interface BlocMapa {
  id: string
  pagina: number
  seccio: Seccio
  nom: string
  /** Materias de la página en el orden de las columnas (vacío = una sola). */
  materies: Materia[]
  /** Límites x de las celdas de cada grupo: 4 niveles por materia. */
  grops: Partial<Record<Grop, number[]>>
  indicadors: IndicadorMapa[]
}

export interface CaixaMapa {
  id: string
  pagina: number
  tipus: 'satisfaccion' | 'milhora'
  grop: 'alumnat' | 'mestres'
  materia: Materia | null
  /** [x0, y0, x1, y1] */
  caixa: [number, number, number, number]
}

export interface MapaPlantilla {
  pagines: number
  amplada: number
  alcada: number
  portada: { foto: [number, number, number, number]; nom: [number, number, number]; midaNom: number }
  blocs: BlocMapa[]
  caixes: CaixaMapa[]
}

/** Valor guardado de un campo: v (nivel, texto o null = vacío), momento y quién (tutor o id del enlace). */
export interface ValorInforme {
  v: Nivell | string | null
  t: number
  de: string
}
export type ValorsAlumne = Record<string, ValorInforme>

export type TipusEnllac = 'especialista' | 'alumne' | 'familha'

/** Lo que puede ver y rellenar un enlace (va cifrado con la clave del fragmento). */
export interface Abast {
  v: 1
  tipus: TipusEnllac
  /** Título para la cabecera: «Música · 4au B». */
  titol: string
  curs: string
  trimestre: 1 | 2 | 3
  mode: ModeInforme
  grops: Grop[]
  parts: PartId[]
  alumnes: { id: string; nom: string }[]
  /** Modo cualitativo: secciones del trimestre (título, nivel, responsable…). */
  seccions?: SeccioInforme[]
  /** Clave pública ECDH (P-256) del tutor: las respuestas se cifran para ella. */
  publica: JsonWebKey
  expira: number
}

/** Lo que manda un aparato con un enlace: solo los campos tocados, con su momento. */
export interface Aportacio {
  v: 1
  alumnes: Record<string, Record<string, [Nivell | string | null, number]>>
}
