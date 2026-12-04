// Servicio de la cola de borradores de la clase (decisión 0032). Vive fuera de React y del store: si el store se vuelve
// a montar (llegan cambios de otro aparelh) o se cambia de pantalla, la cola sigue y no se duplica. Cada borrador se
// guarda cifrado en IndexedDB (colección local `lotsInformes`) en cuanto llega.
import { useEffect, useState } from 'react'
import { reidentificar } from '../lib/anonimizar'
import { processar, type FiProces, type LotInformes } from '../lib/colaInformes'
import { demanarIA } from '../lib/ia'
import { guardarFilas, leerColeccion } from './db'

export interface EstatCua { lot: LotInformes | null; carregat: boolean; treballant: boolean; darrerFi?: FiProces }

let estat: EstatCua = { lot: null, carregat: false, treballant: false }
const oients = new Set<(e: EstatCua) => void>()
const posar = (e: Partial<EstatCua>) => { estat = { ...estat, ...e }; oients.forEach((f) => f(estat)) }
let carrega: Promise<void> | null = null
let aturar = false

export function carregarCua() {
  carrega ??= leerColeccion<LotInformes>('lotsInformes')
    .then((lots) => posar({ lot: lots.sort((a, b) => b.creat.localeCompare(a.creat))[0] ?? null, carregat: true }))
    .catch(() => posar({ carregat: true }))
  return carrega
}

/** Guarda el lote (cifrado) y lo publica. Las escrituras van en fila: siempre gana el último estado. */
let cadena: Promise<unknown> = Promise.resolve()
export function guardarLot(lot: LotInformes) {
  posar({ lot })
  cadena = cadena.catch(() => {}).then(() => (estat.lot?.id === lot.id ? guardarFilas('lotsInformes', [estat.lot]) : undefined))
  return cadena as Promise<void>
}

/** Descarta el lote (los borradores aceptados ya son registros del alumno). */
export async function descartarLot() {
  const id = estat.lot?.id
  aturar = estat.treballant
  posar({ lot: null, darrerFi: undefined })
  if (id) { cadena = cadena.catch(() => {}).then(() => guardarFilas('lotsInformes', [], [id])); await cadena }
}

/** Prepara los pendientes del lote actual (uno a uno). `forcar`: sin esperar la pausa del límite diario. */
export async function executarCua(forcar = false, demanar = (envio: string, context: string, mapa: Record<string, string>) =>
  demanarIA('informe', envio, context).then((t) => reidentificar(t, mapa))) {
  if (estat.treballant || !estat.lot) return
  aturar = false
  posar({ treballant: true })
  try {
    const fi = await processar({
      llegir: () => estat.lot,
      actualitzar: async (f) => { if (estat.lot) await guardarLot(f(estat.lot)) },
      demanar: (e) => demanar(e.envio, e.context, e.mapa),
      forcar,
      aturar: () => aturar,
    })
    posar({ darrerFi: fi })
  } finally {
    posar({ treballant: false })
  }
}

/** Cambia el lote actual (decisiones del tutor) y lo guarda. */
export async function canviarLot(f: (lot: LotInformes) => LotInformes) {
  if (estat.lot) await guardarLot(f(estat.lot))
}

export function aturarCua() { aturar = true }

export function useCuaInformes(): EstatCua {
  const [e, setE] = useState(estat)
  useEffect(() => {
    oients.add(setE)
    void carregarCua()
    setE(estat)
    return () => { oients.delete(setE) }
  }, [])
  return e
}

/** Solo pruebas. */
export function _reiniciarServei() { estat = { lot: null, carregat: false, treballant: false }; carrega = null; aturar = false }
