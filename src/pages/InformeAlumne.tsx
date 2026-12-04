// Informe trimestrau de un alumno (decisión 0034): portada (foto solo con la autorización «Fòto» en òc/tostemp; si no,
// portada neutra), todos los campos (el tutor puede corregir lo de cualquiera), Scenaris y asistencia para rellenar,
// Ajuda IA por sección, «Veir» el PDF y «Baishar».
import clsx from 'clsx'
import { ArrowLeft, Camera, Download, Eye, ImageOff, Loader2, Sparkles, Trash2, TriangleAlert, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, Navigate, useParams } from 'react-router-dom'
import { AjudaIA } from '../components/AjudaIA'
import { FormulariInforme } from '../components/FormulariInforme'
import { Card, PageHeader } from '../components/ui'
import { baishar, pdfAlumne, retallarFoto } from '../data/informePdf'
import { useInforme } from '../data/useInforme'
import { useScenaris } from '../data/useScenaris'
import { peticioSeccio } from '../lib/informe/borrador'
import { MAPA } from '../lib/informe/mapa'
import { campsDe, type CampText } from '../lib/informe/model'
import { nomFitxer } from '../lib/informe/textos'
import { frasaAssistencia, textScenaris } from '../lib/informe/seccions'
import { NOMS_NIVELL } from '../lib/informe/model'
import { NOM_GROP, titolCamp } from '../lib/informe/textos'
import { GROPS, type Grop, type Nivell, type ValorsAlumne } from '../lib/informe/tipus'
import { evidenciesScenaris } from '../lib/scenaris'
import { useI18n } from '../lib/i18n'

const boto = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold'

export function InformeAlumne() {
  const { trimestre: tp, id } = useParams()
  const trimestre = Number(tp) as 1 | 2 | 3
  const d = useInforme([1, 2, 3].includes(trimestre) ? trimestre : 1)
  const alumno = d.alumnosActivos.find((a) => a.id === id)
  if (!d.informe || !alumno) return <Navigate to={`/informe?t=${trimestre || 1}`} replace />
  return <Fitxa key={`${d.informe.id}|${alumno.id}`} trimestre={trimestre} alumnoId={alumno.id} />
}

/** Valores del alumno con escritura diferida: el store (cifrado) se actualiza tras una pausa y al salir. */
function useValorsDiferits(informeId: string, alumnoId: string, deStore: ValorsAlumne | undefined, guardar: (informeId: string, c: Record<string, ValorsAlumne>) => void) {
  const [locals, setLocals] = useState<ValorsAlumne>({})
  const pendents = useRef<ValorsAlumne>({})
  const temps = useRef<ReturnType<typeof setTimeout> | null>(null)
  const guardarRef = useRef(guardar)
  useEffect(() => { guardarRef.current = guardar })
  const buidar = useCallback(() => {
    if (temps.current) clearTimeout(temps.current)
    temps.current = null
    if (!Object.keys(pendents.current).length) return
    guardarRef.current(informeId, { [alumnoId]: pendents.current })
    pendents.current = {}
  }, [informeId, alumnoId])
  useEffect(() => () => buidar(), [buidar])
  const valors = useMemo(() => ({ ...deStore, ...locals }), [deStore, locals])
  const canviar = (clau: string, v: Nivell | string | null) => {
    const val = { v, t: Date.now(), de: 'tutor' }
    pendents.current[clau] = val
    setLocals((x) => ({ ...x, [clau]: val }))
    if (temps.current) clearTimeout(temps.current)
    temps.current = setTimeout(buidar, 700)
  }
  return { valors, canviar }
}

