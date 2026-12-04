import { describe, expect, it } from 'vitest'
import { MAPA } from './mapa'
import { campsDe, partsDeCaixa, totsElsCamps } from './model'
import { celda, zonaQualitativa } from './pdf'
import type { Grop } from './tipus'

const dins = (x: number, a: number, b: number) => x >= a && x <= b

describe('mapa de la plantilla', () => {
  it('tiene 12 páginas apaisadas y 137 indicadores en 18 bloques', () => {
    expect(MAPA.pagines).toBe(12)
    expect(MAPA.amplada).toBeCloseTo(842.25, 1)
    expect(MAPA.alcada).toBeCloseTo(595.5, 1)
    expect(MAPA.blocs).toHaveLength(18)
    expect(MAPA.blocs.reduce((n, b) => n + b.indicadors.length, 0)).toBe(137)
  })

  it('cada página tiene los bloques, grupos y materias esperados', () => {
    const resum = MAPA.blocs.map((b) => `${b.pagina}:${b.id}:${Object.keys(b.grops).join('+')}:${b.materies.join('+')}:${b.indicadors.length}`)
    expect(resum).toEqual([
      '2:unMadeish:alumnat+mestres+familhes::6', '2:dambEsAuti:alumnat+mestres+familhes::8',
      '3:ciutadan:alumnat+mestres+familhes::5', '3:ordePersonau:alumnat+mestres+familhes::7',
      '4:aprener:alumnat+mestres+familhes::12',
      '5:escotar:alumnat+mestres:aranes+catalan+castelhan:6', '5:parlar:alumnat+mestres:aranes+catalan+castelhan:5',
      '6:lieger:alumnat+mestres:aranes+catalan+castelhan:7', '7:escriuer:alumnat+mestres:aranes+catalan+castelhan:12',
      '8:leEscotar:alumnat+mestres:frances+angles:5', '8:leLieger:alumnat+mestres:frances+angles:7',
      '8:leParlar:alumnat+mestres:frances+angles:4', '8:leEscriuer:alumnat+mestres:frances+angles:5',
      '9:entorn:alumnat+mestres::13', '10:matematiques:alumnat+mestres::16',
      '11:interpretacion:alumnat+mestres:musica+plastica:4', '11:percebre:alumnat+mestres:musica+plastica:3',
      '12:fisica:alumnat+mestres::12',
    ])
  })

  it('cada grupo tiene 4 celdas por materia, ordenadas y de un ancho razonable', () => {
    for (const b of MAPA.blocs) {
      for (const xs of Object.values(b.grops)) {
        expect(xs.length - 1).toBe(4 * Math.max(1, b.materies.length))
        for (let i = 1; i < xs.length; i++) {
          expect(xs[i] - xs[i - 1]).toBeGreaterThan(14)
          expect(xs[i] - xs[i - 1]).toBeLessThan(44)
        }
        expect(xs[0]).toBeGreaterThan(0)
        expect(xs[xs.length - 1]).toBeLessThan(MAPA.amplada)
      }
    }
  })

  it('cada celda de cada indicador, grupo, materia y nivel está dentro de la página y no se solapa', () => {
    let n = 0
    for (const b of MAPA.blocs) {
      for (const grop of Object.keys(b.grops) as Grop[]) {
        let anterior = Infinity
        for (const ind of b.indicadors) {
          const fila = ind.files[grop]!
          expect(fila[1] - fila[0]).toBeGreaterThan(8)
          expect(fila[1]).toBeLessThanOrEqual(anterior + 0.01) // de arriba abajo, sin solaparse
          anterior = fila[0]
          for (const m of b.materies.length ? b.materies : [null]) {
            for (let nivell = 0; nivell < 4; nivell++) {
              const [x0, y0, x1, y1] = celda(b, grop, m, ind.id, nivell)
              expect(dins(x0, 0, MAPA.amplada) && dins(x1, 0, MAPA.amplada) && dins(y0, 0, MAPA.alcada) && dins(y1, 0, MAPA.alcada)).toBe(true)
              expect(x1).toBeGreaterThan(x0)
              n++
            }
          }
        }
      }
    }
    // 38 transversales × 3 grupos × 4 + 30 × 2 × 12 + 21 × 2 × 8 + 29 × 2 × 4 + 7 × 2 × 8 + 12 × 2 × 4
    expect(n).toBe(38 * 12 + 30 * 24 + 21 * 16 + 29 * 8 + 7 * 16 + 12 * 8)
  })

  it('celdas grises: la primera fila de MÈSTRES y FAMILHES en la página 2 y cinco filas de FAMILHES en la 4', () => {
    const grises = MAPA.blocs.flatMap((b) => b.indicadors.flatMap((i) => (Object.entries(i.files) as [Grop, number[]][]).filter(([, f]) => f[2] === 1).map(([g]) => `${i.id}:${g}`)))
    expect(grises).toEqual(['unMadeish.1:mestres', 'unMadeish.1:familhes', 'aprener.5:familhes', 'aprener.6:familhes', 'aprener.7:familhes', 'aprener.8:familhes', 'aprener.10:familhes'])
  })

  it('cajas Satisfaccion/Milhora: 44, dentro de la página, por grupo y materia', () => {
    expect(MAPA.caixes).toHaveLength(44)
    for (const c of MAPA.caixes) {
      const [x0, y0, x1, y1] = c.caixa
      expect(x1 - x0).toBeGreaterThan(300)
      expect(y1 - y0).toBeGreaterThan(12)
      expect(y1 - y0).toBeLessThan(25)
    }
    expect(MAPA.caixes.filter((c) => c.pagina === 8).map((c) => c.id)).toEqual([
      'p8.satisfaccion.alumnat.frances', 'p8.satisfaccion.alumnat.angles', 'p8.milhora.alumnat.frances', 'p8.milhora.alumnat.angles',
      'p8.satisfaccion.mestres.frances', 'p8.satisfaccion.mestres.angles', 'p8.milhora.mestres.frances', 'p8.milhora.mestres.angles',
    ])
    expect(MAPA.caixes.filter((c) => c.pagina === 4).map((c) => c.id)).toEqual(['p4.satisfaccion.alumnat', 'p4.satisfaccion.mestres', 'p4.milhora.alumnat', 'p4.milhora.mestres'])
    expect(partsDeCaixa(MAPA.caixes.find((c) => c.id === 'p6.milhora.mestres')!)).toEqual(['aranes', 'catalan', 'castelhan'])
    expect(partsDeCaixa(MAPA.caixes.find((c) => c.id === 'p11.milhora.mestres.musica')!)).toEqual(['musica'])
  })

  it('portada: marco de la foto a la derecha y nombre a la izquierda', () => {
    const [x0, y0, x1, y1] = MAPA.portada.foto
    expect(x0).toBeGreaterThan(MAPA.amplada / 2 - 50)
    expect(x1 - x0).toBeGreaterThan(300)
    expect(y1 - y0).toBeGreaterThan(450)
    expect(MAPA.portada.nom[0]).toBeLessThan(x0)
  })

  it('campos por modo: escala (niveles + cajas) y cualitativo (texto por bloque, grupo y materia + cajas)', () => {
    const escala = totsElsCamps('escala')
    const niv = escala.filter((c) => c.tipus === 'nivell')
    expect(niv).toHaveLength(38 * 3 - 7 + 30 * 6 + 21 * 4 + 29 * 2 + 7 * 4 + 12 * 2)
    expect(escala.filter((c) => c.tipus === 'text')).toHaveLength(44)
    const qual = totsElsCamps('qualitatiu')
    expect(qual.filter((c) => c.tipus === 'text' && c.bloc)).toHaveLength(5 * 3 + 4 * 6 + 4 * 4 + 2 + 2 + 2 * 4 + 2)
    expect(new Set(qual.map((c) => c.clau)).size).toBe(qual.length)
    expect(new Set(escala.map((c) => c.clau)).size).toBe(escala.length)
  })

  it('un especialista de Música solo ve la columna MÈSTRES de música y sus cajas', () => {
    const camps = campsDe('escala', ['mestres'], ['musica'])
    expect(camps.every((c) => c.grop === 'mestres' && c.materia === 'musica')).toBe(true)
    expect(camps.filter((c) => c.tipus === 'nivell')).toHaveLength(7)
    expect(camps.filter((c) => c.tipus === 'text').map((c) => c.clau)).toEqual(['c|p11.satisfaccion.mestres.musica', 'c|p11.milhora.mestres.musica'])
  })

  it('zona cualitativa: las 4 columnas de la materia en todo el bloque', () => {
    const b = MAPA.blocs.find((x) => x.id === 'escotar')!
    const [x0, y0, x1, y1] = zonaQualitativa(b, 'mestres', 'catalan')
    expect(x0).toBe(b.grops.mestres![4])
    expect(x1).toBe(b.grops.mestres![8])
    expect(y1 - y0).toBeGreaterThan(100)
  })
})
