# Funcionalidades

Nombre de la app: **TUTOR-ia** (logo en `docs/marca/`, decisión 0006).

Estado actual: **Fase 1 · Núcleo local** completada. Los datos se guardan en el dispositivo (IndexedDB con Dexie) y sobreviven a recargas. La app publicada empieza vacía; el alumnado ficticio solo se carga en desarrollo y en la vista previa. Los borradores oficiales tienen su propio almacén cifrado.

## Identidad visual

Siempre tema claro: barra lateral y cabeceras blancas, un color de acento y coral para las acciones principales. Logo TUTOR-ia con la «O» como reloj coral (`docs/marca/`); el reloj solo es el icono del navegador y de la PWA. El logo de la barra lateral y el reloj con «Inici» en la cabecera móvil llevan a Inicio. Las cabeceras permiten que las acciones pasen a otra fila y el pie ocupa menos espacio.

## Secciones

Al abrir **Inici** (decisión 0053) se ven el horario actual y el siguiente tramo, dos accesos para crear una observación o un pósit y la agenda de hoy. Si no hay pósits, el espacio queda libre para las tareas de la escuela.
En el móvil la barra **Alumnat · Amassades · + · Claustre · Agenda** tiene espacio reservado al pie. El logo abre Inici. En el iPad y en el ordenador se conserva la barra lateral.
El engranaje de arriba a la derecha abre la **consola de ajustes** (`/ajustes`), con apartados: Generau (lengua, cursos, frases, profesionales), Seguretat (cifrado, bloqueo automático, cambiar PIN, bloquear), Sincronizacion y Donades (copias de seguridad y borrar los datos del aparato).

| Sección | Ruta | Qué hace hoy |
| --- | --- | --- |
| Inici / Inicio | `/` | «Aué» reúne las citas, notas y fechas del día y, si está conectado, los eventos de Google Calendar. Las citas protegidas muestran una etiqueta privada. «Escòla» muestra el total de tareas abiertas y las mismas tarjetas que Ahèrs, primero con fecha y después sin ella. |
| Agenda | `/agenda` | Une Aué y Seguiment (decisión 0020). Vista de semana o de mes con marcas por color (fechas del curso, amassades, Ahèrs, nòtes, observaciones, Google). Lista del día con Ahèrs marcables al momento. Botón + junto al día que abre el Registre nau con ese día; lo apuntado se edita o borra tocándolo. Vista **Apunts**: línea del tiempo de lo apuntado (como un diario), por días y con separador de mes; se ve el mes actual y «Cargar …» trae el anterior. Filtro por tipo (Nòtes por defecto), buscador (busca en todo), ★ fijados arriba y los Ahèrs sin fecha al final. «↺ Tornar a aué» cuando se mira otro día. Flechas de mes, selector de mes al tocar el título y semana anterior/siguiente. Al pie, **Hèr seguiment**: primero incidencias con seguimiento y actas por firmar, después los Ahèrs (pendientes y completados) y las tareas de otros. Los Te escoti se consultan en Amassades, en su propia pestaña. `/uei` y `/seguimiento` llevan aquí |
| Alumnat / Alumnado | `/alumnado` | «Lista» muestra un botón «Anotar» junto a cada alumno activo. El nombre abre la ficha. «Fiches» conserva la cuadrícula. La vista se recuerda por dispositivo. Se puede buscar por número, nombre o apellidos sin tildes, crear alumnos y filtrar los archivados. «Mès» reúne marcado de clase, ordenación manual o por nombre, apellidos o número, importaciones, profesionales e informes. |
| Importar alumnat | `/importar` | Desde Alumnat → Mès o desde la lista vacía. Lee Excel (.xlsx) o CSV en el navegador, sin enviar el fichero a ningún sitio. Encuentra la fila de cabeceras y reconoce columnas en aranés, castellano o catalán: número, «Nòm e cognòms» (o nombre y apellidos separados), nacimiento, localidad, grupo, autorización de imagen y correo y teléfono de tutor/tutriz 1 y 2. Vista previa con flechas para separar nombre y apellidos, casillas para excluir filas, aviso de duplicados y de contactos que conviene revisar (texto que no es un correo, correo sin @). Crea los alumnos y, si se quiere, un contacto por tutor (el 1 como preferente) |
| Professionaus / Profesionales | `/profesionales` | Lista de profesionales (nombre, rol, servicio, contacto) con alta, edición y borrado |
| Autorizacions / Autorizaciones | `/autorizaciones` (Ajustes › Generau y desde la ficha) | Lista de autorizaciones para todo el alumnado (nombre e icono), con alta, edición, orden y borrado, y recuento del grupo (sí, a viatges, no, pendiente). Iniciales: Gessuda, Solet y Fòto (òc · non) y Minjador (tostemp · a viatges · non). Cada autorización puede ser de dos o de tres opciones |
| Importar autorizacions | `/autorizaciones/importar` (icono de subir en Autorizacions) | Cualquier Excel o CSV: encuentra la hoja y la columna de nombres comparando con el alumnado (también «Apellidos, Nombre»), detecta las columnas de autorización por su contenido (✓, X, Òc/Sí, Non/No, Tostemp/Siempre, A viatges/A veces) e ignora las demás; empareja cada columna con una autorización existente (Foto/Imatge → Fòto) o propone crearla. Vista previa con recuentos, alumnos no reconocidos y destino editable. Las celdas vacías o «—» no cambian nada |
| Cors escolars / Cursos | `/cursos` (desde Ajustes) | Lista de cursos con su número de alumnos; **Cors nau** crea el curso (pasa a ser el activo y archiva el anterior) y puede pasar el alumnado activo con un grupo nuevo, conservando fichas e historial; editar año y grupos; activar otro curso |
| Frases frequentes | `/frases` (desde Ajustes) | Añadir, editar, borrar y ordenar las frases de la captura rápida (texto, área y tono) |
| Ficha | `/alumnado/:id` | Desde 1024 px de ancho (iPad en horizontal, ordenador), lista del alumnado a la izquierda y ficha a la derecha. Cabecera con grupo, nacimiento e información relevante y botón **Editar** (también archivar, reactivar o **borrar**: se borra con lo que es solo suyo —contactos, registros y acuerdos— y de lo compartido solo se quita); aviso si está archivado; botones llamar, escribir y registrar; **Autorizacions** (tarjetas con icono: verde òc/tostemp, ámbar a viatges, rojo non, gris pendiente; un toque cambia el estado); Contactos con alta, edición y borrado (relación, teléfonos, correos, lengua, preferente único, restricciones); pestañas Cronología (filtrable, con acuerdos), Contactos y Evaluación |
| Amassades / Reuniones | `/reuniones` | Familias, Te escoti, EAP, logopeda y otros profesionales vinculados al alumnado. Próximas y pasadas; permite programar y exportar citas a .ics |
| Claustre / Claustro | `/claustre` | Claustros, sesiones de ciclo y mentoría, sin asociación a alumnado |
| Modo reunión | `/reunion/:id` | Asistente a pantalla completa: Preparar, Anotar (conserva notas durante la sesión de uso), Acta (vista previa) y exportación a PDF para sesiones internas. Hojas oficiales (familia y T’escoti): en el PDF de T’escoti, las respuestas, propuestas y acuerdos van en cursiva; «Mèstre/a» se rellena con el del curso activo (se edita en Cursos y se guarda solo al escribirlo en una hoja); modo firma y acta definitiva bloqueada, con versión y huella (ver «Fase 3»). Las firmas se conservan al editar y al crear una versión nueva; cada versión firmada se puede borrar. Con puntos preparados, «Aspèctes a tractar» de la hoja de familia se escribe por punto. |