function Fitxa({ trimestre, alumnoId }: { trimestre: 1 | 2 | 3; alumnoId: string }) {
  const { t } = useI18n()
  const d = useInforme(trimestre)
  const informe = d.informe!
  const alumno = d.alumnosActivos.find((a) => a.id === alumnoId)!
  const nom = d.alumnes.find((a) => a.id === alumnoId)!.nom
  const { valors, canviar } = useValorsDiferits(informe.id, alumnoId, d.valors[alumnoId], d.guardarValorsInforme)
  const [filtre, setFiltre] = useState<Grop | 'tot'>('tot')
  const [vista, setVista] = useState<string | null>(null)
  const [ocupat, setOcupat] = useState<'veir' | 'baishar' | null>(null)
  const [error, setError] = useState('')
  const [faltes, setFaltes] = useState('')
  const sc = useScenaris()

  const fila = d.fila(alumnoId)
  const autoritzada = alumno.autorizaciones?.foto === 'si'
  const foto = d.foto(alumnoId)
  const ambFoto = autoritzada && fila?.portada !== 'neutra' && !!foto
  const camps = useMemo(() => campsDe(informe.mode, filtre === 'tot' ? GROPS : [filtre], 'tot', d.seccions), [informe.mode, filtre, d.seccions])

  // Scenaris del trimestre (el mismo número de trimestre o, si no, el último con datos).
  const scenaris = useMemo(() => {
    const r = sc.dalumne(alumnoId)
    if (!r) return null
    const id = sc.exp?.trimestres[trimestre - 1]?.id
    return r.trimestres.find((x) => x.trimestre.id === id) ?? r.trimestres[r.trimestres.length - 1] ?? null
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sc.exp, alumnoId, trimestre])

  const textDe = (clau: string) => { const v = valors[clau]?.v; return typeof v === 'string' ? v : '' }

  /** Material de apoyo de una caja o sección: niveles marcados de sus áreas y evidencias de Scenaris. */
  const suport = (c: CampText): string[] => {
    const out: string[] = []
    if (informe.mode === 'escala') {
      const parts = c.parts
      for (const n of campsDe('escala', [c.grop], parts)) {
        const v = valors[n.clau]?.v
        if (n.tipus === 'nivell' && typeof v === 'number') out.push(`${n.indicador.text}: ${NOMS_NIVELL[v]}`)
      }
    }
    if (scenaris && (c.seccio?.prefill === 'scenaris' || c.seccio?.propietari === 'tutor')) out.push(...evidenciesScenaris(scenaris).map((e) => e.text))
    return out.slice(0, 40)
  }

  const accions = (c: CampText) => {
    const text = textDe(c.clau)
    const pet = peticioSeccio({ titol: titolCamp(c), persona: c.grop === 'alumnat' ? 'alumne' : 'mestre', notes: text, suport: suport(c), exemplesEstil: c.seccio?.exemplesEstil, format: c.seccio?.format })
    return (
      <>
        {c.seccio?.prefill === 'scenaris' && scenaris && (
          <button type="button" className={clsx(boto, 'border border-line bg-surface')} onClick={() => {
            const s = textScenaris(scenaris.escenaris)
            if (s) canviar(c.clau, text.trim() ? `${text.trim()}\n${s}` : s)
          }}><Sparkles size={16} aria-hidden />{t.dsScenaris}</button>
        )}
        {c.seccio?.prefill === 'assistencia' && (
          <span className="flex items-center gap-1">
            <input type="number" min={0} inputMode="numeric" value={faltes} onChange={(e) => setFaltes(e.target.value)} aria-label={t.faltes} placeholder={t.faltes}
              className="h-11 w-24 rounded-xl border border-line bg-bg px-2 text-base" />
            <button type="button" className={clsx(boto, 'border border-line bg-surface')} disabled={faltes === ''}
              onClick={() => canviar(c.clau, `${text.trim()}${text.trim() ? ' ' : ''}${frasaAssistencia(Number(faltes))}`)}>{t.ahigerAssistencia}</button>
          </span>
        )}
        {c.grop === 'mestres' && <AjudaIA text={pet.text} tasques={['seccio', 'corregir']} context={pet.context} onAplicar={(x) => canviar(c.clau, x)} />}
      </>
    )
  }

  const generar = async () => {
    setError('')
    try {
      return await pdfAlumne(informe, { nom, valors, foto: ambFoto ? foto : null }, { plantilla: d.plantilla, curs: d.curs, logo: d.curso.logo, seccions: d.seccions })
    } catch {
      setError(informe.mode === 'escala' && !d.plantilla ? t.plantilhaManca : t.pdfError)
      return null
    }
  }
  useEffect(() => () => { if (vista) URL.revokeObjectURL(vista) }, [vista])

  const entrada = useRef<HTMLInputElement>(null)
  const carregarFoto = async (f: File | undefined) => {
    if (!f) return
    try {
      d.guardarFotoInforme(`${informe.id}|${alumnoId}`, await retallarFoto(f, MAPA.portada.foto))
      d.setPortadaInforme(informe.id, alumnoId, 'foto')
    } catch { setError(t.fotoError) }
    if (entrada.current) entrada.current.value = ''
  }

  return (
    <>
      <PageHeader title={nom} icon={undefined} amplio right={
        <Link to={`/informe?t=${trimestre}`} className="flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-accent"><ArrowLeft size={18} aria-hidden />{t.informeTrim}</Link>
      } />
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-4 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card className="space-y-3 p-4">
            <h2 className="text-sm font-bold">{t.portada}</h2>
            <div className="mx-auto aspect-[373/521] w-40 overflow-hidden rounded-xl bg-mesa">
              {ambFoto ? <img src={foto} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-muted"><ImageOff size={32} aria-hidden /></div>}
            </div>
            {autoritzada ? (
              <div className="flex flex-wrap gap-2">
                <input ref={entrada} type="file" accept="image/*" className="sr-only" onChange={(e) => carregarFoto(e.target.files?.[0])} />
                <button type="button" className={clsx(boto, 'border border-line bg-surface')} onClick={() => entrada.current?.click()}><Camera size={16} aria-hidden />{foto ? t.cambiarFoto : t.cargarFoto}</button>
                {foto && <button type="button" className={clsx(boto, 'border border-line bg-surface')} onClick={() => d.setPortadaInforme(informe.id, alumnoId, ambFoto ? 'neutra' : 'foto')}>{ambFoto ? t.portadaNeutra : t.portadaFoto}</button>}
                {foto && <button type="button" aria-label={t.eliminar} className={clsx(boto, 'text-danger')} onClick={() => d.guardarFotoInforme(`${informe.id}|${alumnoId}`, null)}><Trash2 size={16} aria-hidden /></button>}
              </div>
            ) : (
              <p className="flex gap-2 rounded-xl bg-warn-soft p-2 text-xs text-warn"><TriangleAlert size={16} className="shrink-0" aria-hidden />{t.fotoSenseAutoritzacion}</p>
            )}
          </Card>
          <Card className="space-y-2 p-4">
            <button type="button" disabled={ocupat !== null} className={clsx(boto, 'w-full border border-line bg-surface')} onClick={async () => {
              setOcupat('veir')
              const b = await generar()
              setOcupat(null)
              if (b) setVista(URL.createObjectURL(new Blob([b as BlobPart], { type: 'application/pdf' })))
            }}>{ocupat === 'veir' ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Eye size={16} aria-hidden />}{t.veirPdf}</button>
            <button type="button" disabled={ocupat !== null} className={clsx(boto, 'w-full bg-accent text-on-accent')} onClick={async () => {
              setOcupat('baishar')
              const b = await generar()
              setOcupat(null)
              if (b) baishar(b, nomFitxer(nom, trimestre), 'application/pdf')
            }}>{ocupat === 'baishar' ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Download size={16} aria-hidden />}{t.baisharPdf}</button>
            {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
          </Card>
        </div>
        <div className="min-w-0 space-y-3">
          <div role="tablist" className="flex flex-wrap gap-2">
            {(['tot', ...GROPS] as const).map((g) => (
              <button key={g} role="tab" aria-selected={filtre === g} onClick={() => setFiltre(g)}
                className={clsx('min-h-11 rounded-full px-4 text-sm font-semibold', filtre === g ? 'bg-accent text-on-accent' : 'border border-line bg-surface')}>
                {g === 'tot' ? t.tot : NOM_GROP[g]}
              </button>
            ))}
          </div>
          <FormulariInforme camps={camps} valors={valors} onCanvi={canviar} accionsText={accions} />
        </div>
      </div>
      {vista && createPortal(
        <div role="dialog" aria-modal="true" aria-label={t.veirPdf} className="fixed inset-0 z-50 flex flex-col bg-bg">
          <div className="pt-safe flex items-center justify-between gap-2 border-b border-line px-3 py-2">
            <span className="font-semibold">{nom}</span>
            <button type="button" aria-label={t.cerrar} className="grid size-11 place-items-center rounded-xl hover:bg-surface" onClick={() => setVista(null)}><X size={20} /></button>
          </div>
          <iframe title={t.veirPdf} src={vista} className="min-h-0 flex-1 bg-white" />
        </div>, document.body)}
    </>
  )
}
