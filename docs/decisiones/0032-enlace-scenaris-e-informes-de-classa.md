# 0032 · Enlace con Scenaris, evidencias en el informe y borradores de toda la clase

**Estado:** aceptada · 2026-12-04 · con la ADR 0022 de escola-garona (la clave y la exportación del lado de Scenaris).
Todo en planes gratuitos: ni facturación, ni plan de pago, ni uso de pago de Workers AI.

## Contexto
El tutor evalúa en Scenaris (escenarios por trimestre y turno, rúbrica 1–4 por indicador, informe con comentario compartido)
y redacta los informes trimestrales en Tutoria con «Ajuda IA» (ADR 0028). Copiar a mano las evidencias de un sitio a otro
es lento y se pierde información. Además, preparar los informes de toda la clase uno a uno es lo que más tiempo cuesta.

## Decisión

### 1 · Enlace de solo lectura
- **Clave.** El tutor la crea en Scenaris (Eth mèn perfil › Enllaç damb Tutoria; se ve una sola vez y allí solo se guarda
  el hash) y la empega en Tutoria (Ajustes › Enllaç damb Scenaris, `/scenaris`). «Ensajar e enregistrar» la prueba
  descargando la exportación y solo entonces la guarda; «Sincronizar ara» vuelve a leer y «Desconnectar» borra la clave y los
  datos (los informes ya aceptados se quedan).
- **Fetch directo desde el navegador**, sin función intermedia (`src/lib/scenaris.ts`, `descargarScenaris`): `GET
  /api/enllac/tutoria` con `Authorization: Bearer`, `credentials: 'omit'`. Así la clave y los datos no pasan por ningún
  servidor de Tutoria, y Scenaris solo acepta CORS desde `https://tutoria.pretzhet.app` y `localhost` (con preflight).
  Una función de Tutoria añadiría otro sitio donde viajan datos de alumnos, otra cuota y nada de seguridad: la clave
  igualmente vive en el dispositivo. URL configurable con `VITE_SCENARIS_URL` (por defecto la de producción).
- **CSP.** Tutoria no tiene CSP (ni `_headers` ni `<meta>`), así que no hay que cambiar nada. Si se añade una, debe incluir
  el origen de Scenaris en `connect-src`.
- **Qué se guarda y dónde.** La clave (`enllacos`), la última exportación (`scenaris`) y las asignaciones de alumnado
  (`assignacionsScenaris`) son colecciones cifradas por fila como el resto (AES-GCM) y **se sincronizan cifradas** (el
  servidor solo ve blobs; añadidas a `TABLAS` de `functions/api/sync.ts`): en el iPad y en el ordenador se ve lo mismo sin
  volver a asignar. Los errores se muestran en aranés (clave no válida, demasiados intentos, sin conexión, formato).

### 2 · Emparejar alumnado
`emparellar` (probado): primero lo que el tutor ya asignó (se recuerda, también «Non ei en Tutoria»); después, nombre completo
normalizado (sin acentos, mayúsculas ni signos) y grupo compatible («4t A», «A»…), **solo si hay un único candidato libre**
(un candidato compartido por dos alumnos de Scenaris no es automático). El resto va a «Assignar er alumnat»
(`/scenaris/assignar`) con sugerencias ★ (mismo nombre de pila y apellidos o iniciales). Una asignación a un alumno borrado
se olvida y se vuelve a decidir.

### 3 · Ficha y evidencias del informe
- Pestaña **Scenaris** en la ficha (solo si hay enlace), por trimestre: escenarios por turno, rúbrica por bloque y el informe
  de Scenaris (estado, comentario compartido, texto para las familias).
- **Resumen compacto** (`resumTrimestre`): por indicador, la media de los escenarios del trimestre; **3–4 = punts fòrts,
  1–2 = a trabalhar**, agrupado por bloque; «NO» no cuenta y los intermedios solo se cuentan. Sin niveles numéricos en el
  texto (`evidenciesScenaris`), indicadores sin el punto final y comentario recortado (700 caracteres).
- En **Avaloracion › Ajuda IA**, chips de trimestre de Scenaris: al elegir uno se rellena el trimestre y se preseleccionan sus
  evidencias, que se pueden desmarcar como las observaciones. Pasan por **el mismo camino** que antes: `anonimizar` (nombres →
  [ALUMNE n]; el comentario de Scenaris también), el tutor ve y edita lo que se envía, y revisa la respuesta antes de aplicarla.
  El texto y el contexto se construyen en `src/lib/borradorInforme.ts`, común con los borradores de la clase.

### 4 · «Preparar es informes de tota era classa» (`/informes-classa`, menú de Alumnat)
1. Trimestre (por defecto el último de Scenaris con notas o informe; sin enlace, se escribe), «Observacions des deth» (90 días)
   e «Incloure es evidéncies de Scenaris».
