// Registre nau: todo lo que se apunta entra por aquí. Primero el tipo (alumnado o agenda) y el formulario se adapta.
// Objetivo: 5 segundos. Recuerda el último tipo; desde la ficha entra en Observacion con el alumno marcado
// y desde la Agenda trae el día que se está mirando (decisión 0021).
import clsx from 'clsx'
import { AlertTriangle, Building2, ChevronDown, ChevronLeft, Ear, Eye, Flag, GraduationCap, Handshake, Layers, ListChecks, MessageSquare, Pin, Search, StickyNote, Users, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useStore } from '../data/store'
import { COLORES_POSTIT, tiposAmassada, tiposClaustre, type ColorPostit, type TipoRegistro } from '../data/types'
import { NuevaReunion } from '../pages/Reuniones'
import { diaLocal } from '../lib/fechas'
import { useI18n } from '../lib/i18n'
import { BotoTreureHora } from './Hoja'

export type TipusCaptura = 'postit' | 'observacion' | 'incidencia' | 'comunicacion' | 'nota' | 'aher' | 'data'
const ALUMNAT: TipusCaptura[] = ['observacion', 'incidencia', 'comunicacion']
const AGENDA: TipusCaptura[] = ['nota', 'aher', 'data']
const ICONES = { postit: Pin, observacion: Eye, incidencia: AlertTriangle, comunicacion: MessageSquare, nota: StickyNote, aher: ListChecks, data: Flag }
// Citas que se crean desde aquí (abren el alta de Amassades o Claustre con el tipo ya elegido).
const AMASSADES: { tipo: TipoRegistro; icona: typeof Eye }[] = [
  { tipo: 'reunionFamilia', icona: Handshake }, { tipo: 'teEscoti', icona: Ear }, { tipo: 'reunionEap', icona: Users },
]
const CLAUSTRE: { tipo: TipoRegistro; icona: typeof Eye }[] = [
  { tipo: 'claustro', icona: Building2 }, { tipo: 'ciclo', icona: Layers }, { tipo: 'mentoria', icona: GraduationCap },
]
// Preferencia de uso, sin datos personales.
const CLAU_DARRER = 'tutoria-darrer-tipus'

