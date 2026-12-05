// Estilo del tutor en el store (decisión 0036): ejemplos para un borrador, evidencias del alumno (sin salud) y
// «aprender» lo que el tutor acepta o escribe.
import { useMemo } from 'react'
import { anonimitzarExemple } from '../lib/estil/anonimitzar'
import { perfilDeText } from '../lib/estil/perfil'
import { triarExemples, type Consulta } from '../lib/estil/recuperar'
import { treireSalut } from '../lib/estil/salut'
import { fontDeSeccio } from '../lib/estil/seccions'
import type { ExempleEstil, OrigenEstil, VotzEstil } from '../lib/estil/tipus'
import { totsElsCamps } from '../lib/informe/model'
import { evidenciesScenaris } from '../lib/scenaris'
import { useScenaris } from './useScenaris'
import { useStore } from './store'
import { nomAlumne } from './useInforme'

/** Lo que se aprende: id estable (cada edición sustituye la anterior), texto con nombres y sección. */
export interface Apres { id: string; text: string; seccio: string; votz: VotzEstil; origen: Exclude<OrigenEstil, 'importat'>; alumnoId?: string; trimestre?: 1 | 2 | 3 }

export function useEstil() {
  const st = useStore()
  const sc = useScenaris()
  const { alumnos, contactos, profesionales, curso, cursos, exemplesEstil, configEstil, informes, informesAlumnes, registros, alumnesPassats } = st
  /** Todos los nombres del cuaderno (de todos los cursos), para anonimizar. */
  const noms = useMemo(() => [
    ...alumnos.map(nomAlumne), ...contactos.map((c) => c.nombre), ...profesionales.map((p) => p.nombre), ...cursos.map((c) => c.tutor ?? ''),
  ].filter((x) => x.trim().length >= 3), [alumnos, contactos, profesionales, cursos])

  /** Ejemplos anonimizados para el prompt (3–6, dentro del presupuesto). */
  const exemplesPer = (q: Consulta) => triarExemples(exemplesEstil, { k: 5, max: 2600, ...q }).map((e) => e.text)

  /** Guarda como ejemplo (anonimizado, sin salud) lo que el tutor ha aceptado o escrito. */
  const aprendre = (items: Apres[]) => {
    if (!configEstil.aprendre) return
    const nous: ExempleEstil[] = []
    for (const it of items) {
      const al = it.alumnoId ? alumnos.find((a) => a.id === it.alumnoId) : undefined
      const propis = al ? [nomAlumne(al)] : []
      const a = anonimitzarExemple(it.text, { propis, altres: noms.filter((n) => !propis.includes(n)) })
      if (a.text.replace(/\[[^\]]+\]/g, '').replace(/[^\p{L}]/gu, '').length < 30) continue
      const any = Number(curso.anyo.slice(0, 4))
      nous.push({
        id: it.id, seccio: it.seccio, text: a.text, font: fontDeSeccio(it.seccio), votz: it.votz, origen: it.origen, perfil: perfilDeText(a.text), t: Date.now(),
        ...(Number.isFinite(any) ? { curs: `${any}-${String(any + 1).slice(2)}` } : {}), ...(it.trimestre ? { trimestre: it.trimestre } : {}),
      })
    }
    if (nous.length) st.guardarExemplesEstil(nous)
  }

  /**
   * Evidencias de un alumno para un borrador, ya sin frases de salud: observaciones recientes (no protegidas), Scenaris
   * del trimestre y textos anteriores (informes de trimestres anteriores en Tutoria e informes importados del alumno).
   */
  const evidencies = (alumnoId: string, trimestre: 1 | 2 | 3, seccioId?: string): string[] => {
    const out: string[] = []
    const desde = Date.now() - 150 * 86_400_000
    for (const r of registros.filter((x) => x.alumnoIds.includes(alumnoId) && x.visibilidad !== 'protegido' && ['observacion', 'incidencia', 'comunicacion', 'evaluacion'].includes(x.tipo) && x.texto.trim() && Date.parse(x.fecha) >= desde).slice(0, 8)) {
      out.push(`Observacion (${r.fecha.slice(0, 10)}): ${r.texto.replace(/\s+/g, ' ').slice(0, 400)}`)
    }
    const r = sc.dalumne(alumnoId)
    const tr = r?.trimestres.find((x) => x.trimestre.numero === trimestre) ?? r?.trimestres[r.trimestres.length - 1]
    if (tr) out.push(...evidenciesScenaris(tr).map((e) => e.text))
    // Textos anteriores del mismo alumno (trimestres anteriores de cualquier curso).
    const anteriors = informes.filter((i) => i.cursoId !== curso.id || i.trimestre < trimestre)
    for (const inf of anteriors) {
      const f = informesAlumnes.find((x) => x.id === `${inf.id}|${alumnoId}`)
      if (!f) continue
      const camps = totsElsCamps(inf.mode, undefined, inf.seccions).filter((c) => c.tipus === 'text' && (!seccioId || c.seccio?.id === seccioId))
      for (const c of camps) { const v = f.valors[c.clau]?.v; if (typeof v === 'string' && v.trim()) out.push(`Tèxte anterior (T${inf.trimestre}): ${v.trim().slice(0, 500)}`) }
    }
    for (const p of alumnesPassats.filter((x) => x.alumnoId === alumnoId)) {
      for (const s of p.seccions.slice(0, 4)) out.push(`Informe anterior (${[p.curs, p.trimestre ? `T${p.trimestre}` : ''].filter(Boolean).join(' ')}): ${s.text.slice(0, 400)}`)
    }
    return out.map((x) => treireSalut(x).text).filter((x) => x.trim()).slice(0, 24)
  }

  return { noms, exemplesPer, aprendre, evidencies, guia: configEstil.guia, configEstil }
}
