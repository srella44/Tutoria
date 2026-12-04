// Ajustes › Enllaç damb Scenaris (decisión 0032): empegar la clave, probarla, sincronizar, desconectar y asignar el alumnado.
import { CheckCircle2, Link2, RefreshCw, Unplug, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, PageHeader } from '../components/ui'
import { useScenaris } from '../data/useScenaris'
import { fechaCorta, hora } from '../lib/fechas'
import { useI18n } from '../lib/i18n'
import { FORMATO_CLAU } from '../lib/scenaris'

export function EnllacScenaris() {
  const { t, lang } = useI18n()
  const { enllac, exp, emp, sincronizar, desconnectar } = useScenaris()
  const [clau, setClau] = useState('')
  const [ocupat, setOcupat] = useState(false)
  const [error, setError] = useState('')
  const [confirmar, setConfirmar] = useState(false)

  const fer = async (nova?: string) => {
    setOcupat(true); setError('')
    const r = await sincronizar(nova)
    setOcupat(false)
    if (r.ok) setClau('')
    else setError(r.error)
  }
  const pendents = emp?.pendents.length ?? 0

  return (
    <>
      <PageHeader title={t.enllacScenaris} icon={Link2} />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-4">
        <Card className="space-y-3 p-4">
          <p className="text-sm text-muted">{t.enllacIntro}</p>
          {enllac && (
            <div className="flex items-start gap-3 rounded-xl bg-accent-soft p-3 text-sm">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-accent">{t.enllacConnectat}</p>
                <p className="font-mono text-xs text-muted">{enllac.clau.slice(0, 4)}…{enllac.clau.slice(-4)}</p>
                {enllac.ultimaSync && <p>{t.darreraLectura}: {fechaCorta(enllac.ultimaSync, lang)} {hora(enllac.ultimaSync)}</p>}
                {exp && <p>{exp.curs.nom} · {exp.classes.map((c) => c.nom).join(', ') || '—'} · {exp.alumnes.length} {t.alumnesMin}</p>}
              </div>
            </div>
          )}
          <label className="block text-sm font-semibold">{t.clauEnllac}
            <input value={clau} onChange={(e) => setClau(e.target.value)} autoComplete="off" spellCheck={false} placeholder="scn_…"
              className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2 font-mono text-sm" />
          </label>
          {clau.trim() && !FORMATO_CLAU.test(clau.trim()) && <p className="text-xs text-muted">{t.clauFormat}</p>}
          {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={ocupat || !FORMATO_CLAU.test(clau.trim())} onClick={() => void fer(clau)}
              className="accion-coral min-h-11 rounded-xl px-4 font-semibold disabled:opacity-40">{t.ensajarIEnregistrar}</button>
            {enllac && (
              <button type="button" disabled={ocupat} onClick={() => void fer()}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-accent disabled:opacity-40">
                <RefreshCw size={16} className={ocupat ? 'animate-spin' : undefined} aria-hidden />{t.sincronizarAra}
              </button>
            )}
            {enllac && (
              <button type="button" onClick={() => setConfirmar(true)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-danger hover:bg-bg">
                <Unplug size={16} aria-hidden />{t.desconnectar}
              </button>
            )}
          </div>
          {confirmar && (
            <div role="alertdialog" className="space-y-2 rounded-xl border border-line bg-bg p-3 text-sm">
              <p>{t.desconnectarAvis}</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmar(false)} className="min-h-11 rounded-xl border border-line px-3 font-semibold">{t.cancelar}</button>
                <button type="button" onClick={() => { desconnectar(); setConfirmar(false) }} className="min-h-11 rounded-xl bg-danger px-3 font-semibold text-white">{t.desconnectar}</button>
              </div>
            </div>
          )}
        </Card>
        {exp && (
          <Link to="/scenaris/assignar" className="flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
            <Users size={18} className="text-muted" aria-hidden />
            <span className="flex-1 font-semibold">{t.assignarAlumnat}</span>
            {pendents > 0 && <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn">{pendents} {t.senseAssignar}</span>}
          </Link>
        )}
      </div>
    </>
  )
}
