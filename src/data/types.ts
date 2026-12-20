// Modelo de datos de Tutoria. Ver docs/funcionalidades.md, sección «Modelo de datos».
// Todo lo que ocurre con un alumno es un Registro con tipo.

import type { ModeInforme, PartId, ValorsAlumne } from '../lib/informe/tipus'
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
  /** Para la concordancia de género en los textos (Ajuda IA): alumna «f» o alumno «m». Sin valor = no se sabe. */
  genere?: 'f' | 'm'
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

/** Una cosa dentro de una tarea, con cantidad opcional: «100 imanes». */
export interface Paso {
  id: Id
  texto: string
  hecho: boolean
  cantidad?: number
  /** Solo Pretzhet: precio por unidad (€). */
  precio?: number
}

/** «100 imanes» → cantidad 100 y texto «imanes»; «100 imanes x 2€» añade el precio por unidad. Sin número delante, solo texto. */
export const leePaso = (escrito: string): Paso | undefined => {
  const m = escrito.trim().match(/^(\d+)\s*[x×]?\s+(.+)$/i)
  let texto = (m ? m[2] : escrito).trim()
  const pr = texto.match(/\s+(?:(?:x|×|a|@)\s*(\d+(?:[.,]\d+)?)\s*€?|(\d+(?:[.,]\d+)?)\s*€)\s*$/i)
  const precio = pr ? Number((pr[1] ?? pr[2]).replace(',', '.')) : undefined
  if (pr) texto = texto.slice(0, pr.index).trim()
  return texto ? { id: crypto.randomUUID(), texto, hecho: false, ...(m && { cantidad: Number(m[1]) }), ...(precio && { precio }) } : undefined
}

/** Total de las cosas con precio (cantidad × precio por unidad); sin ninguna con precio, undefined. */
export const totalPasos = (pasos?: Paso[]) => {
  const conPrecio = pasos?.filter((p) => p.precio !== undefined)
  return conPrecio?.length ? Math.round(conPrecio.reduce((s, p) => s + (p.cantidad ?? 1) * p.precio!, 0) * 100) / 100 : undefined
}

export interface Aher {
  id: Id
  texto: string
  fecha?: IsoDate
  /** Hora opcional (HH:MM) dentro del día de la fecha. */
  hora?: string
  completado: boolean
  /** Ahèrs (Cole): empezado pero sin completar. Solo cuenta mientras no esté completado. */
  iniciado?: boolean
  /** Ahèrs (Cole): varias cosas dentro de la tarea, marcables una a una. */
  pasos?: Paso[]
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
  /** Ahèrs (Cole): posición elegida arrastrando y su importancia (decisión 0048). */
  orden?: number
  importancia?: Importancia
  /** Tarjeta contraída en Ahèrs: oculta las cosas que hacer y las notas (decisión 0050). */
  plegado?: boolean
}

/** Importancia de una tarea de Ahèrs: 3 alta · 2 media · 1 baja; sin valor, ninguna (decisión 0048). */
export type Importancia = 1 | 2 | 3

export const COLORES_POSTIT = ['miel', 'coral', 'menta', 'azul', 'lila'] as const
export type ColorPostit = (typeof COLORES_POSTIT)[number]
export const esPostit = (a: Aher) => a.clase === 'postit'

/** Tareas de verdad: las anotaciones y fechas del curso de la Agenda no cuentan como Ahèrs. */
export const esTarea = (a: Aher) => !a.clase

export function citaRealizada(cita: Registro) {
  return cita.realizada ?? !cita.programada
}

export function citaProtegida(cita: Registro) {
  return cita.visibilidad === 'protegido' || cita.tipo === 'teEscoti'
}

