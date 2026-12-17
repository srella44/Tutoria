// Mis pendientes (decisión 0039): encargos de Pretzhet con su proceso y sus ventas, cosas del día a día
// y lo de la escuela, que son los Ahèrs de la Agenda (lo que se apunta en un sitio aparece en el otro).
import clsx from 'clsx'
import { ArrowRight, ArrowUpDown, CalendarClock, CalendarDays, ChartNoAxesColumn, Check, ChevronDown, ChevronLeft, ChevronRight, Columns3, Flame, List, ListTodo, Pin, Plus, Search, Trash2, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Asa } from '../components/Arrastre'
import { useArrastre } from '../lib/useArrastre'
import { CaraEtapa, COLOR_ETAPA } from '../components/CaraEtapa'
import { BotoTreureHora, Campo, claseInput, claseTextarea, Grupo as GrupoCampo, Hoja } from '../components/Hoja'
import { AvisoAvisos } from '../components/PanelAvisos'
import { BotonPlegar, ListaPasos, PildoraImportancia, ResumenPlegado, SelectorEstado, SelectorImportancia, TarjetaCole } from '../components/TarjetaCole'
import { useNombreImportancia } from '../lib/importancia'
import { PageHeader } from '../components/ui'
import { useStore } from '../data/store'
import { esTarea, etapasDe, leePaso, totalPasos, quehacerAbierto, ETAPAS, ULTIMA_ETAPA, type Aher, type EstadoSimple, type Etapa, type Paso, type Quehacer, type SeccionQuehacer } from '../data/types'
import { ahoraLocalIso, diaLocal, diasDesdeHoy, fechaCorta, mesYAnyo } from '../lib/fechas'
import { clientesConocidos } from '../lib/facturacion'
import { resumenVentas } from '../lib/ventas'
import { useI18n } from '../lib/i18n'
import { mover, ordenImportancia, ordenManual } from '../lib/ordenar'
import { SECCIONES, type AltaRapida, type Seccion } from '../lib/seccionesAhers'

/** Cómo se ordena la lista (decisión 0048): a mano arrastrando, por importancia o por fecha de entrega. */
type ModoOrden = 'mio' | 'importancia' | 'entrega'
const CLAVE_ORDEN = 'ahers.orden'
const leerModo = (manual: boolean): ModoOrden => {
  try {
    const v = localStorage.getItem(CLAVE_ORDEN)
    if (v === 'importancia' || v === 'entrega' || v === 'mio') return v
  } catch { /* sin almacenamiento */ }
  return manual ? 'mio' : 'entrega'
}
// Orden de antes (y desempate): por fecha de entrega y, sin ella, lo más nuevo primero.
const baseQuehacer = (a: Quehacer, b: Quehacer) => (a.aviso ?? '9').localeCompare(b.aviso ?? '9') || b.creado.localeCompare(a.creado)
const baseCole = (a: Aher, b: Aher) => (a.fecha ?? '9').localeCompare(b.fecha ?? '9')
const completadosAlFinal = (xs: Aher[]) => [...xs].sort((a, b) => Number(a.completado) - Number(b.completado))
const IMPORTANCIAS = [3, 2, 1, undefined] as const
const EMOJIS = ['🧩', '🔑', '🪵', '📦', '🎁', '✂️', '🖼️', '🧸', '🏷️', '💡', '🦷', '🛒', '📞', '🧾', '🌷', '⭐']
const ETAPAS_LISTA = ETAPAS.map((_, i) => i as Etapa)
const ETIQUETA_SECCION: Record<SeccionQuehacer, (t: ReturnType<typeof useI18n>['t']) => string> = {
  pretzhet: (t) => `🧩 ${t.mpPretzhet}`, dia: (t) => `🌷 ${t.mpDia}`, emma: (t) => `💜 ${t.mpEmma}`,
}

const eur = (n: number, lang: string) => n.toLocaleString(lang === 'oc' ? 'ca-ES' : 'es-ES', { style: 'currency', currency: 'EUR' })

