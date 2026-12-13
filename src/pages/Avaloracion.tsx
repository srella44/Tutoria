// «Session d'avaloracion» (decisión 0036): el acta del trimestre. Párrafo del grupo (OBSERVACIONS) y una observación por
// alumno, con «Brolhon dera IA» (ejemplos de actas del tutor, sin salud) y «Semblant a…» (observaciones de otros años).
// En el T3, las alertas de las notas finales (decisión 0038). Los acuerdos los escribe el tutor y nunca van a la IA. «Copiar» y «Baishar eth .docx» (tabla Alumne | Observacion).
import clsx from 'clsx'
import { ArrowLeft, ClipboardList, Copy, Download, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AjudaIA } from '../components/AjudaIA'
import { SemblantA } from '../components/SemblantA'
import { SelectorCurs } from '../components/SelectorCurs'
import { AlertesNotes } from '../components/notes/AlertesNotes'
import { Card, PageHeader } from '../components/ui'
import { useEstil } from '../data/useEstil'
import { nomAlumne, trimestreDe, useInforme } from '../data/useInforme'
import type { ActaAvaloracio } from '../data/types'
import { docxActa, textActa, type DadesActa } from '../lib/estil/actaDocx'
import { frasaGenere, type Genere } from '../lib/estil/passats'
import { peticioActa } from '../lib/informe/borrador'
import { totsElsCamps } from '../lib/informe/model'
import { useI18n } from '../lib/i18n'

const boto = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold'
const camp = 'h-12 w-full rounded-xl border border-line bg-bg px-3 text-base'

function baishar(bytes: Uint8Array, nom: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }))
  const a = document.createElement('a')
  a.href = url; a.download = nom; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export function Avaloracion() {
  const [params, setParams] = useSearchParams()
  const tp = Number(params.get('t'))
  const trimestre = ([1, 2, 3].includes(tp) ? tp : trimestreDe()) as 1 | 2 | 3
  const cursoId = params.get('curs') ?? undefined
  const d = useInforme(trimestre, cursoId)
  const anar = (n: number, c = d.curso.id) => setParams(c === d.curso.id && !d.historic ? { t: String(n) } : { t: String(n), curs: c }, { replace: true })
  return <Acta key={`${d.curso.id}:${trimestre}`} trimestre={trimestre} cursoId={cursoId} canviarTrimestre={(n) => anar(n)} canviarCurs={(c) => anar(trimestre, c)} />
}

