// Rúbricas de Scenaris rellenadas en Word fuera de la app (decisión 0034): lectura en el dispositivo, nombres de
// escenario normalizados, emparejamiento con el alumnado y paso al mismo resumen que los datos del enlace (0032).
// Los ficheros nunca salen del aparato: se leen con fflate y DOMParser en el navegador, como «Importar as fiches».
import { normalizar, resumTrimestre, semblant, grupCompatible, type ExportScenaris, type ResumTrimestre } from './scenaris'

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'

// ── Rejilla del documento ───────────────────────────────────────────────────

/** Celda en la rejilla de la tabla: columna inicial (con gridBefore), columnas que ocupa y texto. */
export interface CelaRejilla { col: number; span: number; text: string; continua: boolean }

const fills = (el: Element, nom: string) => [...el.children].filter((c) => c.namespaceURI === W && c.localName === nom)
const textDe = (el: Element) => (el.localName === 'p' ? [el] : [...el.getElementsByTagNameNS(W, 'p')])
  .map((p) => [...p.getElementsByTagNameNS(W, '*')].map((x) => (x.localName === 't' ? x.textContent ?? '' : x.localName === 'tab' ? ' ' : '')).join(''))
  .join('\n').replace(/[ \t ]+/g, ' ').trim()

/** Lee `word/document.xml`: párrafos fuera de tablas y cada tabla de primer nivel como filas de celdas por posición. */
export function llegirDocumentXml(xml: string): { paragrafs: string[]; taules: CelaRejilla[][][] } {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const body = doc.getElementsByTagNameNS(W, 'body')[0]
  if (!body) throw new Error('no-docx')
  const paragrafs = fills(body, 'p').map(textDe).filter(Boolean)
  const taules = fills(body, 'tbl').map((tbl) => fills(tbl, 'tr').map((tr) => {
    const trPr = fills(tr, 'trPr')[0]
    let col = Number(trPr && fills(trPr, 'gridBefore')[0]?.getAttributeNS(W, 'val')) || 0
    return fills(tr, 'tc').map((tc) => {
      const pr = fills(tc, 'tcPr')[0]
      const span = Number(pr && fills(pr, 'gridSpan')[0]?.getAttributeNS(W, 'val')) || 1
      const vm = pr && fills(pr, 'vMerge')[0]
      const continua = !!vm && (vm.getAttributeNS(W, 'val') || 'continue') !== 'restart'
      const c = { col, span, text: continua ? '' : textDe(tc), continua }
      col += span
      return c
    })
  }))
  return { paragrafs, taules }
}

/** Un .docx de una rúbrica dentro de la selección (suelto o dentro de un .zip), con su carpeta si la tiene. */
export interface FitxerRubrica { nom: string; carpeta: string; dades: Uint8Array }

const esDocx = (ruta: string) => {
  const base = ruta.split('/').pop() ?? ''
  return /\.docx$/i.test(base) && !base.startsWith('~$') && !base.startsWith('.') && !ruta.split('/').includes('__MACOSX')
}

/** Saca los .docx de la selección: sueltos o de un .zip (carpeta por alumno). Lo demás (fotos…) se ignora. */
export async function fitxersDeSeleccio(seleccio: File[]): Promise<FitxerRubrica[]> {
  const { unzipSync } = await import('fflate')
  const out: FitxerRubrica[] = []
  for (const f of seleccio) {
    const dades = new Uint8Array(await f.arrayBuffer())
    if (/\.zip$/i.test(f.name)) {
      const zip = unzipSync(dades, { filter: (e) => esDocx(e.name) })
      for (const [ruta, d] of Object.entries(zip).sort(([a], [b]) => a.localeCompare(b))) {
        const parts = ruta.split('/')
        out.push({ nom: parts[parts.length - 1], carpeta: parts.length > 1 ? parts[parts.length - 2].trim() : '', dades: d })
      }
    } else if (esDocx(f.name)) {
      out.push({ nom: f.name, carpeta: '', dades })
    }
  }
  return out
}