En Amassades y Claustre se puede crear una cita con un título propio. Los campos de alta se organizan en bloques plegables y conservan lo introducido al contraerlos. En Te Escoti se pueden añadir participantes de otros cursos por nombre y grupo, incluso sin seleccionar a nadie de la clase del tutor.

Amassades y Claustre agrupan las citas en próximas, pendientes de fechas pasadas y realizadas. El estado se puede cambiar desde la lista o la ficha. Tocar la cita abre Preparar. «Anotar» abre directamente las notas en las pendientes sin firmar que no estén protegidas. Si un acta interna aún no tiene puntos, las notas generales aparecen abiertas. La papelera pide confirmar la cita, con su fecha y hora, y avisa del borrado del borrador y las actas. En Preparar, los puntos se escriben o pegan en un único cuadro de texto (p. ej. el orden del día de un correo); en Anotar cada punto numerado (1. … 2. …, aunque vayan seguidos) o cada línea tiene su propia ventana. En el PDF de la hoja de familia, cada punto sale numerado en negrita y su desarrollo debajo, sangrado y en cursiva; si no caben en el recuadro, se llena hasta «Acòrds» sin pisarlo y continúan en una página nueva al final (con alumno y fecha). Al pulsar Intro en una línea numerada, la siguiente empieza con el número que toca; Intro en una línea con solo el número la quita. Los puntos de citas protegidas se reservan para cuando esté disponible el desbloqueo.

En Claustre, Cicle y Mentor, los puntos añadidos en Preparar generan un campo plegable de notas por punto en Anotar. El borrador de acta combina título, fecha, puntos y notas generales. El paso PDF genera el acta en PDF dentro de la app y la guarda con versiones (descarga y papelera, como las hojas oficiales, sin firmas ni bloqueo), con diseño «popurrí» (libreta pautada, puntos y Ahèrs en post-its de color, título de etiquetadora con fecha, tipo y mèstre/a en tiras de colores, estilo «Libreta de classa»: puntos en negrita y lo redactado sangrado en cursiva sobre la pauta, Ahèrs con casilla y sello «OK!» cuando la cita está hecha; lleva el logo de la escuela si se ha subido en Cursos; decisión 0019).

Claustre permite añadir y recuperar originales DOCX y PDF durante la sesión. La edición privada de la demo puede incluir originales adjuntos sin que formen parte del repositorio o de la edición general.

Las entrevistas con familias y Te Escoti admiten las hojas oficiales originales. Los datos, las marcas y las firmas manuscritas se superponen en sus casillas, conservando el diseño y el número de páginas. Los campos, selecciones y firmas del borrador se guardan automáticamente en IndexedDB con cifrado AES-GCM y se recuperan al reabrir la ficha o recargar en el mismo navegador. Se pueden borrar desde la hoja. Si el navegador bloquea el almacenamiento, el borrador se conserva en memoria mientras la aplicación esté abierta. La edición privada incluye las plantillas; en la edición general se puede seleccionar el PDF original.

## Banco privado de informes

La edición local incluye un banco para importar varios PDF, DOCX, ODT o TXT y etiquetarlos por curso y trimestre. Una lista local de alumnado permite asignar cada archivo cuando su nombre contiene un único nombre y apellidos de la lista. Las coincidencias ambiguas y los archivos sin coincidencia quedan pendientes. También se pueden reasignar manualmente. Los archivos, sus nombres, las etiquetas, la lista de alumnado y las asignaciones se cifran con AES-GCM. La clave se deriva de la frase de acceso con PBKDF2 y vive en memoria mientras el banco está abierto. La edición local bloquea las conexiones de red y la carga de scripts externos mediante CSP.

## Historial y preparación

La ficha del alumno enlaza a su historial de informes en el banco de la edición local. La pestaña Evaluación prepara un borrador editable y descargable a partir de las observaciones seleccionadas. Preparar una amassada muestra las reuniones registradas de ese alumno y da acceso a las actas de años anteriores importadas en el banco. La importación diferencia informes de evaluación y actas de reunión.

