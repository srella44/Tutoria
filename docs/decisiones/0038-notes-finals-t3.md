# 0038 · T3: notas finales de Esfer@ («Nòtes finaus»)

**Estado:** aceptada · 2026-12-05 · cambia el T3 de la 0036/0037 (antes escala).

## Contexto
El 3er trimestre no es un informe de escala ni cualitativo: son las calificaciones finales oficiales que se pasan a
Esfer@ (NA · AS · AN · AE por área). El usuario eligió el modo «Notes» para el T3.

## Decisión
- **Áreas** (oficiales de Primaria, editables por curso: renombrar, añadir, quitar, opcional): Llengua aranesa; Llengua
  catalana i literatura; Llengua castellana i literatura; Primera llengua estrangera: francès; Segona llengua
  estrangera: anglès; Matemàtiques; Coneixement del medi natural; Coneixement del medi social i cultural; Educació
  artística (visual i plàstica, música i dansa); Educació física; Religió catòlica / Educació en valors (opcional por
  alumno: vacía cuenta como completa); Competència digital. En pantalla, el nombre en aranés; al exportar, el catalán.
- **Pantalla** (Informe › T3): tabla alumnado × áreas, columna del alumno fija, desplazamiento horizontal en iPhone,
  completitud por fila y por columna. Tocar una casilla abre la elección (48 px): NA/AS/AN/AE, «Acceptar era
  prepausa» y «Deishar vueta».
- **Propuesta orientativa** local y determinista (`src/lib/notes/prepausa.ts`), solo con evidencias del curso:
  - Niveles del maestro del informe de escala del T1 (peso 1 cada uno) por área de la plantilla: entorn → medi natural
    y social; música y plástica → artística; transversal no cuenta.
  - Rúbricas de Scenaris del curso (enlace e importadas) por palabras del título del bloque: indicadores con media alta
    ≈ 2,5, baja ≈ 0,8, en medio ≈ 1,5 (peso 0,6 por indicador).
  - Tono de los textos del T2 por sección (peso 0,5).
  - Media 0–3: < 0,75 NA · < 1,6 AS · < 2,4 AN · si no AE. Peso mínimo 1,5; si no, «—».
  - Se ve tenue en las casillas vacías con un «per qué» corto. **Nunca se pone sola**: un toque la acepta, o
    «Acceptar totes es prepauses» con confirmación, que solo llena casillas vacías.
- **Prepausa IA** (opcional, por alumno): tarea `notes`, evidencias anonimizadas (sin nombres, fechas ni frases de
  salud) y la lista de áreas; responde «id: NOTA — rason». La razón solo se ve en pantalla, no se guarda.
- **Alertas «Ena session d'avaloracion»** (Session d'avaloracion del T3): alumnos con algún NA y notas a dos niveles o
  más de la propuesta; botón para añadir la lista al párrafo del grupo del acta.
- **Exportar** (sin integración con Esfer@): «Copiar» (tabuladores: alumno y áreas), CSV (`;`, BOM) e impresión A4.
  No hay .xlsx: el CSV abre en Excel y en Calc.
- **Guardado**: tablas `notesFinals` (id `curso:alumno`) y `areesNotes` (id `curso`), cifradas y sincronizadas; base
  local versión 11. Historial con «Istoric» (solo lectura, sin propuestas).
- T1 sigue en escala y T2 cualitativo. Los textos del T3 que ya existieran se conservan y se abren desde «Tèxtes deth
  3au trimèstre (anteriors)».

## Consecuencias
- El mapeo de áreas y los umbrales son heurísticos: hay que validarlos con el tutor (`docs/pendientes.md`).
- La propuesta depende de lo que haya: sin T1 de escala ni Scenaris, casi todo sale «—».