/** Abre un .docx (bytes) y devuelve su rejilla. */
export async function llegirDocx(dades: Uint8Array) {
  const { unzipSync, strFromU8 } = await import('fflate')
  const zip = unzipSync(dades, { filter: (f) => f.name === 'word/document.xml' })
  const xml = zip['word/document.xml']
  if (!xml) throw new Error('no-docx')
  return llegirDocumentXml(strFromU8(xml))
}

// ── Nombres de escenario ────────────────────────────────────────────────────

/** Los escenarios de la app (Scenaris). Un nombre que no se reconoce se guarda tal como está escrito. */
export const ESCENARIS = ['Gutenberg', 'Pablo Picasso', 'Júlia Otero', 'Juan Mari Arzak', 'William Shakespeare', 'Shigeru Miyamoto',
  'Antoni Gaudí', 'Coco Chanel', 'Elisabetta Dami', 'Marie Curie']

function distancia(a: string, b: string) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]
    d[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j]
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return d[b.length]
}

/**
 * Nombre de la app para un escenario escrito a mano («GUTTEMBERG», «PPICASSO», «julia Otero»…): nombre completo sin
 * acentos ni mayúsculas, o una de sus palabras de 4 letras o más con 1 error como mucho (2 desde 8 letras).
 * Si no hay uno claro, null (se guarda tal como está escrito).
 */
export function normalitzarEscenari(escrit: string, coneguts: string[] = ESCENARIS): string | null {
  const n = normalizar(escrit)
  if (!n) return null
  const exacte = coneguts.find((c) => normalizar(c) === n)
  if (exacte) return exacte
  let millor: { nom: string; d: number } | null = null
  let empat = false
  for (const c of coneguts) {
    const claus = [normalizar(c).replace(/ /g, ''), ...normalizar(c).split(' ').filter((p) => p.length >= 4)]
    for (const p of [n.replace(/ /g, ''), ...n.split(' ').filter((x) => x.length >= 4)]) {
      for (const k of claus) {
        const d = distancia(p, k)
        if (d > (k.length >= 8 ? 2 : 1)) continue
        if (!millor || d < millor.d) { millor = { nom: c, d }; empat = false }
        else if (d === millor.d && millor.nom !== c) empat = true
      }
    }
  }
  return millor && !empat ? millor.nom : null
}

// ── Lectura de la rúbrica ───────────────────────────────────────────────────

export type Indicador = ExportScenaris['indicadors'][number]

export interface TornLlegit {
  torn: number
  /** Como está escrito en el Word (puede estar vacío) y el nombre de la app (o el escrito si no se reconoce). */
  escrit: string
  nom: string
  conegut: boolean
  data: string
  /** indicador id → nivel 1–4 (solo los que tienen una sola «x»). */
  notes: Record<string, number>
  /** Marcas «x» en el turno (también las dobles). */
  marques: number
  /** Indicadores con más de una «x» en el turno: no se importan. */
  dobles: string[]
  /** Celdas con otro texto que no es «x» (no cuentan). */
  estranyes: number
}

export interface RubricaLlegida {
  nomEscrit: string
  cors: string
  /** Trimestre del título («1èr trimèstre»), si lo hay. */
  trimestre: 1 | 2 | 3 | null
  indicadors: Indicador[]
  torns: TornLlegit[]
}

const esMarca = (s: string) => /^[x×✗✘✓✔•]+$/i.test(s.replace(/\s+/g, ''))

/** Trimestre del título: «1èr trimèstre», «2au trimèstre», «3au trimestre»… */
export function trimestreDeTitol(paragrafs: string[]): 1 | 2 | 3 | null {
  for (const p of paragrafs) {
    const m = normalizar(p).match(/\b([123])\s*(?:er|r|au|on|nd|n|o|a|e|t)?\s*trim/)
    if (m) return Number(m[1]) as 1 | 2 | 3
  }
  return null
}

