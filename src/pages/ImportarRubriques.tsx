// Importar las rúbricas de Scenaris rellenadas en Word fuera de la app (decisión 0034). Se leen en el dispositivo
// (.docx sueltos o un .zip con una carpeta por alumno); el tutor revisa alumno, trimestre y escenarios antes de guardar.
// Se guardan cifradas y sincronizadas en su propia colección: el enlace con Scenaris nunca las toca.
import clsx from 'clsx'
import { AlertTriangle, ChevronLeft, FileText, FileUp } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Card, PageHeader } from '../components/ui'
import { useStore } from '../data/store'
import { useRetencion } from '../lib/actualizadorApp'
import { useI18n } from '../lib/i18n'
import {
  avisosRubrica, emparellarFitxers, escenarisAGuardar, ESCENARIS, fitxersDeSeleccio, idRubrica, llegirDocx, llegirRubrica,
  NOMS_TRIMESTRE, nomPerCercar, normalitzarEscenari, type DecisioTorn, type RubricaImportada, type RubricaLlegida,
} from '../lib/rubriquesWord'

interface Entrada { clau: string; nom: string; carpeta: string; cerca: string; rubrica: RubricaLlegida }
type Trim = 1 | 2 | 3

export function ImportarRubriques() {
  const { t, lang } = useI18n()
  const { alumnosActivos, rubriquesScenaris, guardarRubriques, curso } = useStore()
  const [entrades, setEntrades] = useState<Entrada[]>([])
  const [assignat, setAssignat] = useState<Record<string, string>>({})
  const [trim, setTrim] = useState<Record<string, Trim>>({})
  const [decisions, setDecisions] = useState<Record<string, Record<number, DecisioTorn>>>({})
  const [fora, setFora] = useState<Set<string>>(new Set())
  const [remplacar, setRemplacar] = useState<Set<string>>(new Set())
  const [errors, setErrors] = useState<string[]>([])
  const [avis, setAvis] = useState('')
  const [fet, setFet] = useState('')
  const [llegint, setLlegint] = useState(false)
  // Una revisión a medias es trabajo sin guardar: no se actualiza la app mientras tanto (decisión 0031).
  useRetencion('importar-rubriques', entrades.length > 0)

  const emp = useMemo(() => emparellarFitxers(entrades.map((e) => ({ clau: e.clau, nom: e.cerca, cors: e.rubrica.cors })), alumnosActivos), [entrades, alumnosActivos])
  const nomAl = (id: string) => { const a = alumnosActivos.find((x) => x.id === id); return a ? `${a.nombre} ${a.apellidos}` : '—' }

  const obrir = async (llista: FileList | null) => {
    if (!llista?.length) return
    setLlegint(true); setErrors([]); setAvis(''); setFet('')
    const nous: Entrada[] = []
    const errs: string[] = []
    try {
      const fitxers = await fitxersDeSeleccio([...llista])
      for (const [i, f] of fitxers.entries()) {
        const etiqueta = f.carpeta ? `${f.carpeta} / ${f.nom}` : f.nom
        try {
          const { paragrafs, taules } = await llegirDocx(f.dades)
          const taula = taules.find((x) => llegirRubrica(paragrafs, x).indicadors.length) ?? taules[0]
          const rubrica = taula ? llegirRubrica(paragrafs, taula) : null
          if (!rubrica?.indicadors.length) { errs.push(etiqueta); continue }
          nous.push({ clau: `${i}:${etiqueta}`, nom: f.nom, carpeta: f.carpeta, cerca: nomPerCercar(rubrica, f), rubrica })
        } catch { errs.push(etiqueta) }
      }
    } catch { errs.push(t.errorArchivo) }
    if (!nous.length && !errs.length) setAvis(t.rubriquesRes)
    setEntrades(nous); setAssignat({}); setTrim({}); setDecisions({}); setFora(new Set()); setRemplacar(new Set())
    setErrors(errs); setLlegint(false)
  }

  const alumneDe = (e: Entrada) => assignat[e.clau] ?? emp.automatics[e.clau] ?? ''
  const trimDe = (e: Entrada): Trim => trim[e.clau] ?? e.rubrica.trimestre ?? 1
  const aGuardar = (e: Entrada) => escenarisAGuardar(e.rubrica, decisions[e.clau])
  const jaHiEs = (e: Entrada) => !!alumneDe(e) && rubriquesScenaris.some((r) => r.id === idRubrica(curso.id, alumneDe(e), trimDe(e)))
  const actives = entrades.filter((e) => !fora.has(e.clau) && alumneDe(e) && aGuardar(e).length && (!jaHiEs(e) || remplacar.has(e.clau)))
  const desti = (e: Entrada) => idRubrica(curso.id, alumneDe(e), trimDe(e))
  const repetits = new Set(actives.map(desti).filter((d, i, l) => l.indexOf(d) !== i))
  const conflicte = (e: Entrada) => actives.includes(e) && repetits.has(desti(e))

  const importar = () => {
    if (repetits.size) return
    const ara = new Date().toISOString()
    const noves: RubricaImportada[] = actives.map((e) => ({
      id: desti(e), cursoId: curso.id, alumnoId: alumneDe(e), trimestre: trimDe(e), origen: 'word', importat: ara,
      fitxer: e.carpeta ? `${e.carpeta}/${e.nom}` : e.nom, indicadors: e.rubrica.indicadors, escenaris: aGuardar(e),
    }))
    guardarRubriques(noves)
    setFet(t.rubriquesFet.replace('{n}', String(noves.length)))
    setEntrades([])
  }
  const decidir = (clau: string, torn: number, d: DecisioTorn) =>
    setDecisions((m) => ({ ...m, [clau]: { ...m[clau], [torn]: { ...m[clau]?.[torn], ...d } } }))
  const commuta = (set: (f: (s: Set<string>) => Set<string>) => void, clau: string) =>
    set((s) => { const n = new Set(s); if (n.has(clau)) n.delete(clau); else n.add(clau); return n })

  return (
    <>
      <PageHeader title={t.rubriquesTitol} icon={FileUp} />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pt-3 pb-8">
        <Link to="/alumnado" className="inline-flex items-center gap-1 text-accent"><ChevronLeft size={18} /> {t.alumnado}</Link>
        <Card className="p-4">
          <p className="text-[15px]">{t.rubriquesAjuda}</p>
          <label className={clsx('mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 font-semibold text-on-accent', llegint && 'opacity-60')}>
            <FileText size={18} aria-hidden /> {llegint ? '…' : t.elegirArchivo}
            <input type="file" multiple disabled={llegint} className="sr-only"
              accept=".docx,.zip,application/zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => { void obrir(e.target.files); e.target.value = '' }} />
          </label>
          {errors.length > 0 && <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{t.errorArchivo} {errors.join(' · ')}</p>}
          {avis && <p className="mt-3 rounded-lg bg-warn-soft px-3 py-2 text-sm">{avis}</p>}
          {fet && <p className="mt-3 rounded-lg bg-accent-soft px-3 py-2 text-sm font-semibold text-accent">{fet}</p>}
        </Card>

        {entrades.map((e) => {
          const al = alumneDe(e)
          const sug = emp.suggeriments[e.clau] ?? []
          const av = avisosRubrica(e.rubrica)
          const guarda = aGuardar(e)
          const on = actives.includes(e)
          const marques = e.rubrica.torns.reduce((s, x) => s + Object.keys(x.notes).length, 0)
          return (
            <Card key={e.clau} className={clsx('space-y-2 p-3', !on && 'opacity-80')}>
              <div className="flex items-center gap-2">
                <input type="checkbox" className="size-5 shrink-0 accent-accent" checked={on} aria-label={e.cerca}
                  disabled={!al || !guarda.length || (jaHiEs(e) && !remplacar.has(e.clau))}
                  onChange={() => commuta(setFora, e.clau)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{e.carpeta || e.nom}</p>
                  <p className="truncate text-xs text-muted">{e.carpeta ? e.nom : ''}{e.rubrica.cors && ` · ${e.rubrica.cors}`} · {marques} {t.marques}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <select value={al} aria-label={t.alumnado} onChange={(x) => setAssignat((m) => ({ ...m, [e.clau]: x.target.value }))}
                  className={clsx('h-11 min-w-0 flex-1 basis-52 rounded-xl border bg-bg px-2 text-sm', al ? 'border-line' : 'border-warn')}>
                  <option value="">{t.fichesNingun}</option>
                  {sug.map((x) => <option key={`s-${x}`} value={x}>★ {nomAl(x)}</option>)}
                  {alumnosActivos.filter((a) => !sug.includes(a.id)).map((a) => <option key={a.id} value={a.id}>{a.nombre} {a.apellidos}</option>)}
                </select>
                <select value={trimDe(e)} aria-label={t.trimestre} onChange={(x) => setTrim((m) => ({ ...m, [e.clau]: Number(x.target.value) as Trim }))}
                  className="h-11 rounded-xl border border-line bg-bg px-2 text-sm">
                  {([1, 2, 3] as const).map((n) => <option key={n} value={n}>{NOMS_TRIMESTRE[lang][n]}</option>)}
                </select>
              </div>
              <ul className="space-y-1">
                {e.rubrica.torns.filter((x) => x.escrit || x.marques).map((x) => {
                  const d = decisions[e.clau]?.[x.torn] ?? {}
                  const senseNom = !x.escrit && x.marques > 0
                  return (
                    <li key={x.torn} className="rounded-lg bg-bg px-2 py-1.5 text-sm">
                      <div className="flex flex-wrap items-center gap-x-2">
                        <span className="text-xs text-muted">{t.torn} {x.torn}</span>
                        <span className={clsx('font-semibold', d.ometre && 'line-through opacity-60')}>{x.escrit ? x.nom : d.nom?.trim() ? normalitzarEscenari(d.nom) ?? d.nom.trim() : '—'}</span>
                        {x.escrit && x.nom !== x.escrit && <span className="text-xs text-muted">({x.escrit})</span>}
                        <span className="text-xs text-muted">· {x.marques ? `${Object.keys(x.notes).length} ${t.marques}` : t.senseRubrica}{x.data && ` · ${x.data.replace(/\n/g, ' ')}`}</span>
                        {x.escrit && (
                          <label className="ml-auto inline-flex min-h-9 items-center gap-1 text-xs text-muted">
                            <input type="checkbox" className="accent-accent" checked={!!d.ometre} onChange={() => decidir(e.clau, x.torn, { ometre: !d.ometre })} />{t.ometre}
                          </label>
                        )}
                      </div>
                      {av.senseMarques.includes(x.torn) && <Avis>{t.avisSenseMarques}</Avis>}
                      {av.desconeguts.includes(x.torn) && <Avis>{t.avisDesconegut}</Avis>}
                      {x.dobles.length > 0 && <Avis>{t.avisDobles}: {x.dobles.join(' · ')}</Avis>}
                      {senseNom && (
                        <>
                          <Avis>{t.avisSenseNom}</Avis>
                          <input list="escenaris-rubriques" value={d.nom ?? ''} placeholder={t.nomScenari} aria-label={`${t.nomScenari} · ${t.torn} ${x.torn}`}
                            onChange={(v) => decidir(e.clau, x.torn, { nom: v.target.value })}
                            className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-2" />
                        </>
                      )}
                    </li>
                  )
                })}
              </ul>
              {jaHiEs(e) && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-warn-soft/60 px-2 py-1.5 text-sm">
                  <AlertTriangle size={15} className="shrink-0 text-warn" aria-hidden />
                  <span className="flex-1">{t.avisDuplicat.replace('{n}', NOMS_TRIMESTRE[lang][trimDe(e)])}</span>
                  <div role="radiogroup" className="flex gap-1">
                    {[false, true].map((v) => (
                      <button key={String(v)} type="button" role="radio" aria-checked={remplacar.has(e.clau) === v}
                        onClick={() => { if (remplacar.has(e.clau) !== v) commuta(setRemplacar, e.clau) }}
                        className={clsx('min-h-9 rounded-lg border px-2 text-xs font-semibold', remplacar.has(e.clau) === v ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface')}>
                        {v ? t.remplacar : t.ometre}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {conflicte(e) && <Avis>{t.avisDosFitxers}</Avis>}
            </Card>
          )
        })}
        <datalist id="escenaris-rubriques">{ESCENARIS.map((x) => <option key={x} value={x} />)}</datalist>

        {entrades.length > 0 && (
          <button type="button" disabled={!actives.length || repetits.size > 0} onClick={importar}
            className="accion-coral min-h-12 w-full rounded-xl px-4 font-semibold disabled:opacity-40">
            {t.rubriquesImportar.replace('{n}', String(actives.length))}
          </button>
        )}
      </div>
    </>
  )
}

function Avis({ children }: { children: ReactNode }) {
  return <p className="mt-1 flex items-start gap-1 text-xs text-warn"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden />{children}</p>
}
