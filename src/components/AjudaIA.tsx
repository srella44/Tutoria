// Ayuda de IA (decisión 0028): 1) el tutor ve y puede editar el texto anonimizado que se enviará;
// 2) la IA responde; 3) los nombres vuelven solo en el dispositivo y el tutor revisa antes de aplicar.
import clsx from 'clsx'
import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../data/store'
import { anonimizar, personesDe, reidentificar } from '../lib/anonimizar'
import { demanarIADetall, ErrorIA, notaFont, type TascaIA } from '../lib/ia'
import { useI18n } from '../lib/i18n'
import { treireSalut } from '../lib/estil/salut'
import { Hoja } from './Hoja'

/** Lo que prepara quien llama cuando ya lo anonimiza a su manera (p. ej. «Adaptar» con [ALUMNE_A]). */
export interface EnviamentPreparat { text: string; context: string; mapa: Record<string, string> }

export function AjudaIA({ text, tasques, context = '', altres = [], onAplicar, etiqueta, gran, permetBuit, senseSalut, preparar }: {
  text: string
  tasques: TascaIA[]
  /** Material de apoyo (p. ej. frases del banco); también se anonimiza. */
  context?: string
  /** Nombres que no están en el cuaderno (alumnado de otros cursos…). */
  altres?: string[]
  onAplicar: (text: string) => void
  /** Texto del botón (por defecto «Ajuda IA»). */
  etiqueta?: string
  /** Botón de 48 px con borde (pantallas del informe y del acta). */
  gran?: boolean
  /** Se puede abrir sin texto (el borrador sale del material de apoyo). */
  permetBuit?: boolean
  /** Quita las frases de salud del texto y del contexto antes de enseñarlos (decisión 0036). */
  senseSalut?: boolean
  /** Texto, contexto y marcas ya anonimizados por quien llama; se anonimizan otra vez con las personas del cuaderno. */
  preparar?: () => EnviamentPreparat
}) {
  const { t } = useI18n()
  const { alumnos, contactos, profesionales, curso } = useStore()
  const [obert, setObert] = useState(false)
  const [tasca, setTasca] = useState<TascaIA>(tasques[0])
  const [envio, setEnvio] = useState('')
  const [envioContext, setEnvioContext] = useState('')
  const [mapa, setMapa] = useState<Record<string, string>>({})
  const [resultat, setResultat] = useState<string | null>(null)
  const [ocupat, setOcupat] = useState(false)
  const [font, setFont] = useState('')
  const [error, setError] = useState('')
  const [salut, setSalut] = useState(0)
  const nomTasca: Record<TascaIA, string> = { corregir: t.iaCorregir, redactar: t.iaRedactar, informe: t.iaInforme, resumir: t.iaResumir, revisar: t.iaRevisar, punts: t.iaPunts, ordre: t.iaPunts, seccio: t.iaSeccio, acta: t.iaSeccio, adaptar: t.adaptarIA, estil: t.analizarEstil, notes: t.notesPrepausaIA }
  // «Idees» no cambia el texto: solo se leen.
  const nomesLlegir = tasca === 'revisar'
  const errors: Record<string, string> = { 'sense-ia': t.iaSenseServei, limit: t.iaLimit, 'massa-long': t.iaMassaLong, 'dades-personaus': t.iaDadesPersonaus, xarxa: t.iaXarxa, ocupada: t.iaOcupada }

  if (!text.trim() && !permetBuit && !preparar) return null

  const obrir = () => {
    let base = { text, context, mapa: {} as Record<string, string> }
    if (preparar) base = preparar()
    let trets = 0
    if (senseSalut) {
      const a = treireSalut(base.text)
      const b = treireSalut(base.context)
      trets = a.trets + b.trets
      base = { ...base, text: a.text, context: b.text }
    }
    setSalut(trets)
    const persones = personesDe({ alumnos, contactos, profesionales, tutor: curso.tutor, altres })
    // Texto y contexto con las mismas marcas: se anonimizan juntos y se separan después.
    const sep = '\n␞\n'
    // Las contraseñas y correos del ordenador del alumnado no salen nunca, aunque estén escritos en el texto.
    const secrets = alumnos.flatMap((x) => [x.contrasenhaEscolar ?? '', x.correuEscolar ?? ''])
    const a = anonimizar(base.context ? `${base.text}${sep}${base.context}` : base.text, persones, secrets)
    const [tx, cx = ''] = a.text.split(sep)
    setEnvio(tx); setEnvioContext(cx); setMapa({ ...a.mapa, ...base.mapa }); setResultat(null); setError(''); setObert(true)
  }
  const enviar = async () => {
    setOcupat(true); setError('')
    try {
      const r = await demanarIADetall(tasca, envio, envioContext)
      setResultat(reidentificar(r.text, mapa)); setFont(notaFont(r.font, t))
    } catch (e) {
      setError(e instanceof ErrorIA ? errors[e.codi] ?? t.iaError : t.iaError)
    } finally { setOcupat(false) }
  }

  return (
    <>
      <button type="button" onClick={obrir} className={clsx('inline-flex items-center gap-1.5 font-semibold text-accent',
        gran ? 'min-h-12 justify-center rounded-xl border border-line bg-surface px-3 text-sm hover:bg-bg' : 'min-h-9 rounded-lg px-2 text-sm hover:bg-bg')}>
        <Sparkles size={gran ? 18 : 15} aria-hidden />{etiqueta ?? t.iaAjuda}
      </button>
      {obert && (
        <Hoja titulo={t.iaAjuda} onClose={() => setObert(false)} puedeGuardar={!ocupat && (resultat !== null || envio.trim().length > 0)}
          textoGuardar={resultat === null ? (ocupat ? t.iaPensant : t.iaEnviar) : nomesLlegir ? t.iaTancar : t.iaAplicar}
          onGuardar={() => { if (resultat === null) void enviar(); else { if (!nomesLlegir) onAplicar(resultat); setObert(false) } }}
          pie={resultat !== null && <button type="button" onClick={() => setResultat(null)} className="min-h-11 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-bg">{t.iaTornar}</button>}>
          <div className="space-y-4">
            {resultat === null ? <>
              {tasques.length > 1 && (
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.iaQueFer}>
                  {tasques.map((x) => (
                    <button key={x} type="button" role="radio" aria-checked={tasca === x} onClick={() => setTasca(x)}
                      className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${tasca === x ? 'border-accent bg-accent text-on-accent' : 'border-line'}`}>{nomTasca[x]}</button>
                  ))}
                </div>
              )}
              <label className="block text-sm font-semibold">{t.iaSEnviara}
                <textarea value={envio} onChange={(e) => setEnvio(e.target.value)} rows={10} className="mt-1 block w-full rounded-xl border border-line bg-bg p-3 font-normal" />
              </label>
              {envioContext.trim() && (
                <label className="block text-sm font-semibold">{t.iaContext}
                  <textarea value={envioContext} onChange={(e) => setEnvioContext(e.target.value)} rows={6} className="mt-1 block w-full rounded-xl border border-line bg-bg p-3 text-sm font-normal" />
                </label>
              )}
              {salut > 0 && <p className="rounded-xl bg-warn-soft p-3 text-xs font-semibold text-warn">{t.salutTreta.replace('{n}', String(salut))}</p>}
              <p className="rounded-xl bg-bg p-3 text-xs text-muted">{t.iaPrivacitat}</p>
            </> : <>
              <label className="block text-sm font-semibold">{t.iaResultat}
                <textarea value={resultat} readOnly={nomesLlegir} onChange={(e) => setResultat(e.target.value)} rows={12} className="mt-1 block w-full rounded-xl border border-line bg-bg p-3 font-normal" />
              </label>
              {font && <p className="-mt-2 text-right text-xs text-muted">{font}</p>}
              {!nomesLlegir && <p className="rounded-xl bg-warn-soft p-3 text-xs font-semibold text-warn">{t.iaRevisa}</p>}
            </>}
            {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
          </div>
        </Hoja>
      )}
    </>
  )
}
