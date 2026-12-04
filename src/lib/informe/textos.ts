// Nombres en aranés de áreas, grupos y cajas del informe (decisión 0035). Los usan la app del tutor y la página de
// aportaciones (/aportar), que solo está en aranés. Pendientes de validar en docs/pendientes.md.
import type { Camp } from './model'
import type { Propietari } from './seccions'
import type { Grop, Materia, PartId } from './tipus'

export const NOM_PART: Record<PartId, string> = {
  transversal: 'Transversau',
  aranes: 'Aranés',
  catalan: 'Catalan',
  castelhan: 'Castelhan',
  frances: 'Francés',
  angles: 'Anglés',
  entorn: 'Coneishença der entorn',
  matematiques: 'Matematiques',
  musica: 'Musica',
  plastica: 'Plastica',
  fisica: 'Educacion fisica',
}

export const NOM_GROP: Record<Grop, string> = { alumnat: 'Alumnat', mestres: 'Mèstres', familhes: 'Familhes' }

export const nomPropietari = (p: Propietari) => (p === 'tutor' ? 'Tutor/a' : p === 'alumnat' ? 'Alumnat' : p === 'familhes' ? 'Familhes' : NOM_PART[p])

export const nomMateria = (m: Materia | null) => (m ? NOM_PART[m] : '')

/** Título de un campo de texto: sección cualitativa o caja «Satisfaccion/Milhora (Alumnat)». */
export function titolCamp(c: Camp): string {
  if (c.tipus === 'nivell') return c.indicador.text
  if (c.seccio) return c.seccio.titol
  const caixa = c.caixa!
  const tipus = caixa.tipus === 'satisfaccion' ? 'Satisfaccion' : 'Milhora'
  return `${tipus} (${NOM_GROP[caixa.grop]})${caixa.materia ? ` · ${NOM_PART[caixa.materia]}` : ''}`
}

/** Pista bajo un texto: el alumnado escribe en primera persona; el maestro, en tercera, para la familia. */
export function pistaCamp(c: Camp): string {
  if (c.tipus !== 'text') return ''
  if (c.seccio?.format === 'columna') return 'Frases cortes, ua per linha, en prumèra persona («Me shautes…»).'
  if (c.seccio?.format === 'destacat') return 'Ua sola frasa corta de motivacion.'
  if (c.grop === 'alumnat') return 'En prumèra persona: «Sò content de…», «Vau milhorar…».'
  if (c.grop === 'familhes') return 'Çò que volgatz díder ath tutor o ara tutora.'
  return 'En tèrça persona, entara familha: «Ei atentiu…», «A de milhorar…».'
}

/** Nombre de archivo del PDF sin caracteres problemáticos. */
export const nomFitxer = (nom: string, trimestre: number) =>
  `Informe ${trimestre}T - ${nom}`.normalize('NFC').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim() + '.pdf'
