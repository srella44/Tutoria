import { useEffect, useRef } from 'react'
import { esClaustre, tiposAmassada, tiposClaustre, type Registro } from '../data/types'
import { useStore } from '../data/store'
import { citesEnviades, firmaCita, marcarEnviada, reflejarCitaGoogle } from '../lib/googleCalendar'
import { useGoogleCalendar } from '../lib/GoogleCalendarProvider'
import { tipoLabel, useI18n } from '../lib/i18n'

const TIPOS_CITA: readonly string[] = [...tiposAmassada, ...tiposClaustre]
const UN_DIA = 24 * 60 * 60_000

/*
 * Envío automático a Google Calendar (decisión 0027). Con Google conectado, cada amassada o Claustre que no haya
 * pasado se envía sola al calendario principal y se actualiza si cambia la fecha o el tipo. Si se elimina la cita,
 * o el tutor desmarca «Enviar a Google Calendar», el evento se quita. Las amassadas van con título genérico.
 */
export function SincronizacionGoogle() {
  const { conexion, revisarError } = useGoogleCalendar()
  const { registros, modo } = useStore()
  const { t, lang } = useI18n()
  const ocupat = useRef(false)
  const token = conexion?.token

  useEffect(() => {
    if (!token || modo !== 'propio') return // Nunca se envían los datos de ejemplo.
    const temps = window.setTimeout(async () => {
      if (ocupat.current) return
      ocupat.current = true
      try {
        const titol = (r: Registro) => (esClaustre(r.tipo) ? tipoLabel[lang][r.tipo] : t.eventoPrivado)
        const cites: Registro[] = registros.filter((r: Registro) => TIPOS_CITA.includes(r.tipo))
        const perId = new Map<string, Registro>(cites.map((r) => [r.id, r]))
        const enviades = citesEnviades()
        // Quitar de Google las eliminadas o desmarcadas.
        for (const id of Object.keys(enviades)) {
          const r = perId.get(id)
          if (r && r.google !== false) continue
          await reflejarCitaGoogle(token, r ?? ({ id } as Registro), '', false)
          marcarEnviada(id, null)
        }
        // Enviar o actualizar las que aún no han pasado.
        for (const r of cites) {
          // Las pasadas no se envían; si ya estaban en Google y cambian (p. ej. se pasan a otra fecha), se actualizan.
          if (r.google === false || (Date.parse(r.fecha) < Date.now() - UN_DIA && !enviades[r.id])) continue
          const firma = firmaCita(r, titol(r))
          if (enviades[r.id] === firma) continue
          await reflejarCitaGoogle(token, r, titol(r), true)
          marcarEnviada(r.id, firma)
        }
      } catch (error) {
        revisarError(error) // Sin red o token caducado: se reintenta con el siguiente cambio o al volver a la app.
      } finally {
        ocupat.current = false
      }
    }, 1500)
    return () => window.clearTimeout(temps)
  }, [token, modo, registros, lang, t.eventoPrivado, revisarError])

  return null
}
