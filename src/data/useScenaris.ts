// Enlace con Scenaris en el store (decisión 0032): leer la tutoría, emparejar el alumnado y resolver los datos de un alumno.
import { useMemo } from 'react'
import { descargarScenaris, emparellar, ErrorScenaris, resumTrimestre, scenarisDe, type ExportScenaris } from '../lib/scenaris'
import { useI18n } from '../lib/i18n'
import { useStore } from './store'

export function useScenaris() {
  const { t } = useI18n()
  const { enllacScenaris, guardarEnllacScenaris, dadesScenaris, guardarDadesScenaris, assignacionsScenaris, assignarScenaris, alumnosActivos } = useStore()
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

  /** Datos de Scenaris de un alumno de Tutoria: su id en Scenaris y un resumen por trimestre. */
  const dalumne = (alumnoId: string) => {
    if (!exp || !emp) return null
    const sid = scenarisDe(emp.resolts, alumnoId)
    if (!sid) return { sid: null, trimestres: [] }
    return { sid, trimestres: exp.trimestres.map((tr) => resumTrimestre(exp, sid, tr.id)).filter((r) => r !== null) }
  }

  return { enllac: enllacScenaris, exp, emp, sincronizar, desconnectar, dalumne, assignarScenaris }
}
