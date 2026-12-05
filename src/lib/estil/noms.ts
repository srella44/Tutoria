// Nombres en la interfaz de los tipos y orígenes de los ejemplos de estilo (decisión 0036).
import type { Dict } from '../i18n'
import type { FontEstil, OrigenEstil } from './tipus'

export const nomFont = (t: Dict, f: FontEstil) => ({ qualitatiu: t.fontQualitatiu, rubrica: t.fontRubrica, acta: t.fontActa, observacions: t.fontObservacions })[f]
export const nomOrigen = (t: Dict, o: OrigenEstil) => ({ importat: t.origenImportat, acceptat: t.origenAcceptat, escrit: t.origenEscrit })[o]
