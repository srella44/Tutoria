// «Inici»: lo de ahora (horario), los post-its y lo de hoy (Aué). Las secciones están en la barra inferior,
// siempre visible (decisión 0030).
import clsx from 'clsx'
import { CalendarClock, ChevronRight, FileLock2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Ajustes } from '../components/Ajustes'
import { FormAher } from '../components/Formularios'
import { MarcaTutoria } from '../components/MarcaTutoria'
import { Postits } from '../components/Postits'
import { TarjetaCole } from '../components/TarjetaCole'
import type { TipusCaptura } from '../components/QuickCapture'
import { useStore } from '../data/store'
import { citaRealizada, esTarea, type Aher } from '../data/types'
import { ocurreEnDia } from '../lib/calendario'
import { diaLocal, diasDesdeHoy, fechaCorta, hora } from '../lib/fechas'
import { listarMesGoogle, type EventoGoogle } from '../lib/googleCalendar'
import { useGoogleCalendar } from '../lib/GoogleCalendarProvider'
import { ahoraYDespues } from '../lib/horario'
import { useI18n } from '../lib/i18n'

interface ItemDia {
  id: string
  hora?: string // HH:MM; sin hora = todo el día
  titulo: string
  detalle?: string
  origen: 'tutoria' | 'google' | 'aher'
  to?: string
}

