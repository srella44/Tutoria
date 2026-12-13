# 0050 — Contraer las tarjetas largas en Ahèrs

- Estado: aceptada
- Fecha: 2026-12-13

## Contexto

Un encargo con muchas cosas que hacer y notas ocupa media pantalla y obliga a desplazarse mucho para ver los demás.

## Decisión

- `plegado?: boolean` en `Quehacer` y en `Aher`. Se guarda y se sincroniza con la tarea, así que se queda contraída
  al recargar y en los otros aparatos.
- La tarjeta lleva un botón con una flecha (44 px, `aria-expanded`) cuando tiene cosas que hacer o notas (las del
  cole, cuando tienen cosas que hacer). Contraída, en lugar de la lista y las notas muestra un resumen:
  «☑️ hechas/total · cosas que hacer · 📝 notas». El título, la entrega, el estado y el botón de avanzar siguen a la vista.
- Las tarjetas compactas del tablero no cambian: ya no muestran la lista.

## Consecuencias

- Una tarea contraída se edita igual (el editor lo muestra todo); la flecha la vuelve a abrir.