/** Texto tras «Nòm:» o «Cors:» en una celda. */
const despres = (s: string, clau: RegExp) => { const m = s.match(clau); return m ? s.slice((m.index ?? 0) + m[0].length).trim() : null }

/**
 * Lee la rúbrica de un alumno: fila «Nòm / Cors», fila de escenarios (columnas 1–4, 5–8 y 9–12 = turnos 1, 2 y 3),
 * fila de fechas, títulos de área, títulos de bloque con «4 3 2 1» y filas de indicador con una «x» en el nivel.
 * Todo por posición en la rejilla (celdas combinadas incluidas). Los indicadores toman el código por orden (1, 2…) y
 * el bloque por área y orden (A1, A2… B1…), como en Scenaris.
 */
export function llegirRubrica(paragrafs: string[], files: CelaRejilla[][], coneguts: string[] = ESCENARIS): RubricaLlegida {
  const etiqueta = (f: CelaRejilla[]) => f.filter((c) => c.col === 0).map((c) => c.text).join(' ').trim()
  const resta = (f: CelaRejilla[]) => f.filter((c) => c.col >= 1 && !c.continua)
  let nomEscrit = '', cors = ''
  const escrits: string[] = [], dates: string[] = []
  const nivells = new Map<number, number>() // columna → nivel, según la fila «4 3 2 1»
  const indicadors: Indicador[] = []
  const brut: { ind: string; col: number; text: string }[] = []
  let area = '', areaTitol = '', bloc = '', blocTitol = '', nArea = 0, nBloc = 0
  const grupDe = (col: number) => Math.floor((col - 1) / 4)
  for (const f of files) {
    const et = etiqueta(f)
    const ne = normalizar(et)
    if (!escrits.length && !indicadors.length && f.some((c) => /^(n[oòó]m|cors)\s*:/i.test(c.text))) {
      for (const c of f) {
        const n = despres(c.text, /n[oòó]m\s*:?/i)
        if (n !== null && /^n[oòó]m/i.test(c.text)) nomEscrit = n.replace(/\s+/g, ' ')
        const k = despres(c.text, /cors\s*:?/i)
        if (k !== null && /^cors/i.test(c.text)) cors = k
      }
      continue
    }
    if (!escrits.length && (/scenaris|escenaris/.test(ne) || (!indicadors.length && !bloc && resta(f).some((c) => c.span >= 3 && c.text) && !/^data|^date|^dia/.test(ne)))) {
      for (const c of resta(f)) if (c.text) escrits[grupDe(c.col)] = c.text.replace(/\s+/g, ' ')
      continue
    }
    if (/^(data|date|dia)\b/.test(ne)) {
      for (const c of resta(f)) if (c.text) dates[grupDe(c.col)] = c.text
      continue
    }
    const xifres = resta(f).filter((c) => /^[1-4]$/.test(c.text))
    if (et && xifres.length >= 4) {
      nArea ||= 1
      nBloc++
      bloc = `${area || 'A'}${nBloc}`
      blocTitol = et.replace(/\s+/g, ' ')
      for (const c of xifres) nivells.set(c.col, Number(c.text))
      continue
    }
    if (!et) continue
    const ambText = resta(f).filter((c) => c.text)
    const majuscules = et === et.toLocaleUpperCase() && /\p{L}/u.test(et)
    if (!ambText.length && (majuscules || !resta(f).length)) {
      // Título de área («APRÉNER A APRÉNER»): letra por orden, y los bloques vuelven a contar.
      nArea++
      area = String.fromCharCode(64 + nArea)
      areaTitol = et.replace(/\s+/g, ' ')
      nBloc = 0
      continue
    }
    if (!bloc) continue
    const id = `word:${indicadors.length + 1}`
    indicadors.push({ id, codi: String(indicadors.length + 1), texte: et.replace(/\s+/g, ' '), bloc, blocTitol, area: area || 'A', areaTitol })
    for (const c of ambText) brut.push({ ind: id, col: c.col, text: c.text })
  }
  const nGrups = Math.max(escrits.length, dates.length, ...brut.map((b) => grupDe(b.col) + 1), 0)
  const torns: TornLlegit[] = []
  for (let g = 0; g < nGrups; g++) {
    const escrit = (escrits[g] ?? '').trim()
    const norm = escrit ? normalitzarEscenari(escrit, coneguts) : null
    const meus = brut.filter((b) => grupDe(b.col) === g)
    const perInd = new Map<string, number[]>()
    let estranyes = 0
    for (const b of meus) {
      if (!esMarca(b.text)) { estranyes++; continue }
      const nivell = nivells.get(b.col) ?? 4 - ((b.col - 1) % 4)
      perInd.set(b.ind, [...(perInd.get(b.ind) ?? []), nivell])
    }
    const notes: Record<string, number> = {}
    const dobles: string[] = []
    let marques = 0
    for (const [ind, v] of perInd) {
      marques += v.length
      if (v.length === 1) notes[ind] = v[0]
      else dobles.push(indicadors.find((i) => i.id === ind)?.texte ?? ind)
    }
    torns.push({ torn: g + 1, escrit, nom: norm ?? escrit, conegut: !!norm, data: (dates[g] ?? '').trim(), notes, marques, dobles, estranyes })
  }
  return { nomEscrit, cors, trimestre: trimestreDeTitol(paragrafs), indicadors, torns }
}

