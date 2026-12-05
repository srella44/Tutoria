# 0036 · Estilo del tutor, informe para Canva, sesión de evaluación y alumnado de otros años

**Estado:** aceptada · 2026-12-05 · sustituye la parte de enlaces, plantilla y PDF de la 0035; usa la 0028 (anonimizar),
la 0033 (Gemini primero) y la 0034 (leer Word).

## Contexto
- Especialistas y maestros rellenan el informe **en Canva**; las familias, en papel. Los enlaces privados de la 0035
  (/aportar, plantilla, PDF) no se van a usar.
- Lo que el tutor necesita: escribir los textos cualitativos de cada alumno para pegarlos en Canva, escribir el **acta
  de la sesión de evaluación** (párrafo del grupo + observación por alumno) y seguir el curso que viene (4au → 5au).
- Quiere que la IA escriba **como él**, gratis (sin fine-tuning ni servicios de pago), y su forma de trabajar es «esta
  niña es como Tecla del año pasado»: buscar a un alumno de otro año, ver su texto y adaptarlo.
- Tiene unos 250 informes antiguos (PDF de Canva, Word, .zip de Drive) con nombres de menores y, en algunos, datos de
  salud y servicios (CSMIJ, EAP, NESE…). Son la fuente del estilo y del historial.

## Decisión

### Retirada de la 0035 (enlaces)
Se quitan la página /aportar y su compilación, `/aportar/api/*`, `/api/informe/*`, tokens y cripto de enlaces, la
cuadrícula «Qué manca», la plantilla (subida, trozos, relleno del PDF), fotos de portada y la generación de PDF;
`public/_headers` (solo era para /aportar). La base local sube a la **versión 9**, que borra `fotosInforme`,
`enllacosInforme` y `plantillesInforme`; la sincronización deja de aceptarlas (el cliente ignora las que no conoce).
`migrations/0003_treure_aportacions.sql` borra las tablas `aportacions_*` (opcional, a mano). Se conservan el modo por
trimestre (los de escala quedan como historial), el modelo de secciones y el relleno desde Scenaris y asistencia.

### Importar informes antiguos (en el navegador)
- PDF con pdf.js (`pdfjs-dist`, carga diferida, fuera del precache), Word con fflate + DOMParser, .zip con carpetas
  (también zips dentro de zips). Nada sale del aparato. PDF sin texto (imagen) → se cuenta y se omite (sin OCR).
- **Segmentación geométrica** (Canva pone las secciones en columnas): líneas por línea base; cada línea va al título
  conocido más cercano por encima **en su columna**; el texto sigue en la página siguiente (no en las rúbricas).
  Títulos → clave de sección (`src/lib/estil/seccions.ts`); estructura (ÀMBIT…) → «general»; cabeceras del documento
  ignoradas. Rúbricas: solo Satisfaccion/Milhora (1.ª del alumno, 2.ª del maestro) y Observacions, con el texto
  pegado a su etiqueta. Actas en Word: tabla ALUMNE | observación → una fila por alumno; párrafo largo → grupo.
- Tipo de fuente (qualitatiu, rubrica, acta, observacions) y voz (alumno en primera persona / maestro).

### Dos usos de lo importado
1. **Ejemplos de estilo** (`exemplesEstil`): **anonimizados antes de guardar**: nombre del alumno (del fichero, de la
   carpeta y de «Nòm:») → `[ALUMNE]`; otros nombres del lote y del cuaderno → `[NÒM]` (formas completas, de pila,
   diminutivos, sin acentos); heurística conservadora del lote (palabra en mayúscula que nunca sale en minúscula →
   `[NÒM]`); **frases de salud fuera** (siglas y palabras: CSMIJ, EAP, NESE, TDAH, TEA, psicologia, logopèdia,
   diagnòstic, medicacion…); fechas, años, faltas, correos y teléfonos fuera. Revisión antes de guardar: recuento por
   tipo y sección, qué se ha quitado, muestra con las marcas resaltadas, «Ometre» por ejemplo y por fichero.
2. **Alumnado de otros años** (`alumnesPassats`): un registro por documento (o por fila de acta) con **nombre**, curso,
   clase, trimestre y el **texto original** por sección. Va **cifrado y sincronizado** como el resto del cuaderno
   (el tutor ya guarda nombres y observaciones aquí). El tutor lo ve con nombre en su biblioteca; las frases de salud
   se **resaltan** y **nunca** se envían a la IA. Si el nombre coincide sin dudas con un alumno de Tutoria, se enlaza
   (`alumnoId`) y sus textos pasan a ser «textos anteriores» de ese alumno.

