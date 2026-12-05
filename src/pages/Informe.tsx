// «Informe» (decisión 0036): por trimestre, la lista del alumnado con lo redactado y lo hecho. Los textos se escriben
// aquí y se pegan en Canva; desde aquí se va a la «Session d'avaloracion» y al «Estil» (ejemplos del tutor).
import clsx from 'clsx'
import { ChevronRight, ClipboardList, FileText, Palette } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { SelectorCurs } from '../components/SelectorCurs'
import { Card, PageHeader } from '../components/ui'
import { nomAlumne, trimestreDe, useInforme } from '../data/useInforme'
import { ambText, totsElsCamps } from '../lib/informe/model'
import { useI18n } from '../lib/i18n'

const enllac = 'flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold'

export function Informe() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const tp = Number(params.get('t'))
  const trimestre = ([1, 2, 3].includes(tp) ? tp : trimestreDe()) as 1 | 2 | 3
  const cursParam = params.get('curs') ?? undefined
  const d = useInforme(trimestre, cursParam)
  const q = (n: number, curs = cursParam) => `?t=${n}${curs && curs !== d.cursos.find((c) => c.estado === 'activo')?.id ? `&curs=${curs}` : ''}`
  const camps = totsElsCamps(d.informe.mode, undefined, d.seccions).filter((c) => c.tipus === 'text')
  const alumnes = [...d.alumnosActivos].sort((a, b) => nomAlumne(a).localeCompare(nomAlumne(b)))

  return (
    <>
      <PageHeader title={t.informeTrim} icon={FileText} amplio />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-4">
        <div role="tablist" className="grid grid-cols-3 gap-2">
          {([1, 2, 3] as const).map((n) => (
            <button key={n} role="tab" aria-selected={n === trimestre} onClick={() => setParams(new URLSearchParams(q(n)), { replace: true })}
              className={clsx('min-h-12 rounded-xl text-sm font-bold', n === trimestre ? 'bg-accent text-on-accent' : 'border border-line bg-surface')}>T{n}</button>
          ))}
        </div>
        <SelectorCurs valor={d.curso.id} onCanvi={(c) => setParams(new URLSearchParams(q(trimestre, c)), { replace: true })} />
        <p className="text-sm text-muted">{d.historic ? `${t.historiau} · ${d.curso.anyo}` : t.informeIntroSimple}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Link to={`/avaloracion${q(trimestre)}`} className={enllac}><ClipboardList size={18} aria-hidden className="text-accent" />{t.sessionAval}<ChevronRight size={16} className="ml-auto text-muted" aria-hidden /></Link>
          <Link to="/estil" className={enllac}><Palette size={18} aria-hidden className="text-accent" />{t.estil}<ChevronRight size={16} className="ml-auto text-muted" aria-hidden /></Link>
        </div>
        <Card className="divide-y divide-line p-0">
          {alumnes.map((a) => {
            const v = d.valors[a.id]
            const redactades = camps.filter((c) => ambText(v, c.clau)).length
            const fetes = (d.fila(a.id)?.fets ?? []).filter((k) => camps.some((c) => c.clau === k)).length
            const complet = fetes === camps.length && camps.length > 0
            return (
              <Link key={a.id} to={`/informe/${trimestre}/${a.id}${q(trimestre).replace(/^\?t=\d/, '').replace(/^&/, '?')}`} className="flex min-h-14 items-center gap-3 px-4 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{nomAlumne(a)}</span>
                  <span className="block text-xs text-muted">{t.redactades.replace('{n}', String(redactades)).replace('{m}', String(camps.length))} · {t.fetes.replace('{n}', String(fetes))}</span>
                </span>
                <span aria-hidden className={clsx('h-2 w-16 overflow-hidden rounded-full bg-bg')}>
                  <span className={clsx('block h-full rounded-full', complet ? 'bg-ok' : 'bg-accent')} style={{ width: `${camps.length ? Math.round((Math.max(fetes, redactades * 0.5) / camps.length) * 100) : 0}%` }} />
                </span>
                <ChevronRight size={18} className="text-muted" aria-hidden />
              </Link>
            )
          })}
          {!alumnes.length && <p className="p-4 text-sm text-muted">—</p>}
        </Card>
      </div>
    </>
  )
}
