// «Preparar es informes de tota era classa» (decisión 0032). Tres pasos:
// 1) trimestre y desde cuándo se toman las observaciones; 2) pantalla de revisión con el texto ANONIMIZADO de cada alumno
// (se abre, se lee y se cambia) y UNA confirmación; 3) la cola prepara los borradores uno a uno (se guarda cifrada tras
// cada uno, se para sola con el límite gratuito y sigue mañana o con «Contunhar») y el tutor los revisa uno a uno:
// anterior/siguiente, aceptar, editar, volver a generar u omitir. Nada se aplica sin «Acceptar».
import clsx from 'clsx'
import { ChevronLeft, ChevronRight, Loader2, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Empty, PageHeader } from '../components/ui'
import { canviarLot, descartarLot, executarCua, guardarLot, useCuaInformes } from '../data/colaServei'
import { useStore } from '../data/store'
import { useScenaris } from '../data/useScenaris'
import { personesDe } from '../lib/anonimizar'
import { useRetencion } from '../lib/actualizadorApp'
import { anonimizarEnviament, contextInforme, textBorrador } from '../lib/borradorInforme'
import { blocEstil } from '../lib/informe/borrador'
import { useEstil } from '../data/useEstil'
import { acabat, acceptar, crearLot, editar, enPausa, ometre, recompte, regenerar, textFinal, type ElementCua, type LotInformes } from '../lib/colaInformes'
import { fechaCorta } from '../lib/fechas'
import { useI18n } from '../lib/i18n'
import { evidenciesScenaris } from '../lib/scenaris'

const fa90dies = () => new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10)

export function InformesClassa() {
  const { t } = useI18n()
  const cua = useCuaInformes()
  return (
    <>
      <PageHeader title={t.informesClassa} icon={Sparkles} />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-4">
        {!cua.carregat ? <Empty>…</Empty> : cua.lot ? <Revisio lot={cua.lot} treballant={cua.treballant} darrerFi={cua.darrerFi} /> : <Preparacio />}
      </div>
    </>
  )
}

type Entrada = Pick<ElementCua, 'alumnoId' | 'envio' | 'context' | 'mapa'>

