# 0048 — Ordenar las tareas de Ahèrs arrastrándolas y por importancia

- Estado: aceptada
- Fecha: 2026-12-13

## Contexto

En Ahèrs las tareas salían siempre por fecha de entrega y, sin ella, la más nueva primero. Se quiere ponerlas en el
orden que uno decida, arrastrándolas, y también verlas por importancia.

## Decisión

- `Quehacer` y `Aher` (tareas del cole) tienen `orden?` (menor, más arriba) e `importancia?` (3 alta, 2 media, 1 baja).
  Se cifran y sincronizan como el resto de la fila; la Agenda de TUTOR-ia no los usa.
- Tres modos en la lista: **Mi orden** (por `orden`; lo que aún no lo tiene, como lo nuevo, va arriba y, entre iguales,
  el orden de antes), **Importancia** (grupos por importancia y, dentro, mi orden) y **Entrega** (el orden de antes).
  El modo se recuerda en el aparato (`localStorage`, solo la preferencia).
- Arrastrar (`src/lib/useArrastre.ts`, sin dependencias nuevas): se coge por el asa ⠿ con eventos de puntero
  (dedo y ratón), la tarjeta sigue al dedo, una raya mandarina marca dónde caerá y la página se desplaza sola cerca
  de los bordes. Con el teclado, las flechas suben o bajan la tarjeta. No se arrastra en «Entrega» ni en el tablero.
- Al soltar se mueve la tarea en el orden de **todas** las de la colección (`mover` en `src/lib/ordenar.ts`, con
  pruebas) y se renumera; así el orden se mantiene al cambiar de sección, buscar o filtrar. Solo se guardan las filas
  que cambian.
- En «Importancia», la tarea soltada sobre otra toma su importancia: arrastrar a la zona «Alta» la hace alta.

## Consecuencias

- Un arrastre puede cambiar el `orden` de muchas filas y sincronizarlas todas; con decenas de tareas no importa.
- Los fijados siguen arriba en «Mi orden»; en «Importancia» mandan los grupos.
- Para soltar en un grupo de importancia vacío hay que elegir la importancia en el editor.