Desde las notas de un punto de Claustre o Cicle se puede crear un Ahèr con responsable y fecha. Los propios aparecen en Seguiment y Aué. Los delegados aparecen en el grupo de otros responsables de Seguiment.

## Seguridad (Fase 2)

- Al abrir la app por primera vez se crea un **PIN** de 4 a 8 cifras y se muestra la **clave de recuperación** para apuntarla en papel. Lo que ya hubiera guardado se cifra en ese momento.
- Los datos se guardan cifrados (AES-GCM) en el dispositivo; solo el id de cada fila queda a la vista.
- Cada vez que se abre, la app pide el PIN. Tras 5 fallos, solo se entra con la clave de recuperación (y se crea un PIN nuevo). Sin PIN ni clave, solo queda borrar los datos del dispositivo.
- Recargar la página no pide el PIN mientras la app se haya usado dentro del tiempo de bloqueo. Se bloquea sola tras ese tiempo sin uso (Ajustes › **Blocatge automatic**: 5 min, 15 min, 1 h —por defecto— u 8 h) y desde Ajustes › **Blocar ara**. **Cambiar eth PIN** pide el actual.
- **Un solo PIN para todos los aparatos:** un aparato nuevo entra con el código del correo de Cloudflare y el PIN («Ja utilizi TUTOR-ia en un aute dispositiu»). Si se olvida el PIN, la clave de recuperación (decisión 0012).
- **Copia de seguridad** (Ajustes › Donades): descargar un archivo cifrado y restaurarlo, con prueba previa (decisión 0013).
- Detalles técnicos: `docs/decisiones/0009`.
- **Sincronización** (app publicada en Cloudflare; no en la vista previa): Ajustes › Activar era sincronizacion (pide el PIN; si el servidor ya tiene cuenta, el aparato se une a ella).

## Edición

- Registros de la cronología (observación, incidencia, comunicación…): lápiz para editar texto, tipo, fecha y hora y alumnos, o borrarlo. Las incidencias tienen botón **Barrar / Tornar a daurir** y se marcan como cerradas. Las citas se editan desde su ficha y los registros protegidos esperan al desbloqueo (fase 2).
- Acuerdos (ficha del alumno y Seguiment › otros responsables): texto, responsable, fecha de revisión y estado, o borrarlo.
- Ahèrs (Seguiment): fecha y **hora opcionales** al crearlos y al editarlos (lápiz), o borrarlos. La hora ordena los Ahèrs del día y aparece en Seguiment, en la sección Cole de Inicio y en el calendario. Un Ahèr que viene de un acuerdo del tutor se mantiene sincronizado con él.

- **Amassades:** dos pestañas, *Amassades* y *Te escoti*, cada una con sus próximas, pendientes pasadas y hechas; «+» crea del tipo de la pestaña.

## Captura rápida

**Registre nau** (`+` central en iPhone, lateral en iPad/ordenador; decisión 0021): todo lo que se apunta entra por aquí.
Primero el tipo, en dos grupos: **Alumnat** (Observacion, Incidéncia, Comunicacion) y **Agenda** (Nòta, Ahèr, Data deth cors); arriba se puede cambiar de tipo sin volver atrás.
- Alumnado: lista de clase ordenada por número, buscador por nombre o número de lista, elegidos como etiquetas, fecha y hora («ara» por defecto, editables), texto y frases frecuentes.
- Agenda: texto, día y hora opcional (con botón para quitarla); un Ahèr puede quedar sin fecha.
- Desde la ficha, «Enregistrar» abre Observacion con el alumno marcado. Con «+», al elegir un tipo de Alumnat también se selecciona al alumno de esa ficha. La lista se pliega al elegir, admite más alumnos y deja el texto arriba. La fecha desplegable ofrece hoy y ayer. La Agenda aporta el día que se está mirando.
- La captura rápida con texto conserva un borrador local cifrado por curso, también al cerrar o recargar. Se recupera con sus propios alumnos activos, se elimina al registrar y se puede descartar con confirmación. No se sincroniza ni se incluye en copias (decisión 0051).
- En las reuniones familiares, «Anotar» empieza por los aspectos y acuerdos. Si falta la plantilla, se pide al revisar el acta o pasar a firmas o PDF.
El registro aparece al instante en la cronología y en la Agenda. Una incidencia solo va a Pendents si se marca «Cau hèr seguiment» (desmarcado por defecto); con fecha de seguimiento crea además un Ahèr ese día. Desde la incidencia se puede activar el seguimiento después, cerrarlo o reabrirlo.

## Google Calendar

En la versión web configurada, Aué permite conectar una cuenta de Google y consultar su calendario principal y los calendarios compartidos con ella (por ejemplo, el del centro), con el nombre del calendario en cada evento. Las citas de Google se muestran con su origen, sin convertirse en registros de tutoría. En una cita de Tutoria se puede enviar, actualizar o quitar su evento de Google (solo en el calendario principal; los compartidos son de solo lectura). Solo se envían un título, la hora, una duración de 30 minutos y un identificador de vínculo. Las amassades del alumnado usan un título genérico. Las tareas y las notas permanecen en Tutoria.

Para activar la función, habilita Google Calendar API en un proyecto de Google Cloud y crea un cliente OAuth de tipo aplicación web. Autoriza el origen exacto de la app y compílala con `VITE_GOOGLE_CALENDAR_CLIENT_ID` apuntando al ID público del cliente. El centro puede requerir su aprobación para cuentas de Google Workspace. No se requiere un secreto de cliente. La autorización se conserva en memoria durante la sesión.

## Otros

