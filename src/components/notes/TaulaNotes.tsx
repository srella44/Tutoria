// «Nòtes finaus» del T3 (decisión 0038): tabla alumnado × áreas con las calificaciones de Esfer@ (NA · AS · AN · AE).
// La propuesta orientativa (local, determinista) se ve tenue en las casillas vacías y nunca se pone sola: un toque la
// acepta. «Prepausa dera IA» por alumno (evidencias anonimizadas, sin salud): el motivo solo vive en pantalla.
import clsx from 'clsx'
import { Check, ClipboardCopy, Download, Plus, Printer, RotateCcw, Settings2, Sparkles, Trash2, TriangleAlert, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Card } from '../ui'
import { useNotes } from '../../data/useNotes'
import { nomAlumne } from '../../data/useInforme'
import { AREES_DEFECTE, NOM_NOTA, NOTES, completColumna, completFila, nomCurt, novaArea, type AreaNota, type Nota } from '../../lib/notes/arees'
import { aAcceptar, alertes, llegirPrepausaIA, type Prepausa } from '../../lib/notes/prepausa'
import { csvNotes, htmlNotes, tsvNotes } from '../../lib/notes/exportar'
import { demanarIADetall, ErrorIA } from '../../lib/ia'
import { useI18n } from '../../lib/i18n'

const boto = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold'
const COLOR: Record<Nota, string> = { NA: 'bg-danger-soft text-danger', AS: 'bg-warn-soft text-warn', AN: 'bg-accent-soft text-accent', AE: 'bg-ok-soft text-ok' }

