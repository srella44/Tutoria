# 0045 — Tamaño y orden de las imágenes de la propuesta, a elección

- Estado: aceptada
- Fecha: 2026-12-13

## Contexto

La maquetación automática de las imágenes de la propuesta de proyecto (decisión 0044) no siempre es la que se quiere:
a veces una imagen debe destacar a todo el ancho y otras pueden ir pequeñas.

## Decisión

- Cada imagen (`ImagenDocumento`) puede tener `tamano`: `pequena` (un tercio del ancho), `mediana` (la mitad) o
  `grande` (todo el ancho). Sin él, toma el ancho automático según cuántas imágenes haya (una: todo; dos o cuatro: la
  mitad; si no, un tercio).
- Las imágenes van por orden en filas mientras sus anchos quepan (`repartirFilas`, con pruebas); una fila que no
  llena el ancho va centrada. El alto de cada fila es el que piden sus imágenes, con un máximo según el tamaño.
- Si se ha elegido el tamaño de alguna imagen, no se encogen ni agrandan solas para encajar la página: se respeta lo
  elegido. Con todas en automático sigue el ajuste de la decisión 0044.
- En el editor, las imágenes se muestran con las mismas filas y anchos que en el PDF. Al tocar una aparecen su tamaño,
  «Antes», «Después» y «Quitar la imagen».

## Consecuencias

- Con tamaños grandes la propuesta puede ocupar más páginas: es decisión de quien la hace.
