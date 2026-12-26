import { EstadoMac } from '../components/Nas'
// Listado y alta de amassades del alumnado o sesiones internas del centro.
import clsx from 'clsx'
import { Building2, CalendarPlus, Handshake, ChevronDown, ChevronRight, Folder, NotebookPen, Plus, Trash2, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { DocumentosClaustre } from '../components/DocumentosClaustre'
import { EstadoCita } from '../components/EstadoCita'
import { Card, Empty, PageHeader, SectionTitle } from '../components/ui'
import { useStore } from '../data/store'
import { anotarDesdeLista, citaProtegida, citaRealizada, esClaustre, tiposAmassada, tiposClaustre, type Registro, type TipoRegistro } from '../data/types'
import { descargarCalendario } from '../lib/calendario'
import { diaLocal, diasDesdeHoy, fechaCorta, fechaHora, hora } from '../lib/fechas'
import { useI18n } from '../lib/i18n'
import { useAhora } from '../lib/useAhora'

export function Reuniones({ claustre = false }: { claustre?: boolean }) {
  const { t, lang, tipo } = useI18n()
  const { registros, alumnos, borrarRegistro } = useStore()
  const [nueva, setNueva] = useState<readonly TipoRegistro[]>()
  const nombre = (id: string) => alumnos.find((a) => a.id === id)?.nombre ?? '?'

  // En Amassades, las reuniones y los Te escoti van en pestañas separadas: nunca mezclados.
  const [vista, setVista] = useState<'amassades' | 'teEscoti'>('amassades')
  const tiposReunion: readonly TipoRegistro[] = claustre ? tiposClaustre
    : tiposAmassada.filter((tp) => (vista === 'teEscoti') === (tp === 'teEscoti'))
  const carpetas: { nombre: string; tipos: readonly TipoRegistro[] }[] = claustre
    ? [{ nombre: t.claustre, tipos: tiposClaustre }]
    : vista === 'teEscoti'
      ? [{ nombre: tipo.teEscoti, tipos: ['teEscoti'] }]
      : [
          { nombre: t.familhesCol, tipos: ['reunionFamilia'] },
          { nombre: t.carpetaAuti, tipos: tiposReunion.filter((tp) => tp !== 'reunionFamilia') },
        ]
  const tituloNueva = claustre ? t.nuevaSesion : t.nuevaReunion
  const ahora = useAhora().getTime()
  const todas = registros.filter((r) => tiposReunion.includes(r.tipo))
  const pendientes = todas.filter((r) => !citaRealizada(r))
  const proximas = pendientes.filter((r) => Date.parse(r.fecha) >= ahora).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const atrasadas = pendientes.filter((r) => Date.parse(r.fecha) < ahora).sort((a, b) => b.fecha.localeCompare(a.fecha))
  const realizadas = todas.filter(citaRealizada).sort((a, b) => b.fecha.localeCompare(a.fecha))

  const fila = (r: Registro) => {
    const protegida = citaProtegida(r)
    const titulo = protegida ? tipo[r.tipo] : r.titulo || tipo[r.tipo]
    const personas = claustre ? '' : r.alumnoIds.map(nombre).join(', ')
    const detalle = [!protegida && r.titulo && tipo[r.tipo], personas].filter(Boolean).join(' · ')
    const fecha = fechaCorta(r.fecha, lang)
    const [diaSemana, fechaBreve] = fecha.split(' ')
    const hoy = diasDesdeHoy(r.fecha) === 0
    return (
      <li key={r.id} className="border-b border-line p-2.5 last:border-0 sm:flex sm:items-center sm:gap-3">
        <Link to={`/reunion/${r.id}`} state={{ desdeTutoria: true }}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl hover:bg-bg">
          <span data-color={hoy ? 'coral' : claustre ? 'azul' : 'lila'}
            className="cita-fecha flex min-h-14 w-[4.25rem] shrink-0 flex-col items-center justify-center rounded-xl">
            <span className="text-xs font-semibold">{hoy ? t.hoy : fechaBreve}</span>
            <span className="text-base font-bold tabular-nums">{hora(r.fecha)}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-muted capitalize">{hoy ? fecha : diaSemana}</span>
            <span className="block font-bold wrap-anywhere">{titulo}</span>
            {detalle && <span className="block truncate text-sm text-muted">{detalle}</span>}
            {r.estado === 'sinFirmar' && <span className="block text-xs text-warn">{t.actasSinFirmar}</span>}
            <EstadoMac cita={r} compacto />
          </span>
          <ChevronRight size={17} className="shrink-0 text-muted" aria-hidden />
        </Link>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 sm:mt-0">
          <EstadoCita cita={r} />
          {anotarDesdeLista(r) && <Link to={`/reunion/${r.id}`} state={{ desdeTutoria: true, anotar: true }}
            aria-label={`${t.anotar} · ${titulo} · ${fechaHora(r.fecha, lang)}`}
            className="flex min-h-11 items-center gap-1.5 rounded-xl bg-accent-soft px-3 text-sm font-semibold text-accent hover:ring-1 hover:ring-accent">
            <NotebookPen size={17} aria-hidden />{t.anotar}
          </Link>}
          <button type="button" aria-label={`${t.borrar} · ${titulo} · ${fechaHora(r.fecha, lang)}`} title={t.borrar}
            onClick={() => {
              if (window.confirm(`${titulo} · ${fechaHora(r.fecha, lang)}\n\n${t.confirmarBorrarCita}`)) borrarRegistro(r.id)
            }}
            className="ml-auto grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger">
            <Trash2 size={17} aria-hidden />
          </button>
        </div>
      </li>
    )
  }

  return (
    <>
      <PageHeader
        title={claustre ? t.claustre : t.reuniones}
        icon={claustre ? Building2 : Handshake}
        color={claustre ? 'azul' : 'lila'}
        right={
          <>
            <button
              disabled={todas.length === 0}
              title={t.exportarCalendar}
              aria-label={t.exportarCalendar}
              onClick={() => descargarCalendario(todas, (r) => esClaustre(r.tipo) ? tipo[r.tipo] : t.eventoPrivado)}
              className="grid size-11 place-items-center rounded-lg text-muted hover:bg-bg disabled:opacity-50"
            >
              <CalendarPlus size={20} />
            </button>
            <button
              onClick={() => setNueva(tiposReunion)}
              aria-label={tituloNueva}
              className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-xl accion-coral px-3 text-sm font-semibold"
            >
              <Plus size={17} aria-hidden />
              <span className="hidden min-[440px]:inline">{tituloNueva}</span>
              <span className="hidden min-[345px]:inline min-[440px]:hidden">{t.citaNuevaCorta}</span>
            </button>
          </>
        }
      />
      <div className="mx-auto max-w-3xl px-4">
        {!claustre && (
          <div role="tablist" aria-label={t.reuniones} className="mt-4 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-1">
            {([['amassades', t.reuniones], ['teEscoti', tipo.teEscoti]] as const).map(([v, label]) => {
              const n = registros.filter((r) => tiposAmassada.includes(r.tipo as (typeof tiposAmassada)[number]) && (v === 'teEscoti') === (r.tipo === 'teEscoti') && !citaRealizada(r)).length
              return (
                <button key={v} role="tab" aria-selected={vista === v} onClick={() => setVista(v)}
                  className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold ${vista === v ? 'bg-accent text-on-accent' : 'text-muted'}`}>
                  {label}{n > 0 && <span className={`rounded-full px-2 text-xs ${vista === v ? 'bg-white/25' : 'bg-bg'}`}>{n}</span>}
                </button>
              )
            })}
          </div>
        )}
        <SectionTitle count={proximas.length}>{t.proximasN}</SectionTitle>
        <Card>{proximas.length === 0 ? <Empty>{t.nadaPendiente}</Empty> : <ul>{proximas.map(fila)}</ul>}</Card>
        {atrasadas.length > 0 && <>
          <SectionTitle count={atrasadas.length}>{t.citasPendientesPasadas}</SectionTitle>
          <Card><ul>{atrasadas.map(fila)}</ul></Card>
        </>}
        <SectionTitle count={todas.length}>{t.carpetasCitas}</SectionTitle>
        <div className="space-y-2">
          {carpetas.map(({ nombre, tipos }) => {
            const grupos = [
              { titulo: t.proximasN, citas: proximas },
              { titulo: t.citasPendientesPasadas, citas: atrasadas },
              { titulo: t.citasHechas, citas: realizadas },
            ].map(({ titulo, citas }) => ({ titulo, citas: citas.filter((r) => tipos.includes(r.tipo)) }))
            const total = grupos.reduce((n, grupo) => n + grupo.citas.length, 0)
            return (
              <details key={tipos[0]} className="carpeta-citas group rounded-2xl border border-line bg-surface">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4">
                  <Folder size={19} className="shrink-0 text-accent" aria-hidden />
                  <span className="flex-1 font-semibold">{nombre}</span>
                  <span className="rounded-full bg-bg px-2.5 py-0.5 text-xs font-semibold text-muted">{total}</span>
                  <ChevronDown size={17} className="shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <div className="border-t border-line p-2">
                  <button type="button" onClick={() => setNueva(tipos)} aria-label={`${tituloNueva} · ${nombre}`}
                    className="flex min-h-11 items-center gap-2 rounded-xl bg-accent-soft px-3 text-sm font-semibold text-accent">
                    <Plus size={17} aria-hidden />{tituloNueva}
                  </button>
                  {total === 0 && <Empty>{t.sinRegistros}</Empty>}
                  {grupos.map(({ titulo, citas }) => citas.length > 0 && (
                    <section key={titulo}>
                      <h3 className="px-2 pt-3 text-sm font-semibold text-muted">{titulo}</h3>
                      <ul>{citas.map(fila)}</ul>
                    </section>
                  ))}
                </div>
              </details>
            )
          })}
        </div>
        {claustre && <DocumentosClaustre />}
      </div>
      {nueva && <NuevaReunion key={vista} claustre={claustre} tituloNueva={tituloNueva} tiposReunion={nueva} onClose={() => setNueva(undefined)} />}
    </>
  )
}

// Alta de reuniones desde la sección y desde la captura rápida.

export function NuevaReunion({ claustre, tiposReunion, tituloNueva, onClose, tipoInicial, diaInicial }: {
  claustre: boolean
  tiposReunion: readonly TipoRegistro[]
  tituloNueva: string
  onClose: () => void
  /** Desde «Registre nau»: el tipo elegido y, si viene de la Agenda, el día. */
  tipoInicial?: TipoRegistro
  diaInicial?: string
}) {
  const { t, tipo: tipoLabel } = useI18n()
  const { alumnosActivos: alumnos, addRegistro } = useStore()
  const [tipo, setTipo] = useState<TipoRegistro>(tipoInicial ?? tiposReunion[0])
  const [sel, setSel] = useState<string[]>([])
  const [titulo, setTitulo] = useState('')
  const [otros, setOtros] = useState<{ id: string; nombre: string; curso: string }[]>([])
  const [fecha, setFecha] = useState(() => {
    if (diaInicial) return diaInicial
    const manana = new Date()
    manana.setDate(manana.getDate() + 1)
    return diaLocal(manana)
  })
  const [horaVal, setHora] = useState('17:00')
  const tituloPropio = tipo === 'otraAmassada' || tipo === 'otroClaustre'
  const teEscoti = tipo === 'teEscoti'
  const instante = new Date(`${fecha}T${horaVal}`)
  const tieneAlumnado = sel.length > 0 || (teEscoti && otros.length > 0)
  const completos = !teEscoti || otros.every((a) => a.nombre.trim() && a.curso.trim())
  const ok = (claustre || tieneAlumnado) && completos &&
    (!tituloPropio || titulo.trim().length > 0) && Number.isFinite(instante.getTime())

  const toggle = (id: string) =>
    setSel((s) => tipo === 'reunionFamilia' ? [id] : s.includes(id) ? s.filter((x) => x !== id) : [...s, id])
  const editarOtro = (id: string, campo: 'nombre' | 'curso', valor: string) =>
    setOtros((lista) => lista.map((a) => a.id === id ? { ...a, [campo]: valor } : a))

  const crear = () => {
    if (!ok) return
    addRegistro({
      tipo,
      fecha: instante.toISOString(),
      alumnoIds: sel,
      titulo: titulo.trim() || undefined,
      alumnosOtrosCursos: teEscoti && otros.length > 0
        ? otros.map((a) => ({ nombre: a.nombre.trim(), curso: a.curso.trim() }))
        : undefined,
      texto: '',
      etiquetas: [],
      visibilidad: teEscoti ? 'protegido' : tipo === 'reunionFamilia' ? 'normal' : 'reservado',
      programada: true,
      estado: teEscoti ? 'abierto' : undefined,
    })
    onClose()
  }

  return (
    <div className="pt-safe fixed inset-0 z-40 flex flex-col bg-surface">
      <div role="dialog" aria-modal="true" aria-label={tituloNueva} onClick={(e) => e.stopPropagation()}
        className="pb-safe min-h-0 w-full flex-1 overflow-y-auto overscroll-contain bg-surface"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
          <button onClick={onClose} className="grid size-11 place-items-center text-muted" aria-label={t.cancelar}>
            <X size={22} />
          </button>
          <span className="font-semibold">{tituloNueva}</span>
          <button onClick={crear} disabled={!ok} className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent disabled:opacity-40">
            {t.crear}
          </button>
        </div>
        <div className="space-y-3 p-4">
          <Campos titulo={t.tipo} resumen={tipoLabel[tipo]}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {tiposReunion.map((tp) => (
                <button key={tp} aria-pressed={tipo === tp} onClick={() => {
                  setTipo(tp)
                  if (tp === 'reunionFamilia') setSel((s) => s.slice(0, 1))
                }} className={clsx('min-h-11 rounded-xl border px-2 text-sm',
                  tipo === tp ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-line')}>
                  {tipoLabel[tp]}
                </button>
              ))}
            </div>
          </Campos>
          <Campos titulo={tituloPropio ? `${t.tituloCita} *` : t.tituloCita} resumen={titulo}>
            <input aria-label={t.tituloCita} value={titulo} onChange={(e) => setTitulo(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-bg px-3" />
          </Campos>
          <Campos titulo={t.fechaYHora} resumen={[fecha, horaVal].filter(Boolean).join(' · ')}>
            <div className="grid grid-cols-2 gap-2">
              <label className="min-w-0 text-xs font-semibold text-muted">
                {t.fechaLbl}
                <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2 text-base text-ink" />
              </label>
              <label className="min-w-0 text-xs font-semibold text-muted">
                {t.horaLbl}
                <input type="time" value={horaVal} onChange={(e) => setHora(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2 text-base text-ink" />
              </label>
            </div>
          </Campos>
          {!claustre && (
            <Campos titulo={t.elegirAlumnos} resumen={sel.length ? String(sel.length) : undefined}>
              <div className="flex flex-wrap gap-2">
                {alumnos.map((a) => (
                  <button key={a.id} onClick={() => toggle(a.id)} aria-pressed={sel.includes(a.id)}
                    className={clsx('min-h-11 rounded-full border px-3 text-sm',
                      sel.includes(a.id) ? 'border-accent bg-accent text-on-accent' : 'border-line')}>
                    {a.nombre}
                  </button>
                ))}
              </div>
            </Campos>
          )}
          {teEscoti && (
            <Campos titulo={t.otrosCursos} resumen={otros.length ? String(otros.length) : undefined}>
              <div className="space-y-3">
                {otros.map((a) => (
                  <div key={a.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
                    <label className="min-w-0 text-xs font-semibold text-muted">
                      {t.nombreAlumno}
                      <input value={a.nombre} onChange={(e) => editarOtro(a.id, 'nombre', e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2 text-base text-ink" />
                    </label>
                    <label className="min-w-0 text-xs font-semibold text-muted">
                      {t.cursoAlumno}
                      <input value={a.curso} onChange={(e) => editarOtro(a.id, 'curso', e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2 text-base text-ink" />
                    </label>
                    <button aria-label={t.quitarAlumno} onClick={() => setOtros((lista) => lista.filter((item) => item.id !== a.id))} className="grid size-11 place-items-center rounded-xl text-muted hover:bg-bg">
                      <X size={18} />
                    </button>
                  </div>
                ))}
                <button onClick={() => {
                  const id = crypto.randomUUID()
                  setOtros((lista) => [...lista, { id, nombre: '', curso: '' }])
                }} className="flex min-h-11 items-center gap-2 rounded-xl bg-accent-soft px-3 text-sm font-semibold text-accent">
                  <Plus size={17} /> {t.agregarAlumno}
                </button>
              </div>
            </Campos>
          )}
        </div>
      </div>
    </div>
  )
}

function Campos({ titulo, resumen, children }: { titulo: string; resumen?: string; children: ReactNode }) {
  const [abierto, setAbierto] = useState(true)
  return (
    <details open={abierto} onToggle={(e) => setAbierto(e.currentTarget.open)} className="rounded-xl border border-line">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm">
        <span className="font-semibold">{titulo}</span>
        {resumen && <span className="min-w-0 flex-1 truncate text-right text-xs text-muted">{resumen}</span>}
        <ChevronDown size={16} className="ml-auto shrink-0 text-muted" aria-hidden />
      </summary>
      <div className="px-3 pb-3">{children}</div>
    </details>
  )
}
