// Texto anonimizado con las marcas resaltadas ([ALUMNE], [NÒM], [DATA]…) para revisar lo que se guarda (decisión 0036).
import clsx from 'clsx'
import { trossosMarcats } from '../lib/estil/importar'

export function TextMarcat({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap text-sm leading-relaxed">
      {trossosMarcats(text).map((x, i) => x.marca
        ? <mark key={i} className={clsx('rounded px-0.5 font-semibold', x.marca === 'alumne' ? 'bg-accent-soft text-accent' : x.marca === 'nom' ? 'bg-warn-soft text-warn' : 'bg-bg text-muted')}>{x.t}</mark>
        : <span key={i}>{x.t}</span>)}
    </p>
  )
}
