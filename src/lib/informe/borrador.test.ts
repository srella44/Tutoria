import { describe, expect, it } from 'vitest'
import { peticioSeccio } from './borrador'

describe('petición a la IA por sección', () => {
  it('título, persona, formato, apoyo y ejemplos de estilo opcionales', () => {
    const p = peticioSeccio({ titol: 'MUSICA', persona: 'mestre', notes: ' cante ben, li còste eth ritme ', suport: ['Èster imaginatiu/a.'], exemplesEstil: ['Exemple fictici.', ' '] })
    expect(p.text).toBe('cante ben, li còste eth ritme')
    expect(p.context).toContain('Seccion der informe: MUSICA.')
    expect(p.context).toContain('tèrça persona')
    expect(p.context).toContain('• Èster imaginatiu/a.')
    expect(p.context).toContain('1. Exemple fictici.')
    expect(p.context).not.toContain('2.')
    expect(peticioSeccio({ titol: 'COMA SÒ', persona: 'alumne', notes: 'x', format: 'columna' }).context).toContain('majuscules')
    expect(peticioSeccio({ titol: 'X', persona: 'mestre', notes: 'x' }).context).not.toContain('Exemples')
  })
})
