// Enlace con Scenaris en el store (decisión 0032): leer la tutoría, emparejar el alumnado y resolver los datos de un alumno.
import { useMemo } from 'react'
import { darrerTrimestreAmbDades, descargarScenaris, emparellar, ErrorScenaris, resumTrimestre, scenarisDe, type ExportScenaris } from '../lib/scenaris'
import { useI18n } from '../lib/i18n'
import { combinarTrimestres, NOMS_TRIMESTRE, trimestresAmbImportats, type ResumAmbOrigen } from '../lib/rubriquesWord'
import { useStore } from './store'

export function useScenaris() {
  const { t, lang } = useI18n()
  const { enllacScenaris, guardarEnllacScenaris, dadesScenaris, guardarDadesScenaris, assignacionsScenaris, assignarScenaris, alumnosActivos, rubriquesScenaris } = useStore()
  const nomTrimestre = (n: 1 | 2 | 3) => NOMS_TRIMESTRE[lang][n]
  const exp = dadesScenaris?.exportacio
  const emp = useMemo(() => (exp ? emparellar(exp, alumnosActivos, assignacionsScenaris) : null), [exp, alumnosActivos, assignacionsScenaris])

  const missatge = (e: unknown) => {
    const c = e instanceof ErrorScenaris ? e.codi : 'servidor'
    return c === 'clau' ? t.errClau : c === 'limit' ? t.errLimitScenaris : c === 'xarxa' ? t.errXarxaScenaris : t.errScenaris
  }

  /** Lee Scenaris con la clave (la guardada o una nueva), guarda los datos y las asignaciones automáticas. */
  const sincronizar = async (clauNova?: string): Promise<{ ok: true; exp: ExportScenaris } | { ok: false; error: string }> => {
    const clau = (clauNova ?? enllacScenaris?.clau ?? '').trim()
    try {
      const d = await descargarScenaris(clau)
      guardarDadesScenaris({ id: 'dades', exportacio: d })
      guardarEnllacScenaris({ id: 'scenaris', clau, ultimaSync: new Date().toISOString() })
      const nou = emparellar(d, alumnosActivos, assignacionsScenaris)
      if (nou.automatics.length) assignarScenaris(nou.automatics)
      return { ok: true, exp: d }
    } catch (e) {
      // Con una clave nueva que no vale no se guarda nada; con la guardada se apunta el error.
      if (!clauNova && enllacScenaris) guardarEnllacScenaris({ ...enllacScenaris, ultimError: e instanceof ErrorScenaris ? e.codi : 'servidor' })
      return { ok: false, error: missatge(e) }
    }
  }

  const desconnectar = () => {
    guardarEnllacScenaris(null)
    guardarDadesScenaris(null)
  }

  /**
   * Datos de Scenaris de un alumno de Tutoria: su id en Scenaris (null sin enlace o sin asignar) y un resumen por
   * trimestre, con los trimestres importados de Word (decisión 0034; si el enlace tiene escenarios, gana el enlace).
   */
  const dalumne = (alumnoId: string): { sid: string | null; trimestres: ResumAmbOrigen[] } => {
    const sid = exp && emp ? scenarisDe(emp.resolts, alumnoId) ?? null : null
    const enllac = exp && sid ? exp.trimestres.map((tr) => resumTrimestre(exp, sid, tr.id)).filter((r) => r !== null) : []
    const importats = rubriquesScenaris.filter((r) => r.alumnoId === alumnoId)
    return { sid, trimestres: combinarTrimestres(enllac, importats, nomTrimestre, exp?.trimestres) }
  }

  /** Trimestres para elegir: los del enlace y los importados. Por defecto, el último con datos. */
  const trimestres = trimestresAmbImportats(exp?.trimestres ?? [], rubriquesScenaris, nomTrimestre)
  const darrerAmbDades = () => {
    const ambImportat = new Set(rubriquesScenaris.filter((r) => r.escenaris.length).map((r) => r.trimestre))
    const delEnllac = exp ? darrerTrimestreAmbDades(exp) : undefined
    const ambDades = !!delEnllac && !!exp && (exp.participacions.some((p) => p.trimestreId === delEnllac.id && Object.values(p.notes).some((v) => typeof v === 'number'))
      || exp.informes.some((i) => i.trimestreId === delEnllac.id))
    const n = Math.max(ambDades ? delEnllac.numero : 0, ...ambImportat)
    return trimestres.find((x) => x.numero === n) ?? delEnllac ?? trimestres[trimestres.length - 1]
  }

  return { enllac: enllacScenaris, exp, emp, sincronizar, desconnectar, dalumne, assignarScenaris, trimestres, darrerAmbDades, rubriques: rubriquesScenaris }
}