- **Actualización obligatoria** (decisión 0031, sustituye al aviso discreto del 2026-11-28): cada publicación tiene un id único (`__BUILD_ID__`, `/version.json`). La app lo mira al abrir, al volver a ella y cada 5 minutos; el service worker nuevo y la API (409 VERSION en `/api/sync`) también avisan. Con otra versión, pantalla completa «Ia ua version naua dera aplicacion» y un solo botón, «Actualizar ara» (sin cerrar). Se aplaza mientras el Mòde firma está abierto, en una amassada (`/reunion/:id`), con un formulario (`Hoja`) o la captura rápida con algo escrito, con el foco en un campo de texto o si se ha escrito hace menos de 90 s; sale sola en cuanto se llega a un punto seguro. Antes de recargar espera a que acaben las escrituras cifradas en IndexedDB (la cola de sincronización queda en el aparelh) y activa el service worker nuevo. Sin bucles si la CDN aún sirve la versión vieja (reintento con espera creciente).
- **Aviso «Installa TUTOR-ia»** (decisión 0031): al abrir en el navegador de un iPhone, iPad (también el que se presenta como Mac táctil) o Android, sin estar instalada, una tarjeta explica cómo añadirla a la pantalla de inicio: en iPhone/iPad, botón Compartir de Safari (dibujado) → «Añadir a pantalla de inicio» → «Añadir»; en Android, botón «Installar» si el navegador lo ofrece y si no, menú ⋮ → «Instalar aplicación». «Ara non» (hasta la próxima apertura) y «Non tornar a mostrar» (recordado en el navegador). Sale también sobre la pantalla del PIN, nunca en el ordenador, dentro de la app instalada, con el Mòde firma ni con la pantalla de actualización.

- Exportación de citas a calendarios compatibles con `.ics` desde las listas o desde una cita. Incluye hora y un título genérico para las amassades del alumnado, sin nombres ni notas.
- Cambio de idioma aranés ⇄ castellano desde Ajustes. Se recuerda en el navegador. Los textos en aranés de Ahèrs, el modo firma, Scenaris, el informe y las notas finales están revisados (decisión 0047).
- Vista previa de una sola página: `npm run build:artifact` genera `dist-preview/index.html`.
- Registros protegidos: el texto se oculta (••••••) a la espera del desbloqueo extra de la Fase 2.
- PWA instalable con service worker (actualización obligatoria, ver arriba).
- Siempre tema claro, aunque el sistema esté en modo oscuro.
- Ajustes › Donades: indica si los datos se guardan en el dispositivo y permite borrar los datos de este dispositivo. En la app publicada no hay nada del ejemplo: si quedara alumnado de ejemplo (ids fijos «a1», «r1»…), se borra solo al abrir, también del servidor y de los demás dispositivos. Cargar o quitar el ejemplo solo existe en desarrollo y en la vista previa.

## Orari (horario conjunto)

- Pantalla `/horario` (Inici y barra lateral): en una sola cuadrícula, las sesiones del tutor y las de su clase.
  Formato tabla, como el horario en papel, con el horario del tutor como principal: en cada casilla, en grande lo que hace el tutor (con su clase, etiquetado «Damb 4au B», o en color cuando está en otro sitio) y debajo, en pequeño, lo que hace la clase cuando está con otro maestro. La franja de patio común se pinta como una banda.
- Añadir, editar y borrar sesiones; al crear se pueden marcar varios días a la vez. Tocar un hueco crea una sesión a esa hora.
- iPhone: día a día (hoy por defecto); iPad/ordenador: semana completa. Línea de la hora actual.
- En Inici, «Orari» enseña la clase actual y la siguiente. Distingue la actividad del tutor de la de la clase. Al cambiar de minuto o volver a la app, el horario se actualiza.
- Importar el horario desde Word (.docx), Excel o CSV en cuadrícula (`src/lib/importarHorario.ts`, tablas de Word con `src/lib/leerWord.ts`): fila de días, horas en la primera columna; en cada franja, primera fila = clase y segunda = tutor (vacía = conjunta); una franja con un solo texto (Recreacion) vale para toda la semana. Sustituye el horario del curso activo.
- Cifrado y sincronizado; cada curso escolar tiene su horario (decisión 0014).

## Religión

- Campo `religion` en cada alumno (casilla «Hè religion» al editarlo y etiqueta en la ficha).
- En Alumnat, «Mès» abre «Mercar tota era classa». Allí se elige qué marcar (cada autorización o Religion) y se toca a cada alumno en una lista; las autorizaciones pasan por sus estados como en la ficha, con recuento y «Pendents → Òc» para el resto (`MarcadoRapido` en `src/components/Autorizaciones.tsx`).
- Botón «PDF» en ese modo: se marcan las columnas que se quieren (cada autorización y, si se elige, Religion; por defecto no sale) y se descarga una tabla en color con todo el alumnado, siempre en una sola hoja vertical (filas y letra se ajustan al número de alumnos), generada en el dispositivo con pdf-lib (`src/lib/pdfAutorizaciones.ts`).
- Filtro «Religion · N» en Alumnat para ver solo a quienes la hacen.
- Es un dato sensible: solo existe cifrado (dispositivo y sincronización), nunca en el repositorio.

## Formularios

- Formularios, captura rápida y cita nueva se abren a pantalla completa, con cabecera y pie fijos (decisión 0015).

## Autoría

- Pie «Desvolopat per | logo de Prètzhèt Digitau» con la versión (fecha de publicación, `__VERSION__`) al final de Inici y de Configuracion (`src/components/Creditos.tsx`, logo en `public/pretzhet-digitau.webp`, animación del láser).

## Fase 3 · Actas oficiales (en curso)

