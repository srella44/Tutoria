// Importancia de las tareas de Ahèrs (decisión 0048).
import type { Importancia } from '../data/types'
import { useI18n } from './i18n'

/** Nombre de una importancia: Nauta, Mejana, Baisha o Sense. */
export function useNombreImportancia() {
  const { t } = useI18n()
  return (i?: Importancia) => (i === 3 ? t.mpImpAlta : i === 2 ? t.mpImpMedia : i === 1 ? t.mpImpBaja : t.mpImpNinguna)
}
