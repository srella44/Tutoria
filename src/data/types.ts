// Modelo de datos de Tutoria. Ver docs/funcionalidades.md, sección «Modelo de datos».
// Todo lo que ocurre con un alumno es un Registro con tipo.

import type { ModeInforme, PartId, TipusEnllac, ValorsAlumne } from '../lib/informe/tipus'
import type { SeccioInforme } from '../lib/informe/seccions'
export type Id = string
export type IsoDate = string // YYYY-MM-DD o ISO completo con hora

export interface CursoEscolar {
  id: Id
  anyo: string // «2026-27»
  grupos: string[]
  estado: 'activo' | 'archivado'
  /** Mèstre/a de las hojas oficiales (cifrado y sincronizado con el resto de datos). */
  tutor?: string
  /** Logo de la escuela (data URL PNG reducida), para las actas internas. Nunca en el repositorio. */
  logo?: string
}

export interface Alumno {
  id: Id
  nombre: string
  apellidos: string
  fechaNacimiento: IsoDate
  cursoId: Id
  grupo: string
  infoRelevante?: string
  localidad?: string
  /** Antiguo (importador): se pasa a `autorizaciones.foto`. */
  autorizacionImagen?: boolean
  /** Estado de cada autorización, por id de TipoAutorizacion. Sin valor = pendiente. */
  autorizaciones?: Record<string, EstadoAutorizacion>
  /** Número de lista del curso (importado). */
  numeroLista?: number
  /** Hace Religión (si no, Valores). Dato sensible: solo cifrado en el dispositivo y en la sincronización. */
  religion?: boolean
  /** Posición elegida por el tutor en las listas (menor primero). */
  orden?: number
  estado: 'activo' | 'archivado'
  /** Cuenta del ordenador de la escuela (decisión 0029). Cifrada como el resto de la ficha. */
  correuEscolar?: string
  contrasenhaEscolar?: string
}

export interface ContactoFamiliar {
  id: Id
  alumnoIds: Id[]
  nombre: string
  relacion: string // maire, pair, tutor legau…
  telefonos: string[]
  correos: string[]
  preferente: boolean
  lengua: 'oc' | 'es' | 'ca' | 'fr' | 'otra'
  restricciones?: string
}

export interface Profesional {
  id: Id
  nombre: string
  rol: string // EAP, logopeda, mentor digital…
  servicio?: string
  contacto?: string
}

export type TipoRegistro =
  | 'observacion'
  | 'incidencia'
  | 'comunicacion'
  | 'reunionFamilia'
  | 'reunionProfesionales'
  | 'reunionEap'
  | 'reunionLogopeda'
  | 'claustro'
  | 'ciclo'
  | 'mentoria'
  | 'otraAmassada'
  | 'otroClaustre'
  | 'teEscoti'
  | 'evaluacion'
  | 'informe'

export type Visibilidad = 'normal' | 'reservado' | 'protegido'

export interface Registro {
  id: Id
  tipo: TipoRegistro
  fecha: IsoDate // con hora
  alumnoIds: Id[]
  texto: string
  etiquetas: string[]
  visibilidad: Visibilidad
  estado?: 'abierto' | 'cerrado' | 'borrador' | 'sinFirmar' | 'firmado'
  asistentes?: Id[] // contactos y profesionales
  realizada?: boolean
  puntos?: { id: Id; texto: string; hecho: boolean; notas?: string }[]
  /** Texto de Preparar tal como se escribió; `puntos` se obtiene de él (decisión 0018). */
  puntosTexto?: string
  titulo?: string
  alumnosOtrosCursos?: { nombre: string; curso: string }[]
  programada?: boolean // reunión futura
  /** Fijado arriba en Agenda › Apunts. */
  fixat?: boolean
  /** Google Calendar (decisión 0027): sin valor, las citas se envían solas; `false`, el tutor la ha quitado. */
  google?: boolean
}

export type EstadoAcuerdo = 'pendiente' | 'seguimiento' | 'completado'

export interface Acuerdo {
  id: Id
  texto: string
  responsable: string
  fechaRevision: IsoDate
  estado: EstadoAcuerdo
  registroOrigenId: Id
  alumnoIds: Id[]
}

export interface FraseFrecuente {
  id: Id
  texto: string
  area: string
  tono: 'logro' | 'progreso' | 'dificultad' | 'propuesta'
  /** Posición en la lista (las frases se muestran en este orden). */
  orden?: number
}

export const tiposAmassada = ['reunionFamilia', 'teEscoti', 'reunionEap', 'reunionLogopeda', 'reunionProfesionales', 'otraAmassada'] as const
export const tiposClaustre = ['claustro', 'ciclo', 'mentoria', 'otroClaustre'] as const

export function esClaustre(tipo: TipoRegistro) {
  return tiposClaustre.some((item) => item === tipo)
}

export interface Aher {
  id: Id
  texto: string
  fecha?: IsoDate
  /** Hora opcional (HH:MM) dentro del día de la fecha. */
  hora?: string
  completado: boolean
  responsable?: string
  origen?: { citaId: Id; puntoId: Id }
  /** En la Agenda: sin valor es una tarea; «nota» es una anotación del día y «data» una fecha del curso (decisión 0020).
   * «postit»: recordatorio visual de Inici (decisión 0030); no aparece en la Agenda. */
  clase?: 'nota' | 'data' | 'postit'
  /** Solo post-its: color del papel y alumno vinculado (opcional). */
  color?: ColorPostit
  alumnoId?: Id
  /** Fijado arriba en Agenda › Apunts. */
  fixat?: boolean
}

export const COLORES_POSTIT = ['miel', 'coral', 'menta', 'azul', 'lila'] as const
export type ColorPostit = (typeof COLORES_POSTIT)[number]
export const esPostit = (a: Aher) => a.clase === 'postit'

