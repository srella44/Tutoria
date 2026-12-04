// Enlace con Scenaris (decisión 0032): lectura de la tutoría del tutor en Scenaris, emparejamiento del alumnado
// en el dispositivo y resumen compacto de la rúbrica para la ficha y para el informe trimestral.
// Lo que llega de Scenaris se guarda cifrado como el resto (src/data/db.ts) y nunca va a la IA sin anonimizar.

/** Exportación de Scenaris (`GET /api/enllac/tutoria`, versión 1). */
export interface ExportScenaris {
  versio: 1
  generat: string
  curs: { id: string; nom: string }
  trimestres: { id: string; numero: 1 | 2 | 3; nom: string; mode: 'rubrica' | 'escrita'; barrat: boolean }[]
  classes: { id: string; nom: string; nivell: string; grup: string }[]
  alumnes: { id: string; nom: string; cognoms: string; nomComplet: string; classeId: string }[]
  escenaris: { id: string; nom: string }[]
  indicadors: { id: string; codi: string; texte: string; bloc: string; blocTitol: string; area: string; areaTitol: string }[]
  participacions: { alumneId: string; trimestreId: string; torn: number; escenariId: string; estat: string | null; notes: Record<string, number | 'NO'> }[]
  informes: { alumneId: string; trimestreId: string; estat: string; texteCompartit: string; texteFamilies: string | null }[]
}

/** Dirección de Scenaris. En desarrollo se puede apuntar a un `wrangler pages dev` local (VITE_SCENARIS_URL). */
export const URL_SCENARIS = (import.meta.env.VITE_SCENARIS_URL as string | undefined) || 'https://scenaris-escolagarona.pages.dev'
export const FORMATO_CLAU = /^scn_[A-Za-z0-9_-]{43}$/

export class ErrorScenaris extends Error {
  /** 'clau' (no vale o revocada), 'limit' (demasiados intentos), 'xarxa', 'format' (respuesta inesperada), 'servidor'. */
  codi: 'clau' | 'limit' | 'xarxa' | 'format' | 'servidor'
  constructor(codi: ErrorScenaris['codi']) { super(codi); this.codi = codi }
}

/** Valida lo mínimo de la exportación (versión y listas). */
export function esExportacio(x: unknown): x is ExportScenaris {
  const d = x as Partial<ExportScenaris> | null
  return !!d && d.versio === 1 && !!d.curs && ['trimestres', 'classes', 'alumnes', 'escenaris', 'indicadors', 'participacions', 'informes']
    .every((k) => Array.isArray((d as Record<string, unknown>)[k]))
}

/** Lee la tutoría en Scenaris directamente desde el navegador (CORS de Scenaris solo para Tutoria). Sin cookies. */
export async function descargarScenaris(clau: string, base = URL_SCENARIS, f: typeof fetch = fetch): Promise<ExportScenaris> {
  let r: Response
  try {
    r = await f(`${base}/api/enllac/tutoria`, { headers: { Authorization: `Bearer ${clau.trim()}`, Accept: 'application/json' }, credentials: 'omit', cache: 'no-store' })
  } catch {
    throw new ErrorScenaris('xarxa')
  }
  if (r.status === 401 || r.status === 403) throw new ErrorScenaris('clau')
  if (r.status === 429) throw new ErrorScenaris('limit')
  if (!r.ok) throw new ErrorScenaris('servidor')
  const d = await r.json().catch(() => null)
  if (!esExportacio(d)) throw new ErrorScenaris('format')
  return d
}

// ── Emparejamiento ──────────────────────────────────────────────────────────

/** Sin acentos, minúsculas y solo letras y cifras separadas por un espacio. */
export const normalizar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

interface AlumnoT { id: string; nombre: string; apellidos: string; grupo: string }
/** Tutoria alumnoId, o null = «non ei en Tutoria» (decidido por el tutor). */
export type Assignacio = { id: string; alumnoId: string | null }

/** ¿El grupo de Tutoria («4t A», «A», «4au A») es compatible con la clase de Scenaris? Vacío = sí. */
export function grupCompatible(grupo: string, c: ExportScenaris['classes'][number] | undefined) {
  const g = normalizar(grupo)
  if (!g || !c) return true
  return g === normalizar(c.nom) || g.split(' ').includes(normalizar(c.grup))
}

