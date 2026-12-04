// Asignar a mano el alumnado de Scenaris que no se emparejó solo (decisión 0032). Las asignaciones se recuerdan.
import clsx from 'clsx'
import { Users } from 'lucide-react'
import { Card, Empty, PageHeader } from '../components/ui'
import { useStore } from '../data/store'
import { useScenaris } from '../data/useScenaris'
import { useI18n } from '../lib/i18n'

const CAP = '__cap__'

export function AssignarScenaris() {
  const { t } = useI18n()
  const { alumnosActivos } = useStore()
  const { exp, emp, assignarScenaris } = useScenaris()
  if (!exp || !emp) return <><PageHeader title={t.assignarAlumnat} icon={Users} /><Empty>{t.connectaScenaris}</Empty></>

  const nom = (id: string) => { const a = alumnosActivos.find((x) => x.id === id); return a ? `${a.nombre} ${a.apellidos}` : '—' }
  const classe = (id: string) => exp.classes.find((c) => c.id === id)?.nom ?? ''
  const usats = new Set(Object.values(emp.resolts).filter((x): x is string => !!x))
  const fila = (sid: string, actual: string | null | undefined, suggeriments: string[] = []) => {
    const s = exp.alumnes.find((x) => x.id === sid)!
    const valor = actual === undefined ? '' : actual === null ? CAP : actual
    const opcions = alumnosActivos.filter((a) => a.id === actual || !usats.has(a.id))
    return (
      <li key={sid} className={clsx('flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 last:border-0', actual === undefined && 'bg-warn-soft/40')}>
        <div className="min-w-0 flex-1 basis-40">
          <p className="font-semibold">{s.nomComplet}</p>
          <p className="text-xs text-muted">{classe(s.classeId)}{suggeriments.length > 0 && <> · {t.suggeriment}: {suggeriments.map(nom).join(', ')}</>}</p>
        </div>
        <select aria-label={`${t.triarAlumne} ${s.nomComplet}`} value={valor}
          onChange={(e) => assignarScenaris([{ id: sid, alumnoId: e.target.value === CAP ? null : e.target.value || null }])}
          className="min-h-11 w-full max-w-xs rounded-xl border border-line bg-bg px-2 text-sm sm:w-56">
          {actual === undefined && <option value="">{t.triarAlumne}</option>}
          {suggeriments.filter((x) => opcions.some((a) => a.id === x)).map((x) => <option key={`s-${x}`} value={x}>★ {nom(x)}</option>)}
          {opcions.filter((a) => !suggeriments.includes(a.id)).map((a) => <option key={a.id} value={a.id}>{a.nombre} {a.apellidos}</option>)}
          <option value={CAP}>{t.nonEnTutoria}</option>
        </select>
      </li>
    )
  }
  const resolts = exp.alumnes.filter((s) => s.id in emp.resolts)

  return (
    <>
      <PageHeader title={t.assignarAlumnat} icon={Users} />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-4">
        <p className="text-sm text-muted">{t.assignarIntro}</p>
        {emp.pendents.length > 0 && (
          <>
            <h2 className="px-1 text-[13px] font-semibold uppercase text-muted">{emp.pendents.length} {t.senseAssignar}</h2>
            <Card><ul>{emp.pendents.map((p) => fila(p.scenarisId, undefined, p.suggeriments))}</ul></Card>
          </>
        )}
        {resolts.length > 0 && (
          <>
            <h2 className="px-1 text-[13px] font-semibold uppercase text-muted">{t.assignadi} · {resolts.length}</h2>
            <Card><ul>{resolts.map((s) => fila(s.id, emp.resolts[s.id]))}</ul></Card>
          </>
        )}
      </div>
    </>
  )
}
