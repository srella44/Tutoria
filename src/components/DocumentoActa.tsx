// El acta como hoja limpia y legible (Mòde firma): mismos datos que el PDF oficial, en HTML a tamaño de lectura.
import { School } from 'lucide-react'
import { useI18n } from '../lib/i18n'

export interface Firmante { rol: string; nombre: string }

export interface DatosActa {
  titulo: string
  /** Cabecera, a la izquierda (junto al logo de la escuela) y a la derecha. */
  emisor: [string, string]
  referencia: string[]
  logo?: string
  campos: { etiqueta: string; valor: string; ancho?: boolean }[]
  secciones: { titulo: string; texto?: string; lista?: string[]; puntos?: { titulo: string; notas: string }[]; preguntas?: { pregunta: string; respuesta: string }[] }[]
}

export function DocumentoActa({ datos, firmantes, firmas, firmadaEl, estrecho }: {
  datos: DatosActa
  firmantes?: Firmante[]
  firmas?: (string | null | undefined)[]
  firmadaEl?: string
  estrecho?: boolean
}) {
  const { t } = useI18n()
  return (
    <article className={estrecho ? 'acta-lectura acta-lectura-estrecha' : 'acta-lectura'}>
      <div className="acta-lectura-cabecera">
        <div className="flex min-w-0 items-center gap-3">
          {datos.logo
            ? <img src={datos.logo} alt="" className="h-11 w-auto max-w-32 object-contain" />
            : <span className="grid size-[42px] shrink-0 place-items-center rounded-[10px] bg-petroleo text-white"><School size={24} strokeWidth={1.8} aria-hidden /></span>}
          <div className="min-w-0">
            <b className="block truncate text-[17px]">{datos.emisor[0]}</b>
            <small className="block truncate text-xs text-muted">{datos.emisor[1]}</small>
          </div>
        </div>
        <div className="shrink-0 text-right text-xs leading-normal text-muted">
          {datos.referencia.filter(Boolean).map((linea, i) => <div key={i}>{linea}</div>)}
        </div>
      </div>
      <h2 className="acta-lectura-titulo">{datos.titulo}</h2>
      <dl className="acta-lectura-meta">
        {datos.campos.filter((c) => c.valor.trim()).map((c) => (
          <div key={c.etiqueta} className={c.ancho ? 'col-span-full min-w-0' : 'min-w-0'}>
            <dt>{c.etiqueta}</dt>
            <dd className="wrap-anywhere">{c.valor}</dd>
          </div>
        ))}
      </dl>
      {datos.secciones.map((s) => {
        const lista = s.lista ?? []
        const vacia = !s.texto?.trim() && lista.length === 0 && !s.puntos?.length && !s.preguntas?.length
        if (vacia) return null
        return (
          <section key={s.titulo}>
            <h3>{s.titulo}</h3>
            {s.texto?.trim() && <p className="whitespace-pre-wrap wrap-anywhere">{s.texto.trim()}</p>}
            {lista.length > 0 && <ol>{lista.map((item, i) => <li key={i}>{item}</li>)}</ol>}
            {s.puntos && s.puntos.length > 0 && (
              <ol>{s.puntos.map((p, i) => (
                <li key={i}><b>{p.titulo}</b>{p.notas.trim() && <p className="whitespace-pre-wrap wrap-anywhere italic">{p.notas.trim()}</p>}</li>
              ))}</ol>
            )}
            {s.preguntas?.map((q, i) => (
              <div key={i} className="acta-lectura-pregunta">
                <p className="font-semibold">{q.pregunta}</p>
                <p className="whitespace-pre-wrap wrap-anywhere">{q.respuesta.trim() || '—'}</p>
              </div>
            ))}
          </section>
        )
      })}
      {firmantes && firmas && (
        <section data-firmas>
          <h3 style={{ marginTop: 28 }}>{t.firmaFirmes}</h3>
          <div className="acta-lectura-firmas">
            {firmantes.map((f, i) => (
              <div key={i} className="min-w-0">
                <div className="acta-lectura-linea">
                  {firmas[i] && <img src={firmas[i] ?? undefined} alt={`${f.nombre || f.rol}`} />}
                </div>
                <div className="mt-2 text-[13px] leading-snug">
                  <b className="block truncate text-[15px]">{f.nombre || f.rol}</b>
                  <span className="text-muted">{f.nombre ? f.rol : ''}</span>
                </div>
              </div>
            ))}
          </div>
          {firmadaEl && <p className="mt-[18px] !text-sm text-muted">{firmadaEl}.</p>}
        </section>
      )}
    </article>
  )
}

