// «Importar informes» (decisión 0036): PDF de Canva, Word o .zip de Drive, leídos en este aparelh. Antes de guardar,
// el tutor ve qué se ha encontrado (por sección y tipo), qué se ha quitado (nombres, salud, fechas) y puede omitir un
// fichero o un ejemplo. Se guardan los ejemplos anonimizados y, con su nombre, el alumnado de otros años (cifrado).
import clsx from 'clsx'
import { ArrowLeft, FolderOpen, Loader2, Upload } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card, PageHeader } from '../components/ui'
import { useStore } from '../data/store'
import { useEstil } from '../data/useEstil'
import { prepararImportacio, type FitxerLlegit } from '../lib/estil/importar'
import { fitxersDeSeleccio, llegirFitxer } from '../lib/estil/llegir'
import { alumneDeNom } from '../lib/estil/passats'
import { nomSeccio } from '../lib/estil/seccions'
import { FONTS_ESTIL } from '../lib/estil/tipus'
import { useI18n } from '../lib/i18n'
import { TextMarcat } from '../components/TextMarcat'
import { nomFont } from '../lib/estil/noms'

const boto = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold'

export function EstilImportar() {
  const { t } = useI18n()
  const st = useStore()
  const estil = useEstil()
  const nav = useNavigate()
  const fichers = useRef<HTMLInputElement>(null)
  const carpeta = useRef<HTMLInputElement>(null)
  const [progres, setProgres] = useState<{ n: number; m: number } | null>(null)
  const [llegits, setLlegits] = useState<{ fitxers: FitxerLlegit[]; ara: number } | null>(null)
  const [ignorats, setIgnorats] = useState(0)
  const [ometreF, setOmetreF] = useState<Set<number>>(new Set())
  const [ometreE, setOmetreE] = useState<Set<string>>(new Set())
  const [n, setN] = useState(20)
  const [fet, setFet] = useState('')

  const prep = useMemo(() => (llegits ? prepararImportacio(llegits.fitxers, { coneguts: estil.noms, existents: st.exemplesEstil, ara: llegits.ara }) : null),
  // eslint-disable-next-line react-hooks/exhaustive-deps
    [llegits])
  const propostes = prep ? prep.propostes.filter((p) => !ometreF.has(p.fitxer) && !ometreE.has(p.exemple.id)) : []
  const passats = prep ? prep.passats.filter((p) => !ometreF.has(p.fitxer)) : []

  const llegir = async (files: FileList | null) => {
    if (!files?.length) return
    setFet(''); setLlegits(null); setOmetreF(new Set()); setOmetreE(new Set())
    const { fitxers, ignorats } = await fitxersDeSeleccio([...files])
    setIgnorats(ignorats)
    const out: FitxerLlegit[] = []
    for (const [i, f] of fitxers.entries()) {
      setProgres({ n: i + 1, m: fitxers.length })
      out.push(await llegirFitxer(f))
    }
    setProgres(null)
    setLlegits({ fitxers: out, ara: Date.now() })
  }

  const enregistrar = () => {
    st.guardarAlumnesPassats(passats.map(({ passat }) => {
      const a = alumneDeNom(passat.nom, st.alumnos)
      return a ? { ...passat, alumnoId: a.id } : passat
    }))
    st.guardarExemplesEstil(propostes.map((p) => p.exemple))
    setFet(t.importatOkEstil.replace('{n}', String(propostes.length)).replace('{m}', String(passats.length)))
    setLlegits(null)
  }

  const r = prep?.resum
  const perFitxer = (i: number) => prep?.propostes.filter((p) => p.fitxer === i).length ?? 0
  return (
    <>
      <PageHeader title={t.importarInformes} icon={Upload} amplio right={
        <Link to="/estil" className="flex min-h-12 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-accent"><ArrowLeft size={18} aria-hidden />{t.estil}</Link>
      } />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-4">
        <Card className="space-y-3 p-4">
          <p className="text-sm text-muted">{t.importarEstilAjuda}</p>
          <input ref={fichers} type="file" multiple accept=".pdf,.docx,.zip,application/pdf,application/zip" className="sr-only" onChange={(e) => { void llegir(e.target.files); e.target.value = '' }} />
          <input ref={carpeta} type="file" multiple className="sr-only" {...{ webkitdirectory: '' }} onChange={(e) => { void llegir(e.target.files); e.target.value = '' }} />
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" disabled={!!progres} className={clsx(boto, 'bg-accent text-on-accent')} onClick={() => fichers.current?.click()}><Upload size={16} aria-hidden />{t.triarFichers}</button>
            <button type="button" disabled={!!progres} className={clsx(boto, 'border border-line bg-surface')} onClick={() => carpeta.current?.click()}><FolderOpen size={16} aria-hidden />{t.triarCarpeta}</button>
          </div>
          {progres && <p className="flex items-center gap-2 text-sm"><Loader2 size={16} className="animate-spin" aria-hidden />{t.legint.replace('{n}', String(progres.n)).replace('{m}', String(progres.m))}</p>}
          {fet && <p role="status" className="rounded-xl bg-ok-soft p-3 text-sm font-semibold text-ok">{fet} <button type="button" className="underline" onClick={() => nav('/estil')}>{t.estil}</button></p>}
        </Card>

        {prep && r && (
          <>
            <Card className="space-y-2 p-4">
              <p className="font-bold">{t.fichersN.replace('{n}', String(r.fitxers))} · {t.exemplesN.replace('{n}', String(propostes.length))} · {t.alumnesPassatsN.replace('{n}', String(passats.length))}</p>
              <ul className="grid gap-1 text-sm sm:grid-cols-2">
                <li>{r.noms} {t.nomsCambiats}</li>
                <li>{r.dubtes} {t.nomsProbables}</li>
                <li>{r.salut} {t.frasesSalut}</li>
                <li>{r.dades} {t.dadesTretes}</li>
                <li>{r.repetits} {t.repetits}</li>
                <li>{r.senseText} {t.senseTextImatge}</li>
                {(r.errors + ignorats) > 0 && <li>{r.errors + ignorats} {t.noLegits}</li>}
              </ul>
              <p className="text-xs text-muted">{FONTS_ESTIL.filter((f) => r.perFont[f]).map((f) => `${nomFont(t, f)}: ${r.perFont[f]}`).join(' · ')}</p>
              <p className="text-xs text-muted">{Object.entries(r.perSeccio).sort((a, b) => b[1] - a[1]).map(([s, k]) => `${nomSeccio(s)}: ${k}`).join(' · ')}</p>
              <p className="text-xs"><mark className="rounded bg-accent-soft px-1 text-accent">[ALUMNE]</mark> {t.marcaAlumne} · <mark className="rounded bg-warn-soft px-1 text-warn">[NÒM]</mark> {t.marcaNom}</p>
            </Card>

            <details className="rounded-2xl border border-line bg-surface">
              <summary className="min-h-12 cursor-pointer px-4 py-3 font-semibold">{t.fichersN.replace('{n}', String(llegits!.fitxers.length))}</summary>
              <ul className="divide-y divide-line">
                {llegits!.fitxers.map((f, i) => (
                  <li key={i} className="flex min-h-12 items-center gap-3 px-4 py-1">
                    <input type="checkbox" className="size-5" aria-label={t.ometreFicher} checked={!ometreF.has(i)} disabled={!!f.error}
                      onChange={() => setOmetreF((s) => { const x = new Set(s); if (x.has(i)) x.delete(i); else x.add(i); return x })} />
                    <span className="min-w-0 flex-1 truncate text-sm">{f.nom}</span>
                    <span className="text-xs text-muted">{f.error ? (f.error === 'sense-text' ? t.senseTextImatge : t.noLegits) : t.exemplesN.replace('{n}', String(perFitxer(i)))}</span>
                  </li>
                ))}
              </ul>
            </details>

            <section className="space-y-2">
              {prep.propostes.filter((p) => !ometreF.has(p.fitxer)).slice(0, n).map((p) => {
                const omes = ometreE.has(p.exemple.id)
                return (
                  <Card key={p.exemple.id} className={clsx('space-y-1 p-3', omes && 'opacity-50')}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-muted">{nomSeccio(p.exemple.seccio)} · {nomFont(t, p.exemple.font)}{p.exemple.curs ? ` · ${p.exemple.curs}` : ''}</p>
                      <button type="button" className={clsx(boto, 'border border-line bg-surface')} aria-pressed={omes}
                        onClick={() => setOmetreE((s) => { const x = new Set(s); if (x.has(p.exemple.id)) x.delete(p.exemple.id); else x.add(p.exemple.id); return x })}>{t.ometre}</button>
                    </div>
                    <TextMarcat text={p.exemple.text} />
                  </Card>
                )
              })}
              {prep.propostes.length > n && <button type="button" className={clsx(boto, 'w-full border border-line bg-surface')} onClick={() => setN(n + 40)}>{t.veirMes}</button>}
            </section>

            <button type="button" disabled={!propostes.length && !passats.length} className={clsx(boto, 'sticky bottom-3 w-full bg-accent text-on-accent shadow-lg')} onClick={enregistrar}>
              {t.enregistrarImport.replace('{n}', String(propostes.length)).replace('{m}', String(passats.length))}
            </button>
          </>
        )}
      </div>
    </>
  )
}
