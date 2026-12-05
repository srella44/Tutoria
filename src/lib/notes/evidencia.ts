// Evidencias del curso para la propuesta de notas finales (decisión 0038). Lógica pura.
import { totsElsCamps } from '../informe/model'
import { clauDeCamp } from '../estil/seccions'
import type { InformeAlumne, InformeTrimestral } from '../../data/types'
import type { EvidNotes } from './prepausa'

/** Evidencias de un alumno en un curso: escala del T1, rúbricas de Scenaris del curso y textos del T2. Pura. */
export function evidNotes(p: {
  cursoId: string; alumnoId: string; informes: InformeTrimestral[]; informesAlumnes: InformeAlumne[]
  blocs: { titol: string; forts: string[]; treballar: string[]; altres: number }[]
}): EvidNotes {
  const e: EvidNotes = { marques: [], blocs: [], textos: [] }
  for (const inf of p.informes.filter((i) => i.cursoId === p.cursoId && i.trimestre < 3)) {
    const f = p.informesAlumnes.find((x) => x.id === `${inf.id}|${p.alumnoId}`)
    if (!f) continue
    for (const c of totsElsCamps(inf.mode, undefined, inf.seccions)) {
      const v = f.valors[c.clau]?.v
      if (c.tipus === 'nivell') { if (c.grop === 'mestres' && typeof v === 'number') e.marques.push({ part: c.part, v }) }
      else if (inf.mode === 'qualitatiu' && typeof v === 'string' && v.trim()) e.textos.push({ seccio: clauDeCamp(c).seccio, text: v })
    }
  }
  e.blocs = p.blocs.map((b) => ({ titol: b.titol, forts: b.forts.length, treballar: b.treballar.length, altres: b.altres }))
  return e
}
