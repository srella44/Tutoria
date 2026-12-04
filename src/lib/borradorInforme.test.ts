// Lo que se envía a la IA en los borradores de informe con evidencias de Scenaris (decisión 0032). Datos ficticios.
import { describe, expect, it } from 'vitest'
import { personesDe, reidentificar } from './anonimizar'
import { anonimizarEnviament, contextInforme, textBorrador } from './borradorInforme'

const persones = personesDe({
  alumnos: [{ nombre: 'Arnau', apellidos: 'Pròva Fictícia' }, { nombre: 'Laia', apellidos: 'Exemple Inventat' }],
  contactos: [{ nombre: 'Mireia Mare Fictícia' }], profesionales: [], tutor: 'Jan Ficticiós Exemplar',
})

describe('borrador con evidencias de Scenaris', () => {
  const text = textBorrador({
    titol: 'Dades entara avaloracion', nombre: 'Arnau Pròva Fictícia', trimestre: 'Prumèr trimestre', propersPassos: 'Pròplèus passi',
    observacions: [{ texto: 'Arnau ajude a Laia damb es fraccions.', fecha: '2026-10-02T09:00:00Z' }],
    scenaris: [
      { id: 'escenaris', text: 'Scenaris (Prumèr trimestre): Eth mercat (torn 1).' },
      { id: 'comentari', text: 'Comentari des mèstres de Scenaris: «Arnau e Laia trabalhen ben amassa; ne parlèrem damb Mireia Mare Fictícia (arnau.familha@exemple.invalid, 600 000 000).»' },
    ],
    data: (f) => f.slice(0, 10),
  })
  it('junta observaciones, evidencias y próximos pasos', () => {
    expect(text.split('\n')[0]).toBe('Dades entara avaloracion · Arnau Pròva Fictícia · Prumèr trimestre')
    expect(text).toContain('• Arnau ajude a Laia damb es fraccions. (2026-10-02)')
    expect(text).toContain('• Scenaris (Prumèr trimestre): Eth mercat (torn 1).')
    expect(text.endsWith('Pròplèus passi:\n')).toBe(true)
  })
  it('anonimiza el texto y el contexto con las mismas marcas, también en el comentario de Scenaris', () => {
    const context = contextInforme([{ fecha: '2026-06-20T10:00:00Z', texto: 'Arnau a acabat eth cors damb ganes.' }], [{ texto: 'Mos alegram des sòns progrèsses.' }])
    const a = anonimizarEnviament(text, context, persones, ['clauSecreta1'])
    const tot = a.text + a.context
    for (const x of ['Arnau', 'Laia', 'Pròva', 'Mireia', '@', '600 000 000']) expect(tot).not.toContain(x)
    expect(a.text).toContain('[ALUMNE 1] e [ALUMNE 2] trabalhen ben amassa; ne parlèrem damb [FAMILHA 1] ([CORRÈU], [TELEFÒN])')
    expect(a.context).toContain('[ALUMNE 1] a acabat eth cors')
    expect(a.context).toContain('Frases de referéncia deth mèstre:')
    expect(reidentificar('[ALUMNE 1] e [ALUMNE 2]', a.mapa)).toBe('Arnau e Laia')
  })
  it('limita las frases de referencia (cuota) y no añade contexto vacío', () => {
    const frases = Array.from({ length: 30 }, (_, i) => ({ texto: `Frasa ${i}` }))
    expect(contextInforme([], frases, 20).split('\n').length).toBe(21)
    expect(contextInforme([], [])).toBe('')
    expect(anonimizarEnviament('Arnau', '', persones, []).context).toBe('')
  })
})
