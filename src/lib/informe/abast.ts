// Qué ve y qué puede rellenar cada enlace (decisión 0035), y utilidades del tutor: plantilla en trozos, recogida.
import { campsDe } from './model'
import { SECCIONS_QUALITATIU, type SeccioInforme } from './seccions'
import type { Abast, Grop, ModeInforme, PartId, TipusEnllac } from './tipus'

export interface ConfigInforme {
  trimestre: 1 | 2 | 3
  mode: ModeInforme
  partsAlumnat: PartId[]
  publica: JsonWebKey
  seccions?: SeccioInforme[]
}
export interface ConfigEnllac { tipus: TipusEnllac; parts: PartId[]; alumnoIds: string[]; expira: number }

export const gropsDe = (tipus: TipusEnllac): Grop[] => (tipus === 'especialista' ? ['mestres'] : tipus === 'alumne' ? ['alumnat'] : ['familhes'])

/** Abast de un enlace: solo sus alumnos, su grupo y sus partes (y, en modo cualitativo, solo sus secciones). */
export function abastDe(informe: ConfigInforme, enllac: ConfigEnllac, alumnes: { id: string; nom: string }[], titol: string, curs: string): Abast {
  const grops = gropsDe(enllac.tipus)
  const parts: PartId[] = enllac.tipus === 'especialista' ? enllac.parts : enllac.tipus === 'alumne' ? informe.partsAlumnat : ['transversal']
  const base: Abast = {
    v: 1, tipus: enllac.tipus, titol, curs, trimestre: informe.trimestre, mode: informe.mode, grops, parts,
    alumnes: enllac.alumnoIds.map((id) => alumnes.find((a) => a.id === id)).filter((a) => a !== undefined).map((a) => ({ id: a.id, nom: a.nom })),
    publica: informe.publica, expira: enllac.expira,
  }
  if (informe.mode !== 'qualitatiu') return base
  const totes = informe.seccions ?? SECCIONS_QUALITATIU
  const propies = new Set(campsDe('qualitatiu', grops, enllac.tipus === 'especialista' ? parts : 'tot', totes).map((c) => c.tipus === 'text' && c.seccio?.id))
  return { ...base, seccions: totes.filter((s) => propies.has(s.id)) }
}

// ── Plantilla en trozos (cada fila cifrada cabe en la sincronización) ───────────────────────────────────────
export const MIDA_TROS = 600_000

function aB64(b: Uint8Array) {
  let s = ''
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000))
  return btoa(s)
}

export function partirPlantilla(bytes: Uint8Array, plantillaId: string, nom: string) {
  const n = Math.max(1, Math.ceil(bytes.length / MIDA_TROS))
  return Array.from({ length: n }, (_, i) => ({ id: `${plantillaId}#${i}`, plantillaId, i, n, nom, b64: aB64(bytes.subarray(i * MIDA_TROS, (i + 1) * MIDA_TROS)) }))
}

/** Vuelve a juntar la plantilla; null si falta algún trozo (aún sincronizándose). */
export function juntarPlantilla(trossos: { plantillaId: string; i: number; n: number; b64: string }[], plantillaId: string): Uint8Array | null {
  const meus = trossos.filter((t) => t.plantillaId === plantillaId).sort((a, b) => a.i - b.i)
  if (!meus.length || meus.length !== meus[0].n || meus.some((t, i) => t.i !== i)) return null
  const parts = meus.map((t) => Uint8Array.from(atob(t.b64), (c) => c.charCodeAt(0)))
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0))
  let o = 0
  for (const p of parts) { out.set(p, o); o += p.length }
  return out
}
