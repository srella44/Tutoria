// «Inici»: horario en curso, captura directa, citas, pòst-its y tareas de la escuela.
import clsx from 'clsx'
import { Backpack, CalendarClock, ChevronRight, FileLock2, NotebookPen, StickyNote } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Ajustes } from '../components/Ajustes'
import { FormAher } from '../components/Formularios'
import { MarcaTutoria } from '../components/MarcaTutoria'
import { Postits } from '../components/Postits'
import { TarjetaCole } from '../components/TarjetaCole'
import type { TipusCaptura } from '../components/QuickCapture'
import { useStore } from '../data/store'
import { citaProtegida, citaRealizada, esTarea, type Aher } from '../data/types'
import { ocurreEnDia } from '../lib/calendario'
import { diaLocal, diasDesdeHoy, fechaCorta, hora } from '../lib/fechas'
import { listarMesGoogle, type EventoGoogle } from '../lib/googleCalendar'
import { useGoogleCalendar } from '../lib/GoogleCalendarProvider'
import { ahoraYDespues } from '../lib/horario'
import { useI18n } from '../lib/i18n'
import { useAhora } from '../lib/useAhora'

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
  const ahora = useAhora()
  const hoy = diaLocal(ahora)
  const anyo = ahora.getFullYear()
  const mesActual = ahora.getMonth()
  const [google, setGoogle] = useState<EventoGoogle[]>([])

  // Consultar el mes una vez, sin volver a pedir el calendario cada minuto.
  useEffect(() => {
    if (!conexion) return
    const control = new AbortController()
    const mes = new Date(anyo, mesActual, 1)
    listarMesGoogle(conexion.token, mes, control.signal).then(setGoogle, (e) => {
      if (!control.signal.aborted) revisarError(e)
    })
    return () => control.abort()
  }, [conexion, anyo, mesActual, revisarError])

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
      titulo: citaProtegida(r) ? t.eventoPrivado : r.titulo || tipo[r.tipo],
      detalle: citaProtegida(r) ? undefined : r.alumnoIds.map(nombre).join(', ') || undefined,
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
  const resumen = (xs: typeof clase.ahora) => {
    const mismaFranja = xs.every((x) => x.inicio === xs[0].inicio && x.fin === xs[0].fin)
    return [...xs]
      .sort((a, b) => Number(b.quien === 'mia') - Number(a.quien === 'mia'))
      .map((x) => (
        <span key={x.id} className="block">
          {x.quien !== 'conjunta' && <span className="font-semibold text-accent-soft">{x.quien === 'mia' ? t.yo : t.laClase} · </span>}
          {x.materia}
          {!mismaFranja && <span className="text-sm font-normal"> ({x.inicio} – {x.fin})</span>}
        </span>
      ))
  }
  const enCurso = clase.ahora.length > 0
  const principal = enCurso ? clase.ahora : clase.despues
  const franja = principal[0]

  return (
    <div className="pt-safe mx-auto max-w-3xl px-4">
      <header className="flex items-center justify-between gap-3 pt-3">
        <MarcaTutoria className="h-6 w-auto text-ink min-[355px]:h-7 md:hidden" />
        <span className="ml-auto truncate text-sm font-medium text-muted">{[...curso.grupos, curso.anyo].join(' · ')}</span>
        <Ajustes />
      </header>
      <div className="mt-2 mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t.bonDia}</h1>
        <span className="text-sm font-semibold text-muted capitalize">{fechaCorta(hoy, lang)}</span>
      </div>

      <Link to="/horario" className="panel-app block rounded-3xl bg-petroleo px-4 py-3 text-white sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {franja && <span className="flex items-center gap-2 text-sm font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-petroleo">
              {enCurso && <span className="size-1.5 rounded-full bg-accent" aria-hidden />}
              {enCurso ? t.ahora : t.despues}
            </span>
            {principal.every((s) => s.inicio === franja.inicio && s.fin === franja.fin) && `${franja.inicio} – ${franja.fin}`}
          </span>}
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            <CalendarClock size={17} aria-hidden />{t.horario}<ChevronRight size={16} aria-hidden />
          </span>
        </div>
        {franja ? (
          <span className="mt-1.5 block text-xl leading-snug font-bold tracking-tight wrap-anywhere">
            {resumen(principal)}
          </span>
        ) : horario.length > 0 && <span className="mt-1 block font-medium">{clase.hayClase ? t.finClasesHoy : t.sinClasesHoy}</span>}
        {enCurso && clase.despues.length > 0 && (
          <span className="mt-3 flex flex-wrap gap-x-2 gap-y-0.5 border-t border-white/20 pt-2.5 text-sm">
            <span className="font-semibold text-accent-soft">{t.despues} · {clase.despues[0].inicio}</span>
            <span className="min-w-32 flex-1 wrap-anywhere">{resumen(clase.despues)}</span>
          </span>
        )}
      </Link>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button onClick={() => abrirCaptura({ tipo: 'observacion' })}
          className="accion-coral flex min-h-12 items-center justify-center gap-2 rounded-2xl px-2 text-sm font-bold">
          <NotebookPen size={19} aria-hidden />{tipo.observacion}
        </button>
        <button onClick={() => abrirCaptura({ tipo: 'postit' })}
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-2 text-sm font-bold text-accent hover:border-accent">
          <StickyNote size={19} aria-hidden />{t.postitNau}
        </button>
      </div>

      <section className="mt-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="flex items-center gap-2 text-base font-bold">{t.hoy}
            {items.length > 0 && <span className="rounded-full bg-accent-soft px-2 text-xs leading-5 text-accent">{items.length}</span>}
          </h2>
          <Link to="/agenda" className="flex min-h-11 items-center gap-1 text-sm font-semibold text-accent">{t.agenda}<ChevronRight size={16} aria-hidden /></Link>
        </div>
        <div className="panel-app overflow-hidden rounded-2xl border border-line bg-surface">
          {items.length === 0 ? (
            <p className="px-4 py-3.5 text-sm text-muted">{t.sinEventosHoy}</p>
          ) : (
            <ul className="divide-y divide-line">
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
                      <span className="line-clamp-2 font-semibold wrap-anywhere">{it.titulo}</span>
                      {it.detalle && <span className="block truncate text-sm text-muted">{it.detalle}</span>}
                    </span>
                  </>
                )
                return (
                  <li key={`${it.origen}-${it.id}`}>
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
        </div>
      </section>

      <Postits />

      {tareasCole.length > 0 && (
        <section className="mis-pendents mt-5">
          <h2 className="flex items-center gap-2 px-1 pb-2.5 text-base font-bold">
            <Backpack size={18} className="text-accent" aria-hidden />{t.mpCole}
            <span className="rounded-full bg-accent-soft px-2 text-xs leading-5 text-accent">{tareasCole.length}</span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">{tareasCole.map((a) => <TarjetaCole key={a.id} a={a} onEditar={setEditant} />)}</div>
        </section>
      )}
      {editant && <FormAher aher={editant} onClose={() => setEditant(undefined)} />}

      {import.meta.env.VITE_SINGLEFILE && (
        <Link to="/informes" className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
          <FileLock2 size={20} className="text-accent" aria-hidden />
          <span className="flex-1 font-medium">{t.historialReuniones}</span>
          <ChevronRight size={16} className="text-muted" aria-hidden />
        </Link>
      )}
    </div>
  )
}
