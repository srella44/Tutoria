import { describe, expect, it } from 'vitest'
import { avanzarFirma, encajarFirma, etapaFirma, PASO_INICIAL, rellenar, seccionAcuerdos, type PasoFirma } from './ceremoniaFirma'

const PNG = 'data:image/png;base64,AAAA'

describe('ceremonia de firma', () => {
  it('lectura → firmante 1 → firmante 2 → confirmar', () => {
    let paso: PasoFirma = PASO_INICIAL
    paso = avanzarFirma(paso, { tipo: 'leido' }, [], 2)
    expect(paso).toEqual({ tipo: 'firma', indice: 0 })
    // Sin firma no se avanza.
    expect(avanzarFirma(paso, { tipo: 'siguiente' }, [null, null], 2)).toBe(paso)
    paso = avanzarFirma(paso, { tipo: 'siguiente' }, [PNG, null], 2)
    expect(paso).toEqual({ tipo: 'firma', indice: 1 })
    paso = avanzarFirma(paso, { tipo: 'siguiente' }, [PNG, PNG], 2)
    expect(paso).toEqual({ tipo: 'confirmar' })
    expect(etapaFirma(paso)).toBe(3)
  })

  it('«anterior» vuelve a la firma previa y, desde la primera, al acta', () => {
    expect(avanzarFirma({ tipo: 'firma', indice: 1 }, { tipo: 'anterior' }, [], 2)).toEqual({ tipo: 'firma', indice: 0 })
    expect(avanzarFirma({ tipo: 'firma', indice: 0 }, { tipo: 'anterior' }, [], 2)).toEqual({ tipo: 'lectura' })
  })

  it('corregir una firma vuelve directamente a confirmar', () => {
    let paso = avanzarFirma({ tipo: 'confirmar' }, { tipo: 'corregir', indice: 0 }, [PNG, PNG], 2)
    expect(paso).toEqual({ tipo: 'firma', indice: 0, corrigiendo: true })
    paso = avanzarFirma(paso, { tipo: 'siguiente' }, [PNG, PNG], 2)
    expect(paso).toEqual({ tipo: 'confirmar' })
    expect(avanzarFirma({ tipo: 'firma', indice: 1, corrigiendo: true }, { tipo: 'anterior' }, [], 2)).toEqual({ tipo: 'confirmar' })
    expect(avanzarFirma({ tipo: 'confirmar' }, { tipo: 'corregir', indice: 5 }, [], 2)).toEqual({ tipo: 'confirmar' })
  })

  it('el PIN se pide desde cualquier paso y «Anullar» vuelve a donde se estaba', () => {
    const firma: PasoFirma = { tipo: 'firma', indice: 1 }
    const pin = avanzarFirma(firma, { tipo: 'acabar' }, [], 2)
    expect(pin).toEqual({ tipo: 'pin', volver: firma })
    expect(etapaFirma(pin)).toBe(2)
    expect(avanzarFirma(pin, { tipo: 'acabar' }, [], 2)).toBe(pin)
    expect(avanzarFirma(pin, { tipo: 'anular' }, [], 2)).toEqual(firma)
  })

  it('encaja el trazo centrado en 640 × 200 sin agrandarlo sin medida', () => {
    const ancho = encajarFirma({ x: 100, y: 50, ancho: 1200, alto: 300 })
    expect(ancho.escala).toBeCloseTo(608 / 1200)
    expect(ancho.x).toBeCloseTo(16)
    expect(ancho.y).toBeCloseTo((200 - 300 * ancho.escala) / 2)
    const punto = encajarFirma({ x: 0, y: 0, ancho: 10, alto: 10 }, undefined, 2)
    expect(punto.escala).toBe(2)
    expect(punto.x).toBe(310)
  })

  it('textos con marcas y acuerdos como lista', () => {
    expect(rellenar('Firma {n} de {m}', { n: 1, m: 2 })).toBe('Firma 1 de 2')
    expect(seccionAcuerdos('Acòrds', '1. Legir. 2. Repassar.')).toEqual({ titulo: 'Acòrds', lista: ['Legir.', 'Repassar.'] })
    expect(seccionAcuerdos('Acòrds', 'Un solet')).toEqual({ titulo: 'Acòrds', texto: 'Un solet' })
  })
})
