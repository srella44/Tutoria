// «Semblant a…» (decisión 0036): el tutor busca un alumno de otros años por el nombre (o elige uno de los sugeridos),
// ve su texto al lado del actual y lo copia o lo adapta con la IA (anonimizado: [ALUMNE_A] → [ALUMNE]).
// Para todo el informe, «Adaptar tot er informe» manda las secciones una a una y el tutor elige qué aplicar.
import clsx from 'clsx'
import { Copy, Loader2, Search, Sparkles, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../data/store'
import { anonimizar, personesDe, reidentificar } from '../lib/anonimizar'
import { cercarPassats, prepararAdaptacio, suggerirSemblants, textDe, trossosSalut, type Genere } from '../lib/estil/passats'
import { clauDeCamp, nomSeccio } from '../lib/estil/seccions'
import { totsElsCamps } from '../lib/informe/model'
import type { AlumnePassat } from '../lib/estil/tipus'
import { demanarIADetall, ErrorIA } from '../lib/ia'
import { useI18n } from '../lib/i18n'
import { AjudaIA } from './AjudaIA'

const boto = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold'

/** Una sección del alumno actual a la que se puede aplicar un texto. */
export interface SeccioActual { clau: string; seccio: string; titol: string; text: string }

export function TextAmbSalut({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap text-sm leading-relaxed">
      {trossosSalut(text).map((x, i) => x.salut
        ? <mark key={i} className="rounded bg-warn-soft px-0.5 text-warn" title="salut">{x.t}</mark>
        : <span key={i}>{x.t}</span>)}
    </p>
  )
}

/** Textos del mismo alumno en cursos anteriores (informes por sección y observación del acta), como «alumne passat». */
function historicAlumne(alumne: { id: string; nom: string }, st: Pick<ReturnType<typeof useStore>, 'curso' | 'cursos' | 'informes' | 'informesAlumnes' | 'actesAvaloracio'>): AlumnePassat[] {
  const out: AlumnePassat[] = []
  const anyo = (id: string) => st.cursos.find((c) => c.id === id)?.anyo
  for (const inf of st.informes.filter((i) => i.cursoId !== st.curso.id)) {
    const f = st.informesAlumnes.find((x) => x.id === `${inf.id}|${alumne.id}`)
    if (!f) continue
    const seccions = totsElsCamps(inf.mode, undefined, inf.seccions).filter((c) => c.tipus === 'text').flatMap((c) => {
      const v = f.valors[c.clau]?.v
      if (typeof v !== 'string' || !v.trim() || c.tipus !== 'text') return []
      const k = clauDeCamp(c)
      return [{ seccio: k.seccio, votz: k.votz, text: v.trim() }]
    })
    if (seccions.length) out.push({ id: `inf:${inf.id}`, nom: alumne.nom, curs: anyo(inf.cursoId), trimestre: inf.trimestre, font: 'qualitatiu', seccions, alumnoId: alumne.id, t: 0 })
  }
  for (const a of st.actesAvaloracio.filter((x) => x.cursoId !== st.curso.id)) {
    const obs = a.alumnes[alumne.id]?.obs?.trim()
    if (obs) out.push({ id: `acta:${a.id}`, nom: alumne.nom, curs: anyo(a.cursoId), trimestre: a.trimestre, font: 'acta', seccions: [{ seccio: 'acta-alumne', votz: 'mestre', text: obs }], alumnoId: alumne.id, t: 0 })
  }
  return out.sort((a, b) => (b.curs ?? '').localeCompare(a.curs ?? '') || (b.trimestre ?? 0) - (a.trimestre ?? 0))
}

const etiqueta = (p: AlumnePassat) => [p.curs, p.classa, p.trimestre ? `T${p.trimestre}` : ''].filter(Boolean).join(' · ')

export function SemblantA({ alumne, genere, classa, seccions, seccio, consulta, evidencies, onAplicar, onClose }: {
  alumne: { id: string; nom: string; curt: string }
  genere?: Genere
  classa?: string
  /** Secciones del alumno actual (todas en el modo «tot er informe»). */
  seccions: SeccioActual[]
  /** Clave de estilo de la sección abierta; sin valor, todo el informe. */
  seccio?: string
  /** Texto del alumno actual para sugerir (notas, evidencias, borrador). */
  consulta: string
  evidencies: string[]
  onAplicar: (clau: string, text: string) => void
  onClose: () => void
}) {
  const { t } = useI18n()
  const st = useStore()
  const [q, setQ] = useState('')
  const [triat, setTriat] = useState<AlumnePassat | null>(null)
  const propis = st.alumnesPassats.filter((p) => p.alumnoId !== alumne.id)
  const resultats = useMemo(() => (q.trim() ? cercarPassats(propis, q, seccio).slice(0, 30) : []), [q, propis, seccio])
  const suggeriments = useMemo(() => suggerirSemblants(propis, consulta, { seccio, k: 5 }), [propis, consulta, seccio])
  const actual = seccio ? seccions.find((s) => s.seccio === seccio) : undefined
  // Decisión 0037: los informes y actas de este mismo alumno en cursos escolares anteriores (historial).
  const historic = useMemo(() => historicAlumne(alumne, st).filter((p) => !seccio || p.seccions.some((s) => s.seccio === seccio)), [alumne, st, seccio])
  const altres = useMemo(() => [...st.alumnos.map((a) => `${a.nombre} ${a.apellidos}`.trim()), ...st.contactos.map((c) => c.nombre), ...st.profesionales.map((p) => p.nombre)], [st.alumnos, st.contactos, st.profesionales])

  const adaptacio = (p: AlumnePassat, s: SeccioActual, text: string) => prepararAdaptacio({
    textPassat: text, nomPassat: p.nom, nomActual: alumne.nom, curtActual: alumne.curt, genere, titol: s.titol, classa,
    evidencies: [s.text ? `Brolhon actuau: ${s.text}` : '', ...evidencies].filter(Boolean), altres: altres.filter((n) => n !== alumne.nom),
  })

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t.semblantA} className="fixed inset-0 z-50 flex flex-col bg-bg">
      <div className="pt-safe flex items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
        <div className="min-w-0">
          <p className="font-bold">{t.semblantA} <span className="text-muted">· {alumne.nom}</span></p>
          <p className="truncate text-xs text-muted">{actual ? actual.titol : t.adaptarTot}</p>
        </div>
        <button type="button" aria-label={t.cerrar} onClick={onClose} className="grid size-12 place-items-center rounded-xl hover:bg-bg"><X size={22} /></button>
      </div>
      <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto p-3 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:overflow-hidden">
        <div className="space-y-3 md:overflow-y-auto">
          <label className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3">
            <Search size={18} className="text-muted" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.cercarNom} aria-label={t.cercarNom} className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none" />
          </label>
          {historic.length > 0 && (
            <div>
              <h3 className="px-1 pb-1 text-xs font-bold uppercase tracking-wide text-muted">{t.historiau}</h3>
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
                {historic.map((p) => (
                  <li key={p.id}><button type="button" onClick={() => setTriat(p)} className={clsx('flex min-h-12 w-full flex-col items-start px-3 py-2 text-left', triat?.id === p.id && 'bg-accent-soft')}>
                    <span className="font-semibold">{p.nom}</span><span className="text-xs text-muted">{etiqueta(p)}</span>
                  </button></li>
                ))}
              </ul>
            </div>
          )}
          {!st.alumnesPassats.length && <p className="rounded-xl bg-surface p-3 text-sm text-muted">{t.capAlumnePassat}</p>}
          {resultats.length > 0 && (
            <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
              {resultats.map((p) => (
                <li key={p.id}><button type="button" onClick={() => setTriat(p)} className={clsx('flex min-h-12 w-full flex-col items-start px-3 py-2 text-left', triat?.id === p.id && 'bg-accent-soft')}>
                  <span className="font-semibold">{p.nom}</span><span className="text-xs text-muted">{etiqueta(p)}</span>
                </button></li>
              ))}
            </ul>
          )}
          {suggeriments.length > 0 && (
            <div>
              <h3 className="px-1 pb-1 text-xs font-bold uppercase tracking-wide text-muted">{t.suggeriments}</h3>
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
                {suggeriments.map((s) => (
                  <li key={s.passat.id}><button type="button" onClick={() => setTriat(s.passat)} className={clsx('flex min-h-12 w-full flex-col items-start px-3 py-2 text-left', triat?.id === s.passat.id && 'bg-accent-soft')}>
                    <span className="font-semibold">{s.passat.nom} <span className="text-xs font-normal text-muted">{etiqueta(s.passat)}</span></span>
                    <span className="text-xs text-muted">{t.enComun}: {s.claus.join(', ')}</span>
                  </button></li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-3 md:overflow-y-auto">
          {triat ? (seccio ? <Comparar p={triat} s={actual ?? seccions[0]} seccio={seccio} adaptacio={adaptacio} onAplicar={(x) => { onAplicar((actual ?? seccions[0]).clau, x); onClose() }} />
            : <AdaptarTot p={triat} seccions={seccions} adaptacio={adaptacio} onAplicar={(canvis) => { for (const [k, v] of Object.entries(canvis)) onAplicar(k, v); onClose() }} />)
            : <p className="rounded-xl bg-surface p-4 text-sm text-muted">{t.semblantAjuda}</p>}
        </div>
      </div>
    </div>, document.body)
}

function Comparar({ p, s, seccio, adaptacio, onAplicar }: {
  p: AlumnePassat; s: SeccioActual; seccio: string
  adaptacio: (p: AlumnePassat, s: SeccioActual, text: string) => ReturnType<typeof prepararAdaptacio>
  onAplicar: (text: string) => void
}) {
  const { t } = useI18n()
  const text = textDe(p, seccio)
  const [copiat, setCopiat] = useState(false)
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <section className="space-y-2 rounded-2xl border border-line bg-surface p-3">
        <h3 className="text-sm font-bold">{p.nom} <span className="font-normal text-muted">· {etiqueta(p)}</span></h3>
        {text ? <TextAmbSalut text={text} /> : <p className="text-sm text-muted">{t.senseTextSeccio}</p>}
        {text && trossosSalut(text).some((x) => x.salut) && <p className="text-xs font-semibold text-warn">{t.salutMarcada}</p>}
        {text && (
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" className={clsx(boto, 'border border-line bg-surface')} onClick={() => { void navigator.clipboard?.writeText(text); setCopiat(true) }}>
              <Copy size={16} aria-hidden />{copiat ? t.copiat : t.copiar}
            </button>
            <AjudaIA gran etiqueta={t.adaptarIA} text={text} tasques={['adaptar']} senseSalut preparar={() => adaptacio(p, s, text)} onAplicar={onAplicar} />
          </div>
        )}
      </section>
      <section className="space-y-2 rounded-2xl border border-line bg-surface p-3">
        <h3 className="text-sm font-bold">{t.textActual} <span className="font-normal text-muted">· {nomSeccio(seccio)}</span></h3>
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{s.text || '—'}</p>
      </section>
    </div>
  )
}

function AdaptarTot({ p, seccions, adaptacio, onAplicar }: {
  p: AlumnePassat; seccions: SeccioActual[]
  adaptacio: (p: AlumnePassat, s: SeccioActual, text: string) => ReturnType<typeof prepararAdaptacio>
  onAplicar: (canvis: Record<string, string>) => void
}) {
  const { t } = useI18n()
  const st = useStore()
  const parells = seccions.map((s) => ({ s, text: textDe(p, s.seccio) })).filter((x) => x.text.trim())
  const [estat, setEstat] = useState<'veir' | 'enviant' | 'fet'>('veir')
  const [n, setN] = useState(0)
  const [resultats, setResultats] = useState<Record<string, string>>({})
  const [triats, setTriats] = useState<Set<string>>(new Set())
  const [error, setError] = useState('')
  const persones = personesDe({ alumnos: st.alumnos, contactos: st.contactos, profesionales: st.profesionales, tutor: st.curso.tutor })
  const secrets = st.alumnos.flatMap((x) => [x.contrasenhaEscolar ?? '', x.correuEscolar ?? ''])
  // Lo mismo que se enseña es lo que se envía: adaptación + segunda anonimización con las personas del cuaderno.
  const enviaments = useMemo(() => parells.map(({ s, text }) => {
    const a = adaptacio(p, s, text)
    const sep = '\n␞\n'
    const b = anonimizar(`${a.text}${sep}${a.context}`, persones, secrets)
    const [tx, cx = ''] = b.text.split(sep)
    return { clau: s.clau, titol: s.titol, text: tx, context: cx, mapa: { ...b.mapa, ...a.mapa } }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [p.id])
  const enviar = async () => {
    setEstat('enviant'); setError('')
    const out: Record<string, string> = {}
    for (const [i, e] of enviaments.entries()) {
      setN(i + 1)
      try { out[e.clau] = reidentificar((await demanarIADetall('adaptar', e.text, e.context)).text, e.mapa) }
      catch (x) { setError(x instanceof ErrorIA ? x.codi : 'ia'); break }
    }
    setResultats(out); setTriats(new Set(Object.keys(out))); setEstat('fet')
  }
  if (!parells.length) return <p className="rounded-xl bg-surface p-4 text-sm text-muted">{t.senseTextSeccio}</p>
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-surface p-3 text-sm text-muted">{t.adaptarTotAjuda}</p>
      {estat !== 'fet' ? <>
        {enviaments.map((e, i) => (
          <section key={e.clau} className="space-y-1 rounded-2xl border border-line bg-surface p-3">
            <h3 className="text-sm font-bold">{e.titol}</h3>
            <TextAmbSalut text={parells[i].text} />
            <details className="text-xs text-muted"><summary className="min-h-11 cursor-pointer py-2">{t.iaSEnviara}</summary><p className="whitespace-pre-wrap">{e.text}</p></details>
          </section>
        ))}
        <button type="button" disabled={estat === 'enviant'} className={clsx(boto, 'w-full bg-accent text-on-accent')} onClick={enviar}>
          {estat === 'enviant' ? <><Loader2 size={16} className="animate-spin" aria-hidden />{t.enviant.replace('{n}', String(n)).replace('{m}', String(enviaments.length))}</> : <><Sparkles size={16} aria-hidden />{t.adaptarTot}</>}
        </button>
        <p className="text-xs text-muted">{t.iaPrivacitat}</p>
      </> : <>
        {enviaments.filter((e) => resultats[e.clau]).map((e) => (
          <label key={e.clau} className="block space-y-1 rounded-2xl border border-line bg-surface p-3">
            <span className="flex min-h-11 items-center gap-3 text-sm font-bold">
              <input type="checkbox" className="size-5" checked={triats.has(e.clau)} onChange={() => setTriats((s) => { const x = new Set(s); if (x.has(e.clau)) x.delete(e.clau); else x.add(e.clau); return x })} />{e.titol}
            </span>
            <textarea value={resultats[e.clau]} onChange={(ev) => setResultats((r) => ({ ...r, [e.clau]: ev.target.value }))} rows={5} className="w-full rounded-xl border border-line bg-bg p-3 text-base" />
          </label>
        ))}
        <p className="rounded-xl bg-warn-soft p-3 text-xs font-semibold text-warn">{t.iaRevisa}</p>
        <button type="button" className={clsx(boto, 'w-full bg-accent text-on-accent')} disabled={!triats.size}
          onClick={() => onAplicar(Object.fromEntries(Object.entries(resultats).filter(([k]) => triats.has(k))))}>{t.aplicarSeleccio}</button>
      </>}
      {error && <p role="alert" className="text-sm font-semibold text-danger">{t.iaError}</p>}
    </div>
  )
}