const llegirDarrer = (): TipusCaptura | null => {
  try {
    const v = localStorage.getItem(CLAU_DARRER)
    return v && ['postit', ...ALUMNAT, ...AGENDA].includes(v as TipusCaptura) ? (v as TipusCaptura) : null
  } catch { return null }
}
const ara = () => { const d = new Date(); return { dia: diaLocal(d), hora: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` } }

export function QuickCapture({ onClose, preset, dia: diaTriat, tipoInicial }: { onClose: () => void; preset?: string[]; dia?: string; tipoInicial?: TipusCaptura }) {
  // Si el día que llega es hoy, se comporta como sin día: fecha y hora de ahora.
  const dia = diaTriat && diaTriat !== ara().dia ? diaTriat : undefined
  const { t, tipo: tipoLabel } = useI18n()
  const { alumnosActivos: alumnos, frases, addRegistro, addAher } = useStore()
  const [tipus, setTipus] = useState<TipusCaptura | null>(() => (preset?.length ? 'observacion' : tipoInicial ?? llegirDarrer()))
  const [sel, setSel] = useState<string[]>(preset ?? [])
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [moment] = useState(ara)
  // Un post-it nace sin fecha (salvo que venga un día de la Agenda).
  const postitInicial = !preset?.length && (tipoInicial ?? llegirDarrer()) === 'postit'
  const [data, setData] = useState(dia ?? (postitInicial ? '' : moment.dia))
  const [hora, setHora] = useState(dia || postitInicial ? '' : moment.hora)
  const [color, setColor] = useState<ColorPostit>('miel')
  // Incidencias: solo van a Pendents si hace falta seguimiento; con fecha, además, un Ahèr ese día.
  const [seguiment, setSeguiment] = useState(false)
  const [dataSeg, setDataSeg] = useState('')
  const esAlumnat = tipus !== null && ALUMNAT.includes(tipus)
  const [cita, setCita] = useState<TipoRegistro | null>(null)
  const esPostit = tipus === 'postit'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const etiqueta = (k: TipusCaptura) => (k === 'postit' ? t.postit : k === 'nota' ? t.notaAgenda : k === 'aher' ? t.aherUn : k === 'data' ? t.dataCors : tipoLabel[k as TipoRegistro])
  const triar = (k: TipusCaptura) => {
    setTipus(k)
    try { localStorage.setItem(CLAU_DARRER, k) } catch { /* sin almacenamiento */ }
    // Para alumnado, «ara» por defecto; para la agenda, el día (y la hora solo si se pone).
    if (ALUMNAT.includes(k)) { if (!data) setData(dia ?? moment.dia); if (!hora) setHora(dia ? '' : moment.hora) } else if (!dia) setHora('')
    // Post-it: sin fecha por defecto y como mucho un alumno.
    if (k === 'postit') { if (!dia) setData(''); setSel((xs) => xs.slice(0, 1)) } else if (!data && k !== 'aher') setData(dia ?? moment.dia)
  }

  const consulta = busqueda.trim().toLocaleLowerCase()
  const ordenats = [...alumnos].sort((a, b) => (a.numeroLista ?? 999) - (b.numeroLista ?? 999) || a.nombre.localeCompare(b.nombre))
  const visibles = ordenats.filter((a) => !consulta || `${a.nombre} ${a.apellidos}`.toLocaleLowerCase().includes(consulta) || String(a.numeroLista ?? '') === consulta)
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : esPostit ? [id] : [...s, id]))
  const puedeGuardar = tipus !== null && texto.trim().length > 0 && (esAlumnat ? sel.length > 0 && data !== '' : esPostit || tipus === 'aher' || data !== '')

  const guardar = () => {
    if (!puedeGuardar || !tipus) return
    if (esPostit) {
      addAher(texto.trim(), data || undefined, { clase: 'postit', color, ...(sel[0] ? { alumnoId: sel[0] } : {}) })
    } else if (esAlumnat) {
      const fecha = new Date(`${data}T${hora || '12:00'}`).toISOString()
      addRegistro({
        tipo: tipus as TipoRegistro,
        fecha,
        alumnoIds: sel,
        texto: texto.trim(),
        etiquetas: [],
        visibilidad: 'normal',
        estado: tipus === 'incidencia' && seguiment ? 'abierto' : undefined,
      })
      if (tipus === 'incidencia' && seguiment && dataSeg) addAher(`${t.seguimentDe} ${sel.map((id) => nom(id)?.nombre).filter(Boolean).join(', ')}`, dataSeg)
    } else {
      addAher(texto.trim(), data || undefined, { ...(data && hora ? { hora } : {}), ...(tipus === 'aher' ? {} : { clase: tipus as 'nota' | 'data' }) })
    }
    onClose()
  }

  const nom = (id: string) => alumnos.find((a) => a.id === id)

  if (cita) {
    const claustre = tiposClaustre.some((x) => x === cita)
    const tipos: readonly TipoRegistro[] = claustre ? tiposClaustre : cita === 'teEscoti' ? ['teEscoti'] : tiposAmassada.filter((x) => x !== 'teEscoti')
    return <NuevaReunion claustre={claustre} tiposReunion={tipos} tipoInicial={cita} diaInicial={dia}
      tituloNueva={claustre ? t.nuevaSesion : t.nuevaReunion} onClose={onClose} />
  }
  const curt: Partial<Record<TipoRegistro, string>> = { reunionFamilia: t.capFamilha, reunionEap: t.capEap }

  return (
    <div className="pt-safe fixed inset-0 z-40 flex flex-col bg-surface">
      <div role="dialog" aria-modal="true" aria-label={t.nuevoRegistro} className="pb-safe min-h-0 w-full flex-1 overflow-y-auto overscroll-contain bg-surface">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-surface px-3 py-3">
          {tipus === null || preset?.length ? (
            <button onClick={onClose} className="grid size-11 place-items-center rounded-full text-muted hover:bg-bg" aria-label={t.cancelar}><X size={22} /></button>
          ) : (
            <button onClick={() => setTipus(null)} className="grid size-11 place-items-center rounded-full text-muted hover:bg-bg" aria-label={t.cambiarTipo}><ChevronLeft size={24} /></button>
          )}
          <span className="min-w-0 truncate font-semibold">{tipus ? etiqueta(tipus) : t.nuevoRegistro}</span>
          {tipus ? (
            <button onClick={guardar} disabled={!puedeGuardar} className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent disabled:opacity-40">{t.guardar}</button>
          ) : <span className="w-11" />}
        </div>

        {tipus === null ? (
          <div className="space-y-5 p-4">
            <button onClick={() => triar('postit')} data-color="miel" className="flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 text-left text-lg font-bold"
              style={{ background: 'var(--seccion-fondo)', color: 'var(--seccion-tinta)' }}>
              <Pin size={26} aria-hidden />{t.postit}
            </button>
            {([[t.alumnado, ALUMNAT, 'text-accent'], [t.agenda, AGENDA, 'text-warn']] as const).map(([titol, llista, color]) => (
              <section key={titol}>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{titol}</h2>
                <div className="grid grid-cols-3 gap-2">
                  {llista.map((k) => {
                    const Icona = ICONES[k]
                    return (
                      <button key={k} onClick={() => triar(k)} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-1 text-sm font-semibold hover:bg-bg">
                        <Icona size={26} className={color} aria-hidden />{etiqueta(k)}
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
            {([[t.reuniones, AMASSADES, 'text-[#7b4f9e]'], [t.claustre, CLAUSTRE, 'text-[#2f6fd0]']] as const).map(([titol, llista, color]) => (
              <section key={titol}>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{titol}</h2>
                <div className="grid grid-cols-3 gap-2">
                  {llista.map(({ tipo: k, icona: Icona }) => (
                    <button key={k} onClick={() => setCita(k)} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-1 text-center text-sm font-semibold hover:bg-bg">
                      <Icona size={26} className={color} aria-hidden />{curt[k] ?? tipoLabel[k]}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="space-y-5 p-4">
            {/* Cambio rápido de tipo, ordenado como la pantalla de elegir: el post-it a lo ancho y debajo,
                en dos filas de tres, Alumnat y Agenda. Icono encima y nombre debajo, sin cortar. */}
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t.cambiarTipo}>
              {(['postit', ...ALUMNAT, ...AGENDA] as TipusCaptura[]).map((k) => {
                const Icona = ICONES[k]
                const on = tipus === k
                const ample = k === 'postit'
                return (
                  <button key={k} onClick={() => triar(k)} aria-pressed={on}
                    className={clsx('flex min-w-0 items-center justify-center rounded-xl border px-1 text-xs leading-tight',
                      ample ? 'col-span-3 min-h-11 gap-2 text-sm' : 'min-h-14 flex-col gap-1 text-center',
                      on ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-line text-ink')}>
                    <Icona size={ample ? 18 : 20} className={clsx('shrink-0', k === 'postit' ? 'text-coral-accion' : ALUMNAT.includes(k) ? 'text-accent' : 'text-warn')} aria-hidden />
                    <span>{etiqueta(k)}</span>
                  </button>
                )
              })}
            </div>

            {(esAlumnat || esPostit) && (
              <fieldset>
                <legend className="mb-2 text-xs font-semibold uppercase text-muted">{esPostit ? t.alumneOpcional : <>{t.elegirAlumnos}{sel.length > 0 && ` · ${sel.length}`}</>}</legend>
                {sel.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {sel.map((id) => (
                      <button key={id} onClick={() => toggle(id)} className="flex min-h-9 items-center gap-1.5 rounded-full bg-accent px-3 text-sm text-on-accent" aria-label={`${t.quitar} ${nom(id)?.nombre ?? ''}`}>
                        {nom(id)?.nombre}<X size={14} aria-hidden />
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2 rounded-xl border border-line bg-bg px-3 focus-within:border-accent">
                  <Search size={17} className="text-muted" aria-hidden />
                  <input type="search" aria-label={t.buscarAlumnos} placeholder={t.cercarNomONumero} value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="min-h-11 min-w-0 flex-1 bg-transparent outline-none" />
                </div>
                <ul className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-line">
                  {visibles.map((a) => {
                    const on = sel.includes(a.id)
                    return (
                      <li key={a.id} className="border-b border-line last:border-0">
                        <button onClick={() => toggle(a.id)} aria-pressed={on} className={clsx('flex min-h-11 w-full items-center gap-3 px-3 text-left text-[15px]', on && 'bg-accent-soft')}>
                          <span className="w-6 text-right text-sm text-muted tabular-nums">{a.numeroLista ?? ''}</span>
                          <span className="min-w-0 flex-1 truncate">{a.nombre} <span className="text-muted">{a.apellidos}</span></span>
                          <span className={clsx('grid size-6 place-items-center rounded-md border text-sm', on ? 'border-accent bg-accent text-on-accent' : 'border-line')}>{on ? '✓' : ''}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </fieldset>
            )}

            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase text-muted">{t.texto}</span>
              <textarea autoFocus={!esAlumnat && !esPostit} value={texto} onChange={(e) => setTexto(e.target.value)} rows={3}
                className="w-full rounded-2xl border border-line bg-bg p-3 text-base focus:border-accent focus:outline-2 focus:outline-accent" />
            </label>

            {esPostit && (
              <div role="radiogroup" aria-label={t.colorPostit}>
                <span className="mb-2 block text-xs font-semibold uppercase text-muted">{t.colorPostit}</span>
                <div className="flex gap-3">
                  {COLORES_POSTIT.map((c) => (
                    <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={c} data-color={c} onClick={() => setColor(c)}
                      className={clsx('size-11 rounded-full border-2', color === c ? 'border-ink' : 'border-transparent')}
                      style={{ background: 'var(--seccion-fondo)' }} />
                  ))}
                </div>
              </div>
            )}

            <div>
              <span className="mb-2 block text-xs font-semibold uppercase text-muted">{esPostit ? t.dataOpcional : esAlumnat ? t.quan : tipus === 'aher' ? t.fechaTarea : t.dataAgenda}</span>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={data} onChange={(e) => setData(e.target.value)} aria-label={t.dataAgenda} className="h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-base" />
                <div className="flex min-w-0 gap-1">
                  <input type="time" value={hora} disabled={!data} onChange={(e) => setHora(e.target.value)} aria-label={t.horaOpcional} className="h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-base disabled:opacity-40" />
                  {hora && <BotoTreureHora onTreure={() => setHora('')} />}
                </div>
              </div>
              {(tipus === 'aher' || esPostit) && data && <button type="button" onClick={() => { setData(''); setHora('') }} className="mt-2 text-sm font-semibold text-accent">{t.sensaData}</button>}
            </div>

            {tipus === 'incidencia' && (
              <div className="rounded-xl border border-line p-3">
                <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" checked={seguiment} onChange={(e) => setSeguiment(e.target.checked)} className="size-5 accent-accent" />
                  {t.calSeguiment}
                </label>
                {seguiment && (
                  <label className="mt-2 block text-xs font-semibold text-muted">{t.dataSeguiment}
                    <input type="date" value={dataSeg} onChange={(e) => setDataSeg(e.target.value)} className="mt-1 h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-base text-ink" />
                  </label>
                )}
              </div>
            )}

            {esAlumnat && frases.length > 0 && (
              <details className="rounded-xl border border-line px-3">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold">{t.frases} <ChevronDown size={17} aria-hidden /></summary>
                <div className="flex flex-wrap gap-2 pb-3">
                  {frases.map((f) => (
                    <button key={f.id} onClick={() => setTexto((x) => (x ? `${x} ${f.texto}` : f.texto))} className="min-h-11 rounded-lg bg-bg px-3 py-2 text-left text-sm hover:bg-accent-soft">{f.texto}</button>
                  ))}
                </div>
              </details>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
