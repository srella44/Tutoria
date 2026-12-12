import { describe, expect, it } from 'vitest'
import { colorClaro, colorDominante, recorte } from './logos'

/** Imagen de prueba: fondo blanco y rectángulos de colores. */
function imagen(ancho: number, alto: number, rects: { x: number; y: number; w: number; h: number; rgb: [number, number, number] }[]) {
  const px = new Uint8ClampedArray(ancho * alto * 4).fill(255)
  for (const r of rects) {
    for (let y = r.y; y < r.y + r.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) px.set([...r.rgb, 255], (y * ancho + x) * 4)
    }
  }
  return px
}

describe('logos', () => {
  it('recorta los márgenes blancos', () => {
    const px = imagen(100, 80, [{ x: 20, y: 10, w: 30, h: 5, rgb: [20, 30, 50] }, { x: 40, y: 50, w: 10, h: 10, rgb: [242, 177, 17] }])
    expect(recorte(px, 100, 80)).toEqual({ x: 20, y: 10, ancho: 30, alto: 50 })
    expect(recorte(imagen(10, 10, []), 10, 10)).toBeUndefined()
  })
  it('saca el color vivo más presente, sin contar el negro del texto', () => {
    const px = imagen(100, 100, [
      { x: 0, y: 0, w: 100, h: 40, rgb: [20, 30, 50] }, // texto azul marino oscuro
      { x: 0, y: 40, w: 50, h: 20, rgb: [242, 177, 17] }, // amarillo
      { x: 50, y: 40, w: 10, h: 10, rgb: [34, 181, 232] }, // un poco de cian
    ])
    expect(colorDominante(px)).toBe('#f2b111')
    expect(colorDominante(imagen(20, 20, [{ x: 0, y: 0, w: 20, h: 20, rgb: [128, 128, 128] }]))).toBeUndefined()
  })
  it('sabe si un color es claro (texto oscuro encima)', () => {
    expect(colorClaro('#f2b111')).toBe(true)
    expect(colorClaro('#22b5e8')).toBe(true)
    expect(colorClaro('#357ca5')).toBe(false)
    expect(colorClaro('#f2604a')).toBe(false)
  })
})
