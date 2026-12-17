// Tarjeta de una tarea del cole y sus piezas (pasos y Pendiente · Iniciado · Completado).
// La usan Ahèrs (sección Cole) y el Inicio de TUTOR-ia, para que se vean y se toquen igual (decisión 0042).
import clsx from 'clsx'
import { ChevronDown, Plus } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../data/store'
import { leePaso, type Aher, type EstadoSimple, type Importancia, type Paso } from '../data/types'
import { diasDesdeHoy, fechaCorta } from '../lib/fechas'
import { useI18n } from '../lib/i18n'
import { useNombreImportancia } from '../lib/importancia'
import type { useArrastre } from '../lib/useArrastre'
import { Asa } from './Arrastre'

type Arrastre = ReturnType<typeof useArrastre>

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
  const colores = ['var(--color-ink)', '#a55806', 'var(--mp-verde)']
  return (
    <div className={clsx('flex gap-1 rounded-full bg-ink/[0.05] p-1', className)} role="group" aria-label={t.mpProceso}>
      {([0, 1, 2] as EstadoSimple[]).map((v) => (
        <button key={v} type="button" onClick={() => onCambiar(v)} aria-pressed={valor === v}
          className={clsx('min-h-10 min-w-0 flex-1 rounded-full px-0.5 text-xs font-semibold', valor === v ? 'text-white shadow-sm' : 'text-muted')}
          style={valor === v ? { background: colores[v] } : undefined}>
          {t.mpEstadosSimples[v]}
        </button>
      ))}
    </div>
  )
}

const CLASE_IMPORTANCIA: Record<Importancia, string> = {
  3: 'bg-(--mp-acento) text-white',
  2: 'bg-(--mp-acento)/15 text-[#b34512]',
  1: 'bg-(--mp-verde)/12 text-(--mp-verde)',
}

/** Píldora de la importancia de una tarea; sin importancia, nada. */
export function PildoraImportancia({ valor, className }: { valor?: Importancia; className?: string }) {
  const nombre = useNombreImportancia()
  const { t } = useI18n()
  if (!valor) return null
  return (
    <span className={clsx('flex min-h-8 items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold', CLASE_IMPORTANCIA[valor], className)} title={t.mpImportancia}>
      <span aria-hidden>{'!'.repeat(valor)}</span> {nombre(valor)}
    </span>
  )
}

/** Contraer o desplegar una tarjeta larga (decisión 0050): solo si tiene cosas que hacer o notas que ocultar. */
export function BotonPlegar({ plegado, onCambiar }: { plegado?: boolean; onCambiar: (plegado: boolean) => void }) {
  const { t } = useI18n()
  const etiqueta = plegado ? t.mpDesplegar : t.mpPlegar
  return (
    <button type="button" onClick={() => onCambiar(!plegado)} aria-expanded={!plegado} aria-label={etiqueta} title={etiqueta}
      className="-mt-1 grid size-11 shrink-0 place-items-center rounded-xl text-muted active:bg-ink/[0.06]">
      <ChevronDown size={20} className={clsx('transition-transform', plegado && '-rotate-90')} aria-hidden />
    </button>
  )
}

/** Lo que queda a la vista de una tarjeta contraída: cuántas cosas hay hechas y si tiene notas. */
export function ResumenPlegado({ pasos, notas, className }: { pasos?: Paso[]; notas?: string; className?: string }) {
  const { t } = useI18n()
  if (!pasos?.length && !notas) return null
  const hechos = pasos?.filter((p) => p.hecho).length ?? 0
  return (
    <p className={clsx('text-sm text-muted', className)}>
      {!!pasos?.length && <span className="tabular-nums">☑️ {hechos}/{pasos.length} · {t.mpPasos.toLowerCase()}</span>}
      {!!pasos?.length && notas && ' · '}
      {notas && <span>📝 {t.mpNotas.toLowerCase()}</span>}
    </p>
  )
}

/** Sense · Baisha · Mejana · Nauta, en los editores. */
export function SelectorImportancia({ valor, onCambiar }: { valor?: Importancia; onCambiar: (v: Importancia | undefined) => void }) {
  const nombre = useNombreImportancia()
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {([undefined, 1, 2, 3] as const).map((v) => (
        <button key={v ?? 0} type="button" onClick={() => onCambiar(v)} aria-pressed={valor === v}
          className={clsx('min-h-11 rounded-xl border px-1 text-sm font-semibold', valor === v ? (v ? clsx('border-transparent', CLASE_IMPORTANCIA[v]) : 'border-ink bg-ink text-white') : 'border-line bg-surface')}>
          {v ? `${'!'.repeat(v)} ` : ''}{nombre(v)}
        </button>
      ))}
    </div>
  )
}

/** Una tarea del cole (un Ahèr de la Agenda) como tarjeta, igual que las demás secciones. */
export function TarjetaCole({ a, onEditar, arrastre }: { a: Aher; onEditar: (a: Aher) => void; arrastre?: Arrastre }) {
  const { t, lang } = useI18n()
  const { guardarAher } = useStore()
  const estado: EstadoSimple = a.completado ? 2 : a.iniciado ? 1 : 0
  const tarde = !a.completado && a.fecha && diasDesdeHoy(a.fecha) < 0
  const marca = arrastre?.tarjeta(a.id)
  return (
    <article {...marca} className={clsx('min-w-0 rounded-3xl border border-line bg-surface p-3.5 wrap-anywhere shadow-[0_1px_0_rgba(0,0,0,.03)]', marca?.className)}>
      <div className="flex items-start gap-3">
        <button onClick={() => onEditar(a)} className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ink/[0.05] text-2xl" aria-label={t.mpEditar}>🎒</button>
        <button onClick={() => onEditar(a)} className="min-w-0 flex-1 pt-0.5 text-left">
          <h3 className={clsx('leading-snug font-semibold', a.completado && 'text-muted line-through')}>{a.texto || '—'}</h3>
          {a.fecha && <p className={clsx('text-sm', tarde ? 'text-danger' : 'text-muted')}>{[fechaCorta(a.fecha, lang), a.hora].filter(Boolean).join(' · ')}</p>}
        </button>
        {!!a.pasos?.length && <BotonPlegar plegado={a.plegado} onCambiar={(plegado) => guardarAher({ ...a, plegado: plegado || undefined })} />}
        {arrastre && <Asa etiqueta={t.mpArrastrar} {...arrastre.asa(a.id)} />}
      </div>
      {a.importancia && <div className="mt-2 flex"><PildoraImportancia valor={a.importancia} /></div>}
      {a.plegado && a.pasos?.length
        ? <ResumenPlegado className="mt-2" pasos={a.pasos} />
        : <ListaPasos className="mt-2" pasos={a.pasos} onCambiar={(pasos) => guardarAher({ ...a, pasos })} />}
      <SelectorEstado className="mt-3" valor={estado} onCambiar={(v) => guardarAher({ ...a, completado: v === 2, iniciado: v === 1 || undefined })} />
    </article>
  )
}
