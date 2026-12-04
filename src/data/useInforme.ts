// Informe trimestrau en el store (decisión 0035): el informe de un trimestre, su alumnado, sus enlaces y la plantilla.
import { useMemo } from 'react'
import { juntarPlantilla } from '../lib/informe/abast'
import { novaParellaClaus } from '../lib/informe/enllac'
import { SECCIONS_QUALITATIU } from '../lib/informe/seccions'
import { PARTS, type ModeInforme, type PartId, type ValorsAlumne } from '../lib/informe/tipus'
import { campsDe, grupDeSeccio } from '../lib/informe/model'
import { abastEnllac, registrarEnllac } from './informeServei'
import { useStore } from './store'
import type { Alumno, CursoEscolar, EnllacInforme, InformeTrimestral } from './types'

/** Trimestre por defecto según la fecha: septiembre–diciembre 1, enero–marzo 2, abril–agosto 3. */
export const trimestreDe = (d = new Date()): 1 | 2 | 3 => (d.getMonth() >= 8 ? 1 : d.getMonth() <= 2 ? 2 : 3)

/** Modo por defecto: T2 cualitativo, T1 y T3 escala (T3 por confirmar en docs/pendientes.md). */
export const modePerDefecte = (t: 1 | 2 | 3): ModeInforme => (t === 2 ? 'qualitatiu' : 'escala')

export const nomAlumne = (a: Pick<Alumno, 'nombre' | 'apellidos'>) => `${a.nombre} ${a.apellidos}`.trim()

/** «4au B» (el grupo del alumnado) o, si no, los grupos del curso. */
export const cursDe = (alumnos: Alumno[], curso: CursoEscolar) =>
  [...new Set(alumnos.map((a) => a.grupo).filter(Boolean))].join(', ') || curso.grupos.join(', ') || curso.anyo

export async function nouInforme(cursoId: string, trimestre: 1 | 2 | 3, mode: ModeInforme): Promise<InformeTrimestral> {
  const { publica, privada } = await novaParellaClaus()
  return {
    id: `${cursoId}:${trimestre}`, cursoId, trimestre, mode, assignacions: {}, partsAlumnat: [...PARTS], publica, privada,
    seccions: mode === 'qualitatiu' ? SECCIONS_QUALITATIU.map((s) => ({ ...s })) : undefined,
  }
}

/** Áreas con algo que rellenar por los especialistas en este modo (las del tutor no tienen enlace). */
export function partsAmbCamps(informe: InformeTrimestral): PartId[] {
  if (informe.mode === 'qualitatiu') {
    const ps = new Set((informe.seccions ?? SECCIONS_QUALITATIU).filter((s) => s.text).flatMap((s) => (grupDeSeccio(s).grop === 'mestres' ? grupDeSeccio(s).parts : [])))
    return PARTS.filter((p) => ps.has(p))
  }
  return PARTS.filter((p) => campsDe('escala', ['mestres'], [p]).length > 0)
}

export function useInforme(trimestre: 1 | 2 | 3) {
  const st = useStore()
  const { curso, alumnosActivos, informes, informesAlumnes, enllacosInforme, plantillesInforme, fotosInforme } = st
  const informe = informes.find((i) => i.id === `${curso.id}:${trimestre}`)
  const alumnes = useMemo(() => alumnosActivos.map((a) => ({ id: a.id, nom: nomAlumne(a) })), [alumnosActivos])
  const curs = cursDe(alumnosActivos, curso)
  const valors = useMemo(() => {
    const m: Record<string, ValorsAlumne | undefined> = {}
    if (informe) for (const f of informesAlumnes) if (f.informeId === informe.id) m[f.alumnoId] = f.valors
    return m
  }, [informe, informesAlumnes])
  const enllacos = useMemo(() => (informe ? enllacosInforme.filter((e) => e.informeId === informe.id) : []), [informe, enllacosInforme])
  const plantillaId = informe?.plantillaId
  const plantilla = useMemo(() => (plantillaId ? juntarPlantilla(plantillesInforme, plantillaId) : null), [plantillaId, plantillesInforme])
  const seccions = informe?.seccions ?? SECCIONS_QUALITATIU
  const fila = (alumnoId: string) => (informe ? informesAlumnes.find((f) => f.id === `${informe.id}|${alumnoId}`) : undefined)
  const foto = (alumnoId: string) => (informe ? fotosInforme.find((f) => f.id === `${informe.id}|${alumnoId}`)?.jpeg : undefined)

  const titolEnllac = (e: Pick<EnllacInforme, 'tipus' | 'parts' | 'nom'>) => `${e.nom} · ${curs}`

  /** Registra (o vuelve a registrar con el abast actual) los enlaces vigentes. Devuelve cuántos no se han podido. */
  const registrar = async (llista: EnllacInforme[], inf: InformeTrimestral | undefined = informe) => {
    if (!inf) return 0
    let falls = 0
    const fets: EnllacInforme[] = []
    for (const e of llista.filter((x) => !x.revocat)) {
      try {
        await registrarEnllac(e, abastEnllac(inf, e, alumnes, curs, titolEnllac(e)))
        fets.push({ ...e, registrat: true })
      } catch {
        falls++
        fets.push({ ...e, registrat: false })
      }
    }
    if (fets.length) st.guardarEnllacosInforme(fets)
    return falls
  }

  return { ...st, informe, alumnes, curs, valors, enllacos, plantilla, seccions, fila, foto, registrar, titolEnllac }
}
