import { ListChecks } from 'lucide-react'
import { useRef, type KeyboardEvent } from 'react'
import { useStore } from '../data/store'
import { AjudaIA } from './AjudaIA'
import { esClaustre, type Registro } from '../data/types'
import { tipoLabel, useI18n } from '../lib/i18n'
import { Card } from './ui'

// Preparar: un único cuadro de texto. Se escriben o pegan los puntos numerados (seguidos o por líneas)
// y en Anotar cada punto tiene su propia ventana.
export function PuntosCita({ cita }: { cita: Registro }) {
  const { t, lang } = useI18n()
  const { setPuntosTexto, registros, acuerdos, ahers } = useStore()
  const puntos = cita.puntos ?? []
  const texto = cita.puntosTexto ?? puntos.map((p, i) => `${i + 1}. ${p.texto}`).join('\n')
  const titulo = esClaustre(cita.tipo) ? t.ordenDia : t.puntosCita
  const caja = useRef<HTMLTextAreaElement>(null)

  // Ayuda de IA (decisión 0028): propone puntos en todas las citas menos Te escoti y lo protegido.
  // Con alumnado: a partir de lo registrado del alumno y los acuerdos pendientes.
  // Claustre, Cicle, Mentoria…: a partir de las sesiones anteriores del mismo tipo y sus Ahèrs pendientes.
  // El tutor ve el material anonimizado antes de enviarlo y decide qué puntos añade.
  const ambIA = cita.tipo !== 'teEscoti' && cita.visibilidad !== 'protegido' && cita.estado !== 'firmado'
  const interna = esClaustre(cita.tipo)
  const linia = (r: Registro) => [
    `- ${r.fecha.slice(0, 10)} · ${r.titulo || tipoLabel[lang][r.tipo]}`,
    ...(r.puntos ?? []).map((p) => `  · ${p.texto}${p.notas?.trim() ? `: ${p.notas.trim().replace(/\s+/g, ' ').slice(0, 300)}` : ''}`),
    ...(r.texto.trim() ? [`  ${r.texto.trim().replace(/\s+/g, ' ').slice(0, 400)}`] : []),
  ].join('\n')
  const material = !ambIA ? '' : interna ? [
    ...registros.filter((r) => r.id !== cita.id && r.tipo === cita.tipo && r.fecha < cita.fecha)
      .sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 3).map(linia),
    ...ahers.filter((h) => !h.completado && h.origen && registros.some((r) => r.id === h.origen!.citaId && r.tipo === cita.tipo))
      .map((h) => `- ${t.acuerdos} pendent: ${h.texto}${h.responsable ? ` (${h.responsable})` : ''}`),
  ].join('\n') : [
    ...registros
      .filter((r) => r.id !== cita.id && r.visibilidad !== 'protegido' && r.tipo !== 'teEscoti' && (r.texto.trim() || r.puntos?.length) && r.alumnoIds.some((a) => cita.alumnoIds.includes(a)))
      .sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 15)
      .map((r) => `- ${r.fecha.slice(0, 10)} · ${tipoLabel[lang][r.tipo]}: ${[r.texto.trim(), ...(r.puntos ?? []).map((p) => p.notas?.trim() || p.texto)].filter(Boolean).join(' / ').replace(/\s+/g, ' ').slice(0, 400)}`),
    ...acuerdos.filter((a) => a.estado !== 'completado' && a.alumnoIds.some((x) => cita.alumnoIds.includes(x)))
      .map((a) => `- ${t.acuerdos} (${a.estado}): ${a.texto}`),
  ].join('\n')
  const ahigerPunts = (nous: string) => {
    const linies = nous.split('\n').map((l) => l.replace(/^\s*(\d{1,2}[.)]|[-•*])\s*/, '').trim()).filter(Boolean)
    const base = texto.trim()
    const n = (base.match(/^\s*\d{1,2}[.)]/gm) ?? []).length
    cambiar([base, ...linies.map((l, i) => `${n + i + 1}. ${l}`)].filter(Boolean).join('\n'))
  }

  const cambiar = (valor: string, cursor?: number) => {
    setPuntosTexto(cita.id, valor)
    if (cursor !== undefined) requestAnimationFrame(() => caja.current?.setSelectionRange(cursor, cursor))
  }

  // Intro en una línea numerada abre la siguiente con el número que toca; en una línea numerada vacía, termina la lista.
  const alPulsar = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    const { selectionStart: inicio, selectionEnd: fin, value } = e.currentTarget
    const inicioLinea = value.lastIndexOf('\n', inicio - 1) + 1
    const linea = value.slice(inicioLinea, inicio)
    const numero = linea.match(/^(\s*)(\d{1,2})([.)])\s*/)
    if (!numero) return
    e.preventDefault()
    if (linea.trim() === `${numero[2]}${numero[3]}`) {
      cambiar(value.slice(0, inicioLinea) + value.slice(fin), inicioLinea)
      return
    }
    const siguiente = `\n${numero[1]}${Number(numero[2]) + 1}${numero[3]} `
    cambiar(value.slice(0, inicio) + siguiente + value.slice(fin), inicio + siguiente.length)
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="icono-seccion" data-color="menta"><ListChecks size={18} aria-hidden /></span>
        <h2 className="flex-1 font-bold">{titulo}</h2>
        {puntos.length > 0 && <span className="rounded-full bg-bg px-2.5 py-1 text-xs font-semibold text-muted">{puntos.length}</span>}
      </div>
      <div className="border-t border-line p-3">
        <textarea ref={caja} value={texto} onChange={(e) => cambiar(e.target.value)} onKeyDown={alPulsar} aria-label={titulo}
          placeholder={'1. …\n2. …\n3. …'} rows={8}
          className="block w-full rounded-xl border border-line bg-bg p-3 text-base leading-relaxed" />
        {ambIA && <AjudaIA text={material || '—'} tasques={[interna ? 'ordre' : 'punts']}
          context={[`Tipe: ${tipoLabel[lang][cita.tipo]}`, texto.trim() ? `Punts ja previstos:\n${texto.trim()}` : ''].filter(Boolean).join('\n')} onAplicar={ahigerPunts} />}
      </div>
    </Card>
  )
}