/** Nombre con el que se busca al alumno: el de «Nòm:», si no la carpeta, si no el nombre del fichero (sin genéricos). */
export function nomPerCercar(r: Pick<RubricaLlegida, 'nomEscrit'>, f: Pick<FitxerRubrica, 'nom' | 'carpeta'>) {
  if (r.nomEscrit.trim()) return r.nomEscrit.trim()
  if (f.carpeta.trim()) return f.carpeta.trim()
  const base = f.nom.replace(/\.docx$/i, '')
  const generic = /\b(avaloracion|avaluacio|evaluacion|rubrica|rubriques|scenaris|escenaris|trimestre|copia|de|del|t\d)\b/gi
  return normalizar(base).replace(generic, ' ').replace(/\s+/g, ' ').trim()
}

// ── Emparejar con el alumnado ───────────────────────────────────────────────

interface AlumnoT { id: string; nombre: string; apellidos: string; grupo: string }

/** «4au B», «4 au B», «4AU 26/27» → clase para `grupCompatible` (sin letra de grupo: compatible con todos). */
function classeDeCors(cors: string): ExportScenaris['classes'][number] | undefined {
  const m = cors.match(/(\d)\s*(?:[a-zà-ÿ]{1,3}\.?)?\s+([A-Z])\b/i)
  if (!m || /^\d/.test(m[2])) return undefined
  return { id: 'cors', nom: cors, nivell: m[1], grup: m[2].toUpperCase() }
}

export interface EmparellamentFitxers {
  /** clau → alumnoId cuando es automático (un solo candidato, que no es también el único de otro fichero). */
  automatics: Record<string, string>
  /** clau → candidatos (sugerencias ★) cuando no es automático. */
  suggeriments: Record<string, string[]>
}

/**
 * La misma regla que el enlace con Scenaris (`emparellar`): nombre completo normalizado y grupo compatible; si no hay
 * ninguno, el nombre escrito como inicio del nombre del alumno («JUAN MANUEL» ~ «Juan Manuel Fictici»; iniciales
 * valen). Automático SOLO si hay un único candidato y no es también el único de otro fichero; si no, se elige a mano.
 */
