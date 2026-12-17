// Registre nau: todo lo que se apunta entra por aquí. Primero el tipo (alumnado o agenda) y el formulario se adapta.
// Objetivo: 5 segundos. Se abre siempre en la pantalla de elegir tipo (decisión 0030); desde la ficha entra en Observacion con el alumno marcado
// y desde la Agenda trae el día que se está mirando (decisión 0021).
import clsx from 'clsx'
import { AlertTriangle, Building2, ChevronDown, Ear, Eye, Flag, GraduationCap, Handshake, Layers, ListChecks, MessageSquare, Pin, Search, StickyNote, Users, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { guardarCaptura, leerCaptura } from '../data/db'
import { useStore } from '../data/store'
import { COLORES_POSTIT, tiposAmassada, tiposClaustre, type ColorPostit, type TipoRegistro } from '../data/types'
import { NuevaReunion } from '../pages/Reuniones'
import { buscarAlumno } from '../lib/busquedaAlumnado'
import { diaLocal, fechaCorta } from '../lib/fechas'
import { useRetencion } from '../lib/actualizadorApp'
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
const ara = () => { const d = new Date(); return { dia: diaLocal(d), hora: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` } }

interface BorradorCaptura {
  tipus: TipusCaptura
  sel: string[]
  texto: string
  data: string
  hora: string
  color: ColorPostit
  seguiment: boolean
  dataSeg: string
}

export function QuickCapture({ onClose, preset, alumnoFicha, dia: diaTriat, tipoInicial }: { onClose: () => void; preset?: string[]; alumnoFicha?: string; dia?: string; tipoInicial?: TipusCaptura }) {
  // Si el día que llega es hoy, se comporta como sin día: fecha y hora de ahora.
  const dia = diaTriat && diaTriat !== ara().dia ? diaTriat : undefined
  const { t, lang, tipo: tipoLabel } = useI18n()
  const { curso, alumnosActivos: alumnos, frases, addRegistro, addAher } = useStore()
  const [tipus, setTipus] = useState<TipusCaptura | null>(() => (preset?.length ? 'observacion' : tipoInicial ?? null))
  const [sel, setSel] = useState<string[]>(preset ?? [])
  const [texto, setTexto] = useState('')
  const campoTexto = useRef<HTMLTextAreaElement>(null)
  const [elegir, setElegir] = useState(false)
  const [pendiente, setPendiente] = useState<BorradorCaptura | 'cargando' | 'error' | null>('cargando')
  const [resultado, setResultado] = useState<{ datos: BorradorCaptura | null; fallo: boolean }>()
  const teniaTexto = useRef(false)
  const [busqueda, setBusqueda] = useState('')
  const [moment] = useState(ara)
  const [ayer] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    return diaLocal(d)
  })
  // Un post-it nace sin fecha (salvo que venga un día de la Agenda).
  const postitInicial = !preset?.length && tipoInicial === 'postit'
  const [data, setData] = useState(dia ?? (postitInicial ? '' : moment.dia))
  const [hora, setHora] = useState(dia || postitInicial ? '' : moment.hora)
  const [color, setColor] = useState<ColorPostit>('miel')
  // Incidencias: solo van a Pendents si hace falta seguimiento; con fecha, además, un Ahèr ese día.
  const [seguiment, setSeguiment] = useState(false)
  const [dataSeg, setDataSeg] = useState('')
  const esAlumnat = tipus !== null && ALUMNAT.includes(tipus)
  const [cita, setCita] = useState<TipoRegistro | null>(null)
  const esPostit = tipus === 'postit'
  // Con texto escrito y sin enregistrar, la pantalla de actualización espera (decisión 0031).
  useRetencion('captura', texto.trim() !== '')

  useEffect(() => {
    let activo = true
    leerCaptura<BorradorCaptura>(curso.id).then(
      (b) => { if (activo) setPendiente(b) },
      () => { if (activo) setPendiente('error') },
    )
    return () => { activo = false }
  }, [curso.id])

  const borrador = useMemo((): BorradorCaptura | null =>
    !pendiente && tipus && texto.trim() ? { tipus, sel, texto, data, hora, color, seguiment, dataSeg } : null,
    [pendiente, tipus, sel, texto, data, hora, color, seguiment, dataSeg])
  const estado = resultado?.datos === borrador && resultado.fallo ? 'fallo'
    : !borrador ? null : resultado?.datos === borrador ? 'guardado' : 'guardando'

  useEffect(() => {
    if (!borrador && !teniaTexto.current) return
    teniaTexto.current = Boolean(borrador)
    let activo = true
    guardarCaptura(curso.id, borrador).then(
      () => { if (activo) setResultado({ datos: borrador, fallo: false }) },
      () => { if (activo) setResultado({ datos: borrador, fallo: true }) },
    )
    return () => { activo = false }
  }, [curso.id, borrador])

  const recuperar = (b: BorradorCaptura) => {
    setTipus(b.tipus)
    // El borrador conserva sus destinatarios, incluso al abrirlo desde otra ficha.
    setSel(b.sel.filter((id) => alumnos.some((a) => a.id === id)))
    setTexto(b.texto)
    setData(b.data)
    setHora(b.hora)
    setColor(b.color)
    setSeguiment(b.seguiment)
    setDataSeg(b.dataSeg)
    setPendiente(null)
  }

  const descartar = async () => {
    if (!window.confirm(t.borrarCaptura)) return
    try {
      await guardarCaptura(curso.id, null)
      setPendiente(null)
      setResultado(undefined)
    } catch { setResultado({ datos: null, fallo: true }) }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const etiqueta = (k: TipusCaptura) => (k === 'postit' ? t.postit : k === 'nota' ? t.notaAgenda : k === 'aher' ? t.aherUn : k === 'data' ? t.dataCors : tipoLabel[k as TipoRegistro])
  const triar = (k: TipusCaptura) => {
    setTipus(k)
    setElegir(false)
    setBusqueda('')
    if (tipus === null && ALUMNAT.includes(k) && alumnoFicha && alumnos.some((a) => a.id === alumnoFicha)) setSel([alumnoFicha])
    // Para alumnado, «ara» por defecto; para la agenda, el día (y la hora solo si se pone).
    if (ALUMNAT.includes(k)) { if (!data) setData(dia ?? moment.dia); if (!hora) setHora(dia ? '' : moment.hora) } else if (!dia) setHora('')
    // Post-it: sin fecha por defecto y como mucho un alumno.
    if (k === 'postit') { if (!dia) setData(''); setSel((xs) => xs.slice(0, 1)) } else if (!data && k !== 'aher') setData(dia ?? moment.dia)
  }

  const ordenats = [...alumnos].sort((a, b) => (a.numeroLista ?? 999) - (b.numeroLista ?? 999) || a.nombre.localeCompare(b.nombre))
  const visibles = ordenats.filter(buscarAlumno(busqueda))
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : esPostit ? [id] : [...s, id]))
  const mostrarLista = elegir || (esAlumnat && !sel.length)
  const seleccionar = (id: string) => {
    toggle(id)
    if (!sel.includes(id)) {
      setElegir(false)
      setBusqueda('')
      campoTexto.current?.focus({ preventScroll: true })
    }
  }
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
    void guardarCaptura(curso.id, null).catch(() => window.alert(t.capturaError))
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
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
          <button onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-bg" aria-label={t.cancelar}><X size={22} /></button>
          {!pendiente && tipus ? (
            <>
              <select aria-label={t.cambiarTipo} value={tipus} onChange={(e) => triar(e.target.value as TipusCaptura)}
                className="min-h-11 min-w-0 max-w-full rounded-xl border border-line bg-bg px-2 font-semibold">
                {(['postit', ...ALUMNAT, ...AGENDA] as TipusCaptura[]).map((k) => <option key={k} value={k}>{etiqueta(k)}</option>)}
              </select>
              <button onClick={guardar} disabled={!puedeGuardar} className="min-h-11 shrink-0 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent disabled:opacity-40">{t.guardar}</button>
            </>
          ) : <><span className="font-semibold">{t.nuevoRegistro}</span><span className="w-11" /></>}
        </div>

        {pendiente ? (
          <div className="mx-auto max-w-xl space-y-3 p-4">
            <p role="status">{pendiente === 'cargando' ? t.pdfCargando : pendiente === 'error' ? t.capturaLecturaError : t.capturaPendiente}</p>
            {typeof pendiente === 'object' && (
              <button onClick={() => recuperar(pendiente)} className="min-h-11 w-full rounded-xl bg-accent px-3 font-semibold text-on-accent">
                {t.continuar} · {etiqueta(pendiente.tipus)}
              </button>
            )}
            {pendiente !== 'cargando' && <button onClick={descartar} className="min-h-11 w-full rounded-xl border border-line text-danger">{t.pdfBorrarBorrador}</button>}
            {estado === 'fallo' && <p role="alert" className="text-sm text-danger">{t.capturaError}</p>}
          </div>
        ) : tipus === null ? (
          <div className="mx-auto max-w-2xl space-y-4 p-4">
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
          <div className="mx-auto max-w-2xl space-y-4 p-4">
            {(esAlumnat || esPostit) && (
              <fieldset className="min-w-0">
                <legend className="sr-only">{esPostit ? t.alumneOpcional : t.elegirAlumnos}</legend>
                {(sel.length > 0 || esPostit) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {sel.map((id) => (
                      <button key={id} onClick={() => toggle(id)} className="flex min-h-11 max-w-full items-center gap-1.5 rounded-full bg-accent-soft px-3 text-sm font-semibold text-accent" aria-label={`${t.quitar} ${nom(id)?.nombre ?? ''} ${nom(id)?.apellidos ?? ''}`}>
                        <span className="truncate">{nom(id)?.nombre} {nom(id)?.apellidos}</span><X size={14} className="shrink-0" aria-hidden />
                      </button>
                    ))}
                    <button className="flex min-h-11 items-center gap-1 px-2 text-sm font-semibold text-accent" aria-expanded={mostrarLista} onClick={() => { setElegir(!elegir); setBusqueda('') }}>
                      {esPostit ? t.alumneOpcional : t.editarAlumnado}<ChevronDown size={16} aria-hidden />
                    </button>
                  </div>
                )}
                {mostrarLista && <div>
                  <div className="flex items-center gap-2 rounded-xl border border-line bg-bg px-3 focus-within:border-accent">
                    <Search size={17} className="text-muted" aria-hidden />
                    <input type="search" aria-label={t.buscarAlumnos} placeholder={t.cercarNomONumero} value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="min-h-11 min-w-0 flex-1 bg-transparent outline-none" />
                  </div>
                  {visibles.length === 0 && <p role="status" className="pt-2 text-sm text-muted">{t.mpSinResultados}</p>}
                  <ul className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-line empty:hidden">
                    {visibles.map((a) => {
                      const on = sel.includes(a.id)
                      return (
                        <li key={a.id} className="border-b border-line last:border-0">
                          <button onClick={() => seleccionar(a.id)} aria-pressed={on} className={clsx('flex min-h-11 w-full items-center gap-3 px-3 text-left text-[15px]', on && 'bg-accent-soft')}>
                            <span className="w-6 text-right text-sm text-muted tabular-nums">{a.numeroLista ?? ''}</span>
                            <span className="min-w-0 flex-1 truncate">{a.nombre} <span className="text-muted">{a.apellidos}</span></span>
                            <span className={clsx('grid size-6 place-items-center rounded-md border text-sm', on ? 'border-accent bg-accent text-on-accent' : 'border-line')}>{on ? '✓' : ''}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>}
              </fieldset>
            )}

            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase text-muted">{t.texto}</span>
              <textarea ref={campoTexto} autoFocus={!mostrarLista} value={texto} onChange={(e) => setTexto(e.target.value)} rows={4}
                className="w-full rounded-2xl border border-line bg-bg p-3 text-base focus:border-accent focus:outline-2 focus:outline-accent" />
            </label>

            {estado && <p role="status" className={estado === 'fallo' ? 'text-sm text-danger' : 'text-xs text-muted'}>
              {estado === 'fallo' ? t.capturaError : estado === 'guardando' ? t.pdfGuardando : t.pdfGuardado}
            </p>}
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

            <details key={tipus} open={!esAlumnat} className="rounded-xl border border-line px-3 open:pb-3">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold">
                {esPostit ? t.dataOpcional : esAlumnat ? t.fechaYHora : tipus === 'aher' ? t.fechaTarea : t.dataAgenda}
                <span className="ml-auto text-right font-normal text-muted">{data ? [data === moment.dia ? t.mpHoy : data === ayer ? t.ayer : fechaCorta(data, lang), hora].filter(Boolean).join(' · ') : t.sensaData}</span>
                <ChevronDown size={17} className="shrink-0" aria-hidden />
              </summary>
              {esAlumnat && <div className="mb-2 flex gap-2">
                {[moment.dia, ayer].map((dia) => <button key={dia} type="button" aria-pressed={data === dia} onClick={() => setData(dia)}
                  className={clsx('min-h-11 rounded-xl border border-line px-4 text-sm font-semibold', data === dia && 'bg-accent-soft text-accent')}>
                  {dia === moment.dia ? t.mpHoy : t.ayer}
                </button>)}
              </div>}
              <div className="grid grid-cols-1 gap-2 min-[375px]:grid-cols-2">
                <input type="date" value={data} onChange={(e) => setData(e.target.value)} aria-label={t.dataAgenda} className="h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-base" />
                <div className="flex min-w-0 gap-1">
                  <input type="time" value={hora} disabled={!data} onChange={(e) => setHora(e.target.value)} aria-label={t.horaOpcional} className="h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-base disabled:opacity-40" />
                  {hora && <BotoTreureHora onTreure={() => setHora('')} />}
                </div>
              </div>
              {(tipus === 'aher' || esPostit) && data && <button type="button" onClick={() => { setData(''); setHora('') }} className="mt-2 text-sm font-semibold text-accent">{t.sensaData}</button>}
            </details>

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