2. **Pantalla de revisión**: por alumno, el texto y el contexto **ya anonimizados**, desplegables y editables; los alumnos
   sin evidencias no se envían (la IA no inventa). Una sola confirmación. La segunda barrera del servidor sigue: si se colara
   un correo o un teléfono, `/api/ia` responde `dades-personaus` y ese alumno queda en error sin parar la cola.
3. **Cola** (`src/lib/colaInformes.ts`, pura y probada; servicio fuera de React en `src/data/colaServei.ts` porque el store
   se vuelve a montar cuando llega una sincronización). Pide los borradores en orden y **guarda el lote cifrado tras cada
   uno** (colección `lotsInformes`, **solo local**: no se sincroniza). Al llegar al **límite gratuito** (`limit`) se para
   limpiamente hasta la medianoche siguiente y muestra «N de M preparats · era rèsta deman»; sigue sola al día siguiente (se
   comprueba al abrir y cada minuto) o con «Contunhar». Sin red, se para sin pausa. Nunca se pierden borradores: una propuesta
   solo se escribe si ese alumno sigue pendiente, así que aceptar u omitir mientras trabaja no se pisa.
4. **Revisión uno a uno**: Anterior / Següent, editar, **Acceptar** (crea un registro «Avaloracion» con título «Informe
   trimestrau · trimestre»), Tornar a generar, Ometre. **Nada se aplica sin aceptar.** «Acabar e descartar era cua» borra lo
   no aceptado.
- **ADR 0031**: la pantalla de revisión y la cola con elementos por revisar retienen la actualización obligatoria
  (`useRetencion`), como un formulario con texto.

### 5 · Modelo de IA (plan gratuito: 10 000 neuronas/día)
Precios de Workers AI (neuronas por millón de tokens, entrada / salida) y coste estimado de un informe (≈2 500 tokens de
entrada con contexto, ≈600 de salida):

| Modelo | Entrada | Salida | Neuronas/informe | Informes/día gratis |
|---|---:|---:|---:|---:|
| **llama-3.3-70b-instruct-fp8-fast (actual)** | 26 668 | 204 805 | **≈190** (peor caso, 900 de salida: ≈250) | **≈52** (≥40) |
| mistral-small-3.1-24b-instruct | 31 876 | 50 488 | ≈110 | ≈90 |
| gemma-3-12b-it | 31 371 | 50 560 | ≈110 | ≈90 |
| gpt-oss-20b | 18 182 | 27 273 | ≈62 | ≈160 |
| gpt-oss-120b | 31 818 | 68 182 | ≈120 | ≈80 |
| llama-4-scout-17b | 24 545 | 77 273 | ≈108 | ≈90 |
| gemma-4-26b-a4b-it | 9 091 | 27 273 | ≈39 | ≈250 |
| glm-5.3-flash | 13 636 | 45 455 | ≈61 | ≈160 |
| deepseek-v4.1-flash | 27 273 | 109 091 | ≈134 | ≈75 |

**Se mantiene llama-3.3-70b.** Es el único con el aranés ya probado en Tutoria (glosario, marcas [ALUMNE n] respetadas) y una
clase entera (20–25 alumnos) cabe con holgura en un día gratuito; con la cola, una clase mayor solo tarda un día más. Los
modelos más baratos no se han podido probar en aranés: el token disponible no tiene permiso de Workers AI (la búsqueda de
modelos y `ai/run` responden «Authentication error»), así que cambiar sería apostar la calidad por cuota que no hace falta.
Para poder probarlos **sin tocar código ni pagar**: variable `IA_MODEL` en Pages, limitada a una lista blanca
(`MODELS_PERMESI`: gemma-3-12b, mistral-small-3.1-24b, gpt-oss-20b); cualquier otro valor usa el modelo por defecto.

**Ahorro de cuota**: `max_tokens` por tarea (informe 900, revisar 600, resumir 500, puntos y orden 400; antes 1 500 para
todo), y en la cola el contexto lleva 20 frases de referencia (40 en el borrador de un alumno).

**Prompt del informe**: usa observaciones **y evidencias de Scenaris**; «punts fòrts» = 3–4 y «a trabalhar» = 1–2, dichos con
palabras de familia, sin códigos ni niveles, sin añadir indicadores, escenarios ni comentarios que no estén, y sin hablar de
bloques sin evidencias. Lleva **un ejemplo corto (few-shot) totalmente ficticio** de entrada en el formato real y de salida
en aranés con el estilo del banco de frases.

## Consecuencias
- El tutor hace una sola cosa: crear la clave en Scenaris y empegarla en Tutoria.
- Datos de Scenaris en Tutoria: cifrados en reposo y en la sincronización; nunca pasan por una función de Tutoria.
- Lo que se envía a la IA sigue siendo solo texto anonimizado y revisado; se ha probado con datos ficticios y con la IA
  simulada (ninguna llamada real con datos de alumnos).
- Pruebas: `src/lib/scenaris.test.ts`, `src/lib/colaInformes.test.ts`, `src/lib/borradorInforme.test.ts`.