- La plantilla oficial (PDF del centro, comprobada por su huella) se elige una sola vez: se guarda cifrada y se sincroniza (colección `plantillas`).
- Los borradores de las hojas pasan a la base principal cifrada y se sincronizan (colección `borradores`); los del almacén antiguo se trasladan solos.
- Modo firma paso a paso (`src/components/ModoFirma.tsx`, decisión 0027): pantalla completa con indicador «Lectura · Firmes · Confirmar».
  1. **Lectura**: el acta como hoja limpia a tamaño de lectura (alumno, classa, fecha, mèstre/a, asistentes, motivo, aspectos o puntos con notas, acuerdos; en T’escoti, las respuestas por bloque) con «Veir eth PDF original» (vista previa del PDF rellenado). Se avanza con «È liejut era acta».
  2. **Firmes**: una pantalla entera por firmante (papel y nombre arriba, superficie grande sobre una línea base fina, «Firma N de M»), «Tornar a començar» y «Seguent» (solo con trazo). Lápiz, dedo o ratón; sin desplazamiento mientras se firma. La firma se guarda igual que antes (PNG en el array `firmas` del borrador), recortada al trazo para que llene la casilla del PDF.
  3. **Confirmar**: final del acta con las firmas sobre sus líneas, lista de firmantes con la firma en miniatura, «Firmada eth … a les …», «Corregir ua firma» (vuelve a ese firmante y de ahí a Confirmar) y «Confirmar e tornar ath tutor/a».
  - **PIN**: pantalla petróleo «Firmes hètes. Gràcies.» con los firmantes y teclado numérico grande («Anullar» vuelve al paso en que se estaba; «Esborrar»). Con 4 cifras o más se prueba el PIN solo; «Desblocar» lo comprueba y avisa si es incorrecto. «Acabar» lleva siempre aquí. El botón «atrás» no sale y la app de debajo queda inerte. Sin huellas ni códigos a la vista de la familia.
- Acta definitiva: PDF firmado con sello «TUTOR-ia · Version N · signat eth …» al pie, huella SHA-256 y versión (colección `actas`); la cita queda en estado `firmado` y sus campos bloqueados. «Version naua» la reabre sin borrar las versiones firmadas.
- En la cronología, la etiqueta «Acta signada · vN» descarga el último PDF firmado.
- Límite: un PDF de más de ~1 MB se guarda en el aparato pero no se sincroniza (límite de D1).

Las amassades sin hoja oficial (EAP, logopeda, profesionales y otras) usan el mismo flujo que Claustre: puntos en Preparar, notas por punto y Ahèrs en Anotar, y acta «popurrí» en PDF (sin firmas). En el acta aparecen el tipo de reunión, el alumnado y los asistentes.

Cualquier cita puede llevar un título propio (al crearla o en Preparar). Es obligatorio solo en «Ua auta session» y «Ua auta amassada»; en las listas, la cabecera y el acta aparece el título con el tipo debajo.

En Claustre y Amassades, las citas hechas se agrupan en carpetas automáticas por tipo (Claustre, Cicle, Mentoria…; Familha, EAP…), plegables y con contador; dentro, cada cita con su título propio (p. ej. «Seteme»).

Al generar el acta definitiva de una hoja oficial, los acuerdos (uno por línea o numerados) se convierten en Ahèrs con fecha de revisión (un mes por defecto); se pueden desmarcar antes. La ficha del alumno tiene la pestaña «Documents» con las actas en PDF de sus citas y cada versión para descargar. Icono `apple-touch-icon` de 180×180 para la pantalla de inicio del iPhone.
- Google Calendar: con la conexión activa, las amassades y Claustre futuros se envían solos al calendario principal (título genérico) y se actualizan o se quitan al cambiarlos o eliminarlos. La casilla «Enviar a Google Calendar» de cada cita permite excluirla (decisión 0027).
- **Ayuda IA** (decisión 0028): botón «Ajuda IA» en las notas de amassades y Claustre, en la hoja oficial de familias y en el borrador de evaluación. Corrige el aranés, redacta para el acta, resume o redacta el informe trimestral. Antes de enviar, los nombres se cambian por marcas y el tutor revisa el texto; la respuesta se revisa antes de aplicarla. Nunca en Te escoti, registros protegidos ni actas firmadas.
- **Proveedor de la IA** (decisión 0033): primero Google Gemini en su plan gratuito (`gemini-4-hydrogen` y, de reserva, `gemini-3.5-flash`) si está el secreto `GEMINI_API_KEY`; si no tiene cuota, falla o tarda, Workers AI de Cloudflare como antes. Bajo la propuesta, una nota discreta dice quién ha respondido («Gemini», «Cloudflare (Gemini sense quòta aué)»…). La cola de la clase solo espera a mañana («era rèsta deman») cuando todos están agotados. Nunca de pago: el proyecto de Google no tiene facturación.
- «Registre nau» (+): además de Alumnat y Agenda, botones para crear una amassada (Familha, T’escoti, EAP) o una sesión de Claustre (Claustre, Cicle, Mentoria); abren el alta con el tipo elegido y, desde la Agenda, con el día que se mira.
- En una cita, Preparar permite cambiar la fecha y la hora (mientras no esté firmada), para pasar actas de sesiones ya hechas; en el último paso, «Acabar» cierra la cita.
- **Importar as fiches** (Alumnat, decisión 0029): actas de evaluación, traspaso de información y correos/contraseñas del ordenador desde Word; revisión alumno por alumno antes de importar. La cuenta del ordenador sale en la cabecera de la ficha (contraseña oculta, copiar con un toque).

## Inici y navegación (decisión 0030)

- Barra inferior permanente en el móvil: Alumnat · Amassades · + · Claustre · Agenda. El logo de la cabecera lleva a Inici.
- Los pósits aparecen debajo de «Aué». Se añaden con «Pòst-it nau» o el «+». Pueden tener color, alumno (solo iniciales) y fecha. Tocarlos permite editarlos y la marca de hecho los quita del inicio. «Veir toti» muestra los que exceden de seis.

## Enlace con Scenaris e informes de la clase (decisión 0032)

