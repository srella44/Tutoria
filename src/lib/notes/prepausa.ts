// Propuesta orientativa de nota por área (decisión 0038), calculada en el aparato con las evidencias de este curso:
// niveles del T1 (escala), rúbricas de Scenaris (enlace e importadas) y el tono de los textos del T2. Determinista.
// Nunca se aplica sola: el tutor la acepta con un toque (o en bloque, con confirmación).
import { plegar } from '../estil/text'
import { perfilDeText } from '../estil/perfil'
import type { PartId } from '../informe/tipus'
import type { AreaNota, Nota, NotesAlumne } from './arees'
import { indexNota } from './arees'

/** Nivel 0–3 (Pòc · A viatges · Soent · Tostemp). */
export interface EvidNotes {
  /** Niveles del maestro en el informe de escala del T1, por parte (área de la plantilla). */
  marques: { part: PartId; v: number }[]
  /** Rúbrica de Scenaris por bloque: indicadores con media alta, baja o en medio. */
  blocs: { titol: string; forts: number; treballar: number; altres: number }[]
  /** Textos del informe cualitativo (T2) por clave de sección de estilo. */
  textos: { seccio: string; text: string }[]
}

export interface Prepausa { nota: Nota; /** 0–3 */ punts: number; /** Por qué, corto (aranés). */ per: string }

/** Partes de la plantilla del T1 → áreas de Esfer@. */
export const AREES_DE_PART: Record<PartId, string[]> = {
  aranes: ['aranes'], catalan: ['catalan'], castelhan: ['castelhan'], frances: ['frances'], angles: ['angles'],
  entorn: ['natural', 'social'], matematiques: ['matematiques'], musica: ['artistica'], plastica: ['artistica'], fisica: ['fisica'],
  transversal: [],
}

/** Secciones del informe cualitativo → áreas (con menos peso: es tono, no nivel). */
export const AREES_DE_SECCIO: Record<string, string[]> = {
  'comunicacion-orau': ['aranes', 'catalan', 'castelhan'], 'comprenenca-lectora': ['aranes', 'catalan', 'castelhan'],
  'expression-escrita': ['aranes', 'catalan', 'castelhan'], ortografia: ['aranes', 'catalan', 'castelhan'],
  'lengues-estrangeres': ['angles', 'frances'], exploramat: ['matematiques'], investigam: ['natural', 'social'],
  projecte: ['social', 'natural'], musica: ['artistica'], plastica: ['artistica'], 'educacion-fisica': ['fisica'],
}

/** Palabras de los títulos de bloque de Scenaris → áreas (sin acentos). Para validar con el tutor. */
export const PARAULES_AREA: Record<string, RegExp> = {
  aranes: /\baran/, catalan: /\bcatal/, castelhan: /\bcastel/, frances: /\bfranc/, angles: /\bangl|\bengl/,
  matematiques: /matemat|\bnumer|calcul|geometr|mesura/, natural: /natur|cienci|scienc|experiment/,
  social: /social|cultur|istori|histor|geograf/, artistica: /artist|music|plastic|dansa|danc/, fisica: /fisic|\bcos\b|motr/,
  digital: /digital|tecnolog|ordinador|robot/,
}

const NOM_NIVELL = ['Pòc', 'A viatges', 'Soent', 'Tostemp']
/** Peso mínimo de evidencias para proponer (si no, «—»). */
export const PES_MINIM = 1.5

/** Nota a partir de la media 0–3. */
export function notaDePunts(m: number): Nota {
  return m < 0.75 ? 'NA' : m < 1.6 ? 'AS' : m < 2.4 ? 'AN' : 'AE'
}

/** Áreas a las que va un bloque de Scenaris (por las palabras del título); las añadidas por el tutor, por su nombre. */
export function areesDeBloc(titol: string, arees: AreaNota[]): string[] {
  const t = plegar(titol)
  return arees.filter((a) => {
    const re = PARAULES_AREA[a.id]
    if (re) return re.test(t)
    const mots = plegar(`${a.oc} ${a.ca}`).split(/[^a-z]+/).filter((w) => w.length >= 6)
    return mots.some((w) => t.includes(w.slice(0, 6)))
  }).map((a) => a.id)
}