/** El atajo de la lista y la apertura del asistente aplican los mismos límites. */
export function anotarDesdeLista(cita: Registro) {
  return !citaProtegida(cita) && !citaRealizada(cita) && cita.estado !== 'firmado'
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
  /** Título al generar esta versión. Las actas antiguas usan el de la cita. */
  tituloCita?: string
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

// ── Informe trimestrau (decisión 0035) ───────────────────────────────────────────────────────────────────────

/** Configuración del informe de un trimestre del curso (id «cursoId:trimestre»). */
export interface InformeTrimestral {
  id: string
  cursoId: Id
  trimestre: 1 | 2 | 3
  /** Cualitativo (textos por sección, los nuevos) o escala (rúbrica de antes: se conserva como historial). */
  mode: ModeInforme
  /** Modo cualitativo: secciones (títulos, orden y responsable). */
  seccions?: SeccioInforme[]
  /** Campos de la versión con enlaces de aportación (decisión 0035, retirada en la 0036): solo datos antiguos. */
  assignacions?: Partial<Record<PartId, string>>
  partsAlumnat?: PartId[]
  publica?: JsonWebKey
  privada?: JsonWebKey
  escola?: string
  plantillaId?: string
  recollida?: number
}

/** Lo rellenado de un alumno en un informe (id «informeId|alumnoId»). */
export interface InformeAlumne {
  id: string
  informeId: string
  alumnoId: Id
  valors: ValorsAlumne
  /** Claves de los textos marcados como hechos (listos para Canva). */
  fets?: string[]
  /** Antiguo (decisión 0035): portada del PDF. */
  portada?: 'foto' | 'neutra'
}

/** Sesión de evaluación de un trimestre (decisión 0036): el acta «ACTA SESSION D’AVALORACION». */
export interface ActaAvaloracio {
  /** `${cursoId}:${trimestre}` */
  id: string
  cursoId: Id
  trimestre: 1 | 2 | 3
  /** Clase («4au B») y tutor/a, editables. */
  classa: string
  tutor: string
  /** Fecha de la sesión (AAAA-MM-DD). */
  data: string
  /** «OBSERVACIONS»: párrafo del grupo. */
  grop: string
  /** Por alumno: observación (puede ir a la IA, sin salud) y acuerdos (nunca van a la IA). */
  alumnes: Record<Id, { obs: string; acords?: string }>
  /** En el acta y al copiar: solo el alumnado con algo escrito (por defecto) o todo. */
  tots?: boolean
}

/** Notas finales del T3 (decisión 0038): las de un alumno en un curso escolar. Id `${cursoId}:${alumnoId}`. */
export interface NotesFinals {
  id: string
  cursoId: Id
  alumnoId: Id
  notes: import('../lib/notes/arees').NotesAlumne
}

/** Áreas de las notas finales de un curso (editables). Id = cursoId. */
export interface AreesNotes {
  id: string
  cursoId: Id
  arees: import('../lib/notes/arees').AreaNota[]
}
// ── Mis pendientes (decisión 0039) ──────────────────────────────────────
// Encargos de Pretzhet (con precio y cobro) y cosas del día a día, con su proceso por etapas.
// Lo de Cole no se guarda aquí: son los Ahèrs de la Agenda, que se ven también en esta pantalla.

/** 0 pedido · 1 diseñado · 2 iniciado · 3 completado · 4 entregado. */
export const ETAPAS = ['pedido', 'disenyado', 'iniciado', 'completado', 'entregado'] as const
export type Etapa = 0 | 1 | 2 | 3 | 4
export const ULTIMA_ETAPA: Etapa = 4

export type SeccionQuehacer = 'pretzhet' | 'dia' | 'emma'

/** Solo Pretzhet pasa por las cinco etapas. Día a día y Emma funcionan como Cole: pendiente (0), iniciado (2) o completado. */
export const etapasDe = (s: SeccionQuehacer): Etapa[] => (s === 'pretzhet' ? [0, 1, 2, 3, 4] : [0, 2, ULTIMA_ETAPA])

/** Estado sencillo de Cole y Día a día: 0 pendiente · 1 iniciado · 2 completado. */
export type EstadoSimple = 0 | 1 | 2

export interface Quehacer {
  id: Id
  seccion: SeccionQuehacer
  titulo: string
  notas?: string
  /** Un emoji para reconocerlo de un vistazo. */
  emoji?: string
  etapa: Etapa
  /** Momento (ISO) en que llegó a cada etapa. */
  historial?: Partial<Record<Etapa, string>>
  /** Pasos sueltos (lista de comprobación). */
  pasos?: Paso[]
  /**
   * Fecha de entrega, local: «AAAA-MM-DD» o, con hora, «AAAA-MM-DDTHH:MM». Ese día llega un aviso al iPhone
   * (a las 9:00 sin hora). Se llama `aviso` porque así se guardó al principio. El servidor solo conoce el momento.
   */
  aviso?: string
  fijado?: boolean
  /** Posición elegida arrastrando (menor, más arriba) y su importancia (decisión 0048). */
  orden?: number
  importancia?: Importancia
  /** Tarjeta contraída: oculta las cosas que hacer y las notas (decisión 0050). */
  plegado?: boolean
  // Solo Pretzhet
  cliente?: string
  /** Precio de venta (€). Si hay cosas con precio, es su total salvo que se haya escrito otro (precioFijo). */
  precio?: number
  precioFijo?: boolean
  /** Coste de material (€). */
  coste?: number
  /** Fecha (ISO) en que se cobró; sin valor = por cobrar. */
  cobrado?: string
  creado: string
}

/** Sigue a la vista mientras no esté entregado, o entregado pero sin cobrar. */
/** Momento del aviso de una fecha de entrega: a su hora o, sin hora, a las 9:00 de ese día. */
export const momentoEntrega = (fecha: string, hora?: string) => new Date(`${fecha.slice(0, 10)}T${hora || fecha.slice(11, 16) || '09:00'}`)
export const quehacerAbierto = (q: Quehacer) => q.etapa < ULTIMA_ETAPA || (q.seccion === 'pretzhet' && (q.precio ?? 0) > 0 && !q.cobrado)

// ── Ahèrs › Pretzhet: presupuestos y facturas (decisión 0043) ───────────────
export type TipoDocumento = 'presupuesto' | 'factura'
export interface LineaDocumento {
  id: Id
  concepto: string
  cantidad: number
  /** Precio por unidad (€), con o sin IVA según `preciosConIva` del documento. */
  precio: number
}
export interface ClienteDocumento {
  /** Cliente registrado del que salen estos datos (los del documento son una copia: no cambian si se edita el cliente). */
  id?: Id
  nombre: string
  nif?: string
  direccion?: string
  email?: string
}
export interface DocumentoVenta {
  id: Id
  tipo: TipoDocumento
  /** «P2026-001», «F2026-001»: correlativo por tipo y año. */
  numero: string
  /** Solo las facturas sin emitir. Los documentos anteriores siguen siendo definitivos. */
  borrador?: true
  /** Fecha de emisión, «AAAA-MM-DD». */
  fecha: string
  cliente: ClienteDocumento
  lineas: LineaDocumento[]
  /** % de IVA (21, 10, 4, 0…). */
  iva: number
  /** % de retención de IRPF; sin valor = no hay. */
  irpf?: number
  /** Los precios de las líneas ya llevan el IVA dentro (lo que paga el cliente). */
  preciosConIva: boolean
  notas?: string
  /** Solo presupuestos: válido hasta («AAAA-MM-DD»). */
  validoHasta?: string
  /** Proyecto o asunto («Trofeos 30 años…»); de un encargo, su título. */
  asunto?: string
  /** Lengua del PDF (puede no ser la de la app). */
  lengua?: 'oc' | 'es'
  /** Plazo de pago en días («Pago en 30 días»). */
  diasPago?: number
  /** Marca del emisor que sale en el PDF. */
  marcaId?: Id
  /** Firma del PDF (decisión 0049): «emisor» (la general), el id de una marca (su sello) o «ninguna».
   * Sin valor, automática: el sello de la marca del documento o, si no tiene, la general. */
  firmaId?: string
  /** Encargo de Pretzhet del que sale. */
  quehacerId?: Id
  /** Factura hecha a partir de este presupuesto. */
  presupuestoId?: Id
  creado: string
}
/** Datos de quien factura (una sola fila, id «emisor»). */
export interface DatosEmisor {
  id: 'emisor'
  tipo: 'emisor'
  /** Nombre y apellidos o razón social (el titular). */
  nombre: string
  /** Marcas con su logo y su color (Ink, Làser, Digitau…); cada documento elige la suya. */
  marcas?: MarcaEmisor[]
  nif: string
  direccion: string
  email?: string
  telefono?: string
  iban?: string
  /** Plazo de pago por defecto, en días. */
  diasPago?: number
  /** Lengua por defecto de los documentos. */
  lengua?: 'oc' | 'es'
  /** Despedida al final («Gracias por tu confianza…»). */
  despedida?: string
  /** Firma (data URL PNG), debajo de la despedida. */
  firma?: string
  /** Valores por defecto de los documentos nuevos. */
  iva: number
  irpf?: number
  preciosConIva: boolean
  /** Texto al pie (forma de pago, exención de IVA…). */
  pie?: string
}
export interface MarcaEmisor {
  id: Id
  nombre: string
  /** data URL PNG, sin márgenes blancos. */
  logo?: string
  /** #rrggbb; al subir el logo se saca de él. */
  color: string
  /** Sello o firma propia de la marca (data URL PNG, decisión 0049). */
  firma?: string
}
/** Imagen del diseño de un presupuesto (propuesta de proyecto); una fila por imagen para que cada una sea pequeña. */
export interface ImagenDocumento {
  id: Id
  tipo: 'imagen'
  documentoId: Id
  /** data URL JPEG, como mucho 1200 px. */
  datos: string
  orden: number
  /** Tamaño en el PDF: un tercio, la mitad o todo el ancho. Sin él, se reparte solo según cuántas imágenes haya. */
  tamano?: TamanoImagen
}
export type TamanoImagen = 'pequena' | 'mediana' | 'grande'
/** Cliente registrado: sus datos se rellenan solos en los presupuestos y facturas. */
export interface ClienteRegistrado {
  id: Id
  tipo: 'cliente'
  nombre: string
  nif?: string
  direccion?: string
  email?: string
  telefono?: string
  notas?: string
}
export type FilaFacturacion = DocumentoVenta | DatosEmisor | ImagenDocumento | ClienteRegistrado
export const esCliente = (f: FilaFacturacion): f is ClienteRegistrado => f.tipo === 'cliente'
export const esEmisor = (f: FilaFacturacion): f is DatosEmisor => f.tipo === 'emisor'
export const esDocumentoVenta = (f: FilaFacturacion): f is DocumentoVenta => f.tipo === 'presupuesto' || f.tipo === 'factura'
