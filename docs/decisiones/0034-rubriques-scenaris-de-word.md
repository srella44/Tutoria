# 0034 · Importar las rúbricas de Scenaris rellenadas en Word

**Estado:** aceptada · 2026-12-04 · amplía la 0029 (importar de Word) y la 0032 (enlace con Scenaris).

## Contexto
Las rúbricas del 1.er trimestre se rellenaron fuera de la app, una por alumno, en Word (Google Drive: un .zip con una
carpeta por alumno, con el .docx y fotos). **Decisión del usuario: no entran en Scenaris** (el T1 de Scenaris se queda
vacío); se quieren en Tutoria para la ficha, el resumen y las evidencias del informe.

Formato: título «1èr trimèstre 2au CICLE AVALORACION RUBRICA SCENARIS» y una tabla de 13 columnas: «Nòm: …» (a menudo
vacío: el nombre es la carpeta) y «Cors: …»; fila de escenarios (columnas 1–4, 5–8 y 9–12 = turnos 1, 2 y 3); fila
«DATA»; títulos de área; títulos de bloque con «4 3 2 1» repetido; las 26 filas de indicador del Cicle superior con una
«x» en el nivel de cada turno. Hay celdas combinadas. Los nombres de escenario están escritos de muchas formas.

## Decisión
- **Entrada:** Alumnat › «Importar rubriques de Scenaris (Word)» y la pestaña Scenaris de la ficha (`/importar-rubriques`).
  Varios .docx o un .zip (solo se leen los .docx; fotos, `__MACOSX` y `~$` se ignoran). Todo en el navegador
  (`fflate` + `DOMParser`, `src/lib/rubriquesWord.ts`): los ficheros no van a ningún servidor ni a la IA.
- **Lectura por posición en la rejilla** (`gridSpan`, `gridBefore`, `vMerge`), no por orden de celdas. El nivel de cada
  columna sale de la fila «4 3 2 1» del bloque. Los indicadores toman código por orden (1…26) y bloque por área y orden
  (A1…B4), como en Scenaris. Trimestre del título (por defecto 1, editable).
- **Escenarios:** se normalizan a los de la app (Gutenberg, Pablo Picasso, Júlia Otero, Juan Mari Arzak, William
  Shakespeare, Shigeru Miyamoto, Antoni Gaudí, Coco Chanel, Elisabetta Dami, Marie Curie): nombre completo o una palabra
  con 1 error (2 desde 8 letras). Un nombre desconocido se guarda tal como está escrito (con aviso).
- **Alumno:** la misma regla que el enlace (`emparellar`): nombre de «Nòm:», si no la carpeta, si no el fichero;
  nombre completo exacto, o el escrito como inicio del nombre (iniciales valen) dentro del grupo de «Cors» si lo indica.
  **Automático solo si hay un único candidato** que no sea también el único de otro fichero; si no, a mano con ★.
- **Pantalla de revisión** (nada se guarda antes): por fichero, alumno, trimestre, escenarios por turno con su número
  de marcas y fechas, y avisos:
  - escenario con nombre **sin marcas** → se guarda como hecho «sense rubrica» (decisión del usuario: se quiere saber
    qué escenario hizo cada alumno aunque no haya rúbrica);
  - **marcas sin nombre** de escenario → **se omiten por defecto** (eran de alumnos ausentes); se guardan solo si se
    escribe el nombre;
  - **dos «x»** en un indicador → ese indicador no entra;
  - el alumno **ya tiene ese trimestre importado** → «Remplaçar» u «Ometre» (por defecto, omitir);
  - dos ficheros al mismo alumno y trimestre → no se puede importar hasta resolverlo.
- **Almacenamiento:** colección nueva `rubriquesScenaris`, una fila por alumno y trimestre (id `alumno:trimestre`),
  `origen: 'word'` («Importat de Word») o `'manual'`, con los indicadores y los escenarios (turno, nombre, fecha, notas).
  Cifrada por fila como el resto y **sincronizada** (añadida a `TABLAS` de `functions/api/sync.ts`; Dexie v7).
- **Con el enlace:** el enlace guarda su lectura en `scenaris` y **nunca toca `rubriquesScenaris`** (ni «Sincronizar
  ara» ni «Desconnectar»). Al mostrar (`combinarTrimestres`): si el enlace tiene escenarios en ese trimestre, **gana el
  enlace** y lo importado se queda guardado (la ficha avisa); si no, se ve lo importado con el nombre e id del trimestre
  del enlace (y su informe, si lo hay). Nada se pierde.
- **Mismo resumen que el enlace:** cada trimestre importado se convierte en una exportación mínima y pasa por
  `resumTrimestre`, así la pestaña Scenaris, «punts fòrts / a trabalhar», Ajuda IA y los informes de la clase lo usan
  sin cambios. Etiqueta «Importat». Los escenarios «sense rubrica» se ven en la ficha y en la lista de escenarios de
  las evidencias, pero **no cuentan** en los resúmenes.
- **A mano:** en la pestaña Scenaris, «Ahíger scenaris a man» y el lápiz de un trimestre importado permiten poner o
  cambiar el escenario de cada turno sin rúbrica (un turno con rúbrica solo cambia de nombre; vacío = quitar). La
  papelera elimina un trimestre importado. Solo en trimestres donde el enlace no tiene escenarios.
- La pestaña Scenaris de la ficha se ve con el enlace o si hay alguna rúbrica importada.

## Consecuencias
- El T1 de Scenaris sigue vacío; el T1 en papel queda en Tutoria, cifrado y en todos los aparatos.
- Comprobado con los ficheros reales del usuario en local (sin guardarlos en el repositorio): 24 documentos, 53
  escenarios con rúbrica y 1 063 marcas, 3 escenarios «sense rubrica», 2 turnos con marcas sin nombre (omitidos) y 1
  carpeta con nombre ambiguo (a elegir a mano).
- Pruebas (`src/lib/rubriquesWord.test.ts`) con un .docx **generado en la prueba**, ficticio y con celdas combinadas:
  lectura, normalización, emparejamiento, reglas con el enlace y cifrado de ida y vuelta.