export function prepausar(arees: AreaNota[], e: EvidNotes): Record<string, Prepausa | null> {
  const acc = new Map<string, { suma: number; pes: number; t1: number[]; sc: { f: number; t: number; a: number }; t2: { be: number; mal: number } }>()
  const de = (id: string) => {
    let x = acc.get(id)
    if (!x) { x = { suma: 0, pes: 0, t1: [], sc: { f: 0, t: 0, a: 0 }, t2: { be: 0, mal: 0 } }; acc.set(id, x) }
    return x
  }
  for (const m of e.marques) for (const id of AREES_DE_PART[m.part] ?? []) { const x = de(id); x.suma += m.v; x.pes += 1; x.t1.push(m.v) }
  for (const b of e.blocs) {
    for (const id of areesDeBloc(b.titol, arees)) {
      const x = de(id)
      // Media alta (3–4 de 4) ≈ 2,5; baja (1–2) ≈ 0,8; en medio ≈ 1,5. Cada indicador pesa 0,6.
      x.suma += 0.6 * (2.5 * b.forts + 0.8 * b.treballar + 1.5 * b.altres)
      x.pes += 0.6 * (b.forts + b.treballar + b.altres)
      x.sc.f += b.forts; x.sc.t += b.treballar; x.sc.a += b.altres
    }
  }
  for (const tx of e.textos) {
    const p = perfilDeText(tx.text)
    if (p === 'neutre') continue
    const v = p === 'be' ? 2.4 : p === 'dificultat' ? 1.0 : 0.6
    for (const id of AREES_DE_SECCIO[tx.seccio] ?? []) {
      const x = de(id); x.suma += 0.5 * v; x.pes += 0.5
      if (p === 'be') x.t2.be++; else x.t2.mal++
    }
  }
  const out: Record<string, Prepausa | null> = {}
  for (const a of arees) {
    const x = acc.get(a.id)
    if (!x || x.pes < PES_MINIM) { out[a.id] = null; continue }
    const punts = x.suma / x.pes
    const per = [
      x.t1.length ? `T1: ${x.t1.length} marques, mejana ${NOM_NIVELL[Math.round(x.t1.reduce((s, v) => s + v, 0) / x.t1.length)]}` : '',
      x.sc.f + x.sc.t + x.sc.a ? `Scenaris: ${x.sc.f} fòrts, ${x.sc.t} a trabalhar` : '',
      x.t2.be || x.t2.mal ? `T2: ${x.t2.be >= x.t2.mal ? 'tèxte positiu' : 'tèxte damb dificultats'}` : '',
    ].filter(Boolean).join(' · ')
    out[a.id] = { nota: notaDePunts(punts), punts: Math.round(punts * 100) / 100, per }
  }
  return out
}

/** Propuestas que se aplicarían con «Acceptar totes es prepauses»: solo celdas vacías (nunca cambia una nota puesta). */
export function aAcceptar(arees: AreaNota[], notes: NotesAlumne | undefined, prepauses: Record<string, Prepausa | null>): Record<string, Nota> {
  const out: Record<string, Nota> = {}
  for (const a of arees) { const p = prepauses[a.id]; if (p && !notes?.[a.id]) out[a.id] = p.nota }
  return out
}

export interface Alerta { alumnoId: string; na: string[]; diferents: { area: string; nota: Nota; prepausa: Nota }[] }

/** Para la sesión de evaluación: alumnos con algún NA y notas que se alejan dos niveles o más de la propuesta. */
export function alertes(arees: AreaNota[], files: { alumnoId: string; notes?: NotesAlumne; prepauses: Record<string, Prepausa | null> }[]): Alerta[] {
  const out: Alerta[] = []
  for (const f of files) {
    const na = arees.filter((a) => f.notes?.[a.id]?.v === 'NA').map((a) => a.id)
    const diferents = arees.flatMap((a) => {
      const n = f.notes?.[a.id]?.v
      const p = f.prepauses[a.id]?.nota
      return n && p && n !== 'NA' && Math.abs(indexNota(n) - indexNota(p)) >= 2 ? [{ area: a.id, nota: n, prepausa: p }] : []
    })
    if (na.length || diferents.length) out.push({ alumnoId: f.alumnoId, na, diferents })
  }
  return out
}

/** Lee la respuesta de «Prepausa dera IA»: una línea por área «id: NOTA — rason». Lo que no se entiende, se ignora. */
export function llegirPrepausaIA(text: string, arees: AreaNota[]): Record<string, Prepausa> {
  const out: Record<string, Prepausa> = {}
  for (const l of text.split('\n')) {
    const m = l.match(/^\s*[-*•]?\s*\[?([\w-]+)\]?\s*[:=]\s*(NA|AS|AN|AE)\b\s*[—–-]?\s*(.*)$/)
    if (!m || !arees.some((a) => a.id === m[1])) continue
    out[m[1]] = { nota: m[2] as Nota, punts: indexNota(m[2] as Nota), per: m[3].trim().slice(0, 160) }
  }
  return out
}
