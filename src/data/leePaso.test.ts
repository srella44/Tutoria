// Cosas dentro de una tarea con cantidad: «100 imanes».
import { describe, expect, it } from 'vitest'
import { leePaso } from './types'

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
