// Notas finales del T3 (decisión 0038): áreas del «Informe de qualificacions de l'avaluació final» de Esfer@ y notas.
// Lógica pura. Los nombres en catalán son los oficiales (exportación); los aranesos, los de la interfaz.

export type Nota = 'NA' | 'AS' | 'AN' | 'AE'
export const NOTES: Nota[] = ['NA', 'AS', 'AN', 'AE']
/** Texto oficial de cada nota (Esfer@, en catalán). */
export const NOM_NOTA: Record<Nota, string> = {
  NA: 'No assoliment', AS: 'Assoliment satisfactori', AN: 'Assoliment notable', AE: 'Assoliment excel·lent',
}

export interface AreaNota {
  id: string
  /** Nombre oficial (catalán, Esfer@): se usa al exportar. */
  ca: string
  /** Nombre en la interfaz (aranés). */
  oc: string
  /** Puede quedar vacía para un alumno (p. ej. Religió / Valors). */
  opcional?: boolean
}

export const AREES_DEFECTE: AreaNota[] = [
  { id: 'aranes', ca: 'Llengua aranesa', oc: 'Lengua aranesa' },
  { id: 'catalan', ca: 'Llengua catalana i literatura', oc: 'Lengua catalana e literatura' },
  { id: 'castelhan', ca: 'Llengua castellana i literatura', oc: 'Lengua castelhana e literatura' },
  { id: 'frances', ca: 'Primera llengua estrangera: francès', oc: 'Prumèra lengua estrangèra: francés' },
  { id: 'angles', ca: 'Segona llengua estrangera: anglès', oc: 'Dusau lengua estrangèra: anglés' },
  { id: 'matematiques', ca: 'Matemàtiques', oc: 'Matematiques' },
  { id: 'natural', ca: 'Coneixement del medi natural', oc: 'Coneishença deth miei naturau' },
  { id: 'social', ca: 'Coneixement del medi social i cultural', oc: 'Coneishença deth miei sociau e culturau' },
  { id: 'artistica', ca: 'Educació artística (visual i plàstica, música i dansa)', oc: 'Educacion artistica (visuau e plastica, musica e dança)' },
  { id: 'fisica', ca: 'Educació física', oc: 'Educacion fisica' },
  { id: 'religio', ca: 'Religió catòlica / Educació en valors', oc: 'Religion catolica / Educacion en valors', opcional: true },
  { id: 'digital', ca: 'Competència digital', oc: 'Competéncia digitau' },
]

/** Nombre corto para la cabecera de la tabla (las áreas añadidas usan su nombre). */
const CURT: Record<string, string> = {
  aranes: 'Aranés', catalan: 'Catalan', castelhan: 'Castelhan', frances: 'Francés', angles: 'Anglés', matematiques: 'Matematiques',
  natural: 'Miei naturau', social: 'Miei sociau', artistica: 'Artistica', fisica: 'Ed. fisica', religio: 'Religion / Valors', digital: 'Digitau',
}
export const nomCurt = (a: AreaNota) => (CURT[a.id] && AREES_DEFECTE.some((d) => d.id === a.id && d.oc === a.oc) ? CURT[a.id] : a.oc || a.ca)

export const novaArea = (): AreaNota => ({ id: `a-${crypto.randomUUID().slice(0, 8)}`, ca: '', oc: '' })

/** Notas de un alumno: área → nota (con momento y origen del toque del tutor). */
export interface ValorNota { v: Nota; t: number; /** «tutor»: elegida; «prepausa» / «ia»: propuesta aceptada con un toque. */ de: 'tutor' | 'prepausa' | 'ia' }
export type NotesAlumne = Record<string, ValorNota>

/** Completitud de una fila: áreas con nota (las opcionales vacías cuentan como hechas). */
export function completFila(arees: AreaNota[], notes: NotesAlumne | undefined): { fetes: number; total: number } {
  const total = arees.length
  const fetes = arees.filter((a) => notes?.[a.id] || a.opcional).length
  return { fetes, total }
}

/** Completitud de una columna: alumnos con nota en esa área. */
export const completColumna = (area: AreaNota, files: (NotesAlumne | undefined)[]) => files.filter((n) => n?.[area.id]).length

export const indexNota = (n: Nota) => NOTES.indexOf(n)