- **Ajustes › Enllaç damb Scenaris**: empegar la clave creada en Scenaris, «Ensajar e enregistrar», «Sincronizar ara» y «Desconnectar». Solo lectura, directo desde el navegador; clave, datos y asignaciones cifrados y sincronizados.
- **Assignar er alumnat**: el alumnado de Scenaris se empareja solo por nombre y grupo; el resto se elige con sugerencias y se recuerda («Non ei en Tutoria» incluido).
- **Ficha › Scenaris**: por trimestre, escenarios por turno, rúbrica por bloque (punts fòrts 3–4, a trabalhar 1–2) e informe de Scenaris.
- **Avaloracion › Ajuda IA**: las evidencias de Scenaris del trimestre, seleccionables como las observaciones, anonimizadas igual.
- **Preparar es informes de tota era classa** (menú de Alumnat): revisión de todo lo que se enviará (anonimizado y editable), una confirmación, cola cifrada que para en el límite gratuito («N de M preparats · era rèsta deman») y sigue mañana o con «Contunhar», y revisión uno a uno (Anterior, Següent, Acceptar, editar, Tornar a generar, Ometre). Nada se aplica sin aceptar.

## Informe, sesión de evaluación y estilo del tutor (decisión 0036; sustituye los enlaces de la 0035)

- **Informe** (barra lateral y menú de Alumnat): pestañas T1–T3 y lista del alumnado con «n/m redactades · k hètes». Enlaces a **Session d'avaloracion** y **Estil**.
- **Informe de un alumno**: una caja por sección (COMA SÒ, ADAPTACION/TORNADA, ámbitos, UN DESIR…) con **Brolhon IA** (ejemplos del estilo del tutor + evidencias del alumno, sin salud), **Semblant a…**, **Copiar** y **Hèt**; «Ompliar dès de Scenaris» y faltas → frase de asistencia. **Copiar tot** junta las secciones en orden para pegar en Canva. Género **Alumna/Alumne** (se guarda en el alumno) para la concordancia. Los informes de escala antiguos muestran solo sus cajas Satisfaccion/Milhora.
- **Semblant a…** (por sección o para todo el informe): buscar a un alumno de otros años por nombre o ver **Suggeriments** (los 3–5 más parecidos, con las palabras en común); su texto al lado del actual, con las frases de salud resaltadas; **Copiar** o **Adaptar damb IA** (anonimizado: [ALUMNE_A] → [ALUMNE]; los nombres vuelven en el aparato). **Adaptar tot er informe**: sección a sección, el tutor elige qué aplica.
- **Session d'avaloracion**: curso, clase, tutor/a, fecha; OBSERVACIONS del grupo y observación por alumno con Brolhon IA y Semblant a…; **Acòrds** (nunca van a la IA); «Sonque damb tèxte / Toti»; **Copiar** y **Baishar .docx** (tabla Alumne | Observacion). Cifrada y sincronizada.
- **Estil**: recuentos, filtros por sección, tipo y curso, eliminar uno o todo, «Aprendre des mèns tèxtes» (lo marcado como Hèt se guarda anonimizado como ejemplo), **Guida d'estil** editable con «Analizar eth mèn estil», y la lista del alumnado de otros años (con nombre, solo en el cuaderno cifrado).
- **Importar informes**: PDF de Canva, Word o .zip de Drive con carpetas, leídos en el aparato. Revisión antes de guardar: ficheros, ejemplos por sección y tipo, nombres cambiados, nombres probables, frases de salud y datos quitados, repetidos, PDF de imagen; muestra con marcas resaltadas y «Ometre» por ejemplo o fichero.
- Los borradores de evaluación y «Preparar es informes de tota era classa» también llevan unos pocos ejemplos de estilo y la guía.
- **Historial por curso escolar** (decisión 0037): Informe y Session d'avaloracion muestran el curso activo; con datos de cursos anteriores aparece el selector «Istoric» (solo lectura, se puede copiar). La pestaña Scenaris de la ficha muestra las rúbricas de cursos anteriores plegadas, y «Semblant a…» ofrece los textos del mismo alumno de otros cursos. Por defecto T1 y T3 escala, T2 cualitativo.
- **Cursos › Passar ath cors vienent**: crea el curso nuevo, pasa el alumnado con su historial y propone el grupo siguiente (4au B → 5au B).

## Notas finales del T3 (decisión 0038)

- **Informe › T3 › Nòtes finaus**: tabla alumnado × áreas de Esfer@ con NA · AS · AN · AE; columna del alumno fija y desplazamiento horizontal en iPhone; «n de m alumnes complèts», n/m por columna y por fila.
- Tocar una casilla: elegir la nota, ver la **prepausa** orientativa con su «per qué» (T1 de escala, Scenaris del curso, tono del T2) y aceptarla, o **Prepausa IA** del alumno (anonimizada, sin salud; la razón no se guarda). **Acceptar totes es prepauses** con confirmación, solo en casillas vacías.
- **Arees**: renombrar en aranés y catalán, añadir, quitar, marcar opcional, volver a las de defecto (por curso).
- **Copiar** (para pegar en una hoja), **Baishar CSV** e **Imprimir**. Los textos del T3 anteriores siguen accesibles.
- **Session d'avaloracion › T3**: «Ena session d'avaloracion» lista los NA y las notas muy alejadas de las evidencias; «Ahíger ara acta» las añade a OBSERVACIONS.

## Rúbricas de Scenaris importadas de Word (decisión 0034)

- **Importar rubriques de Scenaris (Word)** (menú de Alumnat y pestaña Scenaris de la ficha): varios .docx o el .zip de Google Drive con una carpeta por alumno; se leen en el dispositivo. Revisión antes de guardar: alumno (automático solo si es único), trimestre (1 por defecto), escenarios por turno normalizados y número de marcas; avisos de escenario sin marcas («sense rubrica»), marcas sin escenario (omitidas salvo que se escriba el nombre), dos «x» en un indicador y trimestre ya importado (Remplaçar / Ometre).
- Se guardan cifradas y sincronizadas en su propia colección; el enlace con Scenaris nunca las cambia ni las borra. Si el enlace tiene ese trimestre con escenarios, se muestra el enlace.
- **Ficha › Scenaris**: el trimestre importado se ve como el del enlace, con la etiqueta «Importat»; resumen y evidencias del informe iguales. «Ahíger scenaris a man», editar los escenarios de cada turno (sin rúbrica) y eliminar un trimestre importado.

