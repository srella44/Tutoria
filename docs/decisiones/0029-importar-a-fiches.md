# 0029 · Importar evaluaciones, traspaso y cuentas a las fichas

**Estado:** aceptada (29/11/2026)

**Contexto.** El tutor tiene en Word las actas de las sesiones de evaluación del curso anterior, el traspaso de
información del grupo y la lista de correos y contraseñas del ordenador de cada alumno. Quiere todo en la ficha.

**Decisión.**
- Alumnat → «Importar as fiches» (`/importar-fiches`): uno o varios `.docx`, leídos en el dispositivo
  (`leerTablasWord`, `leerParrafosWord`, `src/lib/importarFiches.ts`).
- Reconoce tablas con columna de nombre («Nòm», «Alumne», «NÒM E COGNÒMS»…) y, dentro de textos largos, líneas
  «Nòm: tèxte» cuando el nombre es de un alumno. La tabla con «Mail» y «Contrasenya» es la de las cuentas.
- Asigna cada fila a un alumno activo (nombre + apellido, o nombre si es único); el tutor revisa y corrige con un
  desplegable antes de importar. Los de otras clases quedan sin alumno y no se importan.
- Notas: un registro por alumno y documento, tipo «Avaloracion» (actas) o «Informe» (traspaso), visibilidad
  «Reservat», con la fecha del documento (editable). No se repiten si ya existen.
- Cuentas: campos nuevos `correuEscolar` y `contrasenhaEscolar` del alumno (cifrados como toda la ficha), visibles
  en la cabecera de la ficha (contraseña oculta hasta tocar, copiar con un toque) y editables en el formulario.
- Los documentos no salen del aparato ni pasan por la IA.
