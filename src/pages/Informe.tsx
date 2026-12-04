// «Informe trimestrau» (decisión 0034): trimestre y modo, plantilla, secciones, especialistas, enlaces privados,
// recogida de respuestas, cuadrícula de progreso (alumno × parte) y PDF de toda la clase en un zip.
import clsx from 'clsx'
import { Ban, Check, ChevronDown, ChevronUp, ClipboardList, Copy, FileArchive, FileUp, Link2, Loader2, Plus, RefreshCw, RotateCcw, Share2, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Card, PageHeader } from '../components/ui'
import { baishar, pdfAlumne, zipInformes } from '../data/informePdf'
import { eliminarEnllacServidor, nouEnllac, recollirRespostes, revocarEnllacServidor } from '../data/informeServei'
import type { EnllacInforme, InformeTrimestral } from '../data/types'
import { modePerDefecte, nouInforme, partsAmbCamps, trimestreDe, useInforme } from '../data/useInforme'
import { partirPlantilla } from '../lib/informe/abast'
import { urlEnllac } from '../lib/informe/enllac'
import { COLUMNES_PROGRES, campsDeColumna, progres, type ColumnaProgres } from '../lib/informe/model'
import { SECCIONS_QUALITATIU, novaSeccio, type Propietari, type SeccioInforme } from '../lib/informe/seccions'
import { NOM_PART, nomPropietari } from '../lib/informe/textos'
import { PARTS, type ModeInforme, type PartId, type TipusEnllac } from '../lib/informe/tipus'
import { useRetencion } from '../lib/actualizadorApp'
import { useI18n } from '../lib/i18n'
import { nomFitxer } from '../lib/informe/textos'

const DIES = 86_400_000
const boto = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold'
const botoPrincipal = clsx(boto, 'bg-accent text-on-accent disabled:opacity-50')
const botoSecundari = clsx(boto, 'border border-line bg-surface hover:bg-bg disabled:opacity-50')

export function Informe() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const trimestre = (Number(params.get('t')) || trimestreDe()) as 1 | 2 | 3
  const d = useInforme(trimestre)
  return (
    <>
      <PageHeader title={t.informeTrim} icon={ClipboardList} amplio />
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-4">
        <div role="tablist" aria-label={t.trimestre} className="flex gap-2">
          {([1, 2, 3] as const).map((n) => (
            <button key={n} role="tab" aria-selected={n === trimestre} onClick={() => setParams({ t: String(n) }, { replace: true })}
              className={clsx('min-h-11 rounded-full px-4 text-sm font-semibold', n === trimestre ? 'bg-accent text-on-accent' : 'border border-line bg-surface')}>
              {t.trimestresN.split('|')[n - 1]}
            </button>
          ))}
        </div>
        {d.informe ? <InformeObert key={d.informe.id} trimestre={trimestre} /> : <Comencar trimestre={trimestre} />}
      </div>
    </>
  )
}

function Comencar({ trimestre }: { trimestre: 1 | 2 | 3 }) {
  const { t } = useI18n()
  const { curso, guardarInforme } = useInforme(trimestre)
  const [mode, setMode] = useState<ModeInforme>(modePerDefecte(trimestre))
  const [ocupat, setOcupat] = useState(false)
  return (
    <Card className="space-y-3 p-4">
      <p className="text-sm text-muted">{t.informeIntro}</p>
      <SelectorMode mode={mode} onCanvi={setMode} />
      <button className={botoPrincipal} disabled={ocupat} onClick={async () => {
        setOcupat(true)
        guardarInforme(await nouInforme(curso.id, trimestre, mode))
        setOcupat(false)
      }}>
        <Plus size={18} aria-hidden />{t.informeComencar}
      </button>
    </Card>
  )
}

