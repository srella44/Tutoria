import clsx from 'clsx'
import { ArrowDown, ArrowUp, ArrowUpDown, BookHeart, BriefcaseBusiness, ChevronRight, ClipboardList, FileText, FileUp, LayoutGrid, List, MoreHorizontal, NotebookPen, Plus, Search, Sparkles, SquareCheckBig, Upload, Users, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MarcadoRapido } from '../components/Autorizaciones'
import { FormAlumno } from '../components/Formularios'
import { QuickCapture } from '../components/QuickCapture'
import { Avatar, PageHeader } from '../components/ui'
import { useStore } from '../data/store'
import { buscarAlumno } from '../lib/busquedaAlumnado'
import { useI18n } from '../lib/i18n'

const VISTA = 'tutoria.vistaAlumnado'

export function Alumnado() {
  const { t } = useI18n()
  const { alumnos, alumnosActivos, curso, ordenarAlumnos } = useStore()
  const [q, setQ] = useState('')
  const [grid, setGrid] = useState(() => {
    try { return localStorage.getItem(VISTA) === 'fichas' } catch { return false }
  })
  const cambiarVista = (fichas: boolean) => {
    setGrid(fichas)
    try { localStorage.setItem(VISTA, fichas ? 'fichas' : 'lista') } catch { /* sin almacenamiento */ }
  }
  const [captura, setCaptura] = useState<string>()
  const buscador = useRef<HTMLInputElement>(null)
  const [verArchivados, setVerArchivados] = useState(false)
  const [alta, setAlta] = useState(false)
  const [gestion, setGestion] = useState<'ordenar' | 'marcar'>()
  const [soloReligion, setSoloReligion] = useState(false)
  const nReligion = alumnosActivos.filter((a) => a.religion).length
  const ids = alumnosActivos.map((a) => a.id)
  const mover = (i: number, delta: -1 | 1) => {
    const j = i + delta
    if (j < 0 || j >= ids.length) return
    const copia = [...ids]
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
    ordenarAlumnos(copia)
  }
  const ordenarPor = (clave: (a: (typeof alumnosActivos)[number]) => string | number) =>
    ordenarAlumnos([...alumnosActivos]
      .sort((x, y) => { const a = clave(x), b = clave(y); return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b)) })
      .map((a) => a.id))
  const archivados = alumnos.filter((a) => a.estado === 'archivado' && a.cursoId === curso.id)
  const base = verArchivados ? archivados : alumnosActivos
  const lista = base.filter(buscarAlumno(q)).filter((a) => verArchivados || !soloReligion || a.religion)
  const repeticiones = new Map<string, number>()
  if (grid) {
    for (const { nombre } of base) repeticiones.set(nombre, (repeticiones.get(nombre) ?? 0) + 1)
  }
  const cambiarArchivo = () => {
    setVerArchivados(!verArchivados)
    setSoloReligion(false)
    setQ('')
  }

  return (
    <>
      <PageHeader title={t.alumnado} icon={Users} right={
        <button onClick={() => setAlta(true)} aria-label={t.alumnoNuevo}
          className="accion-coral flex min-h-11 items-center gap-1 rounded-xl px-2.5 text-sm font-bold">
          <Plus size={17} aria-hidden />
          <span className="min-[355px]:hidden">{t.alumne}</span>
          <span className="hidden min-[355px]:inline">{t.alumnoNuevo}</span>
        </button>
      } />
      <div className="mx-auto max-w-3xl px-4 pt-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-bold">{curso.grupos.join(', ')}</span>
            <span className="text-sm text-muted">{curso.anyo}</span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-sm font-semibold text-accent tabular-nums">
            <Users size={15} aria-hidden />
            <span className="sr-only">{t.alumnosN} </span>
            {gestion || lista.length === base.length ? base.length : `${lista.length} / ${base.length}`}
          </span>
        </div>

        {!gestion && <div className="mb-3 space-y-2.5">
          {base.length > 0 && (
            <div className="flex min-h-12 items-center gap-2 rounded-2xl border border-line bg-surface pl-3 focus-within:border-accent">
              <Search size={18} className="shrink-0 text-muted" aria-hidden />
              <input ref={buscador} value={q} onChange={(e) => setQ(e.target.value)}
                aria-label={t.cercarNomONumero} placeholder={`${t.nombre} / ${t.porNumero}`}
                className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none" />
              {q && <button aria-label={t.limpiarBusqueda} onClick={() => { setQ(''); buscador.current?.focus() }}
                className="grid size-11 shrink-0 place-items-center rounded-xl text-muted">
                <X size={18} aria-hidden />
              </button>}
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <div role="group" aria-label={t.alumnado} className="inline-flex rounded-2xl border border-line bg-surface p-1">
              {([[false, List, t.mpLista], [true, LayoutGrid, t.vistaFichas]] as const).map(([fichas, Icono, etiqueta]) => (
                <button key={etiqueta} onClick={() => cambiarVista(fichas)} aria-pressed={grid === fichas}
                  className={clsx('flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold min-[375px]:px-4',
                    grid === fichas ? 'bg-petroleo text-white' : 'text-muted hover:bg-bg')}>
                  <Icono size={17} aria-hidden />{etiqueta}
                </button>
              ))}
            </div>
            <MenuMes n={alumnosActivos.length} onGestion={(modo) => {
              setGestion(modo)
              setVerArchivados(false)
              setSoloReligion(false)
              setQ('')
            }} />
          </div>
          {(archivados.length > 0 || (nReligion > 0 && !verArchivados)) && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {nReligion > 0 && !verArchivados && (
                <button onClick={() => setSoloReligion(!soloReligion)} aria-pressed={soloReligion}
                  className={clsx('flex min-h-11 items-center gap-1.5 rounded-xl border px-3 font-semibold', soloReligion ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-muted')}>
                  <BookHeart size={16} aria-hidden /> {t.religion} · {nReligion}
                </button>
              )}
              {archivados.length > 0 && (
                <button onClick={cambiarArchivo} aria-pressed={verArchivados}
                  className={clsx('min-h-11 rounded-xl border px-3 font-semibold', verArchivados ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-muted')}>
                  {t.archivados} · {archivados.length}
                </button>
              )}
            </div>
          )}
        </div>}

        {gestion === 'marcar' ? (
          <MarcadoRapido onHecho={() => setGestion(undefined)} />
        ) : gestion === 'ordenar' ? (
          <>
            <p className="mb-2 text-sm text-muted">{t.ordenAyuda}</p>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">{t.ordenarPor}:</span>
              <button onClick={() => ordenarPor((a) => `${a.nombre} ${a.apellidos}`)} className="min-h-11 rounded-full border border-line px-3 py-1">{t.porNombre}</button>
              <button onClick={() => ordenarPor((a) => `${a.apellidos} ${a.nombre}`)} className="min-h-11 rounded-full border border-line px-3 py-1">{t.porApellidos}</button>
              {alumnosActivos.some((a) => a.numeroLista !== undefined) && (
                <button onClick={() => ordenarPor((a) => a.numeroLista ?? Infinity)} className="min-h-11 rounded-full border border-line px-3 py-1">{t.porNumero}</button>
              )}
              <button onClick={() => setGestion(undefined)} className="ml-auto min-h-11 rounded-full bg-accent px-4 py-1.5 font-semibold text-on-accent">{t.hecho}</button>
            </div>
            <ol className="panel-app rounded-2xl border border-line bg-surface">
              {alumnosActivos.map((a, i) => (
                <li key={a.id} className="flex items-center gap-2 border-b border-line py-1.5 pr-2 pl-4 last:border-0">
                  <span className="w-6 text-sm text-muted tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{a.nombre}</span> <span className="text-muted">{a.apellidos}</span>
                  </span>
                  <button onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`${t.subir} ${a.nombre}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-bg disabled:opacity-30">
                    <ArrowUp size={18} />
                  </button>
                  <button onClick={() => mover(i, 1)} disabled={i === alumnosActivos.length - 1} aria-label={`${t.bajar} ${a.nombre}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-bg disabled:opacity-30">
                    <ArrowDown size={18} />
                  </button>
                </li>
              ))}
            </ol>
          </>
        ) : base.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-10 text-center">
            <Users size={36} className="mx-auto text-muted" aria-hidden />
            <p className="mt-3 text-muted">{t.sinAlumnos}</p>
            <button
              onClick={() => setAlta(true)}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 font-semibold text-on-accent"
            >
              <Plus size={18} /> {t.alumnoNuevo}
            </button>
            <Link to="/importar" className="mt-2 ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold text-accent">
              <Upload size={18} /> {t.importarTitulo}
            </Link>
          </div>
        ) : (
          <>
            {lista.length === 0 && <p role="status" className="rounded-2xl border border-dashed border-line bg-surface p-6 text-center text-muted">{t.mpSinResultados}</p>}
            {lista.length > 0 && <ul className={clsx(grid ? 'grid grid-cols-3 gap-2.5 sm:grid-cols-4' : 'panel-app divide-y divide-line rounded-2xl border border-line bg-surface')}>
              {lista.map((a) => (
                <li key={a.id} className={clsx(!grid && 'flex items-center gap-1 pr-2 sm:pr-3')}>
                  <Link to={`/alumnado/${a.id}`} aria-label={`${a.nombre} ${a.apellidos}`}
                    className={clsx('flex min-w-0 items-center rounded-2xl',
                      grid
                        ? 'panel-app h-full flex-col gap-1.5 border border-line bg-surface px-1 py-3 text-center hover:border-accent'
                        : 'flex-1 gap-2.5 px-2.5 py-2.5 hover:bg-bg sm:px-4',
                      verArchivados && 'opacity-75')}>
                    <Avatar nombre={a.nombre} apellidos={a.apellidos} size={grid ? 48 : 40} />
                    <span className={clsx('min-w-0 font-semibold wrap-anywhere', grid ? 'text-sm leading-tight' : 'flex-1')}>
                      <span className="block">{a.nombre}</span>
                      {(!grid || (repeticiones.get(a.nombre) ?? 0) > 1) && (
                        <span className="block text-sm font-normal text-muted">{a.apellidos}</span>
                      )}
                    </span>
                    {!grid && <ChevronRight className="shrink-0 text-muted" size={16} aria-hidden />}
                  </Link>
                  {!grid && !verArchivados && (
                    <button onClick={() => setCaptura(a.id)} aria-label={`${t.anotar} · ${a.nombre} ${a.apellidos}`}
                      className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-accent-soft px-2.5 text-sm font-semibold text-accent hover:ring-1 hover:ring-accent sm:px-4">
                      <NotebookPen size={17} aria-hidden />{t.anotar}
                    </button>
                  )}
                </li>
              ))}
            </ul>}
          </>
        )}
      </div>
      {alta && <FormAlumno onClose={() => setAlta(false)} />}
      {captura && <QuickCapture preset={[captura]} onClose={() => setCaptura(undefined)} />}
    </>
  )
}

/** Una hoja nativa mantiene el foco en las acciones del alumnado y permite cerrar con Escape. */
function MenuMes({ n, onGestion }: { n: number; onGestion: (modo: 'ordenar' | 'marcar') => void }) {
  const { t } = useI18n()
  const dialogo = useRef<HTMLDialogElement>(null)
  const cerrar = () => dialogo.current?.close()
  const fila = 'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-bg'
  const opcions = [
    { to: '/importar', text: t.importarTitulo, Icona: Upload },
    { to: '/importar-fiches', text: t.fichesTitol, Icona: FileText },
    { to: '/importar-rubriques', text: t.rubriquesTitol, Icona: FileUp },
    { to: '/profesionales', text: t.profesionales, Icona: BriefcaseBusiness },
    { to: '/informes-classa', text: t.informesClassa, Icona: Sparkles },
    { to: '/informe', text: t.informeTrim, Icona: ClipboardList },
  ]
  return (
    <>
      <button onClick={() => dialogo.current?.showModal()} aria-haspopup="dialog"
        className="flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm font-semibold hover:border-accent">
        <MoreHorizontal size={18} aria-hidden />{t.mes}
      </button>
      <dialog ref={dialogo} aria-label={t.alumnado} onClick={(e) => { if (e.target === e.currentTarget) cerrar() }}
        className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[85dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-surface text-ink shadow-lg backdrop:bg-ink/40 sm:inset-y-0 sm:my-auto sm:rounded-3xl">
        <div className="pb-safe">
          <div className="sticky top-0 flex items-center justify-between border-b border-line bg-surface px-4 py-2">
            <h2 className="text-lg font-bold">{t.alumnado}</h2>
            <button type="button" onClick={cerrar} aria-label={t.cerrar} className="grid size-11 place-items-center rounded-full bg-bg">
              <X size={20} aria-hidden />
            </button>
          </div>
          {n > 0 && <div className="border-b border-line p-2">
            <button className={fila} onClick={() => { cerrar(); onGestion('marcar') }}>
              <SquareCheckBig size={19} className="text-accent" aria-hidden />{t.marcar}
            </button>
            {n > 1 && <button className={fila} onClick={() => { cerrar(); onGestion('ordenar') }}>
              <ArrowUpDown size={19} className="text-accent" aria-hidden />{t.ordenar}
            </button>}
          </div>}
          <div className="p-2">
            {opcions.map(({ to, text, Icona }) => (
              <Link key={to} to={to} onClick={cerrar} className={fila}>
                <Icona size={19} className="shrink-0 text-accent" aria-hidden />
                <span className="flex-1">{text}</span>
                <ChevronRight className="text-muted" size={16} aria-hidden />
              </Link>
            ))}
          </div>
        </div>
      </dialog>
    </>
  )
}
