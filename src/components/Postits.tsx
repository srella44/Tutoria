// Pòst-its de Inici: recordatorios muy visuales (decisión 0030). Son Ahèrs con clase «postit»:
// se cifran y sincronizan como el resto. Se crean con el «+» y se quitan con la marca de hecho.
import clsx from 'clsx'
import { Check, Pin, Plus } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../data/store'
import { COLORES_POSTIT, esPostit, type Aher, type ColorPostit } from '../data/types'
import { diaLocal, fechaCorta } from '../lib/fechas'
import { useI18n } from '../lib/i18n'
import { Campo, claseInput, claseTextarea, Hoja } from './Hoja'

const MAXIMO = 6
// Un giro pequeño y estable por posición: parecen pegados a mano, sin bailar al redibujar.
const GIROS = [-1.2, 0.9, -0.6, 1.3, -1, 0.7]

export function Postits({ onNuevo }: { onNuevo: () => void }) {
  const { t, lang } = useI18n()
  const { ahers, alumnos, guardarAher } = useStore()
  const [todos, setTodos] = useState(false)
  const [editando, setEditando] = useState<Aher>()
  const hoy = diaLocal(new Date())

  // Primero los que tienen fecha (los más cercanos), después los demás, del más nuevo al más antiguo.
  const lista = ahers
    .filter((a) => esPostit(a) && !a.completado)
    .sort((a, b) => (a.fecha && b.fecha ? a.fecha.localeCompare(b.fecha) : a.fecha ? -1 : b.fecha ? 1 : 0))
  const visibles = todos ? lista : lista.slice(0, MAXIMO)
  // Solo iniciales: Inici puede verse con niños delante o proyectada.
  const iniciales = (id?: string) => {
    const a = id ? alumnos.find((x) => x.id === id) : undefined
    return a ? `${a.nombre.charAt(0)}. ${a.apellidos.charAt(0)}.` : ''
  }

  return (
    <section className="mt-5">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-muted">
          <Pin size={15} aria-hidden /> {t.postits}
        </h2>
        {lista.length > MAXIMO && (
          <button onClick={() => setTodos((x) => !x)} className="min-h-9 px-1 text-sm font-semibold text-accent">
            {todos ? t.veirMens : `${t.veirToti} (${lista.length})`}
          </button>
        )}
      </div>

      {lista.length === 0 ? (
        <button
          onClick={onNuevo}
          className="flex min-h-20 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line px-4 text-sm text-muted hover:border-accent"
        >
          <Plus size={18} aria-hidden /> {t.postitVueit}
        </button>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {visibles.map((p, i) => {
            const vencido = p.fecha && p.fecha < hoy
            return (
              <li
                key={p.id}
                data-color={p.color ?? 'miel'}
                className="relative flex min-h-28 flex-col rounded-2xl shadow-sm"
                style={{ background: 'var(--seccion-fondo)', color: 'var(--seccion-tinta)', transform: `rotate(${GIROS[i % GIROS.length]}deg)` }}
              >
                <button type="button" onClick={() => setEditando(p)} className="flex flex-1 flex-col p-3 pr-11 text-left">
                  <span className="line-clamp-5 whitespace-pre-wrap text-[15px] leading-snug font-semibold">{p.texto}</span>
                  {(p.alumnoId || p.fecha) && (
                    <span className="mt-auto flex justify-between gap-2 pt-2 text-xs opacity-85">
                      <span>{iniciales(p.alumnoId)}</span>
                      {p.fecha && <span className={clsx(vencido && 'font-bold text-danger')}>{p.fecha === hoy ? t.hoy : fechaCorta(p.fecha, lang)}</span>}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => guardarAher({ ...p, completado: true })}
                  aria-label={t.hecho}
                  title={t.hecho}
                  className="absolute top-0 right-0 grid size-11 place-items-center rounded-2xl opacity-70 hover:opacity-100"
                >
                  <span className="grid size-6 place-items-center rounded-full border-2 border-current"><Check size={14} aria-hidden /></span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {editando && <FormPostit postit={editando} onClose={() => setEditando(undefined)} />}
    </section>
  )
}

function FormPostit({ postit, onClose }: { postit: Aher; onClose: () => void }) {
  const { t } = useI18n()
  const { alumnosActivos, guardarAher, borrarAher } = useStore()
  const [texto, setTexto] = useState(postit.texto)
  const [color, setColor] = useState<ColorPostit>(postit.color ?? 'miel')
  const [alumnoId, setAlumnoId] = useState(postit.alumnoId ?? '')
  const [fecha, setFecha] = useState(postit.fecha ?? '')
  const [borrar, setBorrar] = useState(false)
  const alumnos = [...alumnosActivos].sort((a, b) => (a.numeroLista ?? 999) - (b.numeroLista ?? 999) || a.nombre.localeCompare(b.nombre))

  return (
    <Hoja
      titulo={t.postit}
      onClose={onClose}
      puedeGuardar={texto.trim() !== ''}
      onGuardar={() => {
        guardarAher({ ...postit, texto: texto.trim(), color, alumnoId: alumnoId || undefined, fecha: fecha || undefined })
        onClose()
      }}
      pie={
        <button
          type="button"
          onClick={() => (borrar ? (borrarAher(postit.id), onClose()) : setBorrar(true))}
          className={`min-h-11 rounded-xl border border-danger px-3 text-sm text-danger ${borrar ? 'bg-danger-soft font-semibold' : ''}`}
        >
          {borrar ? t.tocaConfirmar : t.borrar}
        </button>
      }
    >
      <Campo label={t.texto}>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={4} className={claseTextarea} />
      </Campo>
      <div role="radiogroup" aria-label={t.colorPostit}>
        <span className="mb-1 block text-xs font-semibold uppercase text-muted">{t.colorPostit}</span>
        <div className="flex gap-3">
          {COLORES_POSTIT.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={c} data-color={c} onClick={() => setColor(c)}
              className={clsx('size-11 rounded-full border-2', color === c ? 'border-ink' : 'border-transparent')}
              style={{ background: 'var(--seccion-fondo)' }} />
          ))}
        </div>
      </div>
      <Campo label={t.alumneOpcional}>
        <select value={alumnoId} onChange={(e) => setAlumnoId(e.target.value)} className={claseInput}>
          <option value="">{t.cap}</option>
          {alumnos.map((a) => <option key={a.id} value={a.id}>{a.nombre} {a.apellidos}</option>)}
        </select>
      </Campo>
      <Campo label={t.dataOpcional}>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={claseInput} />
      </Campo>
    </Hoja>
  )
}