/** Mismo nombre de pila y el resto como iniciales o palabras («Arnau P.» ~ «Arnau Prova Fictícia»): solo sugerencia. */
export function semblant(a: string, b: string) {
  const x = normalizar(a).split(' '), y = normalizar(b).split(' ')
  if (!x[0] || x[0] !== y[0]) return false
  const [curt, llarg] = x.length <= y.length ? [x, y] : [y, x]
  return curt.slice(1).every((p, i) => !!llarg[i + 1] && (llarg[i + 1] === p || (p.length === 1 && llarg[i + 1].startsWith(p))))
}

export interface Emparellament {
  /** scenarisId → alumnoId (o null) para todo el alumnado ya resuelto (recordado o automático). */
  resolts: Record<string, string | null>
  /** Automáticos nuevos (para guardarlos como asignaciones). */
  automatics: Assignacio[]
  /** Sin resolver: con las sugerencias (ids de Tutoria) si las hay; más de una = ambiguo. */
  pendents: { scenarisId: string; suggeriments: string[] }[]
}

/**
 * Empareja el alumnado de Scenaris con el de Tutoria: primero lo que el tutor ya asignó (se recuerda); después, nombre
 * completo normalizado (sin acentos ni mayúsculas) y grupo compatible, cuando hay UN solo candidato libre. El resto
 * queda pendiente para la pantalla de asignar, con sugerencias (mismo nombre de pila y apellidos o iniciales).
 */
export function emparellar(exp: Pick<ExportScenaris, 'alumnes' | 'classes'>, alumnos: AlumnoT[], recordades: Assignacio[]): Emparellament {
  const resolts: Record<string, string | null> = {}
  const usats = new Set<string>()
  const ids = new Set(alumnos.map((a) => a.id))
  for (const r of recordades) {
    if (!exp.alumnes.some((x) => x.id === r.id)) continue
    if (r.alumnoId !== null && !ids.has(r.alumnoId)) continue // alumno borrado en Tutoria: se vuelve a decidir
    resolts[r.id] = r.alumnoId
    if (r.alumnoId) usats.add(r.alumnoId)
  }
  const lliures = () => alumnos.filter((a) => !usats.has(a.id))
  const nomT = (a: AlumnoT) => normalizar(`${a.nombre} ${a.apellidos}`)
  const exactes = new Map<string, string[]>()
  for (const s of exp.alumnes) {
    if (s.id in resolts) continue
    const c = exp.classes.find((x) => x.id === s.classeId)
    exactes.set(s.id, lliures().filter((a) => nomT(a) === normalizar(s.nomComplet) && grupCompatible(a.grupo, c)).map((a) => a.id))
  }
  // Un candidato que es el único de dos alumnos de Scenaris tampoco es automático (ambiguo).
  const vegades = new Map<string, number>()
  for (const c of exactes.values()) if (c.length === 1) vegades.set(c[0], (vegades.get(c[0]) ?? 0) + 1)
  const automatics: Assignacio[] = []
  for (const [sid, c] of exactes) {
    if (c.length === 1 && vegades.get(c[0]) === 1) { resolts[sid] = c[0]; usats.add(c[0]); automatics.push({ id: sid, alumnoId: c[0] }) }
  }
  const pendents = exp.alumnes.filter((s) => !(s.id in resolts)).map((s) => {
    const c = exp.classes.find((x) => x.id === s.classeId)
    const ex = exactes.get(s.id) ?? []
    const sug = ex.length ? ex : lliures().filter((a) => grupCompatible(a.grupo, c) && semblant(s.nomComplet, `${a.nombre} ${a.apellidos}`)).map((a) => a.id)
    return { scenarisId: s.id, suggeriments: sug }
  })
  return { resolts, automatics, pendents }
}

/** Alumno de Scenaris de un alumno de Tutoria (según las asignaciones resueltas). */
export const scenarisDe = (resolts: Record<string, string | null>, alumnoId: string) =>
  Object.entries(resolts).find(([, a]) => a === alumnoId)?.[0]

// ── Resumen por trimestre ───────────────────────────────────────────────────

export interface ResumBloc { bloc: string; titol: string; forts: string[]; treballar: string[]; altres: number }
export interface ResumTrimestre {
  trimestre: ExportScenaris['trimestres'][number]
  escenaris: { torn: number; nom: string; estat: string | null }[]
  blocs: ResumBloc[]
  informe?: ExportScenaris['informes'][number]
  /** Indicadores con nota (1–4) del trimestre. */
  avaluats: number
}

