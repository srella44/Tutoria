// Mòde firma paso a paso (decisión 0027): Lectura → una pantalla por firmante → Confirmar → PIN del tutor/a.
// Lógica pura (sin React ni DOM) para poder probarla.
import { separarPuntos } from './puntos'

export type PasoFirma =
  | { tipo: 'lectura' }
  | { tipo: 'firma'; indice: number; corrigiendo?: boolean }
  | { tipo: 'confirmar' }
  | { tipo: 'pin'; volver: Exclude<PasoFirma, { tipo: 'pin' }> }

export type AccionFirma =
  | { tipo: 'leido' }
  | { tipo: 'siguiente' }
  | { tipo: 'anterior' }
  | { tipo: 'corregir'; indice: number }
  | { tipo: 'acabar' }
  | { tipo: 'anular' }

export const PASO_INICIAL: PasoFirma = { tipo: 'lectura' }

/**
 * Avanza la ceremonia. `firmas` es el array de firmas (PNG en data URL o vacío) en el orden de los firmantes:
 * no se pasa al siguiente firmante ni a confirmar sin la firma del actual.
 */
export function avanzarFirma(paso: PasoFirma, accion: AccionFirma, firmas: readonly (string | null | undefined)[], total: number): PasoFirma {
  switch (accion.tipo) {
    case 'leido':
      return paso.tipo === 'lectura' ? { tipo: 'firma', indice: 0 } : paso
    case 'siguiente': {
      if (paso.tipo !== 'firma' || !firmas[paso.indice]) return paso
      // Al corregir una firma se vuelve directamente a confirmar.
      if (paso.corrigiendo || paso.indice >= total - 1) return { tipo: 'confirmar' }
      return { tipo: 'firma', indice: paso.indice + 1 }
    }
    case 'anterior':
      if (paso.tipo === 'firma') {
        if (paso.corrigiendo) return { tipo: 'confirmar' }
        return paso.indice === 0 ? { tipo: 'lectura' } : { tipo: 'firma', indice: paso.indice - 1 }
      }
      return paso
    case 'corregir':
      if (paso.tipo !== 'confirmar' || accion.indice < 0 || accion.indice >= total) return paso
      return { tipo: 'firma', indice: accion.indice, corrigiendo: true }
    case 'acabar':
      // «Acabar» y «Confirmar e tornar ath tutor o tutora» llevan siempre a la pantalla del PIN: la familia no sale sola.
      return paso.tipo === 'pin' ? paso : { tipo: 'pin', volver: paso }
    case 'anular':
      return paso.tipo === 'pin' ? paso.volver : paso
  }
}

/** Posición en la barra «Lectura · Firmes · Confirmar» (1, 2 o 3). */
export function etapaFirma(paso: PasoFirma): 1 | 2 | 3 {
  const p = paso.tipo === 'pin' ? paso.volver : paso
  return p.tipo === 'lectura' ? 1 : p.tipo === 'firma' ? 2 : 3
}

export interface Caja { x: number; y: number; ancho: number; alto: number }

/**
 * Encaja el trazo (caja en píxeles de la superficie de firma) en la imagen que se guarda (640 × 200 por defecto),
 * centrado y con margen. La escala se limita para que una rúbrica pequeña no se agrande sin medida.
 */
export function encajarFirma(trazo: Caja, destino = { ancho: 640, alto: 200, margen: 16 }, escalaMaxima = Infinity) {
  const anchoUtil = destino.ancho - destino.margen * 2
  const altoUtil = destino.alto - destino.margen * 2
  const escala = Math.min(anchoUtil / Math.max(trazo.ancho, 1), altoUtil / Math.max(trazo.alto, 1), escalaMaxima)
  const ancho = trazo.ancho * escala
  const alto = trazo.alto * escala
  return { escala, x: (destino.ancho - ancho) / 2, y: (destino.alto - alto) / 2, ancho, alto }
}

/** Une dos cajas (la segunda puede faltar). */
export function unirCajas(a: Caja, b?: Caja | null): Caja {
  if (!b) return a
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return { x, y, ancho: Math.max(a.x + a.ancho, b.x + b.ancho) - x, alto: Math.max(a.y + a.alto, b.y + b.alto) - y }
}

/** «4/12/2026» y «10:32», como en el resto de la app (formato es-ES). */
export function fechaYHoraFirma(fecha: Date) {
  return {
    fecha: fecha.toLocaleDateString('es-ES'),
    hora: fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
  }
}

/** Sustituye {marcas} de un texto de i18n. */
export function rellenar(texto: string, valores: Record<string, string | number>) {
  return texto.replace(/\{(\w+)\}/g, (todo, clave: string) => (clave in valores ? String(valores[clave]) : todo))
}

/** Acuerdos numerados («1. … 2. …» o una línea por acuerdo) como lista; si es uno solo, como párrafo. */
export function seccionAcuerdos(titulo: string, texto: string) {
  const lista = separarPuntos(texto)
  return lista.length > 1 ? { titulo, lista } : { titulo, texto }
}
