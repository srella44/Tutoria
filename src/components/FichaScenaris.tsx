// Pestaña «Scenaris» de la ficha (decisiones 0032 y 0034): por trimestre, escenarios por turno, rúbrica por bloque
// (punts fòrts / a trabalhar) y el informe de Scenaris. Los trimestres importados de Word se ven igual, con «Importat»;
// los escenarios se pueden añadir o cambiar a mano (sin rúbrica) cuando el enlace no tiene ese trimestre.
import { FileUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../data/store'
import { useScenaris } from '../data/useScenaris'
import { useI18n } from '../lib/i18n'
import { editarEscenaris, ESCENARIS, ESTAT_SENSE_RUBRICA, idRubrica, senseRubrica, type ResumAmbOrigen } from '../lib/rubriquesWord'
import { Card, Empty } from './ui'

export function FichaScenaris({ alumnoId }: { alumnoId: string }) {
  const { t } = useI18n()
  const { exp, dalumne, anteriors } = useScenaris()
  const { rubriquesScenaris, borrarRubrica, curso } = useStore()
  const [editant, setEditant] = useState<1 | 2 | 3 | null>(null)
  const d = dalumne(alumnoId)
  const amb = d.trimestres.filter((r) => r.escenaris.length || r.informe)
  const propis = rubriquesScenaris.filter((r) => r.alumnoId === alumnoId && r.cursoId === curso.id)
  // Trimestres que se pueden editar a mano: los que el enlace no tiene con escenarios (si no, gana el enlace).
  const ambEnllac = new Set(d.trimestres.filter((r) => !r.importat && r.escenaris.length).map((r) => r.trimestre.numero))
  const lliures = ([1, 2, 3] as const).filter((n) => !ambEnllac.has(n))
  const nous = lliures.filter((n) => !amb.some((r) => r.trimestre.numero === n && r.importat))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Link to="/importar-rubriques" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-accent">
          <FileUp size={17} aria-hidden /> {t.rubriquesTitol}
        </Link>
        {nous.length > 0 && editant === null && (
          <button type="button" onClick={() => setEditant(nous[0])} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-accent">
            <Plus size={17} aria-hidden /> {t.ahigerEscenaris}
          </button>
        )}
      </div>
      {editant !== null && !amb.some((r) => r.trimestre.numero === editant && r.importat) && (
        <EditorEscenaris alumnoId={alumnoId} trimestre={editant} triables={nous} onTrimestre={setEditant} onClose={() => setEditant(null)} />
      )}
      {!amb.length && (
        <Card><Empty>
          {!exp ? <>{t.connectaScenaris} <Link to="/scenaris" className="font-semibold text-accent">{t.enllacScenaris}</Link></>
            : !d.sid ? <>{t.alumneSenseAssignar} <Link to="/scenaris/assignar" className="font-semibold text-accent">{t.assignarAlumnat}</Link></>
              : t.senseDadesScenaris}
        </Empty></Card>
      )}
      {amb.map((r) => {
        const n = r.trimestre.numero
        const guardada = propis.find((x) => x.trimestre === n)
        return editant === n && r.importat
          ? <EditorEscenaris key={r.trimestre.id} alumnoId={alumnoId} trimestre={n} onClose={() => setEditant(null)} />
          : <Trimestre key={r.trimestre.id} r={r} ocult={!r.importat && !!guardada}
            onEditar={r.importat ? () => setEditant(n) : undefined}
            onEliminar={r.importat && guardada ? () => { if (window.confirm(t.eliminarImportatAvis)) borrarRubrica(guardada.id) } : undefined} />
      })}
      {anteriors(alumnoId).map((a) => (
        <details key={a.curs} className="rounded-2xl border border-line bg-surface">
          <summary className="min-h-12 cursor-pointer px-4 py-3 font-semibold">{t.corsAnterior} {a.curs}</summary>
          <div className="space-y-3 p-3">{a.trimestres.map((r) => <Trimestre key={r.trimestre.id} r={r} ocult={false} />)}</div>
        </details>
      ))}
    </div>
  )
}

