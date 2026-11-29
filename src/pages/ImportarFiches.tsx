// Importar a las fichas desde Word (decisión 0029): evaluaciones, traspaso de información y cuentas del ordenador.
// Se lee en el dispositivo; el tutor revisa a qué alumno va cada fila antes de importar.
import { ChevronLeft, Eye, EyeOff, FileText, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, PageHeader } from '../components/ui'
import { useStore } from '../data/store'
import { llegirDocument, type DocumentLlegit } from '../lib/importarFiches'
import { useI18n } from '../lib/i18n'
import { leerParrafosWord, leerTablasWord } from '../lib/leerWord'

interface Fila { doc: number; i: number }

export function ImportarFiches() {
  const { t, tipo } = useI18n()
  const { alumnos, alumnosActivos, registros, addRegistro, guardarAlumno } = useStore()
  const [docs, setDocs] = useState<(DocumentLlegit & { nom: string })[]>([])
  const [assignat, setAssignat] = useState<Record<string, string>>({})
  const [fora, setFora] = useState<Set<string>>(new Set())
  const [veure, setVeure] = useState(false)
  const [error, setError] = useState('')
  const [fet, setFet] = useState('')
  const clau = (f: Fila) => `${f.doc}:${f.i}`
  const base = alumnosActivos.map((a) => ({ id: a.id, nombre: a.nombre, apellidos: a.apellidos }))

  const obrir = async (fitxers: FileList | null) => {
    if (!fitxers?.length) return
    setError(''); setFet('')
    const nous: (DocumentLlegit & { nom: string })[] = []
    let fallo = false
    for (const f of [...fitxers]) {
      try {
        const taules = (await leerTablasWord(f)).map((x) => x.filas.map((fila) => fila.map((c) => String(c ?? ''))))
        const d = llegirDocument(f.name, taules, await leerParrafosWord(f), base)
        if (d.entrades.length) nous.push({ ...d, nom: f.name, data: d.data || new Date().toISOString().slice(0, 10) })
      } catch { fallo = true; setError(`${t.errorArchivo} (${f.name})`) }
    }
    if (!nous.length && !fallo) setError(t.fichesRes)
    setDocs(nous); setAssignat({}); setFora(new Set())
  }

  const alumneDe = (f: Fila) => assignat[clau(f)] ?? docs[f.doc].entrades[f.i].alumneId ?? ''
  const files: Fila[] = docs.flatMap((d, doc) => d.entrades.map((_, i) => ({ doc, i })))
  const triades = files.filter((f) => !fora.has(clau(f)) && alumneDe(f))

  const importar = () => {
    let notes = 0, comptes = 0
    for (const f of triades) {
      const d = docs[f.doc]
      const e = d.entrades[f.i]
      const a = alumnos.find((x) => x.id === alumneDe(f))
      if (!a) continue
      if (e.tipus === 'compte') {
        guardarAlumno({ ...a, correuEscolar: e.correu || a.correuEscolar, contrasenhaEscolar: e.contrasenha || a.contrasenhaEscolar })
        comptes++
      } else {
        const texto = `${d.titol}\n${e.text}`
        // No se repite si ya se importó (mismo alumno, mismo texto).
        if (registros.some((r) => r.alumnoIds.includes(a.id) && r.texto === texto)) continue
        addRegistro({ tipo: d.tipus, fecha: new Date(`${d.data}T12:00`).toISOString(), alumnoIds: [a.id], texto, etiquetas: [], visibilidad: 'reservado' })
        notes++
      }
    }
    setFet(t.fichesFet.replace('{notes}', String(notes)).replace('{comptes}', String(comptes)))
    setDocs([])
  }

  return (
    <>
      <PageHeader title={t.fichesTitol} icon={Upload} />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pt-3 pb-8">
        <Link to="/alumnado" className="inline-flex items-center gap-1 text-accent"><ChevronLeft size={18} /> {t.alumnado}</Link>
        <Card className="p-4">
          <p className="text-[15px]">{t.fichesAjuda}</p>
          <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 font-semibold text-on-accent">
            <FileText size={18} aria-hidden /> {t.elegirArchivo}
            <input type="file" multiple accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only"
              onChange={(e) => { void obrir(e.target.files); e.target.value = '' }} />
          </label>
          {error && <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
          {fet && <p className="mt-3 rounded-lg bg-accent-soft px-3 py-2 text-sm font-semibold text-accent">{fet}</p>}
        </Card>

        {docs.map((d, di) => (
          <Card key={d.nom} className="p-3">
            <div className="flex flex-wrap items-center gap-2 px-1 pb-2">
              <b className="min-w-0 flex-1 truncate text-sm">{d.nom}</b>
              {d.entrades.some((e) => e.tipus === 'compte')
                ? <button type="button" onClick={() => setVeure((x) => !x)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm text-accent">{veure ? <EyeOff size={15} /> : <Eye size={15} />}{t.fichesContrasenhes}</button>
                : <>
                  <span className="text-xs text-muted">{tipo[d.tipus]} · {d.titol}</span>
                  <input type="date" value={d.data} onChange={(e) => setDocs((l) => l.map((x, k) => (k === di ? { ...x, data: e.target.value } : x)))}
                    className="h-9 rounded-lg border border-line bg-bg px-2 text-sm" aria-label={t.fechaYHora} />
                </>}
            </div>
            <ul className="divide-y divide-line rounded-xl border border-line">
              {d.entrades.map((e, i) => {
                const f = { doc: di, i }
                const on = !fora.has(clau(f)) && Boolean(alumneDe(f))
                return (
                  <li key={i} className="space-y-1 p-2">
                    <div className="flex items-center gap-2">
                      <input type="checkbox" className="size-5 shrink-0 accent-accent" checked={on} disabled={!alumneDe(f)}
                        onChange={() => setFora((s) => { const n = new Set(s); if (n.has(clau(f))) n.delete(clau(f)); else n.add(clau(f)); return n })} />
                      <span className="w-28 shrink-0 truncate text-xs text-muted" title={e.nom}>{e.nom}</span>
                      <select value={alumneDe(f)} onChange={(x) => setAssignat((m) => ({ ...m, [clau(f)]: x.target.value }))}
                        className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-bg px-2 text-sm" aria-label={t.alumnado}>
                        <option value="">{t.fichesNingun}</option>
                        {alumnosActivos.map((a) => <option key={a.id} value={a.id}>{a.nombre} {a.apellidos}</option>)}
                      </select>
                    </div>
                    <p className="line-clamp-2 pl-7 text-xs text-muted">
                      {e.tipus === 'compte' ? `${e.correu} · ${veure ? e.contrasenha : '••••••'}` : e.text}
                    </p>
                  </li>
                )
              })}
            </ul>
          </Card>
        ))}

        {docs.length > 0 && (
          <button type="button" disabled={!triades.length} onClick={importar}
            className="accion-coral min-h-12 w-full rounded-xl px-4 font-semibold disabled:opacity-40">
            {t.fichesImportar.replace('{n}', String(triades.length))}
          </button>
        )}
      </div>
    </>
  )
}