function SelectorMode({ mode, onCanvi }: { mode: ModeInforme; onCanvi: (m: ModeInforme) => void }) {
  const { t } = useI18n()
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{t.informeMode}</legend>
      {(['escala', 'qualitatiu'] as const).map((m) => (
        <label key={m} className={clsx('flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3', mode === m ? 'border-accent bg-accent-soft' : 'border-line')}>
          <input type="radio" name="mode" checked={mode === m} onChange={() => onCanvi(m)} className="mt-1" />
          <span>
            <span className="block text-sm font-semibold">{m === 'escala' ? t.modeEscala : t.modeQualitatiu}</span>
            <span className="block text-xs text-muted">{m === 'escala' ? t.modeEscalaAjuda : t.modeQualitatiuAjuda}</span>
          </span>
        </label>
      ))}
    </fieldset>
  )
}

function InformeObert({ trimestre }: { trimestre: 1 | 2 | 3 }) {
  const d = useInforme(trimestre)
  const informe = d.informe!
  return (
    <div className="space-y-4">
      <Progres informe={informe} trimestre={trimestre} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Configuracio informe={informe} trimestre={trimestre} />
          {informe.mode === 'qualitatiu' && <EditorSeccions informe={informe} trimestre={trimestre} />}
        </div>
        <div className="min-w-0 space-y-4">
          <Especialistes informe={informe} trimestre={trimestre} />
          <EnllacosAlumnat informe={informe} trimestre={trimestre} />
        </div>
      </div>
    </div>
  )
}

function Configuracio({ informe, trimestre }: { informe: InformeTrimestral; trimestre: 1 | 2 | 3 }) {
  const { t } = useI18n()
  const d = useInforme(trimestre)
  const [error, setError] = useState('')
  const [carregant, setCarregant] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)
  const canviar = async (canvis: Partial<InformeTrimestral>) => {
    const nou = { ...informe, ...canvis }
    d.guardarInforme(nou)
    if (d.enllacos.some((e) => !e.revocat)) await d.registrar(d.enllacos, nou)
  }
  const carregar = async (f: File | undefined) => {
    if (!f) return
    setError(''); setCarregant(true)
    try {
      const bytes = new Uint8Array(await f.arrayBuffer())
      const { comprovarPlantilla } = await import('../lib/informe/pdf')
      if (!(await comprovarPlantilla(bytes))) { setError(t.plantilhaInvalida); return }
      const id = `pla-${crypto.randomUUID()}`
      d.guardarPlantillaInforme(partirPlantilla(bytes, id, f.name))
      d.guardarInforme({ ...informe, plantillaId: id })
    } finally {
      setCarregant(false)
      if (entrada.current) entrada.current.value = ''
    }
  }
  return (
    <Card className="space-y-3 p-4">
      <SelectorMode mode={informe.mode} onCanvi={(mode) => {
        if (mode === informe.mode) return
        if (Object.values(d.valors).some((v) => v && Object.keys(v).length) && !confirm(t.modeCanviConfirmar)) return
        void canviar({ mode, seccions: mode === 'qualitatiu' ? informe.seccions ?? SECCIONS_QUALITATIU.map((s) => ({ ...s })) : informe.seccions })
      }} />
      {informe.mode === 'escala' ? (
        <div className="space-y-2">
          <p className="text-sm font-semibold">{t.plantilhaInforme}</p>
          {informe.plantillaId && d.plantilla ? (
            <p className="flex items-center gap-2 text-sm text-ok"><Check size={16} aria-hidden />{d.plantillesInforme.find((x) => x.plantillaId === informe.plantillaId)?.nom}</p>
          ) : informe.plantillaId ? (
            <p className="text-sm text-warn">{t.plantilhaSincronitzant}</p>
          ) : (
            <p className="text-sm text-warn">{t.plantilhaManca}</p>
          )}
          <input ref={entrada} type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => carregar(e.target.files?.[0])} />
          <button className={botoSecundari} disabled={carregant} onClick={() => entrada.current?.click()}>
            {carregant ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <FileUp size={18} aria-hidden />}
            {informe.plantillaId ? t.plantilhaCambiar : t.plantilhaCargar}
          </button>
          {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
          <details className="text-sm">
            <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t.partsAlumnat}</summary>
            <div className="grid grid-cols-2 gap-1">
              {PARTS.map((p) => (
                <label key={p} className="flex min-h-11 items-center gap-2">
                  <input type="checkbox" checked={informe.partsAlumnat.includes(p)}
                    onChange={(e) => void canviar({ partsAlumnat: e.target.checked ? PARTS.filter((x) => x === p || informe.partsAlumnat.includes(x)) : informe.partsAlumnat.filter((x) => x !== p) })} />
                  {NOM_PART[p]}
                </label>
              ))}
            </div>
          </details>
        </div>
      ) : (
        <label className="block text-sm font-semibold">{t.nomEscola}
          <input defaultValue={informe.escola ?? ''} onBlur={(e) => e.target.value !== (informe.escola ?? '') && d.guardarInforme({ ...informe, escola: e.target.value })}
            className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-3 text-base" />
        </label>
      )}
    </Card>
  )
}

