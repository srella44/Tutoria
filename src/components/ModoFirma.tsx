// Modo firma paso a paso (decisión 0027): el iPad se entrega a la familia o al alumno.
// 1 · Lectura del acta a pantalla completa → 2 · una pantalla por firmante → 3 · Confirmar → PIN del tutor/a.
// Para volver a la app hace falta el PIN de TUTOR-ia (useCerradura().verificarPin), como antes.
import clsx from 'clsx'
import { ArrowRight, Check, ChevronLeft, Clock, FileText, Lock, PenLine, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { avanzarFirma, etapaFirma, fechaYHoraFirma, PASO_INICIAL, rellenar, type AccionFirma, type PasoFirma } from '../lib/ceremoniaFirma'
import { useRetencion } from '../lib/actualizadorApp'
import { useI18n } from '../lib/i18n'
import { useCerradura } from './Cerradura'
import { DocumentoActa, type DatosActa, type Firmante } from './DocumentoActa'
import { MarcaTutoria } from './MarcaTutoria'
import { PadFirma } from './PadFirma'

export function ModoFirma({ titulo, documento, firmantes, firmas, onFirma, pdf, onSalir }: {
  /** Alumno/a · tipo de acta, en la barra superior. */
  titulo: string
  documento: DatosActa
  firmantes: Firmante[]
  /** Firmas en PNG (data URL), en el orden de `firmantes`. */
  firmas: (string | null | undefined)[]
  onFirma: (indice: number, imagen?: string) => void
  /** Vista previa del PDF rellenado (sin firmas), si ya está lista. */
  pdf?: string
  onSalir: () => void
}) {
  const { t } = useI18n()
  const [paso, setPaso] = useState<PasoFirma>(PASO_INICIAL)
  const [firmadaEn, setFirmadaEn] = useState<Date>(() => new Date())
  const [verPdf, setVerPdf] = useState(false)
  const movil = useMovil()
  const total = firmantes.length
  // Una versión nueva nunca interrumpe la firma: la pantalla de actualización espera a que se acabe (decisión 0031).
  useRetencion('firma')

  // Mientras dura, el botón «atrás» del navegador no saca del modo firma.
  useEffect(() => {
    history.pushState({ modoFirma: true }, '')
    const volver = () => history.pushState({ modoFirma: true }, '')
    window.addEventListener('popstate', volver)
    // La app de debajo no recibe foco ni teclado mientras la familia tiene el iPad.
    const app = document.getElementById('root')
    app?.setAttribute('inert', '')
    return () => {
      window.removeEventListener('popstate', volver)
      app?.removeAttribute('inert')
    }
  }, [])

  const ir = (accion: AccionFirma) => {
    const siguiente = avanzarFirma(paso, accion, firmas, total)
    if (siguiente.tipo === 'confirmar' && paso.tipo !== 'confirmar' && paso.tipo !== 'pin') setFirmadaEn(new Date())
    setPaso(siguiente)
  }

  const { fecha, hora } = fechaYHoraFirma(firmadaEn)
  const firmadaEl = rellenar(t.firmaFirmadaEl, { fecha, hora })
  const momento = rellenar(t.firmaMomento, { fecha, hora })

  return createPortal(
    <div className="modo-firma fixed inset-0 z-50 flex flex-col overflow-hidden overscroll-none bg-bg text-ink" role="dialog" aria-modal="true" aria-label={t.modoFirma}>
      {paso.tipo === 'pin' ? (
        <PantallaPin firmantes={firmantes} firmas={firmas} titulo={documento.titulo} momento={paso.volver.tipo === 'confirmar' ? momento : ''}
          onAnular={() => ir({ tipo: 'anular' })} onSalir={onSalir} />
      ) : (
        <>
          <BarraFirma titulo={titulo} etapa={etapaFirma(paso)} movil={movil} onAcabar={() => ir({ tipo: 'acabar' })} />
          {paso.tipo === 'lectura' && (
            <Lectura documento={documento} onLeido={() => ir({ tipo: 'leido' })} onPdf={() => setVerPdf(true)} />
          )}
          {paso.tipo === 'firma' && (
            <PasoFirmante key={paso.indice} indice={paso.indice} total={total} firmante={firmantes[paso.indice]}
              firma={firmas[paso.indice] ?? undefined} corrigiendo={!!paso.corrigiendo} movil={movil} fecha={fecha}
              onFirma={(imagen) => onFirma(paso.indice, imagen)}
              onAnterior={() => ir({ tipo: 'anterior' })} onSiguiente={() => ir({ tipo: 'siguiente' })} />
          )}
          {paso.tipo === 'confirmar' && (
            <Confirmar documento={documento} firmantes={firmantes} firmas={firmas} firmadaEl={firmadaEl}
              onCorregir={(indice) => ir({ tipo: 'corregir', indice })} onConfirmar={() => ir({ tipo: 'acabar' })} />
          )}
        </>
      )}
      {verPdf && (
        <div className="fixed inset-0 z-10 flex flex-col bg-pizarra/70 pt-safe pb-safe" role="dialog" aria-modal="true" aria-label={t.firmaVerPdf}>
          <div className="mx-auto my-3 flex min-h-0 w-[calc(100%-1.5rem)] max-w-4xl flex-1 flex-col overflow-hidden rounded-2xl bg-surface sm:my-6 sm:w-[calc(100%-3rem)]">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
              <span className="font-semibold">{t.firmaVerPdf}</span>
              <button type="button" onClick={() => setVerPdf(false)} aria-label={t.cerrar}
                className="grid size-11 place-items-center rounded-xl text-muted hover:bg-bg"><X size={20} aria-hidden /></button>
            </div>
            {pdf
              ? <iframe title={t.firmaVerPdf} src={pdf} className="min-h-0 w-full flex-1 bg-white" />
              : <p role="status" className="p-4 text-sm text-muted">{t.pdfCargando}</p>}
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

function useMovil() {
  const consulta = '(max-width: 767px)'
  const [movil, setMovil] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(consulta).matches)
  useEffect(() => {
    const mq = window.matchMedia?.(consulta)
    if (!mq) return
    const cambiar = () => setMovil(mq.matches)
    mq.addEventListener('change', cambiar)
    return () => mq.removeEventListener('change', cambiar)
  }, [])
  return movil
}

const btn = 'inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-[14px] border px-[22px] font-semibold motion-safe:transition-colors disabled:opacity-40'
const btnPri = clsx(btn, 'border-transparent bg-accent text-on-accent shadow-[0_6px_16px_-6px_#14617a88] hover:bg-[#10546a] disabled:shadow-none')
const btnSec = clsx(btn, 'border-line bg-surface text-ink hover:bg-bg')
const btnGhost = clsx(btn, 'border-transparent bg-transparent px-2 text-accent hover:bg-accent-soft')
const btnLg = 'md:min-h-[58px] md:px-[26px] md:text-[17px]'

function BarraFirma({ titulo, etapa, movil, onAcabar }: { titulo: string; etapa: 1 | 2 | 3; movil: boolean; onAcabar: () => void }) {
  const { t } = useI18n()
  const quien = (
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid size-[38px] shrink-0 place-items-center rounded-full bg-accent-soft text-accent"><Lock size={18} aria-hidden /></span>
      <div className="min-w-0">
        <b className="block truncate text-[15px]">{t.modoFirma}</b>
        <small className="block truncate text-xs text-muted">{titulo}</small>
      </div>
    </div>
  )
  const acabar = (
    <button type="button" onClick={onAcabar}
      className="inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-[13px] font-semibold text-muted hover:bg-bg md:h-10 md:px-3.5 md:text-sm">
      <Lock size={16} aria-hidden /> {t.salirModoFirma}
    </button>
  )
  return (
    <header className="pt-safe shrink-0 border-b border-line bg-surface">
      {movil ? (
        <div className="flex flex-col gap-2.5 px-4 pb-3 pt-1.5">
          <div className="flex items-center gap-2.5"><div className="min-w-0 flex-1">{quien}</div>{acabar}</div>
          <Etapas etapa={etapa} />
        </div>
      ) : (
        <div className="grid h-[68px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-6">
          {quien}
          <Etapas etapa={etapa} />
          <div className="justify-self-end">{acabar}</div>
        </div>
      )}
    </header>
  )
}

function Etapas({ etapa }: { etapa: 1 | 2 | 3 }) {
  const { t } = useI18n()
  const nombres = [t.firmaPasoLectura, t.firmaPasoFirmes, t.firmaPasoConfirmar]
  return (
    <ol className="flex items-center justify-center gap-1.5 md:gap-2.5" aria-label={t.modoFirma}>
      {nombres.map((nombre, i) => {
        const k = i + 1
        const hecho = k < etapa
        const actual = k === etapa
        return (
          <li key={nombre} className="contents">
            {i > 0 && <span aria-hidden className={clsx('h-[1.5px] w-4 md:w-9', k <= etapa ? 'bg-accent' : 'bg-line')} />}
            <span aria-current={actual ? 'step' : undefined}
              className={clsx('flex items-center gap-[5px] text-xs font-semibold md:gap-2 md:text-sm', actual ? 'text-ink' : hecho ? 'text-accent' : 'text-muted')}>
              <span className={clsx('grid size-[22px] place-items-center rounded-full border-[1.5px] text-[11px] md:size-[26px] md:text-[13px]',
                actual ? 'border-accent bg-accent text-white' : hecho ? 'border-accent-soft bg-accent-soft text-accent' : 'border-line bg-white')}>
                {hecho ? <Check size={14} strokeWidth={3} aria-hidden /> : k}
              </span>
              {nombre}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function Pie({ children }: { children: ReactNode }) {
  return (
    <footer className="pb-safe shrink-0 border-t border-line bg-surface">
      <div className="flex items-center gap-2 px-4 pb-4 pt-3 md:h-[88px] md:gap-3 md:px-6 md:py-0">{children}</div>
    </footer>
  )
}

function Lectura({ documento, onLeido, onPdf }: { documento: DatosActa; onLeido: () => void; onPdf: () => void }) {
  const { t } = useI18n()
  const lector = useRef<HTMLDivElement>(null)
  const [alFinal, setAlFinal] = useState(false)
  const comprobar = () => {
    const el = lector.current
    if (el) setAlFinal(el.scrollTop + el.clientHeight >= el.scrollHeight - 24)
  }
  useEffect(comprobar, [])
  return (
    <>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div ref={lector} onScroll={comprobar} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-mesa px-3 pt-4 md:px-6 md:pt-7">
          <DocumentoActa datos={documento} />
        </div>
        {!alFinal && <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[90px] bg-gradient-to-b from-mesa/0 to-mesa to-85%" />}
      </div>
      <Pie>
        <button type="button" onClick={onPdf} aria-label={t.firmaVerPdf} className={clsx(btnGhost, 'max-md:min-h-[50px] max-md:text-[15px]')}>
          <FileText size={20} aria-hidden /> <span className="max-md:hidden">{t.firmaVerPdf}</span><span className="md:hidden">PDF</span>
        </button>
        <span className="flex-1" />
        <span className="hidden text-sm text-muted lg:inline">{t.firmaLeedHastaFin}</span>
        <button type="button" onClick={onLeido} className={clsx(btnPri, btnLg, 'max-md:min-h-[50px] max-md:px-4')}>
          {t.firmaHeLegido} <ArrowRight size={20} strokeWidth={2.2} aria-hidden />
        </button>
      </Pie>
    </>
  )
}

function PasoFirmante({ indice, total, firmante, firma, corrigiendo, movil, fecha, onFirma, onAnterior, onSiguiente }: {
  indice: number
  total: number
  firmante: Firmante
  firma?: string
  corrigiendo: boolean
  movil: boolean
  fecha: string
  onFirma: (imagen?: string) => void
  onAnterior: () => void
  onSiguiente: () => void
}) {
  const { t } = useI18n()
  const nombre = firmante.nombre || firmante.rol
  const ultimo = corrigiendo || indice === total - 1
  const textoAtras = corrigiendo ? t.cancelar : indice === 0 ? t.firmaVolverActa : t.firmaAnterior
  const textoSiguiente = ultimo ? t.firmaSiguienteConfirmar : t.siguiente
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-3.5 pt-[18px] md:gap-[18px] md:px-8 md:pb-6 md:pt-7">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <span className="mb-1 inline-block text-[13px] font-bold uppercase tracking-[.08em] text-accent">{firmante.rol}</span>
            <h2 className="text-2xl font-bold tracking-[-.01em] wrap-anywhere md:text-[32px]">{nombre}</h2>
            <p className="mt-1 text-[15px] text-muted">{t.firmaConDedo}</p>
          </div>
          {total > 1 && (
            <div className="hidden shrink-0 items-center gap-2 text-sm font-semibold text-muted md:flex">
              {rellenar(t.firmaNdeM, { n: indice + 1, m: total })}
              {Array.from({ length: total }, (_, i) => (
                <i key={i} aria-hidden className={clsx('block size-2.5 rounded-full',
                  i === indice ? 'bg-accent' : i < indice ? 'bg-accent-soft shadow-[inset_0_0_0_2px_var(--color-accent)]' : 'bg-line')} />
              ))}
            </div>
          )}
        </div>
        <PadFirma imagen={firma} onChange={onFirma} compacto={movil}
          etiqueta={firmante.nombre ? `${firmante.nombre} · ${firmante.rol}` : firmante.rol}
          pieDerecha={movil ? rellenar(t.firmaNdeMCorto, { n: indice + 1, m: total }) : fecha}
          legal={movil ? t.firmaUsoLegalCorto : t.firmaUsoLegal} />
      </div>
      <Pie>
        <button type="button" onClick={onAnterior} aria-label={textoAtras}
          className={clsx(btnGhost, 'max-md:min-h-[50px] max-md:w-11 max-md:px-0')}>
          <ChevronLeft size={20} strokeWidth={2.2} aria-hidden /><span className="max-md:sr-only">{textoAtras}</span>
        </button>
        <span className="hidden flex-1 md:block" />
        <button type="button" disabled={!firma} onClick={() => onFirma(undefined)}
          className={clsx(btnSec, 'max-md:min-h-[50px] max-md:flex-1 max-md:px-3')}>
          <RotateCcw size={19} aria-hidden className="max-md:hidden" /> {t.firmaEmpezarDeNuevo}
        </button>
        <button type="button" disabled={!firma} onClick={onSiguiente}
          className={clsx(btnPri, btnLg, 'max-md:min-h-[50px] max-md:flex-1 max-md:px-3')}>
          {movil && ultimo ? t.firmaPasoConfirmar : textoSiguiente} <ArrowRight size={20} strokeWidth={2.2} aria-hidden />
        </button>
      </Pie>
    </>
  )
}

function Confirmar({ documento, firmantes, firmas, firmadaEl, onCorregir, onConfirmar }: {
  documento: DatosActa
  firmantes: Firmante[]
  firmas: (string | null | undefined)[]
  firmadaEl: string
  onCorregir: (indice: number) => void
  onConfirmar: () => void
}) {
  const { t } = useI18n()
  const lector = useRef<HTMLDivElement>(null)
  const [eligiendo, setEligiendo] = useState(false)
  const completas = firmantes.every((_, i) => !!firmas[i])

  // Se abre por el final del acta: las firmas sobre sus líneas.
  useEffect(() => {
    lector.current?.querySelector('[data-firmas]')?.scrollIntoView?.({ block: 'start' })
  }, [])

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
      <div ref={lector} className="shrink-0 bg-mesa px-3 pt-4 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:px-6 lg:pt-6">
        <DocumentoActa datos={documento} firmantes={firmantes} firmas={firmas} firmadaEl={firmadaEl} estrecho />
      </div>
      <aside className="flex flex-col gap-[18px] border-line bg-surface px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:min-h-0 lg:overflow-y-auto lg:border-l lg:px-[26px] lg:pt-7 lg:pb-[max(1.75rem,env(safe-area-inset-bottom))]">
        <h2 className="text-2xl font-bold">{t.firmaTodoBien}</h2>
        <p className="text-[15px] leading-normal text-muted">{eligiendo ? t.firmaTocaCorregir : t.firmaRepasad}</p>
        <ul className={clsx('overflow-hidden rounded-2xl border', eligiendo ? 'border-accent' : 'border-line')}>
          {firmantes.map((f, i) => (
            <li key={i} className="border-line [&+&]:border-t">
              <button type="button" onClick={() => onCorregir(i)} aria-label={`${t.firmaCorregir} · ${f.nombre || f.rol}`}
                className={clsx('flex min-h-16 w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-bg', eligiendo && 'bg-accent-soft/50')}>
                <span className={clsx('grid size-7 shrink-0 place-items-center rounded-full', firmas[i] ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn')}>
                  {firmas[i] ? <Check size={16} strokeWidth={3} aria-hidden /> : <PenLine size={15} aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[15px]">{f.nombre || f.rol}</b>
                  <span className="block truncate text-[13px] text-muted">{f.nombre ? f.rol : ''}</span>
                </span>
                {firmas[i] && <img src={firmas[i] ?? undefined} alt="" className="h-[38px] w-[86px] shrink-0 object-contain" />}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2.5 rounded-xl bg-bg px-3.5 py-3 text-[15px]">
          <Clock size={20} className="shrink-0 text-accent" aria-hidden /> {firmadaEl}
        </div>
        <div className="mt-auto flex flex-col gap-2.5 pt-2">
          <button type="button" onClick={() => (firmantes.length === 1 ? onCorregir(0) : setEligiendo((e) => !e))}
            aria-pressed={firmantes.length > 1 ? eligiendo : undefined} className={clsx(btnSec, 'w-full')}>
            <PenLine size={19} aria-hidden /> {t.firmaCorregir}
          </button>
          <button type="button" disabled={!completas} onClick={onConfirmar} className={clsx(btnPri, btnLg, 'w-full')}>
            <Check size={20} strokeWidth={2.4} aria-hidden /> {t.firmaConfirmarVolver}
          </button>
        </div>
      </aside>
    </div>
  )
}

const LETRAS: Record<number, string> = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' }

function PantallaPin({ firmantes, firmas, titulo, momento, onAnular, onSalir }: {
  firmantes: Firmante[]
  firmas: (string | null | undefined)[]
  titulo: string
  /** «4/12/2026 a les 10:32» si se llega desde Confirmar. */
  momento: string
  onAnular: () => void
  onSalir: () => void
}) {
  const { t } = useI18n()
  const { verificarPin, activa } = useCerradura()
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const [comprobando, setComprobando] = useState(false)
  const salido = useRef(false)
  const completas = firmantes.every((_, i) => !!firmas[i])

  const correcto = async (candidato: string) => !activa || await verificarPin(candidato)
  const salir = () => {
    if (salido.current) return
    salido.current = true
    onSalir()
  }

  // Con 4 cifras o más se prueba el PIN en silencio (como en el iPhone): si es el bueno, se sale sin pulsar nada.
  // El PIN vive también en una ref: pulsaciones muy seguidas no se pisan entre renders.
  const actual = useRef('')
  const poner = (valor: string) => { actual.current = valor; setPin(valor) }
  const escribir = (cifra: string) => {
    if (actual.current.length >= 8) return
    const nuevo = actual.current + cifra
    poner(nuevo)
    setError(false)
    if (nuevo.length >= 4 && activa) void verificarPin(nuevo).then((ok) => { if (ok) salir() })
  }
  const borrar = () => { poner(actual.current.slice(0, -1)); setError(false) }
  const desbloquear = async () => {
    const candidato = actual.current
    if (candidato.length < 4 || comprobando) return
    setComprobando(true)
    const ok = await correcto(candidato)
    setComprobando(false)
    if (ok) return salir()
    setError(true)
    poner('')
  }

  // Teclado físico (iPad con teclado u ordenador).
  const teclas = useRef({ escribir, borrar, desbloquear, onAnular })
  useEffect(() => { teclas.current = { escribir, borrar, desbloquear, onAnular } })
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) teclas.current.escribir(e.key)
      else if (e.key === 'Backspace') teclas.current.borrar()
      else if (e.key === 'Enter') void teclas.current.desbloquear()
      else if (e.key === 'Escape') teclas.current.onAnular()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  const tecla = 'grid size-[72px] place-items-center rounded-full text-white select-none motion-safe:transition-colors md:size-[84px]'
  return (
    <div className="pin-firma pt-safe pb-safe flex min-h-0 flex-1 flex-col overflow-y-auto bg-petroleo text-white md:grid md:grid-cols-2">
      <div className="flex shrink-0 flex-col justify-center gap-3 border-white/10 px-6 pb-2 pt-8 md:gap-[18px] md:border-r md:px-14 md:py-16">
        <span className="grid size-12 place-items-center rounded-full bg-white/[.08] text-[#9fd9c0] md:size-[60px]">
          {completas ? <Check size={28} strokeWidth={2.4} aria-hidden /> : <Lock size={24} aria-hidden />}
        </span>
        <h2 className="text-[26px] font-bold leading-tight tracking-[-.01em] md:text-[34px]">
          {completas ? <>{t.firmaHechas}<br />{t.firmaGracias}</> : t.modoFirma}
        </h2>
        <p className="max-w-[400px] text-[15px] leading-normal text-[#cfe1ea] md:text-[17px]">{completas ? t.firmaDevolved : t.faltanFirmas}</p>
        <div className="mt-2.5 hidden flex-col gap-2 text-[15px] text-[#cfe1ea] md:flex">
          {firmantes.map((f, i) => firmas[i] && (
            <div key={i} className="flex items-center gap-2.5"><Check size={18} strokeWidth={2.4} className="shrink-0 text-[#9fd9c0]" aria-hidden />{f.nombre ? `${f.nombre} · ${f.rol}` : f.rol}</div>
          ))}
          {momento && <div className="mt-1 opacity-75">{titulo} · {momento}</div>}
        </div>
        <MarcaTutoria className="mt-auto hidden w-[120px] text-white opacity-85 md:block" />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-6 md:gap-[22px] md:p-10">
        <span className="hidden size-[46px] place-items-center rounded-full bg-white/[.08] md:grid"><Lock size={22} aria-hidden /></span>
        <p className="max-w-[330px] text-center text-base leading-snug text-[#e6f0f5] md:text-[17px]">{t.pinParaSalir}</p>
        <div className="flex gap-4" role="status" aria-label={`PIN · ${pin.length}`}>
          {Array.from({ length: Math.max(4, pin.length) }, (_, i) => (
            <i key={i} className={clsx('block size-4 rounded-full border-2', error ? 'border-[#f3a6a0]' : i < pin.length ? 'border-white bg-white' : 'border-white/70')} />
          ))}
        </div>
        <p role="alert" className="min-h-5 text-sm font-semibold text-[#f3b7ae]">{error ? `${t.pinIncorrecto.split('.')[0]}.` : ''}</p>
        <div className="grid grid-cols-[repeat(3,72px)] gap-x-[22px] gap-y-3 md:grid-cols-[repeat(3,84px)] md:gap-y-3.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button key={n} type="button" onClick={() => escribir(String(n))} className={clsx(tecla, 'bg-white/[.07] hover:bg-white/15 active:bg-white/25')}>
              <span className="flex flex-col items-center text-[28px] leading-none md:text-[32px]">
                {n}<small className="mt-1 text-[10px] tracking-[.2em] text-white/55">{LETRAS[n] ?? ' '}</small>
              </span>
            </button>
          ))}
          <button type="button" onClick={onAnular} className={clsx(tecla, 'text-base font-semibold hover:bg-white/10')}>{t.cancelar}</button>
          <button type="button" onClick={() => escribir('0')} className={clsx(tecla, 'bg-white/[.07] text-[28px] hover:bg-white/15 active:bg-white/25 md:text-[32px]')}>0</button>
          <button type="button" onClick={borrar} disabled={!pin} className={clsx(tecla, 'text-base font-semibold hover:bg-white/10 disabled:opacity-40')}>{t.firmaEsborrar}</button>
        </div>
        <button type="button" onClick={() => void desbloquear()} disabled={pin.length < 4 || comprobando}
          className={clsx('min-h-11 rounded-full px-6 text-[15px] font-semibold text-white ring-1 ring-white/40 hover:bg-white/10 disabled:invisible')}>
          {t.desbloquear}
        </button>
      </div>
    </div>
  )
}