function Acta({ trimestre, cursoId, canviarTrimestre, canviarCurs }: { trimestre: 1 | 2 | 3; cursoId?: string; canviarTrimestre: (n: 1 | 2 | 3) => void; canviarCurs: (c: string) => void }) {
  const { t } = useI18n()
  const d = useInforme(trimestre, cursoId)
  // Curso anterior: historial, solo lectura (copiar y .docx sí).
  const llegir = d.historic
  const estil = useEstil()
  const id = `${d.curso.id}:${trimestre}`
  const desada = d.actesAvaloracio.find((a) => a.id === id)
  const [acta, setActa] = useState<ActaAvaloracio>(() => desada ?? {
    id, cursoId: d.curso.id, trimestre, classa: d.curs, tutor: d.curso.tutor ?? '', data: new Date().toISOString().slice(0, 10), grop: '', alumnes: {},
  })
  const [semblant, setSemblant] = useState<string | null>(null)
  const [copiat, setCopiat] = useState(false)
  // Escritura diferida (el store cifra cada cambio).
  const primer = useRef(true)
  const guardarRef = useRef(d.guardarActaAvaloracio)
  useEffect(() => { guardarRef.current = d.guardarActaAvaloracio })
  const ultima = useRef(acta)
  useEffect(() => {
    ultima.current = acta
    if (primer.current) { primer.current = false; return }
    if (llegir) return
    const h = setTimeout(() => guardarRef.current(acta), 700)
    return () => clearTimeout(h)
  }, [acta, llegir])
  useEffect(() => () => { if (!primer.current && !llegir) guardarRef.current(ultima.current) }, [llegir])

  const alumnes = useMemo(() => [...(llegir ? d.alumnos.filter((a) => a.id in acta.alumnes) : d.alumnosActivos)].sort((a, b) => nomAlumne(a).localeCompare(nomAlumne(b))), [llegir, d.alumnos, d.alumnosActivos, acta.alumnes])
  const obsDe = (aid: string) => acta.alumnes[aid] ?? { obs: '' }
  const posar = (aid: string, canvis: Partial<{ obs: string; acords: string }>) => setActa((a) => ({ ...a, alumnes: { ...a.alumnes, [aid]: { ...obsDe(aid), ...a.alumnes[aid], ...canvis } } }))
  const camps = totsElsCamps(d.informe.mode, undefined, d.seccions).filter((c) => c.tipus === 'text')
  /** Textos del informe de este trimestre del alumno (los de salud los quita AjudaIA con senseSalut). */
  const informeDe = (aid: string) => camps.map((c) => d.valors[aid]?.[c.clau]?.v).filter((v): v is string => typeof v === 'string' && !!v.trim()).map((v) => `Informe: ${v.slice(0, 300)}`).slice(0, 6)

  const dades = (): DadesActa => ({
    trimestre, curs: d.curso.anyo, classa: acta.classa, tutor: acta.tutor, data: acta.data, grop: acta.grop,
    files: alumnes.map((a) => ({ nom: nomAlumne(a), ...obsDe(a.id) })).filter((f) => acta.tots || f.obs.trim() || f.acords?.trim()),
  })

  const petGrop = peticioActa({
    tipus: 'grop', notes: acta.grop, trimestre, classa: acta.classa, guiaEstil: estil.guia,
    suport: alumnes.map((a) => obsDe(a.id).obs.trim()).filter(Boolean).map((x) => `Observacion d'un alumne: ${x}`).slice(0, 25),
    exemplesEstil: estil.exemplesPer({ seccio: 'acta-grop', votz: 'mestre', text: acta.grop }),
  })

  return (
    <>
      <PageHeader title={t.sessionAval} icon={ClipboardList} amplio right={
        <Link to={`/informe?t=${trimestre}`} className="flex min-h-12 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-accent"><ArrowLeft size={18} aria-hidden />{t.informeTrim}</Link>
      } />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-4">
        <div role="tablist" className="grid grid-cols-3 gap-2">
          {([1, 2, 3] as const).map((n) => (
            <button key={n} role="tab" aria-selected={n === trimestre} onClick={() => canviarTrimestre(n)}
              className={clsx('min-h-12 rounded-xl text-sm font-bold', n === trimestre ? 'bg-accent text-on-accent' : 'border border-line bg-surface')}>T{n}</button>
          ))}
        </div>
        <SelectorCurs valor={d.curso.id} onCanvi={canviarCurs} />
        {trimestre === 3 && <AlertesNotes cursoId={cursoId} llegir={llegir} onInserir={(x) => setActa((a) => ({ ...a, grop: a.grop.trim() ? `${a.grop.trimEnd()}\n\n${x}` : x }))} />}
        <fieldset disabled={llegir} className="contents">
        <Card className="grid gap-3 p-4 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">{t.actaAval}</h2>
          <label className="space-y-1 text-sm font-semibold">{t.corsEscolar}<input className={camp} value={d.curso.anyo} readOnly /></label>
          <label className="space-y-1 text-sm font-semibold">{t.classa}<input className={camp} value={acta.classa} onChange={(e) => setActa({ ...acta, classa: e.target.value })} /></label>
          <label className="space-y-1 text-sm font-semibold">{t.tutorA}<input className={camp} value={acta.tutor} onChange={(e) => setActa({ ...acta, tutor: e.target.value })} /></label>
          <label className="space-y-1 text-sm font-semibold">{t.dataSession}<input type="date" className={camp} value={acta.data} onChange={(e) => setActa({ ...acta, data: e.target.value })} /></label>
        </Card>
        <Card className="space-y-2 p-4">
          <label htmlFor="acta-grop" className="font-bold">{t.observacionsGrop}</label>
          <textarea id="acta-grop" rows={6} value={acta.grop} onChange={(e) => setActa({ ...acta, grop: e.target.value })} className="w-full rounded-xl border border-line bg-bg p-3 text-base leading-relaxed" />
          {!llegir && <AjudaIA gran permetBuit senseSalut etiqueta={t.brolhonIA} text={petGrop.text} context={petGrop.context} tasques={['acta', 'corregir']}
            onAplicar={(x) => { setActa({ ...acta, grop: x }); estil.aprendre([{ id: `apres:acta:${id}`, text: x, seccio: 'acta-grop', votz: 'mestre', origen: 'acceptat', trimestre }]) }} />}
        </Card>
        <div className="space-y-2">
          {alumnes.map((a) => {
            const o = obsDe(a.id)
            const pet = peticioActa({
              tipus: 'alumne', notes: o.obs, trimestre, classa: acta.classa, guiaEstil: estil.guia,
              suport: [frasaGenere(a.genere as Genere | undefined), ...informeDe(a.id), ...estil.evidencies(a.id, trimestre)],
              exemplesEstil: estil.exemplesPer({ seccio: 'acta-alumne', votz: 'mestre', text: o.obs }),
            })
            return (
              <Card key={a.id} className="space-y-2 p-3">
                <label htmlFor={`obs-${a.id}`} className="font-bold">{nomAlumne(a)}</label>
                <textarea id={`obs-${a.id}`} rows={3} value={o.obs} placeholder={t.observacion} onChange={(e) => posar(a.id, { obs: e.target.value })}
                  className="w-full rounded-xl border border-line bg-bg p-3 text-base leading-relaxed" />
                {!llegir && <div className="flex flex-wrap gap-2">
                  <AjudaIA gran permetBuit senseSalut etiqueta={t.brolhonIA} text={pet.text} context={pet.context} tasques={['acta', 'corregir']}
                    onAplicar={(x) => { posar(a.id, { obs: x }); estil.aprendre([{ id: `apres:acta:${id}|${a.id}`, text: x, seccio: 'acta-alumne', votz: 'mestre', origen: 'acceptat', alumnoId: a.id, trimestre }]) }} />
                  <button type="button" className={clsx(boto, 'border border-line bg-surface')} onClick={() => setSemblant(a.id)}><Users size={16} aria-hidden />{t.semblantA}</button>
                </div>}
                <label className="block space-y-1 text-sm font-semibold">{t.acords}
                  <textarea rows={2} value={o.acords ?? ''} onChange={(e) => posar(a.id, { acords: e.target.value })} className="w-full rounded-xl border border-line bg-bg p-3 text-base" />
                  <span className="block text-xs font-normal text-muted">{t.acordsAvis}</span>
                </label>
              </Card>
            )
          })}
        </div>
        </fieldset>
        <Card className="space-y-3 p-4">
          <div role="radiogroup" className="grid grid-cols-2 gap-2">
            {[false, true].map((tots) => (
              <button key={String(tots)} role="radio" aria-checked={!!acta.tots === tots} onClick={() => setActa({ ...acta, tots })}
                className={clsx('min-h-12 rounded-xl text-sm font-semibold', !!acta.tots === tots ? 'bg-accent text-on-accent' : 'border border-line bg-surface')}>{tots ? t.toti : t.nomesAmbText}</button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" className={clsx(boto, 'border border-line bg-surface')} onClick={() => { void navigator.clipboard?.writeText(textActa(dades())); setCopiat(true) }}><Copy size={16} aria-hidden />{copiat ? t.copiat : t.copiar}</button>
            <button type="button" className={clsx(boto, 'bg-accent text-on-accent')} onClick={() => baishar(docxActa(dades()), `Acta avaloracion T${trimestre} ${acta.classa}.docx`.replace(/[\\/:*?"<>|]+/g, ''))}><Download size={16} aria-hidden />{t.baisharDocx}</button>
          </div>
        </Card>
      </div>
      {semblant && (() => {
        const a = alumnes.find((x) => x.id === semblant)!
        const o = obsDe(a.id)
        return (
          <SemblantA alumne={{ id: a.id, nom: nomAlumne(a), curt: a.nombre }} genere={a.genere as Genere | undefined} classa={acta.classa}
            seccions={[{ clau: a.id, seccio: 'acta-alumne', titol: t.observacion, text: o.obs }]} seccio="acta-alumne"
            consulta={[o.obs, ...informeDe(a.id), ...estil.evidencies(a.id, trimestre)].join('\n')} evidencies={[...informeDe(a.id), ...estil.evidencies(a.id, trimestre)]}
            onAplicar={(_, x) => posar(a.id, { obs: x })} onClose={() => setSemblant(null)} />
        )
      })()}
    </>
  )
}
