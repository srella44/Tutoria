// Cosas dentro de una tarea con cantidad: «100 imanes».
import { describe, expect, it } from 'vitest'
import { leePaso, totalPasos } from './types'

describe('leePaso', () => {
  it('separa la cantidad del texto', () => {
    expect(leePaso('100 imanes')).toMatchObject({ cantidad: 100, texto: 'imanes', hecho: false })
    expect(leePaso(' 40 x llaveros ')).toMatchObject({ cantidad: 40, texto: 'llaveros' })
  })
  it('sin número delante es solo texto', () => {
    const p = leePaso('Comprar tarta')
    expect(p).toMatchObject({ texto: 'Comprar tarta' })
    expect(p?.cantidad).toBeUndefined()
    expect(leePaso('5º B')?.cantidad).toBeUndefined()
  })
  it('vacío no crea nada', () => expect(leePaso('   ')).toBeUndefined())
})

describe('precio por unidad', () => {
  it('lee «x 2€» y «x 1,5 €»', () => {
    expect(leePaso('100 imanes x 2€')).toMatchObject({ cantidad: 100, texto: 'imanes', precio: 2 })
    expect(leePaso('20 llaveros x 1,5 €')).toMatchObject({ cantidad: 20, texto: 'llaveros', precio: 1.5 })
  })
  it('suma el total', () => {
    expect(totalPasos([leePaso('100 imanes x 2€')!, leePaso('20 llaveros x 1,5€')!, leePaso('Empaquetar')!])).toBe(230)
    expect(totalPasos([leePaso('Empaquetar')!])).toBeUndefined()
  })
})
