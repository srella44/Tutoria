# 0046 — Recargar una vez si la app se abre sin estilos

- Estado: aceptada
- Fecha: 2026-12-13

## Contexto

Justo después de publicar una versión, Ahèrs se abrió en el iPhone sin hoja de estilos: funcionaba pero se veía como
un documento sin formato. La causa más probable es una mezcla de versiones en ese momento: la página se pide primero a
la red (decisión 0031) y sus archivos pueden ser de otro despliegue o no estar en la caché del service worker. Con
recargar se arregla, pero la usuaria no tiene por qué saberlo.

## Decisión

- Al abrir TUTOR-ia o Ahèrs (`src/lib/vigilarEstilos.ts`), un segundo después del evento `load` se comprueba que la hoja
  de estilos se ha aplicado (existe la variable `--color-bg`). Si no, se recarga la página una sola vez por sesión
  (marca en `sessionStorage`), para no entrar en un bucle si el fallo fuera otro.

## Consecuencias

- Si los estilos siguen sin llegar tras la recarga (por ejemplo, sin conexión y sin copia guardada), la app se ve sin
  formato hasta la siguiente vez que se abra.
