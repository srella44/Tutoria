// Tarjeta de una tarea del cole y sus piezas (pasos y Pendiente · Iniciado · Completado).
// La usan Ahèrs (sección Cole) y el Inicio de TUTOR-ia, para que se vean y se toquen igual (decisión 0042).
import clsx from 'clsx'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../data/store'
import { leePaso, type Aher, type EstadoSimple, type Paso } from '../data/types'
import { diasDesdeHoy, fechaCorta } from '../lib/fechas'
import { useI18n } from '../lib/i18n'

/** Cosas dentro de una tarea («100 imanes»), cada una con su casilla. Con onAnadir, también se pueden añadir aquí. */
export function ListaPasos({ pasos, onCambiar, conAnadir, className }: { pasos?: Paso[]; onCambiar: (p: Paso[] | undefined) => void; conAnadir?: boolean; className?: string }) {
  const { t } = useI18n()
  const [nuevo, setNuevo] = useState('')
  if (!pasos?.length && !conAnadir) return null
  const hechos = pasos?.filter((p) => p.hecho).length ?? 0
  return (
    <div className={className}>
      {!!pasos?.length && (
        <ul className="space-y-0.5">
          {pasos.map((p) => (
            <li key={p.id}>
              <label className="flex min-h-8 items-start gap-2.5 text-[15px]">
                <input type="checkbox" checked={p.hecho} className="mt-0.5 size-[18px] shrink-0 accent-(--mp-verde)"
                  onChange={() => onCambiar(pasos.map((x) => x.id === p.id ? { ...x, hecho: !x.hecho } : x))} />
                <span className={p.hecho ? 'text-muted line-through' : undefined}>{p.cantidad && <b className="tabular-nums">{p.cantidad} </b>}{p.texto}</span>
              </label>
            </li>
          ))}
          {pasos.length > 1 && <li className="pl-7 text-xs text-muted tabular-nums">{hechos}/{pasos.length}</li>}
        </ul>
      )}
      {conAnadir && (
        <form className="mt-1 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const p = leePaso(nuevo); if (p) { onCambiar([...(pasos ?? []), p]); setNuevo('') } }}>
          <Plus size={16} className="shrink-0 text-muted" aria-hidden />
          <input value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder={t.mpNuevoPaso} aria-label={t.mpNuevoPaso}
            className="h-9 min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          {nuevo.trim() && <button className="rounded-full bg-ink px-3 py-1 text-sm font-semibold text-white">{t.guardar}</button>}
        </form>
      )}
    </div>
  )
}

/** Pendiente · Iniciado · Completado, para Cole, Día a día y Emma. */
export function SelectorEstado({ valor, onCambiar, className }: { valor: EstadoSimple; onCambiar: (v: EstadoSimple) => void; className?: string }) {
  const { t } = useI18n()
  const colores = ['var(--color-ink)', '#f59e0b', 'var(--mp-verde)']
  return (
    <div className={clsx('flex gap-1 rounded-full bg-ink/[0.05] p-1', className)} role="group" aria-label={t.mpProceso}>
      {([0, 1, 2] as EstadoSimple[]).map((v) => (
        <button key={v} type="button" onClick={() => onCambiar(v)} aria-pressed={valor === v}
          className={clsx('min-h-8 flex-1 rounded-full px-2 text-[13px] font-semibold', valor === v ? 'text-white shadow-sm' : 'text-muted')}
          style={valor === v ? { background: colores[v] } : undefined}>
          {t.mpEstadosSimples[v]}
        </button>
      ))}
    </div>
  )
}

/** Una tarea del cole (un Ahèr de la Agenda) como tarjeta, igual que las demás secciones. */
export function TarjetaCole({ a, onEditar }: { a: Aher; onEditar: (a: Aher) => void }) {
  const { t, lang } = useI18n()
  const { guardarAher } = useStore()
  const estado: EstadoSimple = a.completado ? 2 : a.iniciado ? 1 : 0
  const tarde = !a.completado && a.fecha && diasDesdeHoy(a.fecha) < 0
  return (
    <article className="rounded-3xl border border-line bg-surface p-3.5 shadow-[0_1px_0_rgba(0,0,0,.03)]">
      <div className="flex items-start gap-3">
        <button onClick={() => onEditar(a)} className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ink/[0.05] text-2xl" aria-label={t.mpEditar}>🎒</button>
        <button onClick={() => onEditar(a)} className="min-w-0 flex-1 pt-0.5 text-left">
          <h3 className={clsx('leading-snug font-semibold', a.completado && 'text-muted line-through')}>{a.texto || '—'}</h3>
          {a.fecha && <p className={clsx('text-sm', tarde ? 'text-danger' : 'text-muted')}>{[fechaCorta(a.fecha, lang), a.hora].filter(Boolean).join(' · ')}</p>}
        </button>
      </div>
      <ListaPasos className="mt-2" pasos={a.pasos} onCambiar={(pasos) => guardarAher({ ...a, pasos })} />
      <SelectorEstado className="mt-3" valor={estado} onCambiar={(v) => guardarAher({ ...a, completado: v === 2, iniciado: v === 1 || undefined })} />
    </article>
  )
}
