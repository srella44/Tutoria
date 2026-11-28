// Agenda: elegir qué calendarios de la cuenta de Google conectada se ven (el propio, el del centro, festivos…).
// La elección se guarda en este dispositivo (decisión 0025).
import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { calendariVisible, guardarTriats, listarCalendariosGoogle, nomCalendari, type CalendarioGoogle } from '../lib/googleCalendar'
import { useI18n } from '../lib/i18n'

export function CalendarisGoogle({ token, onCanvi }: { token: string; onCanvi: () => void }) {
  const { t } = useI18n()
  const [calendaris, setCalendaris] = useState<CalendarioGoogle[]>()
  const [visibles, setVisibles] = useState<Set<string>>(new Set())
  useEffect(() => {
    const peticion = new AbortController()
    listarCalendariosGoogle(token, peticion.signal).then((cs) => {
      if (peticion.signal.aborted) return
      // El principal primero; luego por nombre.
      const ordenats = [...cs].sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)) || nomCalendari(a).localeCompare(nomCalendari(b)))
      setCalendaris(ordenats)
      setVisibles(new Set(ordenats.filter(calendariVisible).map((c) => c.id)))
    }, () => undefined)
    return () => peticion.abort()
  }, [token])
  if (!calendaris || calendaris.length < 2) return null
  const canviar = (id: string) => {
    const nous = new Set(visibles)
    if (nous.has(id)) nous.delete(id)
    else nous.add(id)
    setVisibles(nous)
    guardarTriats(calendaris, nous)
    onCanvi()
  }
  return (
    <fieldset className="mt-2">
      <legend className="mb-1.5 text-xs font-semibold text-muted">{t.calendarisVisibles}</legend>
      <div className="flex flex-wrap gap-1.5">
        {calendaris.map((c) => {
          const on = visibles.has(c.id)
          return (
            <button key={c.id} type="button" onClick={() => canviar(c.id)} aria-pressed={on}
              className={`inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border px-3 text-sm ${on ? 'border-accent bg-accent-soft font-semibold text-ink' : 'border-line bg-surface text-muted'}`}>
              <span className="grid size-4 shrink-0 place-items-center rounded-full" style={{ background: on ? (c.backgroundColor ?? 'var(--color-accent)') : 'transparent', border: `2px solid ${c.backgroundColor ?? 'var(--color-accent)'}` }} aria-hidden>
                {on && <Check size={10} className="text-white" strokeWidth={3} />}
              </span>
              <span className="truncate">{c.primary ? `${nomCalendari(c)} · ${t.calendariPrincipal}` : nomCalendari(c)}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