function Trimestre({ r, ocult, onEditar, onEliminar }: { r: ResumAmbOrigen; ocult: boolean; onEditar?: () => void; onEliminar?: () => void }) {
  const { t } = useI18n()
  return (
    <Card className="space-y-3 p-4">
      <h2 className="flex flex-wrap items-center justify-between gap-2 font-bold">
        <span className="flex items-center gap-2">
          {r.trimestre.nom}
          {r.importat && <span className="rounded-full bg-bg px-2 py-0.5 text-xs font-semibold text-muted ring-1 ring-line">{t.importat}</span>}
        </span>
        <span className="flex items-center gap-1">
          {r.informe && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">{t.estatInforme}: {r.informe.estat}</span>}
          {onEditar && <button type="button" onClick={onEditar} aria-label={t.editarEscenaris} title={t.editarEscenaris} className="rounded-lg p-2 text-muted hover:bg-bg"><Pencil size={16} /></button>}
          {onEliminar && <button type="button" onClick={onEliminar} aria-label={t.eliminarImportat} title={t.eliminarImportat} className="rounded-lg p-2 text-muted hover:bg-bg"><Trash2 size={16} /></button>}
        </span>
      </h2>
      {r.escenaris.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {r.escenaris.map((e) => (
            <li key={e.torn} className="rounded-xl border border-line bg-bg px-3 py-1.5 text-sm">
              <span className="text-xs text-muted">{t.torn} {e.torn} · </span><span className="font-semibold">{e.nom}</span>
              {e.estat === null && <span className="text-xs text-muted"> · {t.senseAvaloracio}</span>}
              {e.estat === ESTAT_SENSE_RUBRICA && <span className="text-xs text-muted"> · {t.senseRubrica}</span>}
            </li>
          ))}
        </ul>
      )}
      {ocult && <p className="text-xs text-muted">{t.importatOcult}</p>}
      {r.blocs.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted">{r.avaluats} {t.indicadorsAvaloradi}</p>
          {r.blocs.map((b) => (
            <div key={b.bloc} className="rounded-xl bg-bg p-3 text-sm">
              <p className="font-semibold">{b.titol}</p>
              {b.forts.length > 0 && <p className="mt-1"><span className="font-semibold text-accent">{t.puntsForts}:</span> {b.forts.join(' · ')}</p>}
              {b.treballar.length > 0 && <p className="mt-1"><span className="font-semibold text-warn">{t.aTrabalhar}:</span> {b.treballar.join(' · ')}</p>}
            </div>
          ))}
        </div>
      )}
      {r.informe?.texteCompartit.trim() && (
        <div className="text-sm"><p className="font-semibold">{t.comentariMestres}</p><p className="whitespace-pre-line text-muted">{r.informe.texteCompartit}</p></div>
      )}
      {r.informe?.texteFamilies?.trim() && (
        <div className="text-sm"><p className="font-semibold">{t.textFamilhes}</p><p className="whitespace-pre-line text-muted">{r.informe.texteFamilies}</p></div>
      )}
    </Card>
  )
}

/** Escenario de cada turno a mano, sin rúbrica. Un turno con rúbrica importada solo cambia de nombre. */
function EditorEscenaris({ alumnoId, trimestre, triables, onTrimestre, onClose }: {
  alumnoId: string; trimestre: 1 | 2 | 3; triables?: (1 | 2 | 3)[]; onTrimestre?: (n: 1 | 2 | 3) => void; onClose: () => void
}) {
  const { t } = useI18n()
  const { rubriquesScenaris, guardarRubriques, borrarRubrica, curso } = useStore()
  const prev = rubriquesScenaris.find((r) => r.id === idRubrica(curso.id, alumnoId, trimestre))
  const [noms, setNoms] = useState<Record<number, string>>(() => Object.fromEntries([1, 2, 3].map((k) => [k, prev?.escenaris.find((e) => e.torn === k)?.nom ?? ''])))
  const enregistrar = () => {
    const nova = editarEscenaris(prev, curso.id, alumnoId, trimestre, noms, new Date().toISOString())
    if (nova && nova.escenaris.length) guardarRubriques([nova])
    else if (prev) borrarRubrica(prev.id)
    onClose()
  }
  return (
    <Card className="space-y-3 p-4">
      <h2 className="font-bold">{t.editarEscenaris}</h2>
      {triables && triables.length > 1 && onTrimestre && (
        <label className="block text-sm font-semibold">{t.trimestre}
          <select value={trimestre} onChange={(e) => onTrimestre(Number(e.target.value) as 1 | 2 | 3)} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2">
            {triables.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      )}
      <p className="text-sm text-muted">{t.escenarisAMan}</p>
      <datalist id="escenaris-coneguts">{ESCENARIS.map((e) => <option key={e} value={e} />)}</datalist>
      {[1, 2, 3].map((k) => {
        const e = prev?.escenaris.find((x) => x.torn === k)
        return (
          <label key={k} className="block text-sm font-semibold">{t.torn} {k}
            {e && !senseRubrica(e) && <span className="font-normal text-muted"> · {t.ambRubrica}</span>}
            <input list="escenaris-coneguts" value={noms[k]} onChange={(x) => setNoms((m) => ({ ...m, [k]: x.target.value }))}
              className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2 font-normal" />
          </label>
        )
      })}
      <div className="flex gap-2">
        <button type="button" onClick={enregistrar} className="accion-coral min-h-11 rounded-xl px-4 font-semibold">{t.guardar}</button>
        <button type="button" onClick={onClose} className="min-h-11 rounded-xl px-4 font-semibold text-muted">{t.cancelar}</button>
      </div>
    </Card>
  )
}