### Recuperar ejemplos para un borrador
Por sección: misma sección (1) o afín (0,45), misma voz y tipo, más recientes y los aceptados/escritos por el tutor
antes que los importados, similitud léxica (coseno de raíces) con las notas, y diversidad (MMR: penaliza parecidos,
mismo perfil —bien, dificultad, apoyo— y mismo documento). k = 3–6 dentro de un presupuesto de caracteres. En el
prompt: «Exemples der estil deth tutor (non copiar contengut):», numerados, y la **guía de estilo** si existe.
Gemini recibe hasta 9000 caracteres de contexto; Workers AI (reserva) el mismo contexto con **2 ejemplos** y 4500.
El orden de proveedores no cambia (0033). La 0028 sigue: lo que sale se anonimiza otra vez y el tutor lo revisa.

### Aprender del uso
Al marcar una sección como **Hèt** (o aceptar un brolhon del acta), el texto se guarda anonimizado como ejemplo
(origen «Acceptat» si venía de la IA, «Escrit» si no), con id estable (editar sustituye). Se puede desactivar
(«Aprendre des mèns tèxtes»). «Analizar eth mèn estil» manda una muestra de ejemplos a la IA y propone una guía
editable, que se guarda cifrada y va con cada brolhon.

### Pantallas
- **Informe**: trimestre y lista del alumnado («n/m redactades · k hètes»). Por alumno: una caja por sección
  (COMA SÒ … UN DESIR) con «Brolhon IA», «Semblant a…», «Copiar», «Hèt»; «Copiar tot» en orden para Canva; género
  Alumna/Alumne (se guarda en el alumno) para la concordancia. Evidencias: observaciones recientes no protegidas,
  Scenaris, textos de trimestres anteriores e informes importados del alumno; todo sin salud.
- **Semblant a…**: buscar por nombre (curso y clase a la vista) o «Suggeriments» (3–5 por similitud léxica con idf,
  con las palabras en común); texto del otro alumno al lado del actual; «Copiar» y «Adaptar damb IA»: el otro alumno
  va como `[ALUMNE_A]`, el actual como `[ALUMNE]`, sin salud, con las evidencias del actual y la concordancia; los
  nombres se restauran en local. «Adaptar tot er informe» manda las secciones una a una y el tutor elige cuáles aplica.
- **Session d'avaloracion**: trimestre, curso, clase, tutor, fecha; OBSERVACIONS del grupo y observación por alumno
  con «Brolhon IA» (ejemplos de actas) y «Semblant a…» (observaciones de actas antiguas); **acuerdos** escritos por el
  tutor que nunca van a la IA; «Sonque damb tèxte / Toti»; «Copiar» y «Baishar .docx» (tabla Alumne | Observacion,
  Word mínimo hecho con fflate). Cifrada y sincronizada (`actesAvaloracio`).
- **Estil**: recuentos, filtros (sección, tipo, curso), eliminar uno o todo, «Aprendre», guía de estilo, lista del
  alumnado de otros años con búsqueda y eliminar. **Importar informes** desde aquí.
- **Curso siguiente**: Cursos › «Passar ath cors vienent» crea el curso, pasa el alumnado con su ficha e historial y
  propone el grupo siguiente (4au B → 5au B). Informes, actas, ejemplos y alumnado de otros años no dependen del curso
  activo: no se pierde nada.

## Modelo de amenazas
- Ficheros importados: datos no fiables. pdf.js solo extrae el texto (sin pintar ni fuentes del sistema); cada ejemplo se
  corta a 1500 caracteres; un fichero que falla cuenta como «non legit». No se guardan los ficheros, solo el texto.
- Nombres reales y salud: los nombres solo en el cuaderno cifrado; a la IA solo marcas. Salud: filtrada al importar
  ejemplos, al preparar evidencias y notas, y otra vez en la Ajuda IA (`senseSalut`). La anonimización heurística
  puede fallar (nombres raros en minúscula): por eso la revisión antes de guardar y antes de enviar.
- Nada nuevo es público; todas las rutas siguen tras Cloudflare Access.

## Consecuencias
- Sin coste: pdf.js y fflate en el cliente; IA con la cuota gratuita (Gemini → Workers AI).
- Los PDF que son solo imagen no se pueden leer (sin OCR gratuito razonable en el navegador).
- Validación con los informes reales (solo agregados, fuera del repositorio): ver `docs/pendientes.md`.
- La 0035 queda sustituida en enlaces, plantilla, foto y PDF; sigue valiendo para el modelo de secciones y modos.
