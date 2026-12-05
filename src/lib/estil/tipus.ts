// «Estil» (decisión 0036): biblioteca de ejemplos de redacción del propio tutor, anonimizados en el dispositivo, que se
// usan como ejemplos de estilo (few-shot) al redactar el informe. Sin entrenamiento ni servicios de pago. Lógica pura.

/** De qué tipo de documento sale un ejemplo. */
export type FontEstil = 'qualitatiu' | 'rubrica' | 'acta' | 'observacions'
export const FONTS_ESTIL: FontEstil[] = ['qualitatiu', 'rubrica', 'acta', 'observacions']

/** Quién habla: el alumno en primera persona o el maestro en tercera. */
export type VotzEstil = 'alumne' | 'mestre'

/** Importado de informes antiguos, aceptado tras editar un brolhon de la IA o escrito por el tutor en la app. */
export type OrigenEstil = 'importat' | 'acceptat' | 'escrit'

/** Perfil aproximado del texto (solo para variar los ejemplos): va bien, le cuesta, con apoyo, neutro. */
export type PerfilEstil = 'be' | 'dificultat' | 'suport' | 'neutre'

/** Un ejemplo guardado (cifrado y sincronizado, colección `exemplesEstil`). Nunca lleva nombres ni datos de salud. */
export interface ExempleEstil {
  id: string
  /** Clave de estilo de la sección (`coma-so`, `musica`, `satisfaccion`…; `general` si no se reconoce). */
  seccio: string
  text: string
  font: FontEstil
  votz: VotzEstil
  origen: OrigenEstil
  perfil: PerfilEstil
  /** Curso escolar «2024-25», si se sabe. */
  curs?: string
  trimestre?: 1 | 2 | 3
  /** Momento en que se guardó. */
  t: number
  /** Id aleatorio del documento de origen (nunca su nombre): sirve para no repetir el mismo informe. */
  doc?: string
}

/** Ajustes del estilo (una fila `config` en la colección `configEstil`). */
export interface ConfigEstil {
  id: 'config'
  /** Guardar como ejemplo lo que el tutor acepta o escribe en el informe (por defecto, sí). */
  aprendre: boolean
  /** Guía de estilo (resumen de la IA, editable). */
  guia?: string
  guiaT?: number
}

export const CONFIG_ESTIL: ConfigEstil = { id: 'config', aprendre: true }

/** Texto de una sección de un alumno de otros años (original, sin anonimizar: solo lo ve el tutor). */
export interface TextPassat { seccio: string; votz: VotzEstil; text: string }

/**
 * «Alumne passat» (decisión 0036): un informe o una fila de acta de otro año, con el NOMBRE y el texto original, para
 * buscar «como la Tecla del año pasado» y adaptar su comentario. Cifrado y sincronizado como el resto del cuaderno.
 * A la IA solo llega anonimizado y sin frases de salud.
 */
export interface AlumnePassat {
  id: string
  nom: string
  /** Curso escolar «2024-25», clase o nivel («4au B») y trimestre, si se saben. */
  curs?: string
  classa?: string
  trimestre?: 1 | 2 | 3
  font: FontEstil
  seccions: TextPassat[]
  /** Alumno de Tutoria con el mismo nombre (su propio historial: no sale en «Semblant a…»). */
  alumnoId?: string
  t: number
}
