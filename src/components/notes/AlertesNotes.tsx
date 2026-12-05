// «Ena session d'avaloracion» (decisión 0038): alumnos del T3 con algún NA o con notas alejadas de las evidencias.
// Se puede añadir la lista al párrafo del grupo del acta (el tutor decide).
import clsx from 'clsx'
import { Plus, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../ui'
import { useNotes } from '../../data/useNotes'
import { nomAlumne } from '../../data/useInforme'
import { alertes, type Alerta } from '../../lib/notes/prepausa'
import { textAlertes } from '../../lib/notes/exportar'
import { useI18n } from '../../lib/i18n'

export function AlertesNotes({ cursoId, llegir, onInserir }: { cursoId?: string; llegir: boolean; onInserir: (text: string) => void }) {
  const { t } = useI18n()
  const d = useNotes(cursoId)
  const nomArea = (id: string) => d.arees.find((a) => a.id === id)?.oc ?? id
  const nomDe = (id: string) => { const a = d.alumnes.find((x) => x.id === id); return a ? nomAlumne(a) : '' }
  const llista: Alerta[] = alertes(d.arees, d.alumnes.map((a) => ({ alumnoId: a.id, notes: d.notes[a.id], prepauses: d.prepauses[a.id] ?? {} })))
    .sort((a, b) => nomDe(a.alumnoId).localeCompare(nomDe(b.alumnoId)))
  const linies = llista.map((a) => ({
    nom: nomDe(a.alumnoId),
    na: a.na.map(nomArea),
    diferents: a.diferents.map((x) => t.notesAlertaDif.replace('{a}', nomArea(x.area)).replace('{n}', x.nota).replace('{p}', x.prepausa)),
  }))
  return (
    <Card className="space-y-2 p-4">
      <h2 className="flex items-center gap-2 font-bold"><TriangleAlert size={18} aria-hidden className="text-warn" />{t.notesAlertes}</h2>
      <p className="text-sm text-muted">{t.notesAlertesIntro}</p>
      {linies.length ? (
        <ul className="divide-y divide-line">
          {linies.map((l) => (
            <li key={l.nom} className="py-2 text-sm">
              <span className="font-semibold">{l.nom}</span>
              {l.na.length > 0 && <span className="block text-danger">{t.notesAlertaNA.replace('{a}', l.na.join(', '))}</span>}
              {l.diferents.map((x) => <span key={x} className="block text-warn">{x}</span>)}
            </li>
          ))}
        </ul>
      ) : <p className="text-sm">{t.notesSenseAlertes}</p>}
      <div className="flex flex-wrap gap-2">
        <Link to={`/informe?t=3${d.historic ? `&curs=${d.curso.id}` : ''}`} className="inline-flex min-h-12 items-center rounded-xl border border-line bg-surface px-3 text-sm font-semibold">{t.notesFinaus}</Link>
        {!llegir && linies.length > 0 && <button type="button" onClick={() => onInserir(textAlertes(t.notesActa, linies))}
          className={clsx('inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-3 text-sm font-semibold text-on-accent')}><Plus size={16} aria-hidden />{t.notesInserirActa}</button>}
      </div>
    </Card>
  )
}