/** Tareas de verdad: las anotaciones y fechas del curso de la Agenda no cuentan como Ahèrs. */
export const esTarea = (a: Aher) => !a.clase

export function citaRealizada(cita: Registro) {
  return cita.realizada ?? !cita.programada
}

export type EstadoAutorizacion = 'si' | 'aviatges' | 'no'

/** Autorización que se controla para todo el alumnado (la lista la decide el tutor). */
export interface TipoAutorizacion {
  id: Id
  nombre: string
  /** Nombre de un icono de la lista ICONOS_AUTORIZACION. */
  icono: string
  orden: number
  /** Tres opciones (Tostemp · A viatges · Non) en lugar de dos (Òc · Non). */
  tresEstados?: boolean
}

/** Para quién es una sesión del horario: los dos (yo con mi clase), solo yo, o solo la clase (con otro maestro). */
export type QuienHorario = 'conjunta' | 'mia' | 'clase'

/** Sesión semanal del horario conjunto (el del tutor y el de su clase en una sola cuadrícula). */
export interface SesionHorario {
  id: Id
  cursoId: Id
  /** 1 = lunes … 5 = viernes. */
  dia: number
  inicio: string // HH:MM
  fin: string // HH:MM
  materia: string
  quien: QuienHorario
  lugar?: string
  /** Quién da la sesión a la clase cuando no es el tutor. */
  docente?: string
  nota?: string
}

/** Borrador de una hoja oficial (id = id de la cita). */
export interface BorradorActa {
  id: Id
  valores: Record<string, string>
  motivos: number[]
  /** Firmas manuscritas (PNG en data URL), por casilla de la plantilla. */
  firmas: (string | null)[]
}

/** PDF original de una plantilla oficial del centro (se elige una vez y queda guardado). */
export interface PlantillaOficial {
  id: 'familia' | 'escoti'
  nombre: string
  /** PDF en base64. */
  pdf: string
}

/** Acta definitiva: PDF firmado y bloqueado. Cada cambio posterior crea una versión nueva. */
export interface ActaFirmada {
  id: Id
  registroId: Id
  version: number
  /** Fecha y hora de la firma (ISO). */
  fecha: string
  /** Huella SHA-256 del PDF (hex). */
  huella: string
  firmantes: string[]
  nombre: string
  /** PDF en base64. */
  pdf: string
}

/** Enlace con Scenaris (decisión 0032): una sola fila, id «scenaris». La clave va cifrada como el resto de datos. */
export interface EnllacScenaris {
  id: 'scenaris'
  clau: string
  /** Última lectura correcta (ISO) y último error («clau», «limit», «xarxa»…). */
  ultimaSync?: string
  ultimError?: string
}

/** Última lectura de Scenaris (una fila, id «dades»): la exportación tal cual llega, cifrada en el aparelh. */
export interface DadesScenaris {
  id: 'dades'
  exportacio: import('../lib/scenaris').ExportScenaris
}

/** Asignación recordada de un alumno de Scenaris (id) a uno de Tutoria (null = «non ei en Tutoria»). */
export interface AssignacioScenaris {
  id: string
  alumnoId: string | null
}

// ── Informe trimestrau (decisión 0034) ───────────────────────────────────────────────────────────────────────

/** Configuración del informe de un trimestre del curso (id «cursoId:trimestre»). */
export interface InformeTrimestral {
  id: string
  cursoId: Id
  trimestre: 1 | 2 | 3
  /** Escala (Pòc…Tostemp + textos) o cualitativo (solo textos por área). Configurable por trimestre. */
  mode: ModeInforme
  /** Especialista de cada área (nombre); sin valor = el tutor. */
  assignacions: Partial<Record<PartId, string>>
  /** Modo cualitativo: secciones (títulos, orden y responsable), editables. */
  seccions?: SeccioInforme[]
  /** Áreas que el alumnado se autoevalúa (por defecto, todas). */
  partsAlumnat: PartId[]
  /** Clave ECDH del tutor para abrir las aportaciones (cifrada como el resto de datos). */
  publica: JsonWebKey
  privada: JsonWebKey
  /** Nombre de la escuela para la portada del modo cualitativo (lo escribe el tutor). */
  escola?: string
  /** Plantilla PDF cargada para este trimestre. */
  plantillaId?: string
  /** Última respuesta recogida del servidor (momento de llegada). */
  recollida?: number
}

/** Lo rellenado de un alumno en un informe (id «informeId|alumnoId»). */
export interface InformeAlumne {
  id: string
  informeId: string
  alumnoId: Id
  valors: ValorsAlumne
  /** Portada: foto (si la autorización de imagen lo permite) o neutra. */
  portada?: 'foto' | 'neutra'
}

/** Foto de portada de un alumno, ya recortada (JPEG en data URL). Mismo id que su InformeAlumne. */
export interface FotoInforme {
  id: string
  jpeg: string
}

/** Enlace privado de aportación (decisión 0034). El token y la clave solo están aquí (cifrados) y en la URL. */
export interface EnllacInforme {
  id: string
  informeId: string
  tipus: TipusEnllac
  parts: PartId[]
  alumnoIds: Id[]
  /** Para quién es (especialista, alumno o familia). */
  nom: string
  token: string
  clau: string
  hash: string
  creat: number
  expira: number
  revocat?: boolean
  /** El servidor ya lo conoce. */
  registrat?: boolean
}

/** Trozo de la plantilla del informe (PDF en base64 partido para que cada fila quepa en la sincronización). */
export interface TrosPlantillaInforme {
  id: string
  plantillaId: string
  i: number
  n: number
  nom: string
  b64: string
}