export function Inicio() {
  const { t, lang, tipo } = useI18n()
  const { abrirCaptura } = useOutletContext<{ abrirCaptura: (o?: { tipo?: TipusCaptura }) => void }>()
  const { registros, ahers, alumnos, curso, horario } = useStore()
  const { conexion, revisarError } = useGoogleCalendar()
  const [ahora] = useState(() => new Date())
  const hoy = diaLocal(ahora)
  const [google, setGoogle] = useState<EventoGoogle[]>([])

  useEffect(() => {
    if (!conexion) return
    const control = new AbortController()
    const mes = new Date(ahora.getFullYear(), ahora.getMonth(), 1)
    listarMesGoogle(conexion.token, mes, control.signal).then(setGoogle, (e) => {
      if (!control.signal.aborted) revisarError(e)
    })
    return () => control.abort()
  }, [conexion, ahora, revisarError])

  const nombre = (id: string) => alumnos.find((a) => a.id === id)?.nombre ?? '?'
  const citasHoy = registros.filter((r) => r.programada && !citaRealizada(r) && diasDesdeHoy(r.fecha) === 0)
  // Tareas del cole: las mismas que en Ahèrs, con Pendiente · Iniciado · Completado (decisión 0042).
  // Primero las que tienen fecha (la más cercana arriba) y después las que no.
  const tareasCole = ahers
    .filter((a) => esTarea(a) && !a.completado && !a.responsable)
    .sort((a, b) => (a.fecha ? 0 : 1) - (b.fecha ? 0 : 1) || (a.fecha ?? '').localeCompare(b.fecha ?? '') || (a.hora ?? '').localeCompare(b.hora ?? ''))
  const [editant, setEditant] = useState<Aher>()
  const anotacionsHoy = ahers.filter((a) => a.clase && a.clase !== 'postit' && !a.responsable && a.fecha && diasDesdeHoy(a.fecha) === 0)

  const items: ItemDia[] = [
    ...citasHoy.map((r) => ({
      id: r.id,
      hora: hora(r.fecha),
      titulo: r.titulo || tipo[r.tipo],
      detalle: r.alumnoIds.map(nombre).join(', ') || undefined,
      origen: 'tutoria' as const,
      to: `/reunion/${r.id}`,
    })),
    ...(conexion ? google : [])
      .filter((e) => ocurreEnDia(e, hoy) && !e.extendedProperties?.private?.tutoriaRegistro)
      .map((e) => ({
        id: e.id,
        hora: e.start.dateTime ? hora(e.start.dateTime) : undefined,
        titulo: e.summary || 'Google Calendar',
        detalle: 'Google Calendar',
        origen: 'google' as const,
      })),
    ...anotacionsHoy.map((a) => ({ id: a.id, hora: a.hora, titulo: a.texto, detalle: a.clase === 'data' ? t.dataCors : t.notaAgenda, origen: 'aher' as const, to: '/agenda' })),
  ]
  items.sort((a, b) => (a.hora ?? '').localeCompare(b.hora ?? ''))

  const clase = ahoraYDespues(horario, ahora)
  const resumen = (xs: typeof clase.ahora) => [...xs]
    .sort((a, b) => (a.quien === 'mia' ? -1 : 0) - (b.quien === 'mia' ? -1 : 0))
    .map((x) => (x.quien === 'conjunta' ? x.materia : `${x.quien === 'mia' ? t.yo : t.laClase}: ${x.materia}`))
    .join(' · ')
  const lineaHorario = clase.ahora.length
    ? `${t.ahora}: ${resumen(clase.ahora)} (${t.hasta} ${clase.ahora[0].fin})`
    : clase.despues.length
      ? `${t.despues}: ${resumen(clase.despues)} · ${clase.despues[0].inicio}`
      : clase.hayClase || !horario.length ? '' : t.sinClasesHoy

  return (
    <div className="pt-safe mx-auto max-w-3xl px-4">
      <header className="flex items-center justify-between gap-3 pt-5">
        <MarcaTutoria className="h-9 w-auto text-ink md:invisible" />
        <Ajustes />
      </header>
      <p className="mt-4 text-sm font-medium capitalize text-muted">
        {fechaCorta(ahora.toISOString(), lang)} · {curso.anyo}
      </p>
      <h1 className="text-3xl leading-tight font-bold tracking-tight">{t.bonDia}</h1>

      <Link to="/horario" className="mt-4 flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2.5 hover:border-accent">
        <CalendarClock size={20} className="shrink-0 text-accent" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{t.horario}</span>
          {lineaHorario && <span className="block truncate text-sm text-muted">{lineaHorario}</span>}
        </span>
        <ChevronRight size={16} className="text-muted" aria-hidden />
      </Link>

      <Postits onNuevo={() => abrirCaptura({ tipo: 'postit' })} />

      {/* Aué: lo de hoy, de Tutoria y de Google Calendar */}
      <section className="mt-5 rounded-2xl border border-line bg-surface">
        {/* Solo informa de hoy: a la Agenda se entra por su botón, para no tener dos entradas iguales. */}
        <h2 className="px-4 pt-3 pb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.hoy}</h2>
        {items.length === 0 ? (
          <p className="px-4 pb-4 text-sm text-muted">{t.nadaPendiente}</p>
        ) : (
          <ul className="pb-1">
            {items.map((it) => {
              const fila = (
                <>
                  <span className="w-14 shrink-0 text-[15px] font-semibold tabular-nums">{it.hora ?? '—'}</span>
                  <span
                    className={clsx(
                      'h-8 w-1 shrink-0 rounded-full',
                      it.origen === 'google' ? 'bg-line' : it.origen === 'aher' ? 'bg-coral-accion' : 'bg-accent',
                    )}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{it.titulo}</span>
                    {it.detalle && <span className="block truncate text-xs text-muted">{it.detalle}</span>}
                  </span>
                </>
              )
              return (
                <li key={`${it.origen}-${it.id}`} className="border-t border-line">
                  {it.to ? (
                    <Link to={it.to} state={{ desdeTutoria: true }} className="flex items-center gap-3 px-4 py-2.5">
                      {fila}
                      <ChevronRight size={16} className="text-muted" aria-hidden />
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 px-4 py-2.5">{fila}</div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {tareasCole.length > 0 && (
        <section className="mis-pendents mt-5">
          <div className="flex items-center justify-between gap-3 px-1 pb-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted"><span aria-hidden>🎒</span>{t.mpCole}</h2>
            <Link to="/agenda" className="flex items-center gap-1 text-sm text-muted">{t.agenda}<ChevronRight size={15} aria-hidden /></Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">{tareasCole.map((a) => <TarjetaCole key={a.id} a={a} onEditar={setEditant} />)}</div>
        </section>
      )}
      {editant && <FormAher aher={editant} onClose={() => setEditant(undefined)} />}

      {import.meta.env.VITE_SINGLEFILE && (
        <Link to="/informes" className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
          <FileLock2 size={20} className="text-accent" aria-hidden />
          <span className="flex-1 font-medium">{t.bancoInformes}</span>
          <ChevronRight size={16} className="text-muted" aria-hidden />
        </Link>
      )}
    </div>
  )
}
