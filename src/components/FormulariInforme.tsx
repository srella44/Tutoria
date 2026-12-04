// Formulario del informe trimestrau (decisión 0034), compartido por la pantalla del tutor y la página de aportaciones
// (/aportar). Niveles Pòc · A viatges · Soent · Tostemp con botones grandes y textos con su pista (primera o tercera
// persona). Sin contexto de la app (store, i18n): la página de aportaciones lo usa sola, en aranés.
import clsx from 'clsx'
import { Wifi, WifiHigh, WifiLow, WifiZero } from 'lucide-react'
import type { ReactNode } from 'react'
import { MAX_TEXT, NOMS_NIVELL, type Camp, type CampNivell, type CampText } from '../lib/informe/model'
import { NOM_GROP, nomMateria, pistaCamp, titolCamp } from '../lib/informe/textos'
import type { Nivell, ValorsAlumne } from '../lib/informe/tipus'

const ICONES = [WifiZero, WifiLow, WifiHigh, Wifi]

type Grup = { clau: string; titol: string; subtitol: string; camps: CampNivell[] } | { clau: string; text: CampText }

/** Agrupa los niveles por bloque, grupo y materia (en el orden del documento). */
function agrupar(camps: Camp[], ambGrop: boolean): Grup[] {
  const out: Grup[] = []
  for (const c of camps) {
    if (c.tipus === 'text') { out.push({ clau: c.clau, text: c }); continue }
    const clau = `${c.bloc.id}|${c.grop}|${c.materia ?? '-'}`
    const darrer = out[out.length - 1]
    if (darrer && 'camps' in darrer && darrer.clau === clau) darrer.camps.push(c)
    else out.push({ clau, titol: c.bloc.nom, subtitol: [nomMateria(c.materia), ambGrop ? NOM_GROP[c.grop] : ''].filter(Boolean).join(' · '), camps: [c] })
  }
  return out
}

export function SelectorNivell({ valor, onCanvi, etiqueta }: { valor: Nivell | null; onCanvi: (v: Nivell | null) => void; etiqueta: string }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="grid grid-cols-4 gap-1.5">
      {NOMS_NIVELL.map((nom, i) => {
        const Icona = ICONES[i]
        const triat = valor === i
        return (
          <button key={nom} type="button" role="radio" aria-checked={triat}
            onClick={() => onCanvi(triat ? null : (i as Nivell))}
            className={clsx('flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1.5 text-xs font-semibold leading-tight transition-colors',
              triat ? 'border-accent bg-accent text-on-accent' : 'border-line bg-bg text-ink hover:border-accent')}>
            <Icona size={18} aria-hidden />
            <span>{nom}</span>
          </button>
        )
      })}
    </div>
  )
}

export function CampTextInforme({ camp, valor, onCanvi, accions }: { camp: CampText; valor: string; onCanvi: (v: string) => void; accions?: ReactNode }) {
  const nivell = camp.seccio?.nivell ?? 2
  return (
    <div className="space-y-1.5">
      <label className="block">
        <span className={clsx('block font-bold', nivell === 1 ? 'text-base text-accent' : 'text-sm')}>{titolCamp(camp)}</span>
        <span className="block text-xs text-muted">{pistaCamp(camp)}</span>
        <textarea value={valor} maxLength={MAX_TEXT} rows={camp.seccio?.format === 'destacat' ? 2 : 4}
          onChange={(e) => onCanvi(e.target.value)}
          className={clsx('mt-1 w-full rounded-xl border border-line bg-bg p-3 text-base leading-snug', camp.seccio?.format && 'uppercase')} />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">{accions}</div>
        <span className={clsx('text-xs', valor.length > MAX_TEXT * 0.9 ? 'text-danger' : 'text-muted')}>{valor.length}/{MAX_TEXT}</span>
      </div>
    </div>
  )
}

/**
 * Formulario de un alumno. `accionsText` permite añadir botones bajo un texto (Ajuda IA, Scenaris…) en la app del tutor.
 */
export function FormulariInforme({ camps, valors, onCanvi, accionsText }: {
  camps: Camp[]
  valors: ValorsAlumne | undefined
  onCanvi: (clau: string, v: Nivell | string | null) => void
  accionsText?: (c: CampText) => ReactNode
}) {
  const ambGrop = new Set(camps.map((c) => c.grop)).size > 1
  const grups = agrupar(camps, ambGrop)
  return (
    <div className="space-y-4">
      {grups.map((g) => 'text' in g ? (
        <div key={g.clau} className="rounded-2xl border border-line bg-surface p-3 sm:p-4">
          <CampTextInforme camp={g.text} valor={typeof valors?.[g.text.clau]?.v === 'string' ? valors[g.text.clau].v as string : ''}
            onCanvi={(v) => onCanvi(g.text.clau, v)} accions={accionsText?.(g.text)} />
        </div>
      ) : (
        <section key={g.clau} className="rounded-2xl border border-line bg-surface p-3 sm:p-4">
          <h3 className="text-sm font-bold">{g.titol}</h3>
          {g.subtitol && <p className="text-xs font-semibold uppercase tracking-wide text-accent">{g.subtitol}</p>}
          <ul className="mt-2 divide-y divide-line">
            {g.camps.map((c) => {
              const v = valors?.[c.clau]?.v
              return (
                <li key={c.clau} className="space-y-2 py-3">
                  <p className="text-sm leading-snug">{c.indicador.text}</p>
                  <SelectorNivell etiqueta={c.indicador.text} valor={typeof v === 'number' ? (v as Nivell) : null} onCanvi={(n) => onCanvi(c.clau, n)} />
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