export function emparellarFitxers(entrades: { clau: string; nom: string; cors: string }[], alumnos: AlumnoT[]): EmparellamentFitxers {
  const nomT = (a: AlumnoT) => normalizar(`${a.nombre} ${a.apellidos}`)
  const candidats = new Map<string, string[]>()
  for (const e of entrades) {
    const n = normalizar(e.nom)
    if (!n) { candidats.set(e.clau, []); continue }
    const c = classeDeCors(e.cors)
    const dinsGrup = alumnos.filter((a) => grupCompatible(a.grupo, c))
    const exactes = dinsGrup.filter((a) => nomT(a) === n)
    candidats.set(e.clau, (exactes.length ? exactes : dinsGrup.filter((a) => semblant(n, nomT(a)) && n.split(' ').length <= nomT(a).split(' ').length)).map((a) => a.id))
  }
  const vegades = new Map<string, number>()
  for (const c of candidats.values()) if (c.length === 1) vegades.set(c[0], (vegades.get(c[0]) ?? 0) + 1)
  const automatics: Record<string, string> = {}
  const suggeriments: Record<string, string[]> = {}
  for (const [clau, c] of candidats) {
    if (c.length === 1 && vegades.get(c[0]) === 1) automatics[clau] = c[0]
    else suggeriments[clau] = c
  }
  return { automatics, suggeriments }
}

// ── Lo que se guarda (cifrado y sincronizado, colección `rubriquesScenaris`) ─

export interface RubricaImportada {
  /**
   * `${cursoId}:${alumnoId}:${trimestre}` (decisión 0037): un trimestre importado por alumno y curso escolar; el T1 del
   * curso que viene no sustituye el de este. Reimportar en el mismo curso lo sustituye (si el tutor lo elige).
   * Las filas antiguas (`${alumnoId}:${trimestre}`, sin curso) se migran con `migrarRubriques`.
   */
  id: string
  /** Curso escolar (falta solo en las filas antiguas, antes de migrar). */
  cursoId?: string
  alumnoId: string
  trimestre: 1 | 2 | 3
  /** «word» = importado de un Word; «manual» = escenarios añadidos a mano (sin rúbrica). */
  origen: 'word' | 'manual'
  fitxer: string
  importat: string
  indicadors: Indicador[]
  escenaris: { torn: number; nom: string; data?: string; notes: Record<string, number> }[]
}

export const idRubrica = (cursoId: string, alumnoId: string, trimestre: number) => `${cursoId}:${alumnoId}:${trimestre}`

/** Las rúbricas de un curso escolar (las de otros cursos son historial). */
export const rubriquesDelCurs = <T extends Pick<RubricaImportada, 'cursoId'>>(rubriques: T[], cursoId: string) => rubriques.filter((r) => r.cursoId === cursoId)

/**
 * Migración (decisión 0037): a las filas sin curso se les pone el curso del alumno (o el activo) y el id nuevo. Es
 * determinista, así dos aparatos que migran la misma fila llegan al mismo id. Si ya hay una fila con el id nuevo, gana
 * la más reciente. Devuelve null si no hay nada que migrar.
 */
export function migrarRubriques(rubriques: RubricaImportada[], cursoDe: (r: RubricaImportada) => string): RubricaImportada[] | null {
  if (rubriques.every((r) => r.cursoId)) return null
  const out = new Map<string, RubricaImportada>()
  for (const r of rubriques) {
    const cursoId = r.cursoId ?? cursoDe(r)
    const nova = r.cursoId ? r : { ...r, cursoId, id: idRubrica(cursoId, r.alumnoId, r.trimestre) }
    const ja = out.get(nova.id)
    if (!ja || ja.importat < nova.importat) out.set(nova.id, nova)
  }
  return [...out.values()]
}

/**
 * Curso de una fila antigua: el curso escolar en el que se importó (septiembre–agosto, por `anyo` «2026-27»); si no
 * hay ninguno, el del alumno; si no, el activo.
 */
