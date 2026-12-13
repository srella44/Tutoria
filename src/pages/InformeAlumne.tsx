// Informe de un alumno (decisión 0036): una caja por sección con «Brolhon dera IA» (ejemplos del estilo del tutor +
// evidencias del alumno, sin salud), «Semblant a…», «Copiar» y «Hèt». «Copiar tot» junta las secciones en orden para
// pegarlas en Canva. Lo que el tutor marca como hecho se aprende como ejemplo de estilo (si no lo ha desactivado).
import clsx from 'clsx'
import { ArrowLeft, Check, Copy, Sparkles, Users } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { AjudaIA } from '../components/AjudaIA'
import { SemblantA, type SeccioActual } from '../components/SemblantA'
import { Card, PageHeader } from '../components/ui'
import { useEstil } from '../data/useEstil'
import { nomAlumne, useInforme } from '../data/useInforme'
import { useScenaris } from '../data/useScenaris'
import { frasaGenere, type Genere } from '../lib/estil/passats'
import { clauDeCamp } from '../lib/estil/seccions'
import { peticioSeccio } from '../lib/informe/borrador'
import { MAX_TEXT, totsElsCamps, type CampText } from '../lib/informe/model'
import { frasaAssistencia, textScenaris } from '../lib/informe/seccions'
import { pistaCamp, titolCamp } from '../lib/informe/textos'
import type { ValorsAlumne } from '../lib/informe/tipus'
import { useI18n } from '../lib/i18n'

const boto = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold'

export function InformeAlumne() {
  const { trimestre: tp, id } = useParams()
  const [params] = useSearchParams()
  const cursoId = params.get('curs') ?? undefined
  const trimestre = Number(tp) as 1 | 2 | 3
  const d = useInforme([1, 2, 3].includes(trimestre) ? trimestre : 1, cursoId)
  const alumno = d.alumnosActivos.find((a) => a.id === id)
  if (![1, 2, 3].includes(trimestre) || !alumno) return <Navigate to={`/informe?t=${trimestre || 1}`} replace />
  return <Fitxa key={`${d.informe.id}|${alumno.id}`} trimestre={trimestre} alumnoId={alumno.id} cursoId={cursoId} />
}

/** Valores del alumno con escritura diferida: el store (cifrado) se actualiza tras una pausa y al salir. */
function useValorsDiferits(alumnoId: string, deStore: ValorsAlumne | undefined, guardar: (c: Record<string, ValorsAlumne>) => void) {
  const [locals, setLocals] = useState<ValorsAlumne>({})
  const pendents = useRef<ValorsAlumne>({})
  const temps = useRef<ReturnType<typeof setTimeout> | null>(null)
  const guardarRef = useRef(guardar)
  useEffect(() => { guardarRef.current = guardar })
  const buidar = useCallback(() => {
    if (temps.current) clearTimeout(temps.current)
    temps.current = null
    if (!Object.keys(pendents.current).length) return
    guardarRef.current({ [alumnoId]: pendents.current })
    pendents.current = {}
  }, [alumnoId])
  useEffect(() => () => buidar(), [buidar])
  const valors = useMemo(() => ({ ...deStore, ...locals }), [deStore, locals])
  const canviar = (clau: string, v: string) => {
    const val = { v: v.slice(0, MAX_TEXT), t: Date.now(), de: 'tutor' }
    pendents.current[clau] = val
    setLocals((x) => ({ ...x, [clau]: val }))
    if (temps.current) clearTimeout(temps.current)
    temps.current = setTimeout(buidar, 700)
  }
  return { valors, canviar, buidar }
}

