// «Estil» (decisión 0036): la biblioteca de ejemplos del tutor (anonimizados) y el alumnado de otros años (con nombre,
// solo en este cuaderno cifrado). Filtrar, eliminar, «Aprendre» sí/no y la guía de estilo («Analizar eth mèn estil»).
import clsx from 'clsx'
import { ArrowLeft, ChevronDown, Palette, Trash2, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AjudaIA } from '../components/AjudaIA'
import { TextAmbSalut } from '../components/SemblantA'
import { Card, PageHeader } from '../components/ui'
import { useStore } from '../data/store'
import { TextMarcat } from '../components/TextMarcat'
import { cercarPassats } from '../lib/estil/passats'
import { nomSeccio } from '../lib/estil/seccions'
import { nomFont, nomOrigen } from '../lib/estil/noms'
import { FONTS_ESTIL } from '../lib/estil/tipus'
import { mostraGuia } from '../lib/informe/borrador'
import { useI18n } from '../lib/i18n'

const boto = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold'
const select = 'h-12 rounded-xl border border-line bg-surface px-3 text-base'


export function Estil() {
  const { t } = useI18n()
  const st = useStore()
  const { exemplesEstil: exemples, alumnesPassats: passats, configEstil } = st
  const [seccio, setSeccio] = useState('')
  const [font, setFont] = useState('')
  const [curs, setCurs] = useState('')
  const [n, setN] = useState(30)
  const [q, setQ] = useState('')
  const [obert, setObert] = useState<string | null>(null)
  const [borrar, setBorrar] = useState(false)
  const [guia, setGuia] = useState(configEstil.guia ?? '')
  const seccions = useMemo(() => [...new Set(exemples.map((e) => e.seccio))].sort(), [exemples])
  const corsi = useMemo(() => [...new Set([...exemples.map((e) => e.curs), ...passats.map((p) => p.curs)].filter((x): x is string => !!x))].sort().reverse(), [exemples, passats])
  const filtrats = useMemo(() => exemples.filter((e) => (!seccio || e.seccio === seccio) && (!font || e.font === font) && (!curs || e.curs === curs)).sort((a, b) => b.t - a.t), [exemples, seccio, font, curs])
  const llista = useMemo(() => (q.trim() ? cercarPassats(passats, q) : [...passats].sort((a, b) => (b.curs ?? '').localeCompare(a.curs ?? '') || a.nom.localeCompare(b.nom))).filter((p) => !curs || p.curs === curs), [passats, q, curs])

  return (
    <>
      <PageHeader title={t.estil} icon={Palette} amplio right={
        <Link to="/informe" className="flex min-h-12 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-accent"><ArrowLeft size={18} aria-hidden />{t.informeTrim}</Link>
      } />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-4">
        <Card className="space-y-3 p-4">
          <p className="text-sm text-muted">{t.estilIntro}</p>
          <p className="text-sm font-semibold">{t.exemplesN.replace('{n}', String(exemples.length))} · {t.alumnesPassatsN.replace('{n}', String(passats.length))}</p>
          <Link to="/estil/importar" className={clsx(boto, 'w-full bg-accent text-on-accent')}><Upload size={16} aria-hidden />{t.importarInformes}</Link>
          <label className="flex min-h-12 items-center gap-3">
            <input type="checkbox" className="size-6" checked={configEstil.aprendre} onChange={(e) => st.guardarConfigEstil({ aprendre: e.target.checked })} />
            <span><span className="block font-semibold">{t.aprendre}</span><span className="block text-xs text-muted">{t.aprendreAjuda}</span></span>
          </label>
        </Card>

        <Card className="space-y-2 p-4">
          <label htmlFor="guia" className="font-bold">{t.guiaEstil}</label>
          <p className="text-xs text-muted">{t.guiaEstilAjuda}</p>
          <textarea id="guia" rows={6} value={guia} onChange={(e) => setGuia(e.target.value)} onBlur={() => guia !== (configEstil.guia ?? '') && st.guardarConfigEstil({ guia, guiaT: Date.now() })}
            className="w-full rounded-xl border border-line bg-bg p-3 text-base leading-relaxed" />
          {exemples.length > 0 && <AjudaIA gran senseSalut etiqueta={t.analizarEstil} text={mostraGuia(exemples)} tasques={['estil']}
            onAplicar={(x) => { setGuia(x); st.guardarConfigEstil({ guia: x, guiaT: Date.now() }) }} />}
        </Card>

        <div className="grid gap-2 sm:grid-cols-3">
          <select aria-label={t.totesSeccions} className={select} value={seccio} onChange={(e) => setSeccio(e.target.value)}>
            <option value="">{t.totesSeccions}</option>{seccions.map((s) => <option key={s} value={s}>{nomSeccio(s)}</option>)}
          </select>
          <select aria-label={t.totsTipes} className={select} value={font} onChange={(e) => setFont(e.target.value)}>
            <option value="">{t.totsTipes}</option>{FONTS_ESTIL.map((f) => <option key={f} value={f}>{nomFont(t, f)}</option>)}
          </select>
          <select aria-label={t.totsCorsi} className={select} value={curs} onChange={(e) => setCurs(e.target.value)}>
            <option value="">{t.totsCorsi}</option>{corsi.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <section className="space-y-2">
          <h2 className="px-1 text-sm font-bold">{t.exemplesN.replace('{n}', String(filtrats.length))}</h2>
          {filtrats.slice(0, n).map((e) => (
            <Card key={e.id} className="space-y-1 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-muted">{nomSeccio(e.seccio)} · {nomFont(t, e.font)} · {nomOrigen(t, e.origen)}{e.curs ? ` · ${e.curs}` : ''}{e.trimestre ? ` · T${e.trimestre}` : ''}</p>
                <button type="button" aria-label={t.eliminar} onClick={() => st.borrarExemplesEstil([e.id])} className="grid size-12 shrink-0 place-items-center rounded-xl text-danger hover:bg-bg"><Trash2 size={18} /></button>
              </div>
              <TextMarcat text={e.text} />
            </Card>
          ))}
          {filtrats.length > n && <button type="button" className={clsx(boto, 'w-full border border-line bg-surface')} onClick={() => setN(n + 30)}>{t.veirMes}</button>}
        </section>

        <section className="space-y-2">
          <h2 className="px-1 text-sm font-bold">{t.alumnesPassatsN.replace('{n}', String(passats.length))}</h2>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.cercarNom} aria-label={t.cercarNom} className="h-12 w-full rounded-xl border border-line bg-surface px-3 text-base" />
          <Card className="divide-y divide-line p-0">
            {llista.slice(0, 60).map((p) => (
              <div key={p.id}>
                <div className="flex items-center gap-2 px-3">
                  <button type="button" aria-expanded={obert === p.id} onClick={() => setObert(obert === p.id ? null : p.id)} className="flex min-h-12 flex-1 items-center gap-2 py-2 text-left">
                    <ChevronDown size={16} className={clsx('text-muted transition', obert === p.id && 'rotate-180')} aria-hidden />
                    <span><span className="block font-semibold">{p.nom}</span><span className="block text-xs text-muted">{[p.curs, p.classa, p.trimestre ? `T${p.trimestre}` : '', nomFont(t, p.font)].filter(Boolean).join(' · ')}</span></span>
                  </button>
                  <button type="button" aria-label={t.eliminar} onClick={() => st.borrarAlumnesPassats([p.id])} className="grid size-12 place-items-center rounded-xl text-danger hover:bg-bg"><Trash2 size={18} /></button>
                </div>
                {obert === p.id && <div className="space-y-2 px-4 pb-3">{p.seccions.map((s, i) => (
                  <div key={i}><p className="text-xs font-bold text-muted">{nomSeccio(s.seccio)}</p><TextAmbSalut text={s.text} /></div>
                ))}</div>}
              </div>
            ))}
          </Card>
        </section>

        {(exemples.length > 0 || passats.length > 0) && (
          <Card className="space-y-2 p-4">
            {borrar && <p role="alert" className="text-sm font-semibold text-danger">{t.eliminarTotAvis}</p>}
            <button type="button" className={clsx(boto, 'w-full', borrar ? 'bg-danger text-white' : 'border border-line bg-surface text-danger')}
              onClick={() => { if (!borrar) { setBorrar(true); return } st.borrarExemplesEstil(); st.borrarAlumnesPassats(passats.map((p) => p.id)); setBorrar(false) }}>
              <Trash2 size={16} aria-hidden />{t.eliminarTot}
            </button>
          </Card>
        )}
      </div>
    </>
  )
}