const PROPIETARIS: Propietari[] = ['tutor', 'alumnat', 'familhes', ...PARTS]

function EditorSeccions({ informe, trimestre }: { informe: InformeTrimestral; trimestre: 1 | 2 | 3 }) {
  const { t } = useI18n()
  const d = useInforme(trimestre)
  const [esborrany, setEsborrany] = useState<SeccioInforme[] | null>(null)
  const [ocupat, setOcupat] = useState(false)
  useRetencion('informe-seccions', esborrany !== null)
  const llista = esborrany ?? informe.seccions ?? SECCIONS_QUALITATIU
  const canvi = (i: number, s: Partial<SeccioInforme>) => setEsborrany(llista.map((x, j) => (j === i ? { ...x, ...s } : x)))
  const moure = (i: number, dj: number) => {
    const n = [...llista]
    const [x] = n.splice(i, 1)
    n.splice(i + dj, 0, x)
    setEsborrany(n)
  }
  return (
    <Card className="p-4">
      <details open={esborrany !== null}>
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold">{t.seccionsInforme} ({llista.length})</summary>
        <p className="mb-2 text-xs text-muted">{t.seccionsAjuda}</p>
        <ol className="space-y-2">
          {llista.map((s, i) => (
            <li key={s.id} className={clsx('space-y-1.5 rounded-xl border border-line p-2', s.nivell === 2 && 'ml-2', s.nivell === 3 && 'ml-4')}>
              <input aria-label={t.titolSeccio} value={s.titol} onChange={(e) => canvi(i, { titol: e.target.value })}
                className="h-10 w-full rounded-lg border border-line bg-bg px-2 text-sm font-semibold" />
              <div className="flex flex-wrap items-center gap-1.5">
                <select aria-label={t.nivellSeccio} value={s.nivell} onChange={(e) => canvi(i, { nivell: Number(e.target.value) as 1 | 2 | 3 })}
                  className="h-10 rounded-lg border border-line bg-bg px-1 text-xs">
                  <option value={1}>{t.ambit}</option><option value={2}>{t.apartat}</option><option value={3}>{t.subapartat}</option>
                </select>
                <select aria-label={t.responsable} value={s.propietari} onChange={(e) => canvi(i, { propietari: e.target.value as Propietari })}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-bg px-1 text-xs">
                  {PROPIETARIS.map((p) => <option key={p} value={p}>{nomPropietari(p)}</option>)}
                </select>
                <label className="flex h-10 items-center gap-1 text-xs"><input type="checkbox" checked={s.text} onChange={(e) => canvi(i, { text: e.target.checked })} />{t.ambText}</label>
                <button type="button" aria-label={t.pujar} disabled={i === 0} onClick={() => moure(i, -1)} className="grid size-10 place-items-center rounded-lg hover:bg-bg disabled:opacity-30"><ChevronUp size={18} /></button>
                <button type="button" aria-label={t.baixar} disabled={i === llista.length - 1} onClick={() => moure(i, 1)} className="grid size-10 place-items-center rounded-lg hover:bg-bg disabled:opacity-30"><ChevronDown size={18} /></button>
                <button type="button" aria-label={t.eliminar} onClick={() => setEsborrany(llista.filter((_, j) => j !== i))} className="grid size-10 place-items-center rounded-lg text-danger hover:bg-danger-soft"><Trash2 size={18} /></button>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={botoSecundari} onClick={() => setEsborrany([...llista, novaSeccio()])}><Plus size={18} aria-hidden />{t.ahigerSeccio}</button>
          <button type="button" className={botoSecundari} onClick={() => confirm(t.seccionsRestablirConfirmar) && setEsborrany(SECCIONS_QUALITATIU.map((s) => ({ ...s })))}><RotateCcw size={18} aria-hidden />{t.restablir}</button>
          {esborrany && <>
            <button type="button" className={botoPrincipal} disabled={ocupat} onClick={async () => {
              setOcupat(true)
              const nou = { ...informe, seccions: esborrany.map((s) => ({ ...s, titol: s.titol.trim() || '—' })) }
              d.guardarInforme(nou)
              await d.registrar(d.enllacos, nou)
              setOcupat(false)
              setEsborrany(null)
            }}>{t.enregistrar}</button>
            <button type="button" className={botoSecundari} onClick={() => setEsborrany(null)}>{t.anullar}</button>
          </>}
        </div>
      </details>
    </Card>
  )
}

/** Copiar o compartir la URL de un enlace. */
function AccionsEnllac({ e, onRevocar }: { e: EnllacInforme; onRevocar: () => void }) {
  const { t } = useI18n()
  const [copiat, setCopiat] = useState(false)
  const url = urlEnllac(location.origin, e.token, e.clau)
  if (e.revocat) return <span className="text-xs font-semibold text-muted">{t.enllacRevocat}</span>
  return (
    <div className="flex flex-wrap items-center gap-1">
      {e.registrat === false && <span className="text-xs font-semibold text-warn">{t.enllacPendent}</span>}
      <button type="button" className={botoSecundari} onClick={async () => {
        try { await navigator.clipboard.writeText(url); setCopiat(true); setTimeout(() => setCopiat(false), 2000) } catch { prompt(t.copiar, url) }
      }}>{copiat ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}{copiat ? t.copiat : t.copiar}</button>
      {'share' in navigator && (
        <button type="button" aria-label={t.compartir} className={botoSecundari} onClick={() => navigator.share({ title: t.informeTrim, url }).catch(() => undefined)}><Share2 size={16} aria-hidden /></button>
      )}
      <button type="button" aria-label={t.revocar} title={t.revocar} className={clsx(botoSecundari, 'text-danger')} onClick={onRevocar}><Ban size={16} aria-hidden /></button>
    </div>
  )
}

function useAccionsEnllac(trimestre: 1 | 2 | 3) {
  const { t } = useI18n()
  const d = useInforme(trimestre)
  const revocar = async (e: EnllacInforme) => {
    if (!confirm(t.revocarConfirmar)) return
    d.guardarEnllacosInforme([{ ...e, revocat: true }])
    try { await revocarEnllacServidor(e) } catch { d.guardarEnllacosInforme([{ ...e, revocat: true, registrat: false }]) }
  }
  const eliminar = async (e: EnllacInforme) => {
    try { await eliminarEnllacServidor(e) } catch { /* el servidor los borra solo 30 días después de caducar */ }
    d.borrarEnllacInforme(e.id)
  }
  return { revocar, eliminar }
}

const DURADES = [15, 30, 45, 60, 90]

function Especialistes({ informe, trimestre }: { informe: InformeTrimestral; trimestre: 1 | 2 | 3 }) {
  const { t } = useI18n()
  const d = useInforme(trimestre)
  const { revocar, eliminar } = useAccionsEnllac(trimestre)
  const [dies, setDies] = useState(30)
  const [ocupat, setOcupat] = useState<PartId | null>(null)
  const parts = partsAmbCamps(informe)
  const crear = async (part: PartId) => {
    setOcupat(part)
    const nom = informe.assignacions[part]?.trim() || NOM_PART[part]
    const e = await nouEnllac(informe, { tipus: 'especialista', parts: [part], alumnoIds: d.alumnes.map((a) => a.id), nom: `${NOM_PART[part]} · ${nom}`, expira: Date.now() + dies * DIES })
    d.guardarEnllacosInforme([e])
    await d.registrar([e])
    setOcupat(null)
  }
  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">{t.especialistes}</h2>
        <label className="flex items-center gap-2 text-xs text-muted">{t.caducitat}
          <select value={dies} onChange={(e) => setDies(Number(e.target.value))} className="h-10 rounded-lg border border-line bg-bg px-1 text-sm">
            {DURADES.map((n) => <option key={n} value={n}>{t.nDies.replace('{n}', String(n))}</option>)}
          </select>
        </label>
      </div>
      <p className="text-xs text-muted">{t.especialistesAjuda}</p>
      <ul className="divide-y divide-line">
        {parts.map((p) => {
          const meus = d.enllacos.filter((e) => e.tipus === 'especialista' && e.parts.includes(p))
          const viu = meus.find((e) => !e.revocat)
          return (
            <li key={p} className="flex flex-wrap items-center gap-2 py-2">
              <span className="w-36 shrink-0 text-sm font-semibold">{NOM_PART[p]}</span>
              <input aria-label={`${t.especialista} · ${NOM_PART[p]}`} placeholder={t.nomEspecialista} defaultValue={informe.assignacions[p] ?? ''}
                onBlur={(e) => e.target.value.trim() !== (informe.assignacions[p] ?? '') && d.guardarInforme({ ...informe, assignacions: { ...informe.assignacions, [p]: e.target.value.trim() || undefined } })}
                className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-sm" />
              {viu ? (
                <>
                  <span className="text-xs text-muted">{t.caduca} {new Date(viu.expira).toLocaleDateString()}</span>
                  <AccionsEnllac e={viu} onRevocar={() => revocar(viu)} />
                  {viu.registrat === false && <button type="button" className={botoSecundari} onClick={() => d.registrar([viu])}><RefreshCw size={16} aria-hidden />{t.tornarAProvar}</button>}
                </>
              ) : (
                <button type="button" className={botoPrincipal} disabled={ocupat !== null} onClick={() => crear(p)}>
                  {ocupat === p ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Link2 size={16} aria-hidden />}{t.crearEnllac}
                </button>
              )}
              {meus.filter((e) => e.revocat).map((e) => (
                <button key={e.id} type="button" className="text-xs text-muted underline" onClick={() => eliminar(e)}>{t.eliminarRevocat}</button>
              ))}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function EnllacosAlumnat({ informe, trimestre }: { informe: InformeTrimestral; trimestre: 1 | 2 | 3 }) {
  const { t } = useI18n()
  const d = useInforme(trimestre)
  const { revocar } = useAccionsEnllac(trimestre)
  const [ocupat, setOcupat] = useState(false)
  const [dies, setDies] = useState(30)
  const viu = (alumnoId: string, tipus: TipusEnllac) => d.enllacos.find((e) => e.tipus === tipus && !e.revocat && e.alumnoIds[0] === alumnoId)
  const crearTots = async (tipus: TipusEnllac) => {
    setOcupat(true)
    const nous: EnllacInforme[] = []
    for (const a of d.alumnes) {
      if (viu(a.id, tipus)) continue
      nous.push(await nouEnllac(informe, { tipus, parts: [], alumnoIds: [a.id], nom: tipus === 'alumne' ? a.nom : `${t.familhaDe} ${a.nom}`, expira: Date.now() + dies * DIES }))
    }
    if (nous.length) {
      d.guardarEnllacosInforme(nous)
      await d.registrar(nous)
    }
    setOcupat(false)
  }
  const pendents = d.enllacos.filter((e) => e.tipus !== 'especialista' && !e.revocat && e.registrat === false)
  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">{t.enllacosAlumnatFamilhes}</h2>
        <label className="flex items-center gap-2 text-xs text-muted">{t.caducitat}
          <select value={dies} onChange={(e) => setDies(Number(e.target.value))} className="h-10 rounded-lg border border-line bg-bg px-1 text-sm">
            {DURADES.map((n) => <option key={n} value={n}>{t.nDies.replace('{n}', String(n))}</option>)}
          </select>
        </label>
      </div>
      <p className="text-xs text-muted">{t.enllacosAlumnatAjuda}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={botoPrincipal} disabled={ocupat} onClick={() => crearTots('alumne')}><Link2 size={16} aria-hidden />{t.crearEnllacosAlumnat}</button>
        <button type="button" className={botoPrincipal} disabled={ocupat} onClick={() => crearTots('familha')}><Link2 size={16} aria-hidden />{t.crearEnllacosFamilhes}</button>
        {pendents.length > 0 && <button type="button" className={botoSecundari} onClick={() => d.registrar(pendents)}><RefreshCw size={16} aria-hidden />{t.tornarAProvar} ({pendents.length})</button>}
      </div>
      <details>
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">{t.veirEnllacos}</summary>
        <ul className="divide-y divide-line">
          {d.alumnes.map((a) => {
            const al = viu(a.id, 'alumne')
            const fa = viu(a.id, 'familha')
            return (
              <li key={a.id} className="grid gap-2 py-2 sm:grid-cols-[minmax(0,12rem)_1fr_1fr] sm:items-center">
                <span className="text-sm font-semibold">{a.nom}</span>
                <div className="flex flex-wrap items-center gap-1"><span className="w-16 text-xs text-muted">{t.alumne}</span>{al ? <AccionsEnllac e={al} onRevocar={() => revocar(al)} /> : <span className="text-xs text-muted">—</span>}</div>
                <div className="flex flex-wrap items-center gap-1"><span className="w-16 text-xs text-muted">{t.familha}</span>{fa ? <AccionsEnllac e={fa} onRevocar={() => revocar(fa)} /> : <span className="text-xs text-muted">—</span>}</div>
              </li>
            )
          })}
        </ul>
      </details>
    </Card>
  )
}

function Progres({ informe, trimestre }: { informe: InformeTrimestral; trimestre: 1 | 2 | 3 }) {
  const { t } = useI18n()
  const d = useInforme(trimestre)
  const [estat, setEstat] = useState<{ ocupat: boolean; text: string; error?: boolean }>({ ocupat: false, text: '' })
  const [zip, setZip] = useState<string | null>(null)
  const columnes: (ColumnaProgres | 'tutor')[] = [...COLUMNES_PROGRES, ...(informe.mode === 'qualitatiu' ? ['tutor' as const] : [])]
    .filter((c) => campsDeColumna(informe.mode, c, informe.partsAlumnat, d.seccions).length > 0)
  const camps = Object.fromEntries(columnes.map((c) => [c, campsDeColumna(informe.mode, c, informe.partsAlumnat, d.seccions)]))
  const nomCol = (c: ColumnaProgres | 'tutor') => (c === 'alumnat' ? t.alumnatCol : c === 'familhes' ? t.familhesCol : c === 'tutor' ? t.tutorCol : NOM_PART[c])

  const recollir = async (silenci = false) => {
    if (!d.enllacos.length) return
    setEstat({ ocupat: true, text: '' })
    try {
      const r = await recollirRespostes(informe, d.enllacos, d.valors, d.alumnes, d.curs)
      if (Object.keys(r.canvis).length) d.guardarValorsInforme(informe.id, r.canvis)
      if (r.recollida !== informe.recollida) d.guardarInforme({ ...informe, recollida: r.recollida })
      setEstat({ ocupat: false, text: silenci && !r.aplicats ? '' : !r.respostes ? t.respostesCap : t.respostesRecollides.replace('{n}', String(r.respostes)).replace('{c}', String(r.aplicats)) })
    } catch {
      setEstat({ ocupat: false, text: silenci ? '' : t.respostesError, error: true })
    }
  }
  // Al abrir, se recogen solas las respuestas nuevas.
  const fet = useRef(false)
  useEffect(() => {
    if (fet.current) return
    fet.current = true
    void recollir(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const baisharTot = async () => {
    setZip('0')
    try {
      const fitxers = []
      for (const [i, a] of d.alumnes.entries()) {
        setZip(`${i + 1}/${d.alumnes.length}`)
        const fila = d.fila(a.id)
        const alumno = d.alumnosActivos.find((x) => x.id === a.id)
        const foto = fila?.portada !== 'neutra' && alumno?.autorizaciones?.foto === 'si' ? d.foto(a.id) : null
        fitxers.push({ nom: nomFitxer(a.nom, trimestre), bytes: await pdfAlumne(informe, { nom: a.nom, valors: d.valors[a.id] ?? {}, foto }, { plantilla: d.plantilla, curs: d.curs, logo: d.curso.logo, seccions: d.seccions }) })
      }
      baishar(await zipInformes(fitxers), `Informes ${trimestre}T - ${d.curs}.zip`.replace(/[\\/:*?"<>|]+/g, ''), 'application/zip')
      setZip(null)
    } catch {
      setZip(null)
      setEstat({ ocupat: false, text: informe.mode === 'escala' && !d.plantilla ? t.plantilhaManca : t.pdfError, error: true })
    }
  }

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">{t.progresInforme}</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={botoSecundari} disabled={estat.ocupat || !d.enllacos.length} onClick={() => recollir()}>
            <RefreshCw size={16} className={clsx(estat.ocupat && 'animate-spin')} aria-hidden />{t.recuperarRespostes}
          </button>
          <button type="button" className={botoPrincipal} disabled={zip !== null || !d.alumnes.length} onClick={baisharTot}>
            {zip !== null ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <FileArchive size={16} aria-hidden />}
            {zip !== null ? zip : t.baisharClassa}
          </button>
        </div>
      </div>
      {estat.text && <p role="status" className={clsx('text-sm', estat.error ? 'font-semibold text-danger' : 'text-muted')}>{estat.text}</p>}
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-[1] bg-surface py-2 pr-2 text-left font-semibold">{t.alumne}</th>
              {columnes.map((c) => <th key={c} className="px-1 py-2 text-center text-xs font-semibold text-muted">{nomCol(c)}</th>)}
            </tr>
          </thead>
          <tbody>
            {d.alumnes.map((a) => (
              <tr key={a.id}>
                <td className="sticky left-0 z-[1] border-t border-line bg-surface py-1 pr-2">
                  <Link to={`/informe/${trimestre}/${a.id}`} className="flex min-h-11 items-center font-semibold text-accent hover:underline">{a.nom}</Link>
                </td>
                {columnes.map((c) => {
                  const p = progres(camps[c], d.valors[a.id])
                  const complet = p.fets === p.total
                  return (
                    <td key={c} className="border-t border-line px-1 py-1 text-center">
                      <span title={`${nomCol(c)}: ${p.fets}/${p.total}`}
                        className={clsx('inline-flex min-w-14 justify-center rounded-lg px-1.5 py-1 text-xs font-semibold tabular-nums',
                          complet ? 'bg-ok-soft text-ok' : p.fets ? 'bg-warn-soft text-warn' : 'bg-danger-soft text-danger')}>
                        {complet ? <Check size={14} aria-label={t.complet} /> : `${p.fets}/${p.total}`}
                      </span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th className="sticky left-0 z-[1] border-t border-line bg-surface py-2 pr-2 text-left text-xs font-semibold text-muted">{t.mancan}</th>
              {columnes.map((c) => {
                const n = d.alumnes.filter((a) => { const p = progres(camps[c], d.valors[a.id]); return p.fets < p.total }).length
                return <td key={c} className={clsx('border-t border-line py-2 text-center text-xs font-bold', n ? 'text-danger' : 'text-ok')}>{n}</td>
              })}
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  )
}