export function cursoDeRubrica(r: Pick<RubricaImportada, 'importat' | 'alumnoId'>, cursos: { id: string; anyo: string }[], alumnos: { id: string; cursoId: string }[], actiu: string): string {
  const d = new Date(r.importat)
  const inici = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1
  return cursos.find((c) => Number(c.anyo.slice(0, 4)) === inici)?.id ?? alumnos.find((a) => a.id === r.alumnoId)?.cursoId ?? actiu
}

/** Nombre por defecto de un trimestre sin enlace con Scenaris. */
export const NOMS_TRIMESTRE: Record<'oc' | 'es', Record<1 | 2 | 3, string>> = {
  oc: { 1: '1èr trimèstre', 2: '2au trimèstre', 3: '3au trimèstre' },
  es: { 1: '1.er trimestre', 2: '2.º trimestre', 3: '3.er trimestre' },
}

/** Estado de un escenario hecho sin rúbrica (la ficha lo muestra como «sense rubrica»). */
export const ESTAT_SENSE_RUBRICA = 'sense-rubrica'

/** Resumen de un trimestre importado con la misma forma que el del enlace (`resumTrimestre`), marcado «importat». */
export function resumImportat(r: RubricaImportada, trimestre: ExportScenaris['trimestres'][number]): ResumTrimestre & { importat: true } {
  const exp: ExportScenaris = {
    versio: 1, generat: r.importat, curs: { id: 'word', nom: '' }, trimestres: [trimestre], classes: [], alumnes: [],
    escenaris: r.escenaris.map((e) => ({ id: `w${e.torn}`, nom: e.nom })),
    indicadors: r.indicadors,
    participacions: r.escenaris.map((e) => ({ alumneId: 'jo', trimestreId: trimestre.id, torn: e.torn, escenariId: `w${e.torn}`, estat: senseRubrica(e) ? ESTAT_SENSE_RUBRICA : 'importat', notes: e.notes })),
    informes: [],
  }
  return { ...resumTrimestre(exp, 'jo', trimestre.id)!, importat: true }
}

export type ResumAmbOrigen = ResumTrimestre & { importat?: boolean }

const teRubrica = (r: ResumTrimestre) => r.escenaris.length > 0

/**
 * Junta los trimestres del enlace y los importados de Word de un alumno. Regla: si el enlace tiene escenarios en ese
 * trimestre, gana el enlace (lo importado se queda guardado, no se pierde); si no, se muestra lo importado, con el
 * nombre e id del trimestre del enlace cuando existe (y su informe, si lo hay). Orden por número de trimestre.
 */
export function combinarTrimestres(enllac: ResumTrimestre[], importats: RubricaImportada[], nomTrimestre: (n: 1 | 2 | 3) => string, trimestresEnllac: ExportScenaris['trimestres'] = []): ResumAmbOrigen[] {
  const out: ResumAmbOrigen[] = [...enllac]
  for (const imp of importats) {
    const i = out.findIndex((r) => r.trimestre.numero === imp.trimestre)
    const delEnllac = i >= 0 ? out[i] : undefined
    if (delEnllac && teRubrica(delEnllac)) continue
    const tr = delEnllac?.trimestre ?? trimestresEnllac.find((t) => t.numero === imp.trimestre)
      ?? { id: `word-${imp.trimestre}`, numero: imp.trimestre, nom: nomTrimestre(imp.trimestre), mode: 'rubrica' as const, barrat: true }
    const r = { ...resumImportat(imp, tr), ...(delEnllac?.informe && { informe: delEnllac.informe }) }
    if (i >= 0) out[i] = r
    else out.push(r)
  }
  return out.sort((a, b) => a.trimestre.numero - b.trimestre.numero)
}

/** Lista de trimestres para elegir (los del enlace y los importados que no están en él). */
export function trimestresAmbImportats(trimestresEnllac: ExportScenaris['trimestres'], importats: Pick<RubricaImportada, 'trimestre'>[], nomTrimestre: (n: 1 | 2 | 3) => string) {
  const out = [...trimestresEnllac]
  for (const n of [...new Set(importats.map((r) => r.trimestre))].sort()) {
    if (!out.some((t) => t.numero === n)) out.push({ id: `word-${n}`, numero: n, nom: nomTrimestre(n), mode: 'rubrica', barrat: true })
  }
  return out.sort((a, b) => a.numero - b.numero)
}