function baishar(text: string, nom: string, tipus: string) {
  const url = URL.createObjectURL(new Blob([text], { type: tipus }))
  const a = document.createElement('a')
  a.href = url; a.download = nom; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export function TaulaNotes({ cursoId, trimestreQ }: { cursoId?: string; trimestreQ: string }) {
  const { t } = useI18n()
  const d = useNotes(cursoId)
  const llegir = d.historic
  const [cel, setCel] = useState<{ alumnoId: string; area: string } | null>(null)
  const [ia, setIa] = useState<Record<string, Record<string, Prepausa>>>({})
  const [editar, setEditar] = useState(false)
  const [avis, setAvis] = useState('')
  useEffect(() => { if (!avis) return; const h = setTimeout(() => setAvis(''), 2500); return () => clearTimeout(h) }, [avis])

  const alumnes = useMemo(() => [...d.alumnes].sort((a, b) => nomAlumne(a).localeCompare(nomAlumne(b))), [d.alumnes])
  const files = alumnes.map((a) => ({ nom: nomAlumne(a), notes: d.notes[a.id] }))
  const complets = alumnes.filter((a) => { const c = completFila(d.arees, d.notes[a.id]); return c.fetes === c.total }).length
  const totesAcceptar = llegir ? [] : alumnes.map((a) => ({ a, n: aAcceptar(d.arees, d.notes[a.id], d.prepauses[a.id] ?? {}) })).filter((x) => Object.keys(x.n).length)
  const nAcceptar = totesAcceptar.reduce((s, x) => s + Object.keys(x.n).length, 0)
  const nAlertes = llegir ? 0 : alertes(d.arees, alumnes.map((a) => ({ alumnoId: a.id, notes: d.notes[a.id], prepauses: d.prepauses[a.id] ?? {} }))).length
  const titol = `Notes finals ${d.curso.anyo}`

  const acceptarTotes = () => {
    if (!nAcceptar) { setAvis(t.notesCapAAcceptar); return }
    if (!window.confirm(t.notesAcceptarConfirmar.replace('{n}', String(nAcceptar)))) return
    for (const x of totesAcceptar) d.posar(x.a.id, Object.fromEntries(Object.entries(x.n).map(([k, v]) => [k, { v, de: 'prepausa' as const }])))
  }
  const copiar = async () => {
    try { await navigator.clipboard.writeText(tsvNotes(d.arees, files)); setAvis(t.notesCopiatTaula) } catch { /* sin portapapeles */ }
  }
  const imprimir = () => {
    const url = URL.createObjectURL(new Blob([htmlNotes(titol, d.arees, files)], { type: 'text/html' }))
    const w = window.open(url, '_blank')
    if (w) w.addEventListener('load', () => w.print())
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">{t.notesIntro}</p>
      <div className="flex flex-wrap gap-2">
        {!llegir && <button type="button" onClick={acceptarTotes} className={clsx(boto, 'bg-accent text-on-accent')}><Check size={16} aria-hidden />{t.notesAcceptarTotes}{nAcceptar ? ` (${nAcceptar})` : ''}</button>}
        <button type="button" onClick={() => void copiar()} className={clsx(boto, 'border border-line bg-surface')}><ClipboardCopy size={16} aria-hidden />{t.notesCopiar}</button>
        <button type="button" onClick={() => baishar(csvNotes(d.arees, files), `${titol}.csv`.replace(/[\\/:*?"<>|]+/g, '-'), 'text/csv;charset=utf-8')} className={clsx(boto, 'border border-line bg-surface')}><Download size={16} aria-hidden />{t.notesBaishar}</button>
        <button type="button" onClick={imprimir} className={clsx(boto, 'border border-line bg-surface')}><Printer size={16} aria-hidden />{t.notesImprimir}</button>
        {!llegir && <button type="button" aria-expanded={editar} onClick={() => setEditar(!editar)} className={clsx(boto, 'border border-line bg-surface')}><Settings2 size={16} aria-hidden />{t.notesArees}</button>}
      </div>
      {avis && <p role="status" className="rounded-xl bg-ok-soft p-3 text-sm font-semibold text-ok">{avis}</p>}
      {editar && !llegir && <EditorArees arees={d.arees} onCanvi={d.guardarArees} />}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="font-semibold">{t.notesComplets.replace('{n}', String(complets)).replace('{m}', String(alumnes.length))}</span>
        {nAlertes > 0 && <Link to={`/avaloracion${trimestreQ}`} className="inline-flex min-h-12 items-center gap-1 font-semibold text-warn"><TriangleAlert size={16} aria-hidden />{t.notesVeirAlertes.replace('{n}', String(nAlertes))}</Link>}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface" data-taula-notes>
        <table className="min-w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 min-w-36 border-b border-line bg-surface px-3 py-2 text-left align-bottom">{t.notesAlumne}</th>
              {d.arees.map((a) => (
                <th key={a.id} scope="col" title={a.oc} className="w-16 min-w-16 border-b border-l border-line px-1 py-2 align-bottom text-xs font-semibold">
                  <span className="line-clamp-3 block leading-tight">{nomCurt(a)}</span>
                  <span className="mt-1 block font-normal text-muted">{completColumna(a, alumnes.map((x) => d.notes[x.id]))}/{alumnes.length}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {alumnes.map((al) => {
              const n = d.notes[al.id]
              const c = completFila(d.arees, n)
              return (
                <tr key={al.id}>
                  <th scope="row" className="sticky left-0 z-10 border-b border-line bg-surface px-3 py-1 text-left font-semibold">
                    <span className="block max-w-40 truncate">{nomAlumne(al)}</span>
                    <span className={clsx('block text-xs font-normal', c.fetes === c.total ? 'text-ok' : 'text-muted')}>{c.fetes}/{c.total}</span>
                  </th>
                  {d.arees.map((a) => {
                    const v = n?.[a.id]
                    const p = ia[al.id]?.[a.id] ?? d.prepauses[al.id]?.[a.id]
                    const etiqueta = `${nomAlumne(al)} · ${a.oc}: ${v ? v.v : p ? `${t.notesPrepausa} ${p.nota}` : '—'}`
                    const contingut = v
                      ? <span className={clsx('flex h-12 w-12 items-center justify-center rounded-xl text-base font-bold', COLOR[v.v])}>{v.v}</span>
                      : <span className={clsx('flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-line text-sm', p ? 'italic text-muted opacity-70' : 'text-muted')}>{p ? p.nota : '—'}</span>
                    return (
                      <td key={a.id} className="border-b border-l border-line p-1 text-center">
                        {llegir
                          ? <span aria-label={etiqueta} className="inline-flex">{contingut}</span>
                          : <button type="button" aria-label={etiqueta} onClick={() => setCel({ alumnoId: al.id, area: a.id })} className="inline-flex rounded-xl">{contingut}</button>}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
        {!alumnes.length && <p className="p-4 text-sm text-muted">—</p>}
      </div>
      {cel && (() => {
        const al = alumnes.find((x) => x.id === cel.alumnoId)
        const area = d.arees.find((x) => x.id === cel.area)
        if (!al || !area) return null
        return <SelectorNota nom={nomAlumne(al)} area={area} arees={d.arees} actual={d.notes[al.id]?.[area.id]?.v}
          prepausa={d.prepauses[al.id]?.[area.id] ?? null} ia={ia[al.id]} notesAlumne={d.notes[al.id]}
          peticio={() => d.peticioIA(al.id)} onIA={(r) => setIa((x) => ({ ...x, [al.id]: r }))}
          onPosar={(canvis) => d.posar(al.id, canvis)} onClose={() => setCel(null)} />
      })()}
    </div>
  )
}

/** Hoja corta para elegir la nota de una casilla (botones de 48 px). */
function SelectorNota({ nom, area, arees, actual, prepausa, ia, notesAlumne, peticio, onIA, onPosar, onClose }: {
  nom: string; area: AreaNota; arees: AreaNota[]; actual?: Nota; prepausa: Prepausa | null; ia?: Record<string, Prepausa>
  notesAlumne?: Record<string, { v: Nota }>
  peticio: () => { text: string; context: string } | null; onIA: (r: Record<string, Prepausa>) => void
  onPosar: (c: Record<string, { v: Nota; de: 'tutor' | 'prepausa' | 'ia' } | null>) => void; onClose: () => void
}) {
  const { t } = useI18n()
  const [ocupat, setOcupat] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const posar = (v: Nota | null, de: 'tutor' | 'prepausa' | 'ia' = 'tutor') => { onPosar({ [area.id]: v ? { v, de } : null }); onClose() }
  const pIA = ia?.[area.id]
  const demanar = async () => {
    const p = peticio()
    if (!p) { setError(t.notesIASense); return }
    setOcupat(true); setError('')
    try {
      const r = await demanarIADetall('notes', p.text, p.context)
      const l = llegirPrepausaIA(r.text, arees)
      if (!Object.keys(l).length) setError(t.iaError)
      onIA(l)
    } catch (e) {
      setError(e instanceof ErrorIA && e.codi === 'sense-ia' ? t.iaSenseServei : e instanceof ErrorIA && e.codi === 'xarxa' ? t.iaXarxa : t.iaError)
    } finally { setOcupat(false) }
  }
  const buides = ia ? Object.entries(ia).filter(([k]) => !notesAlumne?.[k] && arees.some((a) => a.id === k)) : []
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`${nom} · ${area.oc}`} onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-3xl bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{nom}</p>
            <p className="text-sm text-muted">{area.oc}</p>
          </div>
          <button type="button" aria-label={t.notesTancar} onClick={onClose} className="flex h-12 w-12 items-center justify-center rounded-xl hover:bg-bg"><X size={20} aria-hidden /></button>
        </div>
        <div role="radiogroup" aria-label={area.oc} className="grid grid-cols-2 gap-2">
          {NOTES.map((n) => (
            <button key={n} type="button" role="radio" aria-checked={actual === n} onClick={() => posar(n)}
              className={clsx('min-h-14 rounded-xl px-2 text-left', actual === n ? clsx(COLOR[n], 'ring-2 ring-current') : 'border border-line bg-bg')}>
              <span className="block text-base font-bold">{n}</span><span className="block text-xs">{NOM_NOTA[n]}</span>
            </button>
          ))}
        </div>
        <div className="space-y-2 rounded-xl bg-bg p-3 text-sm">
          <p className="font-semibold">{t.notesPrepausa}: {prepausa ? `${prepausa.nota} · ${NOM_NOTA[prepausa.nota]}` : '—'}</p>
          <p className="text-muted">{prepausa ? `${t.notesPerQue}: ${prepausa.per}` : t.notesSenseEvid}</p>
          {prepausa && prepausa.nota !== actual && <button type="button" onClick={() => posar(prepausa.nota, 'prepausa')} className={clsx(boto, 'w-full border border-line bg-surface')}><Check size={16} aria-hidden />{t.notesAcceptarPrepausa} ({prepausa.nota})</button>}
        </div>
        <div className="space-y-2 rounded-xl border border-line p-3 text-sm">
          {pIA
            ? <>
              <p className="font-semibold">{t.notesPrepausaIA}: {pIA.nota} · {NOM_NOTA[pIA.nota]}</p>
              {pIA.per && <p className="text-muted">{pIA.per}</p>}
              {pIA.nota !== actual && <button type="button" onClick={() => posar(pIA.nota, 'ia')} className={clsx(boto, 'w-full border border-line bg-surface')}><Check size={16} aria-hidden />{t.notesAcceptarPrepausa} ({pIA.nota})</button>}
            </>
            : <button type="button" disabled={ocupat} onClick={() => void demanar()} className={clsx(boto, 'w-full border border-line bg-surface')}><Sparkles size={16} aria-hidden />{ocupat ? t.iaPensant : t.notesPrepausaIA}</button>}
          {buides.length > 0 && <button type="button" onClick={() => { onPosar(Object.fromEntries(buides.map(([k, p]) => [k, { v: p.nota, de: 'ia' as const }]))); onClose() }}
            className={clsx(boto, 'w-full border border-line bg-surface')}>{t.notesIAAcceptar} ({buides.length})</button>}
          {error && <p role="alert" className="text-danger">{error}</p>}
          <p className="text-xs text-muted">{t.notesIAAvis}</p>
        </div>
        {actual && <button type="button" onClick={() => posar(null)} className={clsx(boto, 'w-full text-danger')}><Trash2 size={16} aria-hidden />{t.notesVuet}</button>}
      </div>
    </div>,
    document.body,
  )
}

/** Áreas del curso: renombrar (aranés y catalán), opcional, añadir, quitar y volver a las de defecto. */
function EditorArees({ arees, onCanvi }: { arees: AreaNota[]; onCanvi: (a: AreaNota[]) => void }) {
  const { t } = useI18n()
  const canviar = (i: number, c: Partial<AreaNota>) => onCanvi(arees.map((a, j) => (j === i ? { ...a, ...c } : a)))
  return (
    <Card className="space-y-3 p-4">
      <h3 className="font-bold">{t.notesArees}</h3>
      <p className="text-sm text-muted">{t.notesAreesIntro}</p>
      {arees.map((a, i) => (
        <div key={a.id} className="grid gap-2 border-t border-line pt-3 sm:grid-cols-[1fr_1fr_auto]">
          <label className="space-y-1 text-xs font-semibold">{t.notesAreaOc}<input value={a.oc} onChange={(e) => canviar(i, { oc: e.target.value })} className="h-12 w-full rounded-xl border border-line bg-bg px-3 text-base font-normal" /></label>
          <label className="space-y-1 text-xs font-semibold">{t.notesAreaCa}<input lang="ca" value={a.ca} onChange={(e) => canviar(i, { ca: e.target.value })} className="h-12 w-full rounded-xl border border-line bg-bg px-3 text-base font-normal" /></label>
          <div className="flex items-end gap-2">
            <label className="flex min-h-12 items-center gap-2 text-xs"><input type="checkbox" checked={!!a.opcional} onChange={(e) => canviar(i, { opcional: e.target.checked || undefined })} className="h-5 w-5" />{t.notesAreaOpcionau}</label>
            <button type="button" aria-label={`${t.notesTreirArea}: ${a.oc}`} onClick={() => onCanvi(arees.filter((_, j) => j !== i))} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-danger hover:bg-bg"><Trash2 size={18} aria-hidden /></button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        <button type="button" onClick={() => onCanvi([...arees, novaArea()])} className={clsx(boto, 'border border-line bg-surface')}><Plus size={16} aria-hidden />{t.notesAhigerArea}</button>
        <button type="button" onClick={() => onCanvi(AREES_DEFECTE)} className={clsx(boto, 'text-muted')}><RotateCcw size={16} aria-hidden />{t.notesRestablir}</button>
      </div>
    </Card>
  )
}
