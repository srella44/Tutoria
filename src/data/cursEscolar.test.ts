// Curso escolar en los ids (decisión 0037): informes, textos y actas de un curso no pisan los del siguiente.
import { describe, expect, it } from 'vitest'
import fontDb from './db.ts?raw'
import fontAval from '../pages/Avaloracion.tsx?raw'
import { corsiAmbHistoric, modeDe, nouInforme } from './useInforme'
import type { CursoEscolar } from './types'

const curs = (id: string, anyo: string, estado: CursoEscolar['estado'] = 'archivado'): CursoEscolar => ({ id, anyo, grupos: [], estado })

describe('curso escolar', () => {
  it('por defecto T1 y T3 escala, T2 cualitativo', () => {
    expect([1, 2, 3].map((n) => modeDe(n as 1 | 2 | 3))).toEqual(['escala', 'qualitatiu', 'escala'])
    expect(nouInforme('c26', 1).mode).toBe('escala')
  })
  it('el informe y el acta llevan el curso en el id', () => {
    expect(nouInforme('c26', 1).id).toBe('c26:1')
    expect(nouInforme('c27', 1).id).not.toBe(nouInforme('c26', 1).id)
    expect(fontAval).toContain('const id = `${d.curso.id}:${trimestre}`')
  })
  it('historial: el curso activo primero y los anteriores con datos, del más reciente al más antiguo', () => {
    const actiu = curs('c27', '2027-28', 'activo')
    const cursos = [curs('c25', '2025-26'), curs('c26', '2026-27'), actiu, curs('c24', '2024-25')]
    expect(corsiAmbHistoric(cursos, actiu, ['c25', 'c26', 'c26']).map((c) => c.id)).toEqual(['c27', 'c26', 'c25'])
    expect(corsiAmbHistoric(cursos, actiu, []).map((c) => c.id)).toEqual(['c27'])
  })
  it('la base local sube de versión para el nuevo id de las rúbricas', () => {
    expect(fontDb).toMatch(/this\.version\(10\)\.stores\(\{ rubriquesScenaris: 'id' \}\)\.upgrade/)
  })
})
