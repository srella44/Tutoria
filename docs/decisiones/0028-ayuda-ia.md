# 0028 · Ayuda de IA con anonimización y revisión

**Estado:** aceptada (29/11/2026)

**Contexto.** Fase 5. El tutor quiere ayuda de IA «para todo lo posible», respetando los principios 2 (la IA no
inventa ni evalúa) y 4 (nada personal sale del dispositivo sin anonimizar), y sin cuotas.

**Decisión.**
- **Proveedor:** Workers AI de Cloudflare (plan gratuito, binding `AI` en `wrangler.toml`), modelo
  `@cf/meta/llama-3.3-70b-instruct-fp8-fast`. `functions/api/ia.ts`, detrás de Cloudflare Access. No guarda nada.
- **Anonimización en el dispositivo** (`src/lib/anonimizar.ts`): nombres del alumnado (también de otros cursos
  de la cita), familias, profesionales y del tutor → marcas `[ALUMNE 1]`, `[FAMILHA 1]`, `[PROFESSIONAU 1]`,
  `[MÈSTRE]`; teléfonos, correos y DNI/NIE se quitan. Las formas largas se cambian antes que las cortas.
  Al volver, las marcas se cambian por los nombres solo en el dispositivo.
- **Revisión doble:** el tutor ve y edita el texto exacto que se enviará; después ve la propuesta y decide si
  la aplica. El servidor rechaza cualquier texto con correo o teléfono (segunda barrera).
- **Tareas:** corregir el aranés, redactar notas para el acta, resumir, y redactar el informe trimestral a
  partir de las evidencias elegidas y del banco de frases. El prompt fija el aranés (IEA, glosario común) y
  prohíbe inventar, evaluar o diagnosticar.
- **Dónde:** notas de los puntos y notas generales de las amassades y Claustre; campos y notas de la hoja
  oficial de familias; borrador de evaluación del alumno.
- **Nunca:** registros protegidos (salvo Te escoti, ver abajo) ni actas firmadas.
- **Límite:** el plan gratuito da unas decenas de peticiones al día con este modelo; al pasarlo, aviso y mañana.
- **Mejorar, no copiar** (Sergio, 29/11/2026): la IA no imita el estilo de sus documentos, los deja mejor:
  quita interferencias de catalán/castellano y siglas sin explicar, cambia juicios y etiquetas por hechos
  observables, pide responsable y fecha en cada acuerdo (marca `[PENDENT: …]` si faltan) y ordena hechos,
  acuerdos y seguimiento. El informe trimestral: puntos fuertes, aspectos a mejorar en positivo y 2-3 consejos.
- **Suggeriments:** tarea que no reescribe; da una lista corta de mejoras para que el tutor las aplique.
- **Prepausar punts:** en Preparar de una amassada con la familia, propone 4-6 puntos a partir de los últimos registros del alumno (no protegidos) y de los acuerdos pendientes; se añaden al final de la lista tras revisarlos.
- **En todas las citas** (menos Te escoti y lo protegido): «Prepausar punts» con alumnado (sus registros y acuerdos
  pendientes) y «Prepausar punts» de orden del día en Claustre, Cicle, Mentoria… (las 3 sesiones anteriores del mismo
  tipo y sus Ahèrs pendientes). El informe trimestral usa también las evaluaciones e informes anteriores del alumno
  como contexto. El contexto que se envía también se ve y se puede editar antes de enviar.
- **Te escoti** (Sergio, 29/11/2026): solo «Melhorar» y «Corregir er aranés» en los campos de la hoja, sin proponer puntos ni sugerencias. Anonimizado (también el alumnado de otros cursos) y revisado antes de enviar.
- **Comprobación de privacidad** (Sergio, 29/11/2026): además de nombres, teléfonos, correos y DNI, las contraseñas y correos del ordenador del alumnado se cambian por `[CONTRASENHA]` aunque aparezcan escritos en el texto, y no se restituyen al volver. Lo único que sale del aparato es el texto y el contexto que el tutor ve en la pantalla de revisión (`demanarIA`: tarea, texto, contexto); el servidor no lee la base de datos.
