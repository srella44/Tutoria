# 0037 · El curso escolar en los ids de lo que va por trimestre

**Estado:** aceptada · 2026-12-05 · completa la 0034 (rúbricas de Word) y la 0036 (informe, actas).

## Contexto
Las rúbricas de Scenaris importadas se guardaban con el id `alumno:trimestre`: al importar el T1 del curso que viene, la
app avisaba de que «ya existía» y reemplazar borraba el T1 de este año. Los informes (`curso:trimestre`), sus textos
(`curso:trimestre|alumno`) y las actas (`curso:trimestre`) ya llevaban el curso.

## Decisión
- Rúbricas: id `curso:alumno:trimestre` y campo `cursoId`. Importar, editar a mano y «ya existe» miran solo el curso activo.
- Migración de las filas antiguas, determinista (dos aparatos llegan al mismo id; si coinciden, gana la más reciente):
  curso del año en que se importó (septiembre–agosto, por el `anyo` del curso), si no el del alumno, si no el activo.
  - Base local **versión 10**: migra en la actualización las filas sin cifrar (antes de crear el PIN).
  - Las cifradas (el id va en el contexto del cifrado) las migra el store al abrirlas: escribe las nuevas y borra las
    viejas; los borrados viajan por la sincronización como siempre, sin cambios en el servidor. Si llega una fila vieja
    de otro aparato, se migra igual.
- Vistas: por defecto, el curso activo. Los anteriores son **historial** de solo lectura (copiar sí): selector
  «Istoric» en Informe y en Session d'avaloracion (solo si hay datos de otros cursos), «Cors 2026-27» plegado en la
  pestaña Scenaris de la ficha y, en «Semblant a…», los informes y observaciones de actas del mismo alumno de cursos
  anteriores.
- Modos por defecto sin cambios: T1 y T3 escala (cajas Satisfaccion/Milhora), T2 cualitativo.

## Consecuencias
- Pasar al curso siguiente no pierde nada y el T1 nuevo es otra fila.
- Un aparato con la versión anterior podría volver a subir una fila vieja: la actualización obligatoria (0031) lo evita,
  y si pasa, se vuelve a migrar.
