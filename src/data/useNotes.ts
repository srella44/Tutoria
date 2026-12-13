// Notas finales del T3 (decisión 0038): datos del curso, evidencias por alumno y propuestas orientativas.
import { useMemo } from 'react'
import { AREES_DEFECTE, type AreaNota, type NotesAlumne } from '../lib/notes/arees'
import { prepausar, type Prepausa } from '../lib/notes/prepausa'
import { evidNotes } from '../lib/notes/evidencia'
import { NOMS_NIVELL } from '../lib/informe/model'
import { anonimitzarExemple } from '../lib/estil/anonimitzar'
import { useScenaris } from './useScenaris'
import { useStore } from './store'
import { nomAlumne } from './useInforme'

export function useNotes(cursoId?: string) {
  const st = useStore()
  const sc = useScenaris()
  const curso = (cursoId && st.cursos.find((c) => c.id === cursoId)) || st.curso
  const historic = curso.id !== st.curso.id
  const arees: AreaNota[] = st.areesNotes.find((a) => a.id === curso.id)?.arees ?? AREES_DEFECTE
  const alumnes = useMemo(() => (historic
    ? st.alumnos.filter((a) => st.notesFinals.some((n) => n.cursoId === curso.id && n.alumnoId === a.id))
    : st.alumnosActivos), [historic, st.alumnos, st.alumnosActivos, st.notesFinals, curso.id])
  const notes = useMemo(() => {
    const m: Record<string, NotesAlumne | undefined> = {}
    for (const n of st.notesFinals) if (n.cursoId === curso.id) m[n.alumnoId] = n.notes
    return m
  }, [st.notesFinals, curso.id])

  /** Rúbricas de Scenaris del curso activo (todos los trimestres). En un curso anterior no se proponen notas. */
  const blocsDe = (alumnoId: string) => (historic ? [] : sc.dalumne(alumnoId).trimestres.flatMap((t) => t.blocs))

  const prepauses = useMemo(() => {
    const m: Record<string, Record<string, Prepausa | null>> = {}
    if (historic) return m
    for (const a of alumnes) {
      m[a.id] = prepausar(arees, evidNotes({ cursoId: curso.id, alumnoId: a.id, informes: st.informes, informesAlumnes: st.informesAlumnes, blocs: blocsDe(a.id) }))
    }
    return m
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historic, alumnes, arees, curso.id, st.informes, st.informesAlumnes, st.rubriquesScenaris, st.dadesScenaris, st.assignacionsScenaris])

  /**
   * Petición «Prepausa dera IA» de un alumno: evidencias anonimizadas y sin salud (ni nombres, ni fechas, ni diagnósticos).
   * El contexto lleva la lista de áreas con su identificador.
   */
  const peticioIA = (alumnoId: string): { text: string; context: string } | null => {
    const al = st.alumnos.find((a) => a.id === alumnoId)
    if (!al) return null
    const noms = [...st.alumnos.map(nomAlumne), ...st.contactos.map((c) => c.nombre), ...st.profesionales.map((p) => p.nombre)].filter((x) => x.trim().length >= 3)
    const anon = (t: string) => anonimitzarExemple(t, { propis: [nomAlumne(al)], altres: noms.filter((n) => n !== nomAlumne(al)) }).text
    const linies: string[] = []
    const e = evidNotes({ cursoId: curso.id, alumnoId, informes: st.informes, informesAlumnes: st.informesAlumnes, blocs: [] })
    const perPart = new Map<string, number[]>()
    for (const m of e.marques) perPart.set(m.part, [...(perPart.get(m.part) ?? []), m.v])
    for (const [part, vs] of perPart) linies.push(`T1 ${part}: ${vs.map((v) => NOMS_NIVELL[v]).join(', ')}`)
    for (const b of blocsDe(alumnoId)) {
      if (!b.forts.length && !b.treballar.length) continue
      linies.push(`Scenaris «${b.titol}»: fòrts ${b.forts.length ? b.forts.join('; ') : '—'} | a trabalhar ${b.treballar.length ? b.treballar.join('; ') : '—'}`)
    }
    for (const t of e.textos) { const a = anon(t.text); if (a.trim()) linies.push(`T2 (${t.seccio}): ${a.slice(0, 600)}`) }
    const desde = Date.now() - 300 * 86_400_000
    for (const r of st.registros.filter((x) => x.alumnoIds.includes(alumnoId) && x.visibilidad !== 'protegido' && ['observacion', 'evaluacion'].includes(x.tipo) && x.texto.trim() && Date.parse(x.fecha) >= desde).slice(0, 8)) {
      const a = anon(r.texto.replace(/\s+/g, ' ').slice(0, 400))
      if (a.trim()) linies.push(`Observacion: ${a}`)
    }
    if (!linies.length) return null
    return { text: linies.join('\n'), context: `Arees (identificador: nòm):\n${arees.map((a) => `${a.id}: ${a.ca}`).join('\n')}` }
  }

  return {
    curso, historic, arees, alumnes, notes, prepauses, peticioIA, actiu: st.curso,
    posar: (alumnoId: string, canvis: Parameters<typeof st.posarNotes>[2]) => st.posarNotes(curso.id, alumnoId, canvis),
    guardarArees: (a: AreaNota[]) => st.guardarAreesNotes(curso.id, a),
    cursos: st.cursos, notesFinals: st.notesFinals,
  }
}
