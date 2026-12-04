// Cola de borradores de informe de toda la clase (decisión 0032). Pura e inyectable (se prueba sin red ni IndexedDB):
// la guarda cifrada el store (colección local `lotsInformes`, no se sincroniza) después de CADA borrador, así que
// cerrar la app, un límite de la IA o una recarga nunca pierden lo ya preparado.
// Los planes gratuitos (Gemini y, de reserva, Workers AI; decisión 0033) tienen límite diario: cuando el servidor dice
// «limit» (TODOS agotados), la cola se para limpiamente hasta el día siguiente (medianoche local) o hasta que el tutor
// toque «Contunhar». Si solo están ocupados («ocupada»), se para sin pausa y se puede seguir enseguida.

export type EstatElement = 'pendent' | 'preparat' | 'acceptat' | 'omes' | 'error'

export interface ElementCua {
  alumnoId: string
  /** Lo que se envía, ya anonimizado y revisado por el tutor (texto y contexto), y el mapa para volver a los nombres. */
  envio: string
  context: string
  mapa: Record<string, string>
  estat: EstatElement
  /** Respuesta de la IA con los nombres ya restituidos (solo en el dispositivo). */
  resultat?: string
  /** Versión editada por el tutor (se guarda al escribir). */
  editat?: string
  /** Código de error de la última petición (p. ej. «dades-personaus»). */
  error?: string
  /** Id del registro creado al aceptar. */
  registroId?: string
}

export interface LotInformes {
  id: string
  trimestreId: string
  trimestreNom: string
  creat: string
  /** Hasta cuándo se espera por el límite diario (ISO); sin valor, no hay pausa. */
  pausaFins?: string
  elements: ElementCua[]
}

export function crearLot(id: string, trimestre: { id: string; nom: string }, entrades: Pick<ElementCua, 'alumnoId' | 'envio' | 'context' | 'mapa'>[], ara: Date): LotInformes {
  return { id, trimestreId: trimestre.id, trimestreNom: trimestre.nom, creat: ara.toISOString(), elements: entrades.map((e) => ({ ...e, estat: 'pendent' })) }
}

/** Medianoche local del día siguiente: cuando el límite diario se renueva (aprox.: Workers AI lo cuenta en UTC). */
export function demaMitjanit(ara: Date) {
  const d = new Date(ara)
  d.setHours(24, 0, 0, 0)
  return d
}

export const enPausa = (lot: LotInformes, ara: Date) => !!lot.pausaFins && ara < new Date(lot.pausaFins)
/** Preparados (con propuesta) sobre el total, contando los ya aceptados u omitidos con propuesta. */
export function recompte(lot: LotInformes) {
  const fets = lot.elements.filter((e) => e.resultat !== undefined).length
  return { preparats: fets, total: lot.elements.length, pendents: lot.elements.filter((e) => e.estat === 'pendent').length, acceptats: lot.elements.filter((e) => e.estat === 'acceptat').length }
}
export const acabat = (lot: LotInformes) => lot.elements.every((e) => e.estat !== 'pendent')

const posar = (lot: LotInformes, i: number, canvi: Partial<ElementCua>): LotInformes =>
  ({ ...lot, elements: lot.elements.map((e, j) => (j === i ? { ...e, ...canvi } : e)) })

export const editar = (lot: LotInformes, i: number, text: string) => posar(lot, i, { editat: text })
export const ometre = (lot: LotInformes, i: number) => posar(lot, i, { estat: 'omes' })
export const acceptar = (lot: LotInformes, i: number, registroId: string) => posar(lot, i, { estat: 'acceptat', registroId })
/** «Tornar a generar»: vuelve a la cola (la propuesta anterior se conserva hasta que llegue la nueva). */
export const regenerar = (lot: LotInformes, i: number) => posar(lot, i, { estat: 'pendent', error: undefined })
/** Texto final de un elemento: el editado por el tutor o la propuesta. */
export const textFinal = (e: ElementCua) => e.editat ?? e.resultat ?? ''

export type FiProces = 'acabat' | 'limit' | 'xarxa' | 'ocupada' | 'aturat' | 'pausa'

/**
 * Prepara en orden los pendientes. Lee siempre el lote actual (`llegir`) y lo cambia con `actualitzar` (que lo guarda
 * cifrado) tras CADA respuesta: lo que el tutor hace mientras tanto (aceptar, omitir, editar otro) no se pisa, y una
 * propuesta solo se pone si ese alumno sigue pendiente.
 * - `limit` (todos los proveedores sin cuota diaria): pausa hasta mañana; el elemento sigue pendiente; se para.
 * - `ocupada` (Gemini caído y Workers AI en su límite): se para sin pausa; el elemento sigue pendiente.
 * - `xarxa`/`sense-ia`: se para sin pausa (se reintenta al volver); el elemento sigue pendiente.
 * - otro error (p. ej. «dades-personaus», «massa-long»): ese elemento queda en «error» y se sigue con el resto.
 * `forcar` ignora la pausa (botón «Contunhar»). `aturar()` = true para antes de la siguiente petición.
 */
export async function processar(o: {
  llegir: () => LotInformes | null
  actualitzar: (f: (lot: LotInformes) => LotInformes) => Promise<void> | void
  demanar: (e: ElementCua) => Promise<string>
  ara?: () => Date
  forcar?: boolean
  aturar?: () => boolean
  codiError?: (e: unknown) => string
}): Promise<FiProces> {
  const ara = o.ara ?? (() => new Date())
  const codi = o.codiError ?? ((e: unknown) => (e as { codi?: string })?.codi ?? 'ia')
  const inici = o.llegir()
  if (!inici) return 'aturat'
  if (!o.forcar && enPausa(inici, ara())) return 'pausa'
  if (inici.pausaFins) await o.actualitzar((l) => ({ ...l, pausaFins: undefined }))
  const canviar = (alumnoId: string, c: Partial<ElementCua>) => o.actualitzar((l) => {
    const i = l.elements.findIndex((e) => e.alumnoId === alumnoId && e.estat === 'pendent')
    return i < 0 ? l : posar(l, i, c)
  })
  for (;;) {
    const lot = o.llegir()
    if (!lot || lot.id !== inici.id || o.aturar?.()) return 'aturat'
    const e = lot.elements.find((x) => x.estat === 'pendent')
    if (!e) return 'acabat'
    try {
      const resultat = await o.demanar(e)
      await canviar(e.alumnoId, { estat: 'preparat', resultat, editat: undefined, error: undefined })
    } catch (err) {
      const c = codi(err)
      if (c === 'limit') {
        await o.actualitzar((l) => ({ ...l, pausaFins: demaMitjanit(ara()).toISOString() }))
        return 'limit'
      }
      if (c === 'xarxa' || c === 'sense-ia') return 'xarxa'
      if (c === 'ocupada') return 'ocupada'
      await canviar(e.alumnoId, { estat: 'error', error: c })
    }
  }
}