/** Pasos 1 y 2: elegir el trimestre y revisar lo que se enviará de cada alumno. */
function Preparacio() {
  const { t, lang } = useI18n()
  const { alumnosActivos, alumnos, contactos, profesionales, curso, registros, frases } = useStore()
  // Trimestres del enlace y de las rúbricas importadas de Word (decisión 0034).
  const { dalumne, trimestres, darrerAmbDades } = useScenaris()
  const estil = useEstil()
  const [triat, setTrimId] = useState('')
  const trimId = triat || (trimestres.length ? darrerAmbDades()?.id ?? '' : '')
  const [trimNom, setTrimNom] = useState('')
  const [desde, setDesde] = useState(fa90dies)
  const [ambScenaris, setAmbScenaris] = useState(true)
  const [entrades, setEntrades] = useState<Entrada[] | null>(null)
  const [obert, setObert] = useState<string | null>(null)
  const [enviant, setEnviant] = useState(false)
  // La revisión es trabajo sin enregistrar: no se actualiza la app mientras tanto (decisión 0031).
  useRetencion('informes-classa', entrades !== null)

  const trimestre = trimestres.find((x) => x.id === trimId)
  const nomTrimestre = trimestre?.nom ?? trimNom.trim()
  const nom = (id: string) => { const a = alumnos.find((x) => x.id === id); return a ? `${a.nombre} ${a.apellidos}` : '—' }

  const preparar = () => {
    const persones = personesDe({ alumnos, contactos, profesionales, tutor: curso.tutor })
    const secrets = alumnos.flatMap((x) => [x.contrasenhaEscolar ?? '', x.correuEscolar ?? ''])
    const out: Entrada[] = []
    // Estilo del tutor (decisión 0036): pocos ejemplos, ya anonimizados, iguales para toda la clase.
    const estilCtx = blocEstil(estil.exemplesPer({ seccio: 'informe', votz: 'mestre', text: '', k: 3, max: 1200 }), estil.guia).join('\n')
    for (const a of alumnosActivos) {
      const propis = registros.filter((r) => r.alumnoIds.includes(a.id) && r.visibilidad !== 'protegido' && r.texto.trim())
      const observacions = propis.filter((r) => r.tipo === 'observacion' && r.fecha.slice(0, 10) >= desde).sort((x, y) => x.fecha.localeCompare(y.fecha))
      const resum = ambScenaris && trimestre ? dalumne(a.id)?.trimestres.find((r) => r.trimestre.id === trimestre.id) : undefined
      const scenaris = resum ? evidenciesScenaris(resum) : []
      if (!observacions.length && !scenaris.length) continue // sin evidencias no se pide nada: la IA no inventa
      const anteriors = propis.filter((r) => r.tipo === 'evaluacion' || r.tipo === 'informe').sort((x, y) => y.fecha.localeCompare(x.fecha)).slice(0, 2)
      const text = textBorrador({ titol: t.dadesAval, nombre: `${a.nombre} ${a.apellidos}`, trimestre: nomTrimestre, observacions, scenaris, propersPassos: t.proximosPasos, data: (f) => fechaCorta(f, lang) })
      // Menos frases que en el borrador de un alumno: cada palabra gasta cuota y aquí son muchos.
      const an = anonimizarEnviament(text, [contextInforme(anteriors, frases, 20), estilCtx].filter(Boolean).join('\n'), persones, secrets)
      out.push({ alumnoId: a.id, envio: an.text, context: an.context, mapa: an.mapa })
    }
    setEntrades(out)
  }
  const sense = entrades ? alumnosActivos.filter((a) => !entrades.some((e) => e.alumnoId === a.id)) : []
  const canviar = (id: string, c: Partial<Entrada>) => setEntrades((xs) => xs && xs.map((e) => (e.alumnoId === id ? { ...e, ...c } : e)))
  const confirmar = async () => {
    if (!entrades?.length) return
    setEnviant(true)
    const lot = crearLot(crypto.randomUUID(), { id: trimestre?.id ?? 'manual', nom: nomTrimestre }, entrades.filter((e) => e.envio.trim()), new Date())
    await guardarLot(lot)
    void executarCua()
  }

  if (!entrades) {
    return (
      <Card className="space-y-3 p-4">
        <p className="text-sm text-muted">{t.informesClassaIntro}</p>
        {trimestres.length > 0 ? (
          <label className="block text-sm font-semibold">{t.informesTrimestre}
            <select value={trimId} onChange={(e) => setTrimId(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2">
              {trimestres.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}
            </select>
          </label>
        ) : (
          <label className="block text-sm font-semibold">{t.informesTrimestre}
            <input value={trimNom} onChange={(e) => setTrimNom(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2" />
          </label>
        )}
        <label className="block text-sm font-semibold">{t.observacionsDes}
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2" />
        </label>
        {trimestres.length > 0 && (
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-accent" checked={ambScenaris} onChange={(e) => setAmbScenaris(e.target.checked)} />{t.incloureScenaris}
          </label>
        )}
        <button type="button" disabled={!nomTrimestre || !alumnosActivos.length} onClick={preparar}
          className="accion-coral min-h-11 rounded-xl px-4 font-semibold disabled:opacity-40">{t.revisarEnviament}</button>
      </Card>
    )
  }

  return (
    <>
      <Card className="space-y-2 p-4">
        <h2 className="font-bold">{t.revisarEnviament} · {nomTrimestre}</h2>
        <p className="text-sm text-muted">{t.revisarEnviamentIntro}</p>
        <p className="rounded-xl bg-bg p-3 text-xs text-muted">{t.iaPrivacitat}</p>
      </Card>
      <Card>
        <ul>
          {entrades.map((e) => (
            <li key={e.alumnoId} className="border-b border-line last:border-0">
              <button type="button" aria-expanded={obert === e.alumnoId} onClick={() => setObert((x) => (x === e.alumnoId ? null : e.alumnoId))}
                className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left hover:bg-bg">
                <span className="flex-1 font-semibold">{nom(e.alumnoId)}</span>
                <span className="text-xs text-muted">{e.envio.length + e.context.length} c.</span>
                <ChevronRight size={16} className={clsx('text-muted transition-transform', obert === e.alumnoId && 'rotate-90')} aria-hidden />
              </button>
              {obert === e.alumnoId && (
                <div className="space-y-2 px-4 pb-3">
                  <label className="block text-sm font-semibold">{t.iaSEnviara}
                    <textarea value={e.envio} onChange={(x) => canviar(e.alumnoId, { envio: x.target.value })} rows={9} className="mt-1 block w-full rounded-xl border border-line bg-bg p-3 font-normal" />
                  </label>
                  {e.context && (
                    <label className="block text-sm font-semibold">{t.iaContext}
                      <textarea value={e.context} onChange={(x) => canviar(e.alumnoId, { context: x.target.value })} rows={5} className="mt-1 block w-full rounded-xl border border-line bg-bg p-3 text-sm font-normal" />
                    </label>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
        {!entrades.length && <Empty>{t.faltanEvidencias}</Empty>}
      </Card>
      {sense.length > 0 && <p className="px-1 text-sm text-muted">{t.faltanEvidencias} {sense.map((a) => a.nombre).join(', ')}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setEntrades(null)} className="min-h-11 rounded-xl border border-line px-4 font-semibold">{t.tornarEnviament}</button>
        <button type="button" disabled={enviant || !entrades.length} onClick={() => void confirmar()}
          className="accion-coral min-h-11 flex-1 rounded-xl px-4 font-semibold disabled:opacity-40">{t.confirmarPreparar} ({entrades.length})</button>
      </div>
    </>
  )
}

/** Paso 3: estado de la cola y revisión uno a uno. */
function Revisio({ lot, treballant, darrerFi }: { lot: LotInformes; treballant: boolean; darrerFi?: string }) {
  const { t } = useI18n()
  const { alumnos, guardarRegistro } = useStore()
  const [i, setI] = useState(() => Math.max(0, lot.elements.findIndex((e) => e.estat === 'preparat' || e.estat === 'error')))
  const [descartant, setDescartant] = useState(false)
  const [ara, setAra] = useState(() => new Date())
  const c = recompte(lot)
  const pausa = enPausa(lot, ara)
  const pendentsRevisar = lot.elements.some((e) => e.estat === 'preparat' || e.estat === 'pendent' || e.estat === 'error')
  // Revisar la cola cuenta como trabajo en curso (decisión 0031).
  useRetencion('informes-classa-cua', pendentsRevisar)

  // Sigue sola: al abrir, y cada minuto (cuando pasa la medianoche del límite).
  useEffect(() => {
    const prova = () => { setAra(new Date()); void executarCua() }
    prova()
    const r = window.setInterval(prova, 60_000)
    return () => window.clearInterval(r)
  }, [])
  const e = lot.elements[Math.min(i, lot.elements.length - 1)]
  const nom = useMemo(() => (id: string) => { const a = alumnos.find((x) => x.id === id); return a ? `${a.nombre} ${a.apellidos}` : '—' }, [alumnos])
  const errors: Record<string, string> = { 'dades-personaus': t.iaDadesPersonaus, 'massa-long': t.iaMassaLong }
  const etiqueta: Record<ElementCua['estat'], string> = { pendent: t.enCua, preparat: t.iaResultat, acceptat: t.acceptat, omes: t.omes, error: t.errorElement }
  const anarSeguent = () => setI((x) => Math.min(lot.elements.length - 1, x + 1))

  const ferAcceptar = () => {
    const id = crypto.randomUUID()
    guardarRegistro({ id, tipo: 'evaluacion', fecha: new Date().toISOString(), alumnoIds: [e.alumnoId], texto: textFinal(e), etiquetas: [], visibilidad: 'normal', titulo: `${t.informeTrimestrau} · ${lot.trimestreNom}` })
    void canviarLot((l) => acceptar(l, i, id))
    anarSeguent()
  }

  return (
    <>
      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {treballant && <Loader2 size={18} className="animate-spin text-accent" aria-hidden />}
          <p role="status" className="flex-1 font-bold">
            {c.preparats} {t.deN} {c.total} {t.preparats}{pausa && c.pendents > 0 ? ` · ${t.restaDeman}` : ''}
          </p>
          <span className="text-sm text-muted">{lot.trimestreNom}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-bg" aria-hidden>
          <div className="h-full bg-accent transition-all" style={{ width: `${c.total ? (100 * c.preparats) / c.total : 0}%` }} />
        </div>
        {pausa && c.pendents > 0 && <p className="rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">{t.limitPausa}</p>}
        {!treballant && (darrerFi === 'xarxa' || darrerFi === 'ocupada') && c.pendents > 0 && <p className="text-sm font-semibold text-danger">{darrerFi === 'xarxa' ? t.iaXarxa : t.iaOcupada}</p>}
        <div className="flex flex-wrap gap-2">
          {c.pendents > 0 && !treballant && (pausa || darrerFi === 'xarxa' || darrerFi === 'ocupada' || darrerFi === 'limit') && (
            <button type="button" onClick={() => void executarCua(true)} className="accion-coral min-h-11 rounded-xl px-4 font-semibold">{t.contunhar}</button>
          )}
          <button type="button" onClick={() => setDescartant(true)} className="min-h-11 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-bg">{t.descartarCua}</button>
        </div>
        {descartant && (
          <div role="alertdialog" className="space-y-2 rounded-xl border border-line bg-bg p-3 text-sm">
            <p>{t.descartarCuaAvis}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDescartant(false)} className="min-h-11 rounded-xl border border-line px-3 font-semibold">{t.cancelar}</button>
              <button type="button" onClick={() => void descartarLot()} className="min-h-11 rounded-xl bg-danger px-3 font-semibold text-white">{t.descartarCua}</button>
            </div>
          </div>
        )}
        {acabat(lot) && !lot.elements.some((x) => x.estat === 'preparat' || x.estat === 'error') && <p className="font-semibold text-accent">{t.totRevisat}</p>}
      </Card>

      <nav aria-label={t.informesClassa} className="flex flex-wrap gap-1.5">
        {lot.elements.map((x, k) => (
          <button key={x.alumnoId} type="button" onClick={() => setI(k)} aria-current={k === i} title={nom(x.alumnoId)}
            className={clsx('min-h-9 rounded-lg border px-2 text-xs font-semibold',
              k === i ? 'border-accent bg-accent text-on-accent' : x.estat === 'acceptat' ? 'border-accent text-accent' : x.estat === 'preparat' ? 'border-line bg-surface' : x.estat === 'error' ? 'border-danger text-danger' : 'border-line text-muted')}>
            {alumnos.find((a) => a.id === x.alumnoId)?.nombre ?? '—'}
          </button>
        ))}
      </nav>

      {e && (
        <Card className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex-1 font-bold"><Link to={`/alumnado/${e.alumnoId}`} className="hover:underline">{nom(e.alumnoId)}</Link></h2>
            <span className={clsx('rounded-full px-2 py-0.5 text-xs font-semibold', e.estat === 'acceptat' ? 'bg-accent-soft text-accent' : e.estat === 'error' ? 'bg-danger-soft text-danger' : 'bg-bg text-muted')}>
              {etiqueta[e.estat]}{e.estat === 'pendent' && treballant ? ` · ${t.preparant}` : ''}
            </span>
          </div>
          {e.estat === 'error' && <p className="text-sm font-semibold text-danger">{errors[e.error ?? ''] ?? t.iaError}</p>}
          {e.resultat !== undefined ? (
            <>
              <textarea aria-label={t.iaResultat} value={textFinal(e)} readOnly={e.estat === 'acceptat'} rows={12}
                onChange={(x) => void canviarLot((l) => editar(l, i, x.target.value))}
                className="block w-full rounded-xl border border-line bg-bg p-3" />
              {e.estat !== 'acceptat' && <p className="rounded-xl bg-warn-soft p-3 text-xs font-semibold text-warn">{t.iaRevisa}</p>}
            </>
          ) : e.estat === 'pendent' && <p className="text-sm text-muted">{t.enCua}…</p>}
          <details className="text-sm">
            <summary className="cursor-pointer text-muted">{t.iaSEnviara}</summary>
            <p className="mt-1 whitespace-pre-line rounded-xl bg-bg p-3 text-xs">{e.envio}</p>
          </details>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={i === 0} onClick={() => setI((x) => Math.max(0, x - 1))} aria-label={t.anterior}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line px-3 font-semibold disabled:opacity-40"><ChevronLeft size={16} aria-hidden />{t.anterior}</button>
            <button type="button" disabled={i >= lot.elements.length - 1} onClick={anarSeguent}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line px-3 font-semibold disabled:opacity-40">{t.seguent}<ChevronRight size={16} aria-hidden /></button>
            <span className="flex-1" />
            {e.estat !== 'acceptat' && e.estat !== 'pendent' && (
              <button type="button" onClick={() => { void canviarLot((l) => regenerar(l, i)).then(() => executarCua(true)) }}
                className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold text-accent">{t.tornarAGenerar}</button>
            )}
            {(e.estat === 'preparat' || e.estat === 'error' || e.estat === 'pendent') && (
              <button type="button" onClick={() => { void canviarLot((l) => ometre(l, i)); anarSeguent() }}
                className="min-h-11 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-bg">{t.ometre}</button>
            )}
            {e.estat === 'preparat' && textFinal(e).trim() && (
              <button type="button" onClick={ferAcceptar} className="accion-coral min-h-11 rounded-xl px-4 font-semibold">{t.acceptar}</button>
            )}
          </div>
          {e.registroId && <p className="text-xs text-muted"><Link to={`/alumnado/${e.alumnoId}`} className="font-semibold text-accent hover:underline">{t.acceptat} · {lot.trimestreNom}</Link></p>}
        </Card>
      )}
    </>
  )
}
