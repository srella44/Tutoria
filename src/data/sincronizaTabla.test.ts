// Qué comparten TUTOR-ia y Ahèrs (decisión 0040).
import { describe, expect, it } from 'vitest'
import { sincronizaTabla } from './db'

describe('sincronizaTabla', () => {
  it('Ahèrs solo sincroniza sus encargos y los Ahèrs (lo del cole)', () => {
    expect(sincronizaTabla('ahers', true)).toBe(true)
    expect(sincronizaTabla('quehaceres', true)).toBe(true)
    expect(sincronizaTabla('facturacion', true)).toBe(true)
    expect(sincronizaTabla('alumnos', true)).toBe(false)
    expect(sincronizaTabla('registros', true)).toBe(false)
  })
  it('TUTOR-ia no sincroniza los encargos de Pretzhet ni de Día a día ni la facturación', () => {
    expect(sincronizaTabla('quehaceres', false)).toBe(false)
    expect(sincronizaTabla('facturacion', false)).toBe(false)
    expect(sincronizaTabla('ahers', false)).toBe(true)
    expect(sincronizaTabla('alumnos', false)).toBe(true)
  })
  it('lo solo local no se sincroniza nunca', () => {
    expect(sincronizaTabla('lotsInformes', false)).toBe(false)
    expect(sincronizaTabla('lotsInformes', true)).toBe(false)
  })
})