function Fitxa({ trimestre, alumnoId, cursoId }: { trimestre: 1 | 2 | 3; alumnoId: string; cursoId?: string }) {
  const { t } = useI18n()
  const d = useInforme(trimestre, cursoId)
  // Curso anterior: historial, solo lectura (se puede copiar).
  const llegir = d.historic
  const estil = useEstil()
  const sc = useScenaris()
  const alumno = d.alumnosActivos.find((a) => a.id === alumnoId)!
  const nom = nomAlumne(alumno)
  const { valors, canviar, buidar } = useValorsDiferits(alumnoId, d.valors[alumnoId], d.guardar)
  const [faltes, setFaltes] = useState('')
  const [semblant, setSemblant] = useState<string | null>(null)
  const [copiat, setCopiat] = useState<string | null>(null)
  const acceptats = useRef(new Set<string>())
  const genere = alumno.genere as Genere | undefined
  const fets = new Set(d.fila(alumnoId)?.fets ?? [])
  // Informes de escala (historial): solo sus cajas de texto Satisfaccion/Milhora.
  const camps = useMemo(() => totsElsCamps(d.informe.mode, undefined, d.seccions).filter((c): c is CampText => c.tipus === 'text'), [d.informe.mode, d.seccions])

  const scenaris = useMemo(() => {
    const r = sc.dalumne(alumnoId)
    if (!r) return null
    const id = sc.exp?.trimestres[trimestre - 1]?.id
    return r.trimestres.find((x) => x.trimestre.id === id) ?? r.trimestres[r.trimestres.length - 1] ?? null
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sc.exp, alumnoId, trimestre])

  const textDe = (clau: string) => { const v = valors[clau]?.v; return typeof v === 'string' ? v : '' }
  const evidencies = estil.evidencies(alumnoId, trimestre)
  const seccionsActuals: SeccioActual[] = camps.map((c) => ({ clau: c.clau, seccio: clauDeCamp(c).seccio, titol: titolCamp(c), text: textDe(c.clau) }))

  const aprendre = (c: CampText) => {
    const { seccio, votz } = clauDeCamp(c)
    estil.aprendre([{ id: `apres:${d.informe.id}|${alumnoId}|${c.clau}`, text: textDe(c.clau), seccio, votz, origen: acceptats.current.has(c.clau) ? 'acceptat' : 'escrit', alumnoId, trimestre }])
  }

  const copiarTot = () => {
    const blocs: string[] = []
    if (d.informe.mode === 'qualitatiu') {
      let ambit = ''
      for (const s of d.seccions) {
        if (!s.text) { ambit = s.titol; continue }
        const tx = textDe(`s|${s.id}`).trim()
        if (!tx) continue
        if (ambit && s.nivell > 1) { blocs.push(ambit); ambit = '' }
        blocs.push(`${s.titol}\n${tx}`)
      }
    } else {
      for (const c of camps) { const tx = textDe(c.clau).trim(); if (tx) blocs.push(`${titolCamp(c)}\n${tx}`) }
    }
    void navigator.clipboard?.writeText(blocs.join('\n\n'))
    setCopiat('tot')
  }

  return (
    <>
      <PageHeader title={nom} amplio right={
        <Link to={`/informe?t=${trimestre}${llegir ? `&curs=${d.curso.id}` : ''}`} className="flex min-h-12 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-accent"><ArrowLeft size={18} aria-hidden />{t.informeTrim} T{trimestre}{llegir ? ` · ${d.curso.anyo}` : ''}</Link>
      } />
      <div className="mx-auto max-w-3xl space-y-3 px-4 py-4">
        <Card className="flex flex-wrap items-center gap-2 p-3">
          {!llegir && <>
          <span className="text-sm font-semibold text-muted">{t.genereAlumne}</span>
          <div role="radiogroup" aria-label={t.genereAlumne} className="flex gap-1">
            {(['f', 'm'] as const).map((g) => (
              <button key={g} role="radio" aria-checked={genere === g} onClick={() => d.guardarAlumno({ ...alumno, genere: g })}
                className={clsx('min-h-12 rounded-xl px-4 text-sm font-semibold', genere === g ? 'bg-accent text-on-accent' : 'border border-line bg-surface')}>{g === 'f' ? t.alumna : t.alumneM}</button>
            ))}
          </div>
          </>}
          {llegir && <span className="text-sm font-semibold text-muted">{t.historiau} · {d.curso.anyo}</span>}
          <div className="ml-auto flex flex-wrap gap-2">
            {!llegir && <button type="button" className={clsx(boto, 'border border-line bg-surface')} onClick={() => { buidar(); setSemblant('') }}><Users size={16} aria-hidden />{t.semblantA}</button>}
            <button type="button" className={clsx(boto, 'bg-accent text-on-accent')} onClick={copiarTot}><Copy size={16} aria-hidden />{copiat === 'tot' ? t.copiat : t.copiarTot}</button>
          </div>
        </Card>
        {d.informe.mode === 'qualitatiu' ? d.seccions.map((s) => {
          if (!s.text) return <h2 key={s.id} className="px-1 pt-3 text-xs font-bold uppercase tracking-wide text-muted">{s.titol}</h2>
          const c = camps.find((x) => x.seccio?.id === s.id)
          return c ? renderSeccio(c) : null
        }) : camps.map((c) => renderSeccio(c))}
      </div>
      {semblant !== null && (
        <SemblantA alumne={{ id: alumnoId, nom, curt: alumno.nombre }} genere={genere} classa={d.curs}
          seccions={seccionsActuals} seccio={semblant || undefined}
          consulta={[semblant ? textDe(camps.find((c) => clauDeCamp(c).seccio === semblant)?.clau ?? '') : seccionsActuals.map((s) => s.text).join(' '), ...evidencies].join('\n')}
          evidencies={evidencies}
          onAplicar={(clau, x) => { acceptats.current.add(clau); canviar(clau, x) }}
          onClose={() => setSemblant(null)} />
      )}
    </>
  )

  function renderSeccio(c: CampText) {
    const text = textDe(c.clau)
    const { seccio, votz } = clauDeCamp(c)
    const fet = fets.has(c.clau)
    const pet = peticioSeccio({
      titol: titolCamp(c), persona: votz, notes: text, format: c.seccio?.format, classa: d.curs, guiaEstil: estil.guia,
      suport: [frasaGenere(genere), ...estil.evidencies(alumnoId, trimestre, c.seccio?.id)],
      exemplesEstil: estil.exemplesPer({ seccio, votz, text: [text, ...evidencies].join(' ') }),
    })
    return (
      <Card key={c.clau} className={clsx('space-y-2 p-3', fet && 'border-ok')}>
        <div className="flex items-start justify-between gap-2">
          <label htmlFor={`tx-${c.clau}`} className={clsx('pt-1 font-bold', c.seccio?.nivell === 3 && 'text-sm')}>{titolCamp(c)}</label>
          {!llegir && <button type="button" aria-pressed={fet} onClick={() => { buidar(); d.marcarFet(alumnoId, c.clau, !fet); if (!fet && text.trim()) aprendre(c) }}
            className={clsx(boto, fet ? 'bg-ok text-white' : 'border border-line bg-surface')}><Check size={16} aria-hidden />{t.fet}</button>}
        </div>
        <textarea id={`tx-${c.clau}`} value={text} readOnly={llegir} onChange={(e) => canviar(c.clau, e.target.value)} rows={c.seccio?.format === 'destacat' ? 2 : 4}
          placeholder={pistaCamp(c)} className="w-full rounded-xl border border-line bg-bg p-3 text-base leading-relaxed" />
        <div className="flex flex-wrap gap-2">
          {!llegir && <AjudaIA gran permetBuit senseSalut etiqueta={t.brolhonIA} text={pet.text} context={pet.context} tasques={['seccio', 'corregir']}
            onAplicar={(x) => { acceptats.current.add(c.clau); canviar(c.clau, x) }} />}
          {!llegir && <button type="button" className={clsx(boto, 'border border-line bg-surface')} onClick={() => { buidar(); setSemblant(seccio) }}><Users size={16} aria-hidden />{t.semblantA}</button>}
          {text.trim() && <button type="button" className={clsx(boto, 'border border-line bg-surface')} onClick={() => { void navigator.clipboard?.writeText(text.trim()); setCopiat(c.clau) }}>
            <Copy size={16} aria-hidden />{copiat === c.clau ? t.copiat : t.copiar}</button>}
          {!llegir && c.seccio?.prefill === 'scenaris' && scenaris && (
            <button type="button" className={clsx(boto, 'border border-line bg-surface')} onClick={() => {
              const s = textScenaris(scenaris.escenaris)
              if (s) canviar(c.clau, text.trim() ? `${text.trim()}\n${s}` : s)
            }}><Sparkles size={16} aria-hidden />{t.dsScenaris}</button>
          )}
          {!llegir && c.seccio?.prefill === 'assistencia' && (
            <span className="flex items-center gap-1">
              <input type="number" min={0} inputMode="numeric" value={faltes} onChange={(e) => setFaltes(e.target.value)} aria-label={t.faltes} placeholder={t.faltes}
                className="h-12 w-24 rounded-xl border border-line bg-bg px-2 text-base" />
              <button type="button" className={clsx(boto, 'border border-line bg-surface')} disabled={faltes === ''}
                onClick={() => canviar(c.clau, `${text.trim()}${text.trim() ? ' ' : ''}${frasaAssistencia(Number(faltes))}`)}>{t.ahigerAssistencia}</button>
            </span>
          )}
        </div>
      </Card>
    )
  }
}
