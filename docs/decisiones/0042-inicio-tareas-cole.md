# 0042 — Las tareas del cole, en Inicio y con el mismo estado que en Ahèrs

- Estado: aceptada
- Fecha: 2026-12-12

## Contexto

Las tareas del cole se comparten entre TUTOR-ia y Ahèrs (decisión 0040). En Ahèrs se ven como tarjetas con
Pendiente · Iniciado · Completado; en TUTOR-ia solo aparecían en Inicio si tenían fecha de hoy (tira Aué), y si
no, al fondo de Agenda › Anotacions. Una tarea creada en Ahèrs sin fecha parecía no haber llegado.

## Decisión

- Inicio de TUTOR-ia tiene una sección **Cole**, debajo de Aué, con todas las tareas del cole sin terminar:
  primero las que tienen fecha (la más cercana arriba) y después las que no.
- Cada tarea usa la misma tarjeta que Ahèrs (`src/components/TarjetaCole.tsx`, compartida por las dos apps),
  con sus pasos y Pendiente · Iniciado · Completado. Tocar el título abre el editor de la Agenda.
- La tira Aué deja de repetir esas tareas; sigue con amassades, anotaciones, fechas y Google Calendar de hoy.
- Al marcar Completado, la tarea sale de Inicio, como en Ahèrs; se sigue viendo en la Agenda.

## Consecuencias

- Lo que se marca en una app se ve en la otra con la sincronización de siempre: el estado (`iniciado`,
  `completado`) va dentro de la fila cifrada del Ahèr.
- No hay textos nuevos: se usan los de Ahèrs (`mpCole`, `mpEstadosSimples`) y `agenda`.
