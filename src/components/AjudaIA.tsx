// Ayuda de IA (decisión 0028): 1) el tutor ve y puede editar el texto anonimizado que se enviará;
// 2) la IA responde; 3) los nombres vuelven solo en el dispositivo y el tutor revisa antes de aplicar.
import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../data/store'
import { anonimizar, personesDe, reidentificar } from '../lib/anonimizar'
import { demanarIA, ErrorIA, type TascaIA } from '../lib/ia'
import { useI18n } from '../lib/i18n'
import { Hoja } from './Hoja'

export function AjudaIA({ text, tasques, context = '', altres = [], onAplicar }: {
  text: string
  tasques: TascaIA[]
  /** Material de apoyo (p. ej. frases del banco); también se anonimiza. */
  context?: string
  /** Nombres que no están en el cuaderno (alumnado de otros cursos…). */
  altres?: string[]
  onAplicar: (text: string) => void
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
  const [error, setError] = useState('')
  const nomTasca: Record<TascaIA, string> = { corregir: t.iaCorregir, redactar: t.iaRedactar, informe: t.iaInforme, resumir: t.iaResumir, revisar: t.iaRevisar, punts: t.iaPunts, ordre: t.iaPunts }
  // «Idees» no cambia el texto: solo se leen.
  const nomesLlegir = tasca === 'revisar'
  const errors: Record<string, string> = { 'sense-ia': t.iaSenseServei, limit: t.iaLimit, 'massa-long': t.iaMassaLong, 'dades-personaus': t.iaDadesPersonaus, xarxa: t.iaXarxa }

  if (!text.trim()) return null

  const obrir = () => {
    const persones = personesDe({ alumnos, contactos, profesionales, tutor: curso.tutor, altres })
    // Texto y contexto con las mismas marcas: se anonimizan juntos y se separan después.
    const sep = '\n␞\n'
    // Las contraseñas y correos del ordenador del alumnado no salen nunca, aunque estén escritos en el texto.
    const secrets = alumnos.flatMap((x) => [x.contrasenhaEscolar ?? '', x.correuEscolar ?? ''])
    const a = anonimizar(context ? `${text}${sep}${context}` : text, persones, secrets)
    const [tx, cx = ''] = a.text.split(sep)
    setEnvio(tx); setEnvioContext(cx); setMapa(a.mapa); setResultat(null); setError(''); setObert(true)
  }
  const enviar = async () => {
    setOcupat(true); setError('')
    try {
      setResultat(reidentificar(await demanarIA(tasca, envio, envioContext), mapa))
    } catch (e) {
      setError(e instanceof ErrorIA ? errors[e.codi] ?? t.iaError : t.iaError)
    } finally { setOcupat(false) }
  }

  return (
    <>
      <button type="button" onClick={obrir} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-accent hover:bg-bg">
        <Sparkles size={15} aria-hidden />{t.iaAjuda}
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
              <p className="rounded-xl bg-bg p-3 text-xs text-muted">{t.iaPrivacitat}</p>
            </> : <>
              <label className="block text-sm font-semibold">{t.iaResultat}
                <textarea value={resultat} readOnly={nomesLlegir} onChange={(e) => setResultat(e.target.value)} rows={12} className="mt-1 block w-full rounded-xl border border-line bg-bg p-3 font-normal" />
              </label>
              {!nomesLlegir && <p className="rounded-xl bg-warn-soft p-3 text-xs font-semibold text-warn">{t.iaRevisa}</p>}
            </>}
            {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
          </div>
        </Hoja>
      )}
    </>
  )
}
