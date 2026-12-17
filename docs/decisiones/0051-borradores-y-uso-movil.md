# 0051 · Borradores de captura y facturación

## Contexto

Cerrar la captura podía hacer perder una nota. En Ahèrs una factura vacía podía ocupar un número. Los dos borradores necesitan un tratamiento distinto.

## Decisión

- TUTOR-ia conserva una captura con texto por curso en la tabla local `meta`. La cifra con la llave de datos y el contexto `captura:<curso>`. Las escrituras y el borrado se ejecutan en orden y la actualización de la app espera a que acaben. Solo se ofrece el tipo hasta que se elige continuar. Sin llave no se escribe el texto.
- El borrador local se elimina al guardar, al vaciar el texto, al descartarlo expresamente o al sustituir los datos. No forma parte de las colecciones que se exportan o sincronizan. Las actas mantienen su propio mecanismo de guardado y su bloqueo al firmar.
- Ahèrs guarda la factura en la colección cifrada de facturación con `borrador: true` y número vacío. Al volver a abrirla se propone el número disponible de ese año. Se conserva el identificador, también si se inició desde un presupuesto. La emisión es explícita. Los borradores no generan PDF ni suman importe facturado.

## Consecuencias

No hay migración. Las facturas anteriores siguen siendo definitivas. La validación del número se hace sobre los documentos disponibles en ese dispositivo. No se reserva una serie en el servidor ni se cambia el alcance fiscal de la herramienta.