/**
 * Resumen de un alumno en un trimestre: escenarios por turno, y la rúbrica por bloque: «punts fòrts» = indicadores con
 * media 3–4, «a trabalhar» = media 1–2 (la media de los escenarios del trimestre); lo demás solo cuenta. «NO» no cuenta.
 */
export function resumTrimestre(exp: ExportScenaris, scenarisId: string, trimestreId: string): ResumTrimestre | null {
  const trimestre = exp.trimestres.find((t) => t.id === trimestreId)
  if (!trimestre) return null
  const parts = exp.participacions.filter((p) => p.alumneId === scenarisId && p.trimestreId === trimestreId).sort((a, b) => a.torn - b.torn)
  const nivells = new Map<string, number[]>()
  for (const p of parts) for (const [ind, v] of Object.entries(p.notes)) if (typeof v === 'number' && v >= 1 && v <= 4) nivells.set(ind, [...(nivells.get(ind) ?? []), v])
  const blocs: ResumBloc[] = []
  for (const ind of exp.indicadors) {
    const v = nivells.get(ind.id)
    if (!v) continue
    let b = blocs.find((x) => x.bloc === ind.bloc)
    if (!b) { b = { bloc: ind.bloc, titol: ind.blocTitol, forts: [], treballar: [], altres: 0 }; blocs.push(b) }
    const mitjana = v.reduce((s, x) => s + x, 0) / v.length
    if (mitjana >= 3) b.forts.push(ind.texte)
    else if (mitjana <= 2) b.treballar.push(ind.texte)
    else b.altres++
  }
  return {
    trimestre,
    escenaris: parts.map((p) => ({ torn: p.torn, nom: exp.escenaris.find((e) => e.id === p.escenariId)?.nom ?? '—', estat: p.estat })),
    blocs,
    informe: exp.informes.find((i) => i.alumneId === scenarisId && i.trimestreId === trimestreId),
    avaluats: nivells.size,
  }
}

const curt = (s: string, n: number) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
/** Indicador sin el punto final (se juntan con «; » y se cierra con «.»). */
const indicador = (s: string, n: number) => curt(s.replace(/[\s.;:]+$/u, ''), n)

/** Último trimestre con algo evaluado o con informe (el que se propone por defecto en los informes de la clase). */
export function darrerTrimestreAmbDades(exp: ExportScenaris) {
  const amb = (id: string) => exp.participacions.some((p) => p.trimestreId === id && Object.values(p.notes).some((v) => typeof v === 'number'))
    || exp.informes.some((i) => i.trimestreId === id)
  return [...exp.trimestres].sort((a, b) => b.numero - a.numero).find((t) => amb(t.id)) ?? exp.trimestres[exp.trimestres.length - 1]
}

/** Evidencias de Scenaris que se pueden elegir en el borrador (como las observaciones). */
export interface EvidenciaScenaris { id: 'escenaris' | 'rubrica' | 'comentari'; text: string }

/**
 * Las evidencias en texto compacto para el borrador y la IA. Sin nombres (los de los escenarios no son personas) y sin
 * números de nivel: «punts fòrts» y «a trabalhar» por bloque. El comentario: el de las familias si está, si no el compartido.
 */
export function evidenciesScenaris(r: ResumTrimestre, op: { maxIndicador?: number; maxComentari?: number } = {}): EvidenciaScenaris[] {
  const out: EvidenciaScenaris[] = []
  const mi = op.maxIndicador ?? 90
  if (r.escenaris.length) out.push({ id: 'escenaris', text: `Scenaris (${r.trimestre.nom}): ${r.escenaris.map((e) => `${e.nom} (torn ${e.torn})`).join(', ')}.` })
  const linies = r.blocs.filter((b) => b.forts.length || b.treballar.length).map((b) => [
    `- ${b.titol}:`,
    b.forts.length ? ` punts fòrts: ${b.forts.map((x) => indicador(x, mi)).join('; ')}.` : '',
    b.treballar.length ? ` a trabalhar: ${b.treballar.map((x) => indicador(x, mi)).join('; ')}.` : '',
  ].join(''))
  if (linies.length) out.push({ id: 'rubrica', text: `Rubrica de Scenaris, per blòc:\n${linies.join('\n')}` })
  const c = (r.informe?.texteFamilies || r.informe?.texteCompartit || '').trim()
  if (c) out.push({ id: 'comentari', text: `Comentari des mèstres de Scenaris: «${curt(c, op.maxComentari ?? 700)}»` })
  return out
}