## Ahèrs: encargos y avisos (decisiones 0039 y 0040)

- App aparte **Ahèrs** en `ahers.pretzhet.app` (página `/ahers/`), con su propio icono en la pantalla de inicio.
- Los cuadros de texto de presupuestos, facturas, «Tus datos» y clientes (dirección, notas, pie, despedida) crecen con lo que se escribe: se ve el texto entero.
- **Sellos por marca** (decisión 0049): cada marca puede tener su sello (en «Tus datos», debajo de la marca). En cada presupuesto o factura, «Firma» deja elegir Automática (el sello de su marca o, si no tiene, la firma general), la general, el sello de otra marca o Sin firma.
- **Contraer** (decisión 0050): la flecha de una tarjeta con cosas que hacer o notas la contrae y deja un resumen («☑️ 2/6 · cosas que hacer · 📝 notas»); se queda así al recargar y en los otros aparatos. También en las tareas del cole.
- **Ordenar** (decisión 0048): «Mi orden» (se arrastran las tarjetas por el asa ⠿, con el dedo o el ratón; la página se desplaza sola cerca de los bordes; con el teclado, flechas), «Importancia» (grupos Alta · Media · Baja · Sin importancia; al soltar una tarea sobre otra toma su importancia) y «Entrega» (por fecha, como antes). El modo elegido se recuerda en el aparato. La importancia también se elige en el editor y se ve como píldora en la tarjeta, también en las tareas del cole y en el Inicio de TUTOR-ia.
  Mismo PIN que TUTOR-ia («Ya uso TUTOR-ia en otro dispositivo»), pero solo comparte con ella lo del cole:
  las tareas del cole van y vienen entre las dos; Pretzhet y Día a día solo están en Ahèrs; Ahèrs no descarga el resto de
  datos de TUTOR-ia. TUTOR-ia no tiene pantalla de Ahèrs: lo del cole se ve en su Agenda.
- **Barra inferior de Ahèrs** (decisión 0052). Tot · Pretzhet · Escòla · Dia a dia · Emma · Factures. Las cuatro áreas indican sus pendientes y el título de la lista muestra el total de la sección. La barra se mantiene en Configuración y Facturas. Los editores ocupan la pantalla completa.
- «+» en Todo permite escribir un título, elegir cualquiera de las cuatro áreas y guardar o abrir el editor. Al cambiar de sección y volver a abrir «+» se recuperan el título y el área mientras sigue abierta la sesión.
- «Entrega» pone primero las vencidas y después las de hoy, incluidas las tareas escolares. Se respeta el orden ya elegido y el arrastre manual. «Filtros» reúne las etapas de Pretzhet, el orden y las tareas terminadas.
- Tablero de Todo con columnas de Cole, Día a día y Emma cuando tienen resultados y las cinco etapas de Pretzhet con sus caritas. La búsqueda también filtra el tablero y se muestran todos los encargos entregados que cumplen los filtros.
- En Todo se ve el importe pendiente y en Pretzhet también el resumen mensual. Al desplegar «Ventas de …» se pueden comparar seis meses, cambiar de mes tocando una barra o una flecha, volver al actual y consultar el año seleccionado. Las cifras de cobros y material corresponden a encargos de Pretzhet con precio y fecha de cobro. El beneficio descuenta el material anotado y avisa si faltan costes. Los pendientes y entregados sin cobrar se muestran aparte para todos los meses. Las facturas no se vuelven a sumar. Al marcar o quitar un cobro desde una tarjeta hay diez segundos para deshacerlo, aunque se oculte el encargo entregado.
- El editor de facturas y presupuestos mantiene el total visible y al tocarlo lleva al desglose de impuestos. Número, fecha, emisor, cliente y conceptos están al principio. Los datos fiscales de cliente y las opciones de documento se despliegan cuando se necesitan. «Revisar» lleva al dato pendiente o abre el emisor. Escape en la ficha del emisor permite volver al documento sin perder lo escrito.
- **Facturas** (decisión 0051). «Guardar borrador» conserva una factura en curso sin numerarla ni compartirla ni sumarla a lo facturado. «Emitir factura» exige emisor, cliente, fecha, número sin repetir, conceptos y total positivo. Los documentos anteriores mantienen sus números.
- **Presupuestos y facturas** (decisiones 0043 y 0052). En la barra inferior, «Facturas» → «Nueva factura». Junto a la lista se elige «Presupuestos» o «Clientes» y el botón superior cambia según la selección. «Facturas» en la barra inferior vuelve siempre a la lista de facturas. También se puede entrar desde Pretzhet → «Presupuestos y facturas» y, en cada
  encargo, «Hacer un presupuesto» y «Hacer la factura», que lo rellenan con el cliente y sus cosas con precio (o el título y el
  precio). Numeración por tipo y año (P2026-001, F2026-001) que no deja repetir; cliente con NIF, dirección y correo (se
  recuerdan por nombre); conceptos con cantidad y precio; IVA 21/10/4/0, retención de IRPF y «Los precios ya llevan el IVA»;
  notas; validez del presupuesto o días para pagar la factura; proyecto (asunto); lengua del documento (aranés o
  castellano). Un presupuesto con imágenes del diseño sale como «Propuesta de proyecto» (imágenes y luego el presupuesto).
  Un presupuesto puede iniciar una factura. Si hay un borrador vinculado, se abre ese mismo documento. «Tus datos de facturación»: marcas (se sube el logo de cada una, se
  recorta y se saca su color; en cada documento se elige la marca en un desplegable, y por defecto va la última usada con
  ese cliente), nombre, NIF, dirección, contacto, IBAN, texto al pie, despedida, firma y valores por defecto. El PDF (A4,
  con el logo y el color de la marca) se hace en el aparato y se comparte (WhatsApp, Mail…) o se descarga. Solo en Ahèrs,
  cifrado y sincronizado entre sus aparatos.
  **Clientes** (decisión 0044): pestaña «Clientes» con su ficha (nombre, NIF, teléfono, correo, dirección y notas), sus
  presupuestos y facturas, lo facturado y atajos para hacerle un presupuesto o una factura. Al guardar un documento su
  cliente queda registrado (o se completan sus datos), y al escribir el nombre de uno conocido se rellenan sus datos;
  también se sugieren en el campo «Cliente» de los encargos de Pretzhet. En la propuesta de proyecto las imágenes se
  ajustan al A4: de dos o de tres por fila según cuántas haya, con el marco ajustado a cada una; si encogiéndolas cabe
  todo en una página, se encogen, y si no, el presupuesto pasa entero a la siguiente y las imágenes llenan la suya.
  En el editor, las imágenes se ven como irán en el PDF; al tocar una se elige su tamaño (Auto, Pequeña = un tercio
  del ancho, Mediana = la mitad, Grande = todo el ancho), se cambia de orden («Antes», «Después») o se quita. Si se
  elige el tamaño de alguna, se respeta y ya no se encogen ni agrandan solas (decisión 0045).