export function MisPendents({ seccion, pendientes, borrador, setBorrador }: {
  seccion: Seccion
  pendientes: number
  borrador: AltaRapida
  setBorrador: (b: AltaRapida) => void
}) {
  const { t } = useI18n()
  const { quehaceres, ahers, ordenarQuehaceres, ordenarAhers, guardarQuehacer, guardarAher } = useStore()
  const nombreSeccion = (s: Seccion) => t[SECCIONES.find(({ id }) => id === s)!.nombre]
  const nombreImportancia = useNombreImportancia()
  const [modo, setModoEstado] = useState<ModoOrden>(() => leerModo([...quehaceres, ...ahers].some((x) => x.orden !== undefined)))
  const setModo = (m: ModoOrden) => { setModoEstado(m); try { localStorage.setItem(CLAVE_ORDEN, m) } catch { /* sin almacenamiento */ } }
  const [vista, setVista] = useState<'lista' | 'tablero'>('lista')
  const [verTerminados, setVerTerminados] = useState(false)
  const [busca, setBusca] = useState('')
  const [filtros, setFiltros] = useState(false)
  const [etapaFiltro, setEtapaFiltro] = useState<Etapa | null>(null)
  const [editando, setEditando] = useState<Quehacer>()
  const [editandoCole, setEditandoCole] = useState<Aher>()
  const [alta, setAlta] = useState(false)
  const [creada, setCreada] = useState<Quehacer | Aher>()
  useEffect(() => {
    if (!creada) return
    const timer = window.setTimeout(() => setCreada(undefined), 5000)
    return () => window.clearTimeout(timer)
  }, [creada])
  const { titulo, area } = borrador
  const [cobro, setCobro] = useState<{ id: string; antes?: string; despues?: string }>()
  const cambiarCobro = (q: Quehacer) => {
    const despues = q.cobrado ? undefined : new Date().toISOString()
    guardarQuehacer({ ...q, cobrado: despues })
    setCobro({ id: q.id, antes: q.cobrado, despues })
  }
  useEffect(() => {
    if (!cobro) return
    const timer = window.setTimeout(() => setCobro(undefined), 10000)
    return () => window.clearTimeout(timer)
  }, [cobro])
  const cambiado = cobro && quehaceres.find((q) => q.id === cobro.id && q.cobrado === cobro.despues)
  // También al volver con Atrás, una búsqueda o una etapa de Pretzhet no debe ocultar otras tareas.
  const [anterior, setAnterior] = useState(seccion)
  if (anterior !== seccion) {
    setAnterior(seccion)
    setBusca('')
    setFiltros(false)
    setEtapaFiltro(null)
    setAlta(false)
  }

  const coincide = (...textos: (string | undefined)[]) => !busca.trim() || textos.some((x) => x?.toLowerCase().includes(busca.trim().toLowerCase()))
  const tareasCole = ahers.filter((a) => esTarea(a) && !a.responsable)
  const enSeccion = (s: Seccion) => quehaceres.filter((q) => s === 'todo' || q.seccion === s)

  const filtrados = enSeccion(seccion)
    .filter((q) => verTerminados || quehacerAbierto(q))
    .filter((q) => etapaFiltro === null || (q.seccion === 'pretzhet' && q.etapa === etapaFiltro))
    .filter((q) => coincide(q.titulo, q.cliente, q.notas))
  const lista = modo === 'entrega' ? [...filtrados].sort(baseQuehacer) : modo === 'importancia' ? ordenImportancia(filtrados, baseQuehacer) : ordenManual(filtrados, baseQuehacer)
  const coleFiltrado = seccion === 'cole' || (seccion === 'todo' && etapaFiltro === null) ? tareasCole.filter((a) => (verTerminados || !a.completado) && coincide(a.texto)) : []
  const cole = completadosAlFinal(modo === 'entrega' ? [...coleFiltrado].sort(baseCole) : modo === 'importancia' ? ordenImportancia(coleFiltrado, baseCole) : ordenManual(coleFiltrado, baseCole))
  // Cole y Día a día son listas sencillas (pendiente o hecho), sin etapas.
  const conEtapas = seccion === 'pretzhet' || seccion === 'todo'

  const crear = (destino: Exclude<Seccion, 'todo'>, texto: string, editar: boolean) => {
    if (destino === 'cole') {
      const a = { id: crypto.randomUUID(), texto, completado: false }
      if (editar) setEditandoCole(a)
      else { guardarAher(a); setCreada(a) }
    } else {
      const creado = new Date().toISOString()
      const q: Quehacer = { id: crypto.randomUUID(), seccion: destino, titulo: texto, etapa: 0, creado, historial: { 0: creado } }
      if (editar) setEditando(q)
      else { guardarQuehacer(q); setCreada(q) }
    }
    setAlta(false)
    if (seccion === 'todo') setBorrador({ titulo: '', area })
    setBusca('')
    setEtapaFiltro(null)
  }
  const nuevo = () => {
    if (seccion === 'todo') setAlta(!alta)
    else crear(seccion, '', true)
  }
  const tablero = conEtapas && vista === 'tablero'
  // Entregas y tareas escolares comparten el primer bloque sin duplicarse ni alterar los órdenes manuales.
  const hoy = diaLocal(ahoraLocalIso())
  const prioritarias = modo === 'entrega' && !tablero ? [
    ...lista.filter((q) => q.aviso && q.aviso.slice(0, 10) <= hoy && quehacerAbierto(q)).map((q) => ({ fecha: q.aviso!, item: q })),
    ...cole.filter((a) => a.fecha && a.fecha <= hoy && !a.completado).map((a) => ({ fecha: a.fecha + (a.hora ? 'T' + a.hora : ''), item: a })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha)) : []
  const destacadas = new Set(prioritarias.map((p) => p.item))
  const resto = lista.filter((q) => !destacadas.has(q))
  const restoCole = cole.filter((a) => !destacadas.has(a))
  // Por importancia se agrupa por importancia; si no, los fijados van arriba.
  const fijados = modo === 'importancia' ? [] : resto.filter((q) => q.fijado)
  const otros = modo === 'importancia' ? lista : resto.filter((q) => !q.fijado)

  // Arrastrar (decisión 0048): se mueve en el orden de todas las tareas de la colección, así que el orden se
  // conserva al cambiar de sección o de filtro. Por importancia, la tarea toma la importancia de donde se suelta.
  const puedeArrastrar = modo !== 'entrega' && !(conEtapas && vista === 'tablero')
  const arrastreQ = useArrastre('quehaceres', [...fijados, ...otros].map((q) => q.id), (id, destino, despues) =>
    ordenarQuehaceres(mover(ordenManual(quehaceres, baseQuehacer), id, destino, despues,
      modo === 'importancia' ? { valor: quehaceres.find((q) => q.id === destino)?.importancia } : undefined)))
  const arrastreC = useArrastre('cole', cole.map((a) => a.id), (id, destino, despues) =>
    ordenarAhers(mover(ordenManual(tareasCole, baseCole), id, destino, despues,
      modo === 'importancia' ? { valor: tareasCole.find((a) => a.id === destino)?.importancia } : undefined)))
  const tarjetaCole = (a: Aher) => <TarjetaCole key={a.id} a={a} onEditar={setEditandoCole} arrastre={puedeArrastrar ? arrastreC : undefined} />
  const tarjeta = (q: Quehacer) => <TarjetaQuehacer key={q.id} q={q} onCobro={cambiarCobro} onEditar={setEditando} verSeccion={seccion === 'todo'} arrastre={puedeArrastrar ? arrastreQ : undefined} />
  const sinOrdenarAun = !quehaceres.some((q) => q.orden !== undefined) && !tareasCole.some((a) => a.orden !== undefined)

  return (
    <div className="mis-pendents min-h-full pb-3">
      <PageHeader title={t.mpTitulo} icon={ListTodo} color="coral" amplio
        right={<button onClick={nuevo} aria-label={t.mpNuevo} aria-expanded={seccion === 'todo' ? alta : undefined} className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full bg-(--mp-acento) px-2 text-sm font-semibold text-white shadow-sm active:scale-95 min-[355px]:px-3">{alta ? <X size={18} /> : <Plus size={18} />}<span className="hidden min-[355px]:inline">{t.mpNuevo}</span></button>} />
      <div className="mx-auto max-w-6xl px-4 pt-3">
        {alta && (
          <form className="mb-3 space-y-2 rounded-2xl border border-line bg-surface p-3" onSubmit={(e) => {
            e.preventDefault()
            if (titulo.trim()) crear(area, titulo.trim(), false)
          }}>
            <input autoFocus aria-label={t.mpQueHacer} placeholder={t.mpQueHacer} value={titulo} onChange={(e) => setBorrador({ area, titulo: e.target.value })} className={claseInput} />
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label={t.mpSeccion} value={area} onChange={(e) => setBorrador({ titulo, area: e.target.value as typeof area })} className="min-h-11 flex-1 rounded-xl border border-line bg-bg px-2">
                {SECCIONES.filter(({ id }) => id !== 'todo').map(({ id }) => <option key={id} value={id}>{nombreSeccion(id)}</option>)}
              </select>
              <button type="button" onClick={() => crear(area, titulo.trim(), true)} className="min-h-11 px-1 text-sm font-semibold text-accent">{t.mpEditar}</button>
              <button disabled={!titulo.trim()} className="min-h-11 rounded-xl bg-accent px-3 font-semibold text-white disabled:opacity-40">{t.guardar}</button>
            </div>
          </form>
        )}
        {creada && <p role="status" className="mb-2 flex items-center gap-2 rounded-xl bg-(--mp-verde)/10 px-3 py-2 text-sm font-semibold text-(--mp-verde)">
          <Check size={18} className="shrink-0" aria-hidden /><span className="truncate">{'etapa' in creada ? nombreSeccion(creada.seccion) + ' · ' + creada.titulo : t.mpCole + ' · ' + creada.texto}</span>
        </p>}
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="flex items-center gap-2 pl-1 text-xl font-bold tracking-tight">
            {nombreSeccion(seccion)}
            <span className="rounded-full bg-surface px-2.5 py-1 text-sm font-semibold text-muted tabular-nums">{pendientes}</span>
          </h2>
          {conEtapas && (
            <div className="ml-auto flex rounded-full border border-line bg-surface p-1">
              {([['lista', List, t.mpLista], ['tablero', Columns3, t.mpTablero]] as const).map(([v, Icono, nombre]) => (
                <button key={v} onClick={() => setVista(v)} aria-pressed={vista === v} aria-label={nombre}
                  className={clsx('flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold', vista === v ? 'bg-ink text-white' : 'text-muted')}>
                  <Icono size={17} aria-hidden /><span className="hidden min-[380px]:inline">{nombre}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <AvisoAvisos hayAvisos={quehaceres.some((q) => q.aviso && quehacerAbierto(q)) || tareasCole.some((a) => !a.completado && a.hora)} />

        {seccion === 'pretzhet' && (
          <Link to={{ search: '?ver=facturas' }} className="mt-2 flex min-h-11 items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 font-semibold">
            <span className="flex-1">{t.fcTitulo}</span><ArrowRight size={17} className="text-muted" aria-hidden />
          </Link>
        )}

        {/* Herramientas */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-line bg-surface px-4 focus-within:border-accent">
            <Search size={17} className="shrink-0 text-muted" aria-hidden />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} aria-label={t.mpBuscar} placeholder={t.mpBuscar} className="min-w-0 flex-1 bg-transparent text-base outline-none" />
            {busca && <button onClick={() => setBusca('')} aria-label={t.cancelar} className="text-muted"><X size={16} /></button>}
          </label>
          <button onClick={() => setFiltros(!filtros)} aria-expanded={filtros}
            className="flex min-h-11 items-center gap-1 rounded-full border border-line bg-surface px-3 text-sm font-semibold">
            {t.mpFiltros}{etapaFiltro !== null || verTerminados ? ' •' : ''}<ChevronDown size={16} aria-hidden />
          </button>
        </div>
        {filtros && <div className="mt-2 space-y-2 rounded-2xl border border-line bg-surface p-3">
          {conEtapas && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">{t.mpPretzhet}</span>
              {ETAPAS_LISTA.map((e) => {
                const n = enSeccion('pretzhet').filter((q) => coincide(q.titulo, q.cliente, q.notas) && q.etapa === e && (e < ULTIMA_ETAPA || quehacerAbierto(q) || verTerminados)).length
                return (
                  <button key={e} onClick={() => setEtapaFiltro(etapaFiltro === e ? null : e)} aria-pressed={etapaFiltro === e}
                    className={clsx('flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border bg-surface py-1 pr-3.5 pl-1.5',
                      etapaFiltro === e ? 'border-ink ring-2 ring-ink/10' : 'border-line')}>
                    <CaraEtapa etapa={e} size={30} />
                    <span className="text-lg font-bold tabular-nums">{n}</span>
                    <span className="text-sm text-muted">{t.mpEtapas[e]}</span>
                  </button>
                )
              })}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {!tablero && (
              <div className="flex flex-wrap rounded-2xl border border-line bg-surface p-1" role="group" aria-label={t.ordenarPor}>
                {([['mio', ArrowUpDown, t.mpOrdenMio], ['importancia', Flame, t.mpImportancia], ['entrega', CalendarClock, t.mpEntregaCorta]] as const).map(([m, Icono, nombre]) => (
                  <button key={m} onClick={() => setModo(m)} aria-pressed={modo === m}
                    className={clsx('flex h-9 items-center gap-1.5 rounded-full px-2 text-sm font-semibold', modo === m ? 'bg-(--mp-acento) text-white' : 'text-muted')}>
                    <Icono size={16} aria-hidden />{nombre}
                  </button>
                ))}
              </div>
            )}
            <label className="flex min-h-11 items-center gap-2 px-1 text-sm text-muted">
              <input type="checkbox" checked={verTerminados} onChange={(e) => setVerTerminados(e.target.checked)} className="size-5 accent-accent" />
              {t.mpVerTerminados}
            </label>
          </div>
          {puedeArrastrar && sinOrdenarAun && lista.length + cole.length > 1 && <p className="px-1 text-sm text-muted">{t.mpOrdenAyuda}</p>}
        </div>}
        {etapaFiltro !== null && <button className="mt-2 flex min-h-10 items-center gap-2 rounded-full bg-ink px-3 text-sm font-semibold text-white" onClick={() => setEtapaFiltro(null)}>
          {t.mpPretzhet} · {t.mpEtapas[etapaFiltro]} <X size={16} />
        </button>}
        {conEtapas && <ResumenVentas key={seccion} quehaceres={quehaceres} compacto={seccion === 'todo'} />}

        {tablero ? (
          <div className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-4">
            {busca.trim() && !lista.length && !cole.length && <p role="status">{t.mpSinResultados}</p>}
            {seccion === 'todo' && etapaFiltro === null && (['cole', 'dia', 'emma'] as const).map((s) => {
              const col = s === 'cole' ? cole.map(tarjetaCole) : lista.filter((q) => q.seccion === s).map(tarjeta)
              return col.length > 0 && (
                <section key={s} className="w-[88vw] max-w-80 shrink-0 snap-start rounded-3xl bg-ink/[0.04] p-2.5">
                  <h2 className="flex items-center gap-2 px-1.5 pb-2 font-semibold">{nombreSeccion(s)}<span className="ml-auto text-sm text-muted">{col.length}</span></h2>
                  <div className="space-y-2.5">{col}</div>
                </section>
              )
            })}
            {ETAPAS_LISTA.filter((e) => etapaFiltro === null || etapaFiltro === e).map((e) => {
              const col = lista.filter((q) => q.seccion === 'pretzhet' && q.etapa === e)
              if (busca.trim() && !col.length) return null
              return (
                <section key={e} className="w-[78vw] max-w-72 shrink-0 snap-start rounded-3xl bg-ink/[0.04] p-2.5">
                  <h2 className="flex items-center gap-2 px-1.5 pb-2 font-semibold">
                    <CaraEtapa etapa={e} size={26} />{t.mpEtapas[e]}<span className="ml-auto text-sm text-muted">{col.length}</span>
                  </h2>
                  <div className="space-y-2.5">
                    {col.map((q) => <TarjetaQuehacer key={q.id} q={q} onEditar={setEditando} onCobro={cambiarCobro} compacta />)}
                  </div>
                </section>
              )
            })}
          </div>
        ) : (
          <div className="mt-4 pb-6">
            {lista.length === 0 && cole.length === 0 && seccion !== 'cole' && (busca.trim() || etapaFiltro !== null ? <p role="status">{t.mpSinResultados}</p> : (
              <div className="rounded-3xl border border-dashed border-line px-6 py-10 text-center">
                <div className="flex justify-center gap-1">{ETAPAS_LISTA.map((e) => <CaraEtapa key={e} etapa={e} size={34} />)}</div>
                <p className="mt-3 font-semibold">{t.mpVacio}</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{t.mpVacioAyuda}</p>
                <button onClick={nuevo} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-(--mp-acento) px-5 font-semibold text-white"><Plus size={18} />{t.mpNuevo}</button>
              </div>
            ))}
            {[t.mpAtrasados, t.mpHoy].map((titulo, i) => {
              const grupo = prioritarias.filter(({ fecha }) => (fecha.slice(0, 10) === hoy) === (i === 1))
              return grupo.length > 0 && <Grupo key={titulo} titulo={<span className={i === 0 ? 'text-danger' : 'text-ink'}>{titulo} · {grupo.length}</span>}>
                {grupo.map(({ item }) => 'etapa' in item ? tarjeta(item) : tarjetaCole(item))}
              </Grupo>
            })}
            {modo === 'importancia' ? IMPORTANCIAS.map((imp) => {
              const xs = lista.filter((q) => q.importancia === imp)
              return xs.length > 0 && <Grupo key={imp ?? 0} titulo={imp ? <>{'!'.repeat(imp)} {nombreImportancia(imp)}</> : t.mpSinImportancia}>{xs.map(tarjeta)}</Grupo>
            }) : <>
              {fijados.length > 0 && <Grupo titulo={<><Pin size={14} aria-hidden /> {t.mpFijados}</>}>{fijados.map(tarjeta)}</Grupo>}
              {otros.length > 0 && <Grupo titulo={fijados.length || prioritarias.length ? t.mpOtros : undefined}>{otros.map(tarjeta)}</Grupo>}
            </>}
            {(seccion === 'cole' || (seccion === 'todo' && restoCole.length > 0)) && (
              <section className="mt-5">
                <h2 className="mb-2 flex items-center gap-2 px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
                  {t.mpCole}
                  {/* Lo de la escuela son los Ahèrs: también se ven en la Agenda de TUTOR-ia (decisión 0039). */}
                  <span className="ml-auto flex items-center gap-1 normal-case tracking-normal font-medium"><CalendarDays size={14} aria-hidden />{t.mpVerAgenda}</span>
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{restoCole.map(tarjetaCole)}</div>
                {cole.length === 0 && (
                  <div className="rounded-3xl border border-dashed border-line px-6 py-8 text-center">
                    <p className="font-semibold">{t.nadaPendiente}</p>
                    <button onClick={nuevo} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-(--mp-acento) px-5 font-semibold text-white"><Plus size={18} />{t.nuevoAher}</button>
                  </div>
                )}
                {seccion === 'cole' && <p className="mt-2 px-1 text-xs text-muted">{t.mpColeAyuda}</p>}
              </section>
            )}
          </div>
        )}
      </div>
      {cobro && cambiado && (
        <div className="sticky bottom-3 z-30 mx-auto mt-3 flex w-[calc(100%-1.5rem)] max-w-md items-center justify-between gap-2 rounded-2xl bg-ink px-4 py-2 text-sm text-white shadow-lg" role="status">
          <span className="min-w-0 truncate">{cambiado.cobrado ? t.mpCobrado : t.mpPorCobrar} · {cambiado.titulo}</span>
          <button className="min-h-11 shrink-0 px-1 font-bold underline" onClick={() => {
            guardarQuehacer({ ...cambiado, cobrado: cobro.antes })
            setCobro(undefined)
          }}>{t.mpDeshacer}</button>
        </div>
      )}
      {editando && <EditorQuehacer inicial={editando} onClose={() => setEditando(undefined)} />}
      {editandoCole && <EditorCole inicial={editandoCole} onClose={() => setEditandoCole(undefined)} />}
    </div>
  )
}

function Grupo({ titulo, children }: { titulo?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-4">
      {titulo && <h2 className="mb-2 flex items-center gap-1.5 px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">{titulo}</h2>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  )
}

/** «Entrega: mañana 10:00». La hora es opcional. */
function textoEntrega(entrega: string, lang: 'oc' | 'es', t: ReturnType<typeof useI18n>['t']) {
  const d = diasDesdeHoy(entrega.slice(0, 10))
  const dia = d === 0 ? t.hoyTxt : d === 1 ? t.mananaTxt : fechaCorta(entrega.slice(0, 10), lang)
  return `${t.mpEntregaCorta}: ${dia}${entrega.length > 10 ? ` ${entrega.slice(11, 16)}` : ''}`
}

function TarjetaQuehacer({ q, onEditar, onCobro, compacta, verSeccion, arrastre }: { q: Quehacer; onCobro: (q: Quehacer) => void; onEditar: (q: Quehacer) => void; compacta?: boolean; verSeccion?: boolean; arrastre?: ReturnType<typeof useArrastre> }) {
  const { t, lang } = useI18n()
  const { guardarQuehacer, moverQuehacer } = useStore()
  const venta = q.seccion === 'pretzhet' && (q.precio ?? 0) > 0
  // Vencida: pasó el día (o la hora, si la tiene) y aún está abierta.
  const pasado = q.aviso && quehacerAbierto(q) && (q.aviso.length > 10 ? new Date(q.aviso).getTime() < Date.now() : diasDesdeHoy(q.aviso) < 0)
  const etapas = etapasDe(q.seccion)
  const siguiente = etapas.find((e) => e > q.etapa) ?? null
  const sub = [q.cliente, verSeccion && ({ pretzhet: t.mpPretzhet, dia: t.mpDia, emma: t.mpEmma })[q.seccion]].filter(Boolean).join(' · ')
  const marca = arrastre?.tarjeta(q.id)
  // Contraer (decisión 0050): oculta las cosas que hacer y las notas, que son lo que alarga la tarjeta.
  const plegable = !compacta && Boolean(q.notas || q.pasos?.length)
  return (
    <article {...marca} className={clsx('min-w-0 rounded-3xl border bg-surface p-3.5 wrap-anywhere shadow-[0_1px_0_rgba(0,0,0,.03)]', q.fijado ? 'border-(--mp-acento)/40' : 'border-line', marca?.className)}>
      <div className="flex items-start gap-3">
        <button onClick={() => onEditar(q)} className="grid size-11 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: `${COLOR_ETAPA[q.etapa]}33` }} aria-label={t.mpEditar}>
          {q.emoji || '📝'}
        </button>
        <button onClick={() => onEditar(q)} className="min-w-0 flex-1 pt-0.5 text-left">
          <h3 className={clsx('leading-snug font-semibold', q.seccion !== 'pretzhet' && q.etapa === ULTIMA_ETAPA && 'text-muted line-through')}>{q.titulo || '—'}</h3>
          {sub && <p className="truncate text-sm text-muted">{sub}</p>}
        </button>
        {q.fijado && <Pin size={16} className="mt-1 shrink-0 text-(--mp-acento)" aria-label={t.fixats} />}
        {plegable && <BotonPlegar plegado={q.plegado} onCambiar={(plegado) => guardarQuehacer({ ...q, plegado: plegado || undefined })} />}
        {arrastre && <Asa etiqueta={t.mpArrastrar} {...arrastre.asa(q.id)} />}
      </div>
      {plegable && q.plegado ? <ResumenPlegado className="mt-2" pasos={q.pasos} notas={q.notas} /> : <>
        {!compacta && q.notas && <p className="mt-2 line-clamp-2 text-[15px] text-ink/80">{q.notas}</p>}
        {!compacta && <ListaPasos className="mt-2" pasos={q.pasos} onCambiar={(pasos) => guardarQuehacer({ ...q, pasos })} />}
      </>}
      {(venta || q.aviso || q.importancia) && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <PildoraImportancia valor={q.importancia} />
          {venta && (
            <button onClick={() => onCobro(q)}
              className={clsx('flex min-h-10 items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold',
                q.cobrado ? 'bg-(--mp-verde)/12 text-(--mp-verde)' : 'border-2 border-(--mp-acento) text-ink')}>
              {q.cobrado ? <Check size={14} aria-hidden /> : null} {eur(q.precio!, lang)} · {q.cobrado ? t.mpCobrado.toLowerCase() : t.mpPorCobrar.toLowerCase()}
            </button>
          )}
          {q.aviso && (
            <span className={clsx('flex min-h-8 items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold',
              pasado ? 'bg-danger-soft text-danger' : diasDesdeHoy(q.aviso.slice(0, 10)) <= 1 ? 'bg-(--mp-verde) text-white' : 'bg-ink/[0.06] text-ink')}>
              <CalendarClock size={14} aria-hidden /> {textoEntrega(q.aviso, lang, t)}
            </span>
          )}
        </div>
      )}
      {q.seccion !== 'pretzhet' ? (
        <SelectorEstado className="mt-3" valor={q.etapa === ULTIMA_ETAPA ? 2 : q.etapa > 0 ? 1 : 0}
          onCambiar={(v) => moverQuehacer(q.id, etapasDe(q.seccion)[v])} />
      ) : (
      <div className="mt-3 flex items-center gap-2.5">
        <CaraEtapa etapa={q.etapa} size={compacta ? 30 : 36} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{t.mpEtapas[q.etapa]} <span className="font-normal text-muted">{etapas.filter((e) => e <= q.etapa).length}/{etapas.length}</span></div>
          <div className="mt-1 flex gap-1" role="group" aria-label={t.mpProceso}>
            {etapas.map((e) => (
              <button key={e} onClick={() => moverQuehacer(q.id, e)} aria-label={t.mpEtapas[e]} title={t.mpEtapas[e]}
                className="h-2 flex-1 rounded-full" style={{ background: e <= q.etapa ? COLOR_ETAPA[q.etapa] : 'var(--color-line)' }} />
            ))}
          </div>
        </div>
        {siguiente !== null && (
          <button onClick={() => moverQuehacer(q.id, siguiente)} aria-label={`${t.mpPasarA} ${t.mpEtapas[siguiente]}`}
            className="flex min-h-10 shrink-0 items-center gap-1 rounded-full bg-ink px-3.5 text-sm font-semibold text-white active:scale-95">
            {!compacta && t.mpEtapas[siguiente]} <ArrowRight size={15} aria-hidden />
          </button>
        )}
      </div>
      )}
    </article>
  )
}

/** Las cosas de una tarea en el editor: cantidad, texto y casilla. */
function EditorPasos({ pasos, onCambiar, paso, setPaso, conPrecio, onUsarTotal }: { pasos?: Paso[]; onCambiar: (p: Paso[]) => void; paso: string; setPaso: (s: string) => void; conPrecio?: boolean; onUsarTotal?: (total: number) => void }) {
  const { t, lang } = useI18n()
  const total = totalPasos(pasos)
  return (
    <div>
      <span className="mb-1 block text-xs font-semibold uppercase text-muted">{t.mpPasos}</span>
      <ul className="space-y-1">
        {pasos?.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2">
            <input type="checkbox" checked={p.hecho} onChange={() => onCambiar(pasos!.map((x) => x.id === p.id ? { ...x, hecho: !x.hecho } : x))} className="size-5 shrink-0 accent-(--mp-acento)" />
            <input inputMode="numeric" aria-label={t.mpCantidad} placeholder="—" value={p.cantidad ?? ''}
              onChange={(e) => { const n = parseInt(e.target.value, 10); onCambiar(pasos!.map((x) => x.id === p.id ? { ...x, cantidad: n > 0 ? n : undefined } : x)) }}
              className={clsx(claseInput, 'h-10 !w-16 shrink-0 text-right tabular-nums')} />
            <input value={p.texto} onChange={(e) => onCambiar(pasos!.map((x) => x.id === p.id ? { ...x, texto: e.target.value } : x))} className={clsx(claseInput, 'h-10 min-w-0 flex-1')} />
            <button type="button" onClick={() => onCambiar(pasos!.filter((x) => x.id !== p.id))} aria-label={t.borrar} className="grid size-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-bg"><X size={17} /></button>
            {conPrecio && (
              <div className="flex w-full items-center gap-2 pl-7 text-sm text-muted">
                <span>× </span>
                <InputDecimal valor={p.precio} aria-label={t.mpPrecioUnidad} onCambiar={(precio) => onCambiar(pasos!.map((x) => x.id === p.id ? { ...x, precio } : x))}
                  className={clsx(claseInput, 'h-9 !w-20 shrink-0 text-right tabular-nums')} />
                <span>{t.mpPrecioUnidad}</span>
                {p.precio !== undefined && <span className="ml-auto font-semibold text-ink tabular-nums">{eur((p.cantidad ?? 1) * p.precio, lang)}</span>}
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-1 flex items-center gap-2">
        <Plus size={18} className="shrink-0 text-muted" aria-hidden />
        <input value={paso} onChange={(e) => setPaso(e.target.value)} placeholder={t.mpNuevoPaso}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); const nuevo = leePaso(paso); if (nuevo) { onCambiar([...(pasos ?? []), nuevo]); setPaso('') } } }}
          className={`${claseInput} h-10`} />
      </div>
      {conPrecio && total !== undefined && (
        <p className="mt-2 flex items-center gap-2 rounded-xl bg-(--mp-acento)/[0.07] px-3 py-2 font-semibold">
          <span>{t.mpTotalCalculado}</span><span className="ml-auto tabular-nums">{eur(total, lang)}</span>
          {onUsarTotal && <button type="button" onClick={() => onUsarTotal(total)} className="rounded-full bg-ink px-3 py-1 text-sm text-white">{t.mpUsarCalculado}</button>}
        </p>
      )}
    </div>
  )
}

/** Campo de euros que deja escribir «1,5» sin perder la coma mientras se escribe. */
function InputDecimal({ valor, onCambiar, className, ...rest }: { valor?: number; onCambiar: (n: number | undefined) => void; className?: string; 'aria-label'?: string }) {
  const aTexto = (n?: number) => (n === undefined ? '' : String(n).replace('.', ','))
  const [texto, setTexto] = useState(aTexto(valor))
  const [enfocado, setEnfocado] = useState(false)
  // Si el valor cambia desde fuera (p. ej. el total calculado) y no se está escribiendo, se muestra el nuevo.
  const mostrado = enfocado ? texto : aTexto(valor)
  return (
    <input inputMode="decimal" value={mostrado} className={className} {...rest}
      onFocus={() => { setTexto(aTexto(valor)); setEnfocado(true) }} onBlur={() => setEnfocado(false)}
      onChange={(e) => {
        setTexto(e.target.value)
        const n = Number(e.target.value.replace(',', '.'))
        onCambiar(e.target.value.trim() === '' || Number.isNaN(n) ? undefined : Math.max(0, n))
      }} />
  )
}

function EditorCole({ inicial, onClose }: { inicial: Aher; onClose: () => void }) {
  const { t } = useI18n()
  const { ahers, guardarAher, borrarAher } = useStore()
  const existe = ahers.some((a) => a.id === inicial.id)
  const [a, setA] = useState(inicial)
  const [paso, setPaso] = useState('')
  const cambiar = (c: Partial<Aher>) => setA((x) => ({ ...x, ...c }))
  const estado: EstadoSimple = a.completado ? 2 : a.iniciado ? 1 : 0
  const guardar = () => {
    const nuevo = leePaso(paso)
    const pasos = [...(a.pasos ?? []), ...(nuevo ? [nuevo] : [])].filter((x) => x.texto.trim())
    guardarAher({ ...a, texto: a.texto.trim(), pasos: pasos.length ? pasos : undefined })
    onClose()
  }
  return (
    <Hoja titulo={existe ? t.mpEditar : t.nuevoAher} onClose={onClose} onGuardar={guardar} puedeGuardar={Boolean(a.texto.trim())}
      pie={existe ? (
        <button type="button" onClick={() => { if (confirm(t.mpBorrarConfirm)) { borrarAher(a.id); onClose() } }}
          className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-semibold text-danger hover:bg-danger-soft">
          <Trash2 size={17} aria-hidden /> {t.borrar}
        </button>
      ) : undefined}>
      <div className="mis-pendents space-y-4">
        <div className="flex items-start gap-3">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-ink/[0.05] text-3xl" aria-hidden>🎒</span>
          <textarea value={a.texto} onChange={(e) => cambiar({ texto: e.target.value })} placeholder={t.mpQueHacer} rows={2} autoFocus={!existe}
            className="min-h-14 flex-1 resize-none bg-transparent pt-2 text-xl font-semibold outline-none" />
        </div>
        <Campo label={t.mpProceso}>
          <SelectorEstado valor={estado} onCambiar={(v) => cambiar({ completado: v === 2, iniciado: v === 1 || undefined })} />
        </Campo>
        <GrupoCampo label={t.mpImportancia}>
          <SelectorImportancia valor={a.importancia} onCambiar={(importancia) => cambiar({ importancia })} />
        </GrupoCampo>
        <Campo label={t.mpEntrega}>
          <span className="flex gap-1.5">
            <input type="date" value={a.fecha ?? ''} onChange={(e) => cambiar({ fecha: e.target.value || undefined, ...(!e.target.value && { hora: undefined }) })} className={`${claseInput} min-w-0`} />
            <input type="time" value={a.hora ?? ''} disabled={!a.fecha} onChange={(e) => cambiar({ hora: e.target.value || undefined })} className={`${claseInput} w-32 min-w-0 disabled:opacity-40`} />
            {a.fecha && <BotoTreureHora onTreure={() => cambiar({ fecha: undefined, hora: undefined })} />}
          </span>
        </Campo>
        <EditorPasos pasos={a.pasos} onCambiar={(pasos) => cambiar({ pasos })} paso={paso} setPaso={setPaso} />
        <p className="text-xs text-muted">{t.mpColeAyuda}</p>
      </div>
    </Hoja>
  )
}

function ResumenVentas({ quehaceres, compacto }: { quehaceres: Quehacer[]; compacto: boolean }) {
  const { t, lang } = useI18n()
  const [abierto, setAbierto] = useState(false)
  const [offset, setOffset] = useState(0)
  const datos = resumenVentas(quehaceres, new Date(), offset)
  if (!datos.hayVentas) return compacto ? null : <p className="mt-2 px-1 text-sm text-muted">{t.mpVentasVacio}</p>
  const { actual, meses, anual } = datos
  const max = Math.max(0.01, ...meses.flatMap((m) => [m.cobrado, m.coste]))
  const titulo = `${t.mpVentasDe} ${mesYAnyo(actual.fecha, lang)}`
  const importes = (x: typeof anual, grafico = false) => (
    <div className="grid grid-cols-3 gap-1 py-2.5 tabular-nums">
      {([[t.mpCobrado, x.cobrado, 'text-(--mp-verde)'], [t.mpGastos, x.coste, 'text-(--mp-acento)'], [t.mpBeneficio, x.beneficio, x.beneficio < 0 ? 'text-danger' : 'text-ink']] as const).map(([nombre, valor, color]) => (
        <div key={nombre} className="min-w-0">
          <span className="flex items-center gap-1 text-xs font-medium text-muted">
            {grafico && nombre !== t.mpBeneficio && <span className={clsx('size-2 shrink-0 rounded-sm bg-current', color)} aria-hidden />}
            {nombre}
          </span>
          <b className={clsx('block text-[15px] tracking-tight wrap-anywhere min-[380px]:text-lg sm:text-xl', color)}>{eur(valor, lang)}</b>
        </div>
      ))}
      {x.sinCoste > 0 && <p className="col-span-full text-xs font-medium text-(--mp-acento)">{t.mpFaltaCoste} · {x.sinCoste}</p>}
    </div>
  )
  return (
    <section className="mt-2 rounded-2xl border border-line bg-surface px-3">
      <button type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}
        className="flex min-h-12 w-full flex-wrap items-center gap-x-1.5 py-1 text-left text-sm font-semibold">
        <ChartNoAxesColumn size={18} className="text-(--mp-verde)" aria-hidden />
        <span className="flex-1">{abierto ? t.mpVerAnyo : titulo}</span>
        {!abierto && <span className="max-w-[47%] text-right text-xs text-muted wrap-anywhere">{t.mpPorCobrar} · {eur(datos.porCobrar, lang)}</span>}
        <ChevronDown size={16} className={clsx('shrink-0', abierto && 'rotate-180')} aria-hidden />
      </button>
      {abierto && (
        <div className="flex items-center justify-between gap-1 border-t border-line pt-2">
          <button type="button" aria-label={t.mesAnterior} onClick={() => setOffset(offset + 1)} className="grid size-11 shrink-0 place-items-center rounded-xl bg-bg"><ChevronLeft size={18} aria-hidden /></button>
          <h3 aria-live="polite" className="text-center text-base font-bold">{titulo}</h3>
          <button type="button" aria-label={t.mesSiguiente} disabled={!offset} onClick={() => setOffset(offset - 1)} className="grid size-11 shrink-0 place-items-center rounded-xl bg-bg disabled:opacity-40"><ChevronRight size={18} aria-hidden /></button>
        </div>
      )}
      {(abierto || !compacto) && importes(actual, abierto)}
      {abierto && (
        <div className="pb-3">
          <div className="-mx-1 grid grid-cols-6">
            {meses.map((m) => {
              const nombre = mesYAnyo(m.fecha, lang)
              const activo = m.offset === offset
              return (
                <button key={m.offset} type="button" aria-pressed={activo} onClick={() => setOffset(m.offset)}
                  aria-label={`${nombre} · ${t.mpCobrado} ${eur(m.cobrado, lang)} · ${t.mpGastos} ${eur(m.coste, lang)} · ${t.mpBeneficio} ${eur(m.beneficio, lang)}`}
                  className={clsx('flex min-w-0 flex-col items-center rounded-xl py-1.5 text-xs font-semibold', activo ? 'bg-bg text-ink ring-1 ring-inset ring-accent' : 'text-muted hover:bg-bg')}>
                  <span className="flex h-20 w-full items-end justify-center gap-0.5 border-b border-line" aria-hidden>
                    {[m.cobrado, m.coste].map((v, i) => <span key={i} className={clsx('w-1/4 max-w-5 rounded-t', i ? 'bg-(--mp-acento)' : 'bg-(--mp-verde)')}
                      style={{ height: v ? `max(2px, ${100 * v / max}%)` : 0 }} />)}
                  </span>
                  <span className="pt-1">{nombre.slice(0, 3)}</span>
                </button>
              )
            })}
          </div>
          <div className="mt-3 rounded-xl bg-bg px-2.5 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">{t.mpAnyo} {actual.fecha.getFullYear()}</h4>
              {offset > 0 && <button type="button" className="-my-2 min-h-11 text-sm font-semibold text-accent underline" onClick={() => setOffset(0)}>{t.mpMesActual}</button>}
            </div>
            {importes(anual)}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">{t.mpVentasAyuda}</p>
          <div className="mt-3 border-t border-line pt-2">
            <p className="flex flex-wrap items-center justify-between gap-1 text-sm font-semibold">
              <span>{t.mpPendientesTodos} ({datos.nPorCobrar})</span>
              <b className="text-base tabular-nums wrap-anywhere">{eur(datos.porCobrar, lang)}</b>
            </p>
            {datos.sinCobrar > 0 && <span className="text-xs font-semibold text-(--mp-acento)">{t.mpSinCobrar} · {datos.sinCobrar}</span>}
          </div>
        </div>
      )}
    </section>
  )
}

function EditorQuehacer({ inicial, onClose }: { inicial: Quehacer; onClose: () => void }) {
  const { t } = useI18n()
  const { quehaceres, guardarQuehacer, borrarQuehacer, facturacion } = useStore()
  const navigate = useNavigate()
  const existe = quehaceres.some((q) => q.id === inicial.id)
  const [q, setQ] = useState(inicial)
  const [paso, setPaso] = useState('')
  const cambiar = (c: Partial<Quehacer>) => setQ((x) => ({ ...x, ...c }))
  const numero = (v: string) => (v.trim() === '' ? undefined : Math.max(0, Number(v.replace(',', '.')) || 0))
  const guardar = (despues?: () => void) => {
    const nuevo = leePaso(paso)
    const pasos = [...(q.pasos ?? []), ...(nuevo ? [nuevo] : [])].filter((x) => x.texto.trim())
    const historial = q.etapa !== inicial.etapa ? { ...q.historial, [q.etapa]: new Date().toISOString() } : q.historial
    const total = q.seccion === 'pretzhet' && !q.precioFijo ? totalPasos(pasos) : undefined
    guardarQuehacer({
      ...q, titulo: q.titulo.trim(), pasos: pasos.length ? pasos : undefined, historial,
      ...(total !== undefined && { precio: total }),
      ...(q.seccion !== 'pretzhet' && { cliente: undefined, precio: undefined, coste: undefined, cobrado: undefined }),
    })
    onClose()
    despues?.()
  }
  // Presupuesto o factura de este encargo: se guarda y se abre el editor con sus datos (decisión 0043).
  const documento = (tipo: 'presupuesto' | 'factura') => guardar(() => navigate({ search: `?ver=facturas&nuevo=${tipo}&de=${q.id}` }))
  // Fecha de entrega (se guarda en `aviso`): la hora es opcional.
  const [fecha, horaAviso] = q.aviso ? [q.aviso.slice(0, 10), q.aviso.slice(11, 16)] : ['', '']
  const fijarAviso = (f: string, h: string) => cambiar({ aviso: f ? (h ? `${f}T${h}` : f) : undefined })

  return (
    <Hoja titulo={existe ? t.mpEditar : t.mpNuevo} onClose={onClose} onGuardar={() => guardar()} puedeGuardar={Boolean(q.titulo.trim())}
      pie={<>
        <button type="button" onClick={() => cambiar({ fijado: !q.fijado })} aria-pressed={Boolean(q.fijado)}
          className={clsx('flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-semibold', q.fijado ? 'bg-(--mp-acento)/12 text-(--mp-acento)' : 'text-ink hover:bg-bg')}>
          <Pin size={17} aria-hidden /> {t.fixar}
        </button>
        {existe && (
          <button type="button" onClick={() => { if (confirm(t.mpBorrarConfirm)) { borrarQuehacer(q.id); onClose() } }}
            className="flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-semibold text-danger hover:bg-danger-soft">
            <Trash2 size={17} aria-hidden /> {t.borrar}
          </button>
        )}
      </>}>
      <div className="mis-pendents space-y-4">
        <div className="flex items-start gap-3">
          <input value={q.emoji ?? ''} onChange={(e) => cambiar({ emoji: [...e.target.value].slice(-2).join('') || undefined })} aria-label={t.mpIcono}
            placeholder="📝" className="size-14 shrink-0 rounded-2xl border-2 border-dashed border-line bg-bg text-center text-3xl outline-none focus:border-accent" />
          <textarea value={q.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} placeholder={t.mpQueHacer} rows={2} autoFocus={!existe}
            className="min-h-14 flex-1 resize-none bg-transparent pt-2 text-xl font-semibold outline-none" />
        </div>
        <div className="-mt-2 flex flex-wrap gap-1.5">
          {EMOJIS.map((e) => (
            <button key={e} type="button" onClick={() => cambiar({ emoji: e })}
              className={clsx('grid size-9 place-items-center rounded-xl text-xl', q.emoji === e ? 'bg-ink/10 ring-2 ring-ink/20' : 'hover:bg-bg')}>{e}</button>
          ))}
        </div>

        <Campo label={t.mpSeccion}>
          <div className="flex gap-2">
            {(['pretzhet', 'dia', 'emma'] as SeccionQuehacer[]).map((s) => (
              <button key={s} type="button" onClick={() => cambiar({ seccion: s, ...(s !== 'pretzhet' && q.etapa !== ULTIMA_ETAPA && q.etapa !== 2 && { etapa: 0 }) })}
                className={clsx('flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border font-semibold',
                  q.seccion === s ? 'border-ink bg-ink text-white' : 'border-line bg-surface')}>
                {ETIQUETA_SECCION[s](t)}
              </button>
            ))}
          </div>
        </Campo>

        {q.seccion === 'pretzhet' && <Campo label={t.mpProceso}>
          <div className="grid grid-cols-5 gap-1.5">
            {ETAPAS_LISTA.map((e) => (
              <button key={e} type="button" onClick={() => cambiar({ etapa: e })} aria-pressed={q.etapa === e}
                className={clsx('flex flex-col items-center gap-0.5 rounded-2xl border-2 px-0.5 py-2 text-[11px] font-semibold sm:text-xs',
                  q.etapa === e ? 'border-ink bg-ink/[0.05]' : 'border-line')}>
                <CaraEtapa etapa={e} size={34} /><span className="max-w-full truncate">{t.mpEtapas[e]}</span>
              </button>
            ))}
          </div>
        </Campo>}

        {q.seccion === 'pretzhet' && (
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-(--mp-acento)/[0.07] p-3">
            <div className="col-span-2"><Campo label={t.mpCliente}>
              <input list="clientes-encargo" value={q.cliente ?? ''} onChange={(e) => cambiar({ cliente: e.target.value || undefined })} className={claseInput} />
              <datalist id="clientes-encargo">{clientesConocidos(facturacion).map((c) => <option key={c.nombre} value={c.nombre} />)}</datalist>
            </Campo></div>
            <Campo label={t.mpPrecio} ayuda={totalPasos(q.pasos) !== undefined ? (q.precioFijo ? t.mpPrecioElegido : t.mpTotalCalculado) : undefined}>
              <InputDecimal valor={q.precioFijo || totalPasos(q.pasos) === undefined ? q.precio : totalPasos(q.pasos)}
                onCambiar={(precio) => cambiar({ precio, precioFijo: totalPasos(q.pasos) !== undefined && precio !== undefined || undefined })}
                className={clsx(claseInput, 'font-semibold')} />
            </Campo>
            <Campo label={t.mpCoste}><input inputMode="decimal" value={q.coste ?? ''} onChange={(e) => cambiar({ coste: numero(e.target.value) })} className={claseInput} /></Campo>
            <label className="col-span-2 flex min-h-11 items-center gap-2.5 font-semibold">
              <input type="checkbox" checked={Boolean(q.cobrado)} onChange={(e) => cambiar({ cobrado: e.target.checked ? new Date().toISOString() : undefined })} className="size-5 accent-(--mp-verde)" />
              💶 {t.mpCobrado}{q.cobrado && <span className="font-normal text-muted">· {diaLocal(q.cobrado)}</span>}
            </label>
            {(['presupuesto', 'factura'] as const).map((tipo) => (
              <button key={tipo} type="button" disabled={!q.titulo.trim()} onClick={() => documento(tipo)}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2 text-sm font-semibold disabled:opacity-40">
                🧾 {tipo === 'presupuesto' ? t.fcHacerPresupuesto : t.fcHacerFactura}
              </button>
            ))}
          </div>
        )}

        <GrupoCampo label={t.mpImportancia}>
          <SelectorImportancia valor={q.importancia} onCambiar={(importancia) => cambiar({ importancia })} />
        </GrupoCampo>

        <Campo label={t.mpEntrega} ayuda={t.mpEntregaAyuda}>
          <span className="flex gap-1.5">
            <input type="date" value={fecha} onChange={(e) => fijarAviso(e.target.value, horaAviso)} className={`${claseInput} min-w-0`} />
            <input type="time" value={horaAviso} disabled={!fecha} onChange={(e) => fijarAviso(fecha, e.target.value)} className={`${claseInput} w-32 min-w-0 disabled:opacity-40`} />
            {q.aviso && <BotoTreureHora onTreure={() => cambiar({ aviso: undefined })} />}
          </span>
        </Campo>

        <Campo label={t.mpNotas}>
          <textarea value={q.notas ?? ''} onChange={(e) => cambiar({ notas: e.target.value || undefined })} rows={3} className={claseTextarea} />
        </Campo>

        <EditorPasos pasos={q.pasos} onCambiar={(pasos) => cambiar({ pasos })} paso={paso} setPaso={setPaso} conPrecio={q.seccion === 'pretzhet'}
          onUsarTotal={q.precioFijo ? (precio) => cambiar({ precio, precioFijo: undefined }) : undefined} />
      </div>
    </Hoja>
  )
}
