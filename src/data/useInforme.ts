// Informe trimestrau en el store (decisiones 0035 y 0036): el informe de un trimestre del curso y sus textos por
// alumno. Los informes nuevos son cualitativos; los de escala de antes se conservan como historial.
import { useMemo } from 'react'
import { SECCIONS_QUALITATIU } from '../lib/informe/seccions'
import type { ValorsAlumne } from '../lib/informe/tipus'
import { useStore } from './store'
import type { Alumno, CursoEscolar, InformeTrimestral } from './types'

/** Trimestre por defecto según la fecha: septiembre–diciembre 1, enero–marzo 2, abril–agosto 3. */
export const trimestreDe = (d = new Date()): 1 | 2 | 3 => (d.getMonth() >= 8 ? 1 : d.getMonth() <= 2 ? 2 : 3)

export const nomAlumne = (a: Pick<Alumno, 'nombre' | 'apellidos'>) => `${a.nombre} ${a.apellidos}`.trim()

/** «4au B» (el grupo del alumnado) o, si no, los grupos del curso. */
export const cursDe = (alumnos: Alumno[], curso: CursoEscolar) =>
  [...new Set(alumnos.map((a) => a.grupo).filter(Boolean))].join(', ') || curso.grupos.join(', ') || curso.anyo

/** Modo por defecto: T1 y T3 escala (cajas Satisfaccion/Milhora), T2 cualitativo. */
export const modeDe = (trimestre: 1 | 2 | 3) => (trimestre === 2 ? 'qualitatiu' : 'escala') as InformeTrimestral['mode']

/** El id lleva el curso escolar: el T1 del curso que viene es otro informe (decisión 0037). */
export const nouInforme = (cursoId: string, trimestre: 1 | 2 | 3): InformeTrimestral => ({
  id: `${cursoId}:${trimestre}`, cursoId, trimestre, mode: modeDe(trimestre), seccions: SECCIONS_QUALITATIU.map((s) => ({ ...s })),
})

/** Cursos escolares con informes o actas (el activo primero; los demás, historial, del más reciente al más antiguo). */
export function corsiAmbHistoric(cursos: CursoEscolar[], actiu: CursoEscolar, ids: string[]): CursoEscolar[] {
  const amb = new Set(ids)
  return [actiu, ...cursos.filter((c) => c.id !== actiu.id && amb.has(c.id)).sort((a, b) => b.anyo.localeCompare(a.anyo))]
}

/** Informe de un trimestre del curso activo o, con `cursoId`, de un curso anterior (solo lectura en la interfaz). */
export function useInforme(trimestre: 1 | 2 | 3, cursoId?: string) {
  const st = useStore()
  const { informes, informesAlumnes } = st
  const curso = (cursoId && st.cursos.find((c) => c.id === cursoId)) || st.curso
  const historic = curso.id !== st.curso.id
  // Del curso activo, el alumnado activo; de uno anterior, quien tiene textos en ese informe.
  const alumnosActivos = useMemo(() => (historic
    ? st.alumnos.filter((a) => informesAlumnes.some((f) => f.id === `${curso.id}:${trimestre}|${a.id}`))
    : st.alumnosActivos), [historic, st.alumnos, st.alumnosActivos, informesAlumnes, curso.id, trimestre])
  const desat = informes.find((i) => i.id === `${curso.id}:${trimestre}`)
  const informe = useMemo(() => desat ?? nouInforme(curso.id, trimestre), [desat, curso.id, trimestre])
  const curs = cursDe(historic ? [] : alumnosActivos, curso)
  const valors = useMemo(() => {
    const m: Record<string, ValorsAlumne | undefined> = {}
    for (const f of informesAlumnes) if (f.informeId === informe.id) m[f.alumnoId] = f.valors
    return m
  }, [informe.id, informesAlumnes])
  const seccions = informe.seccions ?? SECCIONS_QUALITATIU
  const fila = (alumnoId: string) => informesAlumnes.find((f) => f.id === `${informe.id}|${alumnoId}`)
  /** Guarda textos (y crea el informe del trimestre la primera vez). */
  const guardar = (canvis: Record<string, ValorsAlumne>) => {
    if (!desat) st.guardarInforme(informe)
    st.guardarValorsInforme(informe.id, canvis)
  }
  const marcarFet = (alumnoId: string, clau: string, fet: boolean) => {
    if (!desat) st.guardarInforme(informe)
    st.setFetInforme(informe.id, alumnoId, clau, fet)
  }
  return { ...st, curso, alumnosActivos, historic, informe, curs, valors, seccions, fila, guardar, marcarFet }
}