- Escòla: son los Ahèrs de la Agenda; se marcan como hechos y se añaden desde aquí, y aparecen en la Agenda de TUTOR-ia.
- Avisos en el iPhone con la app cerrada (en Ahèrs, Configuración › Avisos en el iPhone): activar, enviar un aviso de prueba y
  desactivar en cada aparato. Avisan los encargos el día de entrega (a su hora o a las 9:00) y las tareas del cole con fecha y hora. El aviso no lleva el texto.

## Carpetas de reuniones y trabajo sin conexión

Hay cuatro carpetas. Familhes reúne las citas familiares y Auti recoge EAP, logopedia, profesionales y otras reuniones. T’escoti conserva su pestaña y Claustre incluye también ciclo, mentoría y otras sesiones internas. Cada carpeta permite crear una cita del tipo correspondiente y agrupa las próximas, las pendientes de fechas pasadas y las realizadas. El resumen de próximas y pendientes sigue arriba. Las dos vistas usan los mismos registros.

Abre la app con conexión en cada dispositivo y comprueba la última sincronización en Ajustes. Una vez instalada la aplicación web y descargados los datos, el PIN permite abrir el cuaderno local incluso desde enlaces internos a reuniones sin red. Con la sincronización activa y la app desbloqueada, se reintenta al recuperar la conexión. Si estaba cerrada, se reintenta al abrirla. Evita editar la misma cita en dos dispositivos desconectados. Prevalece el cambio más reciente de cada registro.

## Copia al NAS

En Ajustes, el panel NAS permite elegir Escola o amassades con Chrome o Edge de escritorio. Crea y comprueba cuatro carpetas. En modo propio se puede activar por separado la copia de todas las versiones PDF disponibles, incluidas las nuevas mientras dure la sesión. Las actas protegidas requieren marcar la casilla adicional. Solo debe elegirse una ubicación privada, porque los PDF se leen sin PIN.

Ante un fallo se reintenta cada minuto y al recuperar la red mientras siga activa la copia. Al activar la copia se recuerdan la carpeta y la casilla de actas protegidas en este perfil del navegador. La copia se pausa al cerrar o bloquear y se reanuda al abrir y desbloquear. Si Chrome requiere permiso, pulsa «Autorizar la copia» en el panel NAS. Elige «Permitir siempre» si aparece y el ordenador es de confianza. «Detener la copia y olvidar la carpeta» elimina el vínculo local sin borrar archivos. Para revocar el permiso del navegador usa los ajustes del sitio. La copia es unidireccional y borrar un acta de la aplicación conserva el PDF del NAS.

En el NAS, el título escrito al generar el acta da nombre al PDF. La primera versión se guarda como «Cicle de març.pdf» y la segunda como «Cicle de març - v2.pdf». Si otro documento ocupa ese nombre, se añade « (2)», « (3)»… Sin título se mantiene el nombre técnico. Para versiones antiguas se usa el título actual al reactivar la copia. Se conservan los archivos anteriores. Los títulos son visibles para quien pueda consultar la carpeta.

## Mac mini desde iPad

En el panel NAS de Ajustes se puede vincular el receptor privado descrito en mac-mini/LEEME.txt. El envío se realiza al generar el PDF en la app abierta y desbloqueada. Hay reintentos al volver a primer plano, al recuperar conexión y cada minuto. Cada dispositivo elige un único destino de copia y conserva la selección de actas protegidas. Tanto la lista de reuniones en Amassades/Claustre como la última vista del PDF indican el estado de la última versión: guardada tras verificación, pendiente, sin configurar, sin autorización o excluida por protección. No se muestran carpetas de configuración en Amassades ni en Claustre. (Decisión 0060)

El código de vinculación de Ubuntu admite el puerto privado 8447. Los códigos originales conservan el 8443. La aplicación solo contacta con el puerto indicado.

En Preparar, cada línea del orden del día crea un tema. Anotar comienza arriba con un espacio abierto de seis líneas por tema. Al insertar o reordenar temas se mantienen las notas de los títulos coincidentes.

El receptor Ubuntu compatible permite vincular el NAS una vez por navegador con la cuenta de Samba en un formulario del NAS. Se recuerda cifrado el permiso local de copia.

## Evaluación externa al cuaderno (decisión 0059)

La evaluación, las sesiones de evaluación, el borrador individual, los informes de clase y trimestrales y el banco de estilo ya no aparecen en los menús ni en la ficha. Las rutas antiguas redirigen a Alumnat. La cronología y los datos históricos se mantienen; no se modifica ni se borra ningún registro, plantilla, documento, esquema o exportación. Scenaris, la importación de fichas, las observaciones, las amassades y el Claustre continúan funcionando. En la edición local, el archivo privado solo presenta y permite importar actas de reuniones.