// ── Revisión antes de guardar ───────────────────────────────────────────────

export interface DecisioTorn { nom?: string; ometre?: boolean }

/**
 * Escenarios que se guardan de una rúbrica leída, según lo que decidió el tutor:
 * - con nombre y marcas → con su rúbrica; con nombre y SIN marcas → se guarda igual, «sense rubrica» (hecho, sin notas);
 * - marcas sin nombre → se OMITEN por defecto (suelen ser de un alumno ausente); solo entran si el tutor escribe el nombre;
 * - un turno se puede omitir a mano. Los indicadores con dos «x» no entran.
 */
export function escenarisAGuardar(r: Pick<RubricaLlegida, 'torns'>, decisions: Record<number, DecisioTorn> = {}, coneguts: string[] = ESCENARIS): RubricaImportada['escenaris'] {
  const out: RubricaImportada['escenaris'] = []
  for (const t of r.torns) {
    const d = decisions[t.torn] ?? {}
    if (d.ometre) continue
    const escrit = (t.escrit || d.nom || '').trim()
    if (!escrit) continue
    const nom = t.escrit ? t.nom : normalitzarEscenari(escrit, coneguts) ?? escrit
    out.push({ torn: t.torn, nom, ...(t.data && { data: t.data }), notes: t.notes })
  }
  return out
}

/** Escenario «sense rubrica»: hecho, pero sin ninguna nota (no cuenta en punts fòrts / a trabalhar). */
export const senseRubrica = (e: { notes: Record<string, number> }) => !Object.keys(e.notes).length

/**
 * Cambia a mano los escenarios de un trimestre (sin rúbrica): `noms[torn]` = nombre (vacío = quitar el turno, solo si
 * no tiene notas; un turno con notas conserva sus notas y solo cambia el nombre). Crea el trimestre si no existía.
 */
export function editarEscenaris(prev: RubricaImportada | undefined, cursoId: string, alumnoId: string, trimestre: 1 | 2 | 3, noms: Record<number, string>, ara: string, coneguts: string[] = ESCENARIS): RubricaImportada | null {
  const base: RubricaImportada = prev ?? { id: idRubrica(cursoId, alumnoId, trimestre), cursoId, alumnoId, trimestre, origen: 'manual', fitxer: '', importat: ara, indicadors: [], escenaris: [] }
  const torns = new Set([...base.escenaris.map((e) => e.torn), ...Object.keys(noms).map(Number)])
  const escenaris: RubricaImportada['escenaris'] = []
  for (const torn of [...torns].sort((a, b) => a - b)) {
    const actual = base.escenaris.find((e) => e.torn === torn)
    const escrit = (torn in noms ? noms[torn] : actual?.nom ?? '').trim()
    if (!escrit) { if (actual && !senseRubrica(actual)) escenaris.push(actual); continue }
    const nom = normalitzarEscenari(escrit, coneguts) ?? escrit
    escenaris.push(actual ? { ...actual, nom } : { torn, nom, notes: {} })
  }
  if (!escenaris.length && !prev) return null
  return { ...base, escenaris }
}

/** Avisos de una rúbrica para la pantalla de revisión. */
export function avisosRubrica(r: Pick<RubricaLlegida, 'torns'>) {
  return {
    senseMarques: r.torns.filter((t) => t.escrit && !t.marques).map((t) => t.torn),
    senseNom: r.torns.filter((t) => !t.escrit && t.marques).map((t) => t.torn),
    dobles: r.torns.filter((t) => t.dobles.length).map((t) => ({ torn: t.torn, indicadors: t.dobles })),
    desconeguts: r.torns.filter((t) => t.escrit && !t.conegut).map((t) => t.torn),
  }
}
