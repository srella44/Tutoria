// Curso escolar que se mira (decisión 0037): el activo por defecto; los anteriores con informes, actas o notas, como historial.
import { useStore } from '../data/store'
import { corsiAmbHistoric } from '../data/useInforme'
import { useI18n } from '../lib/i18n'

export function SelectorCurs({ valor, onCanvi }: { valor: string; onCanvi: (cursoId: string) => void }) {
  const { t } = useI18n()
  const { cursos, curso, informes, informesAlumnes, actesAvaloracio, notesFinals } = useStore()
  const ids = [...informes.filter((i) => informesAlumnes.some((f) => f.informeId === i.id)).map((i) => i.cursoId), ...actesAvaloracio.map((a) => a.cursoId), ...notesFinals.map((n) => n.cursoId)]
  const corsi = corsiAmbHistoric(cursos, curso, ids)
  if (corsi.length < 2) return null
  return (
    <label className="flex min-h-12 items-center gap-2 text-sm font-semibold">
      <span className="text-muted">{t.historiau}</span>
      <select value={valor} onChange={(e) => onCanvi(e.target.value)} className="h-12 flex-1 rounded-xl border border-line bg-surface px-3 text-base">
        {corsi.map((c) => <option key={c.id} value={c.id}>{c.anyo}{c.id === curso.id ? ` (${t.corsActuau})` : ''}</option>)}
      </select>
    </label>
  )
}
