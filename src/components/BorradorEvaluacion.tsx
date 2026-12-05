import { useState } from 'react'
import { Card } from './ui'
import { AjudaIA } from './AjudaIA'
import { useStore } from '../data/store'
import { useEstil } from '../data/useEstil'
import { useScenaris } from '../data/useScenaris'
import type { Registro } from '../data/types'
import { contextInforme, textBorrador } from '../lib/borradorInforme'
import { blocEstil } from '../lib/informe/borrador'
import { fechaCorta } from '../lib/fechas'
import { useI18n } from '../lib/i18n'
import { evidenciesScenaris } from '../lib/scenaris'

export function BorradorEvaluacion({ alumnoId, nombre, registros }: { alumnoId: string; nombre: string; registros: Registro[] }) {
  const { t, lang } = useI18n()
  const { frases } = useStore()
  const { dalumne } = useScenaris()
  const estil = useEstil()
  const [trimestre, setTrimestre] = useState('')
  const [trimScenaris, setTrimScenaris] = useState('')
  const [seleccion, setSeleccion] = useState<string[]>([])
  const [texto, setTexto] = useState('')
  const evidencias = registros.filter((r) => r.tipo === 'observacion' && r.visibilidad !== 'protegido' && r.texto.trim())
  // Evaluaciones e informes ya guardados (p. ej. importados del curso anterior): contexto para la IA.
  const anteriors = registros.filter((r) => (r.tipo === 'evaluacion' || r.tipo === 'informe') && r.visibilidad !== 'protegido' && r.texto.trim())
    .sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 4)
  // Scenaris (decisión 0032): las evidencias del trimestre elegido, seleccionables como las observaciones.
  const scenaris = (dalumne(alumnoId)?.trimestres ?? []).filter((r) => r.escenaris.length || r.informe)
  const resum = scenaris.find((r) => r.trimestre.id === trimScenaris)
  const evScenaris = resum ? evidenciesScenaris(resum) : []
  const triar = (id: string) => setSeleccion((ids) => ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])

  const preparar = () => {
    setTexto(textBorrador({
      titol: t.dadesAval, nombre, trimestre, propersPassos: t.proximosPasos, data: (f) => fechaCorta(f, lang),
      observacions: evidencias.filter((r) => seleccion.includes(r.id)),
      scenaris: evScenaris.filter((e) => seleccion.includes(`sc:${e.id}`)),
    }))
  }

  return (
    <Card className="space-y-3 p-4">
      <h2 className="font-bold">{t.dadesAval}</h2>
      <label className="block text-sm font-semibold">{t.informesTrimestre}
        <input value={trimestre} onChange={(e) => setTrimestre(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2" />
      </label>
      {scenaris.length > 0 && (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.trimestreScenaris}>
          {scenaris.map((r) => (
            <button key={r.trimestre.id} type="button" role="radio" aria-checked={trimScenaris === r.trimestre.id}
              onClick={() => {
                const nou = trimScenaris === r.trimestre.id ? '' : r.trimestre.id
                setTrimScenaris(nou)
                if (nou && !trimestre.trim()) setTrimestre(r.trimestre.nom)
                // Al cambiar de trimestre se proponen todas sus evidencias de Scenaris.
                const ids = nou ? evidenciesScenaris(r).map((e) => `sc:${e.id}`) : []
                setSeleccion((s) => [...s.filter((x) => !x.startsWith('sc:')), ...ids])
              }}
              className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${trimScenaris === r.trimestre.id ? 'border-accent bg-accent text-on-accent' : 'border-line'}`}>
              {t.scenaris} · {r.trimestre.nom}
            </button>
          ))}
        </div>
      )}
      {evScenaris.length > 0 && (
        <fieldset>
          <legend className="text-sm font-semibold">{t.evidenciesScenaris}</legend>
          <div className="mt-2 space-y-1">
            {evScenaris.map((e) => (
              <label key={e.id} className="flex min-h-11 gap-2 rounded-lg bg-accent-soft/50 px-2 py-2 text-sm">
                <input type="checkbox" className="mt-1 size-4 shrink-0 accent-accent" checked={seleccion.includes(`sc:${e.id}`)} onChange={() => triar(`sc:${e.id}`)} />
                <span className="whitespace-pre-line">{e.text}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {evidencias.length > 0 ? (
        <fieldset>
          <legend className="text-sm font-semibold">{t.elegirEvidencias}</legend>
          <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
            {evidencias.map((r) => (
              <label key={r.id} className="flex min-h-11 gap-2 rounded-lg bg-bg px-2 py-2 text-sm">
                <input type="checkbox" className="mt-1 size-4 shrink-0 accent-accent" checked={seleccion.includes(r.id)} onChange={() => triar(r.id)} />
                <span>{r.texto} <span className="text-xs text-muted">· {fechaCorta(r.fecha, lang)}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : !evScenaris.length && <p className="text-sm text-muted">{t.faltanEvidencias}</p>}
      <button type="button" disabled={!seleccion.length} onClick={preparar}
        className="accion-coral min-h-11 rounded-xl px-4 font-semibold disabled:opacity-40">{t.prepararBorrador}</button>
      {texto && (
        <>
          <textarea aria-label={t.dadesAval} value={texto} onChange={(e) => setTexto(e.target.value)}
            rows={9} className="block w-full rounded-xl border border-line bg-bg p-3" />
          <AjudaIA text={texto} tasques={['informe', 'revisar', 'corregir']} onAplicar={setTexto} context={[contextInforme(anteriors, frases), ...blocEstil(estil.exemplesPer({ seccio: 'informe', votz: 'mestre', text: texto, k: 3, max: 1500 }), estil.guia)].join('\n')} />
          <button type="button" className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold text-accent"
            onClick={() => {
              const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }))
              const enlace = document.createElement('a')
              enlace.href = url
              enlace.download = 'Tutoria-borrador.txt'
              enlace.click()
              window.setTimeout(() => URL.revokeObjectURL(url), 1000)
            }}>{t.descargarBorrador}</button>
        </>
      )}
    </Card>
  )
}
