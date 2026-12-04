// Pestaña «Scenaris» de la ficha (decisión 0032): por trimestre, escenarios por turno, rúbrica por bloque (punts fòrts /
// a trabalhar) y el informe de Scenaris (estado, texto compartido y texto para las familias). Solo lectura.
import { Link } from 'react-router-dom'
import { useScenaris } from '../data/useScenaris'
import { useI18n } from '../lib/i18n'
import { Card, Empty } from './ui'

export function FichaScenaris({ alumnoId }: { alumnoId: string }) {
  const { t } = useI18n()
  const { exp, dalumne } = useScenaris()
  if (!exp) return <Card><Empty>{t.connectaScenaris} <Link to="/scenaris" className="font-semibold text-accent">{t.enllacScenaris}</Link></Empty></Card>
  const d = dalumne(alumnoId)
  if (!d?.sid) return <Card><Empty>{t.alumneSenseAssignar} <Link to="/scenaris/assignar" className="font-semibold text-accent">{t.assignarAlumnat}</Link></Empty></Card>
  const amb = d.trimestres.filter((r) => r.escenaris.length || r.informe)
  if (!amb.length) return <Card><Empty>{t.senseDadesScenaris}</Empty></Card>
  return (
    <div className="space-y-3">
      {amb.map((r) => (
        <Card key={r.trimestre.id} className="space-y-3 p-4">
          <h2 className="flex flex-wrap items-baseline justify-between gap-2 font-bold">
            {r.trimestre.nom}
            {r.informe && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">{t.estatInforme}: {r.informe.estat}</span>}
          </h2>
          {r.escenaris.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {r.escenaris.map((e) => (
                <li key={e.torn} className="rounded-xl border border-line bg-bg px-3 py-1.5 text-sm">
                  <span className="text-xs text-muted">{t.torn} {e.torn} · </span><span className="font-semibold">{e.nom}</span>
                  {e.estat === null && <span className="text-xs text-muted"> · {t.senseAvaloracio}</span>}
                </li>
              ))}
            </ul>
          )}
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
      ))}
    </div>
  )
}
