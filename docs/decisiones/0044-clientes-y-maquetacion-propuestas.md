# 0044 — Registro de clientes y maquetación de las propuestas en A4

- Estado: aceptada
- Fecha: 2026-12-13

## Contexto

En los presupuestos y facturas (decisión 0043) los datos del cliente se escribían en cada documento y solo se
recordaban los del último documento con ese nombre. Hacía falta poder registrar los clientes y consultarlos.
Además, en la propuesta de proyecto las imágenes iban de dos en dos en marcos fijos: con cinco imágenes ocupaban la
primera página y el presupuesto quedaba solo en la segunda, con mucho espacio vacío.

## Decisión

- Nuevo tipo de fila `cliente` (`ClienteRegistrado`) en la tabla `facturacion`: se cifra y sincroniza como las demás, solo
  en Ahèrs. Pestaña «Clientes» en «Presupuestos y facturas» con la ficha de cada uno y sus documentos.
- Al guardar un documento su cliente se registra o se completan sus datos (`registrarCliente`): los datos que trae el
  documento mandan y los que no trae se conservan. El documento guarda una copia de los datos y el `id` del cliente:
  cambiar la ficha no cambia los documentos ya hechos (una factura enviada no debe cambiar). Borrar un cliente tampoco.
- Los documentos de antes, sin `id`, se asocian al cliente por el nombre.
- Maquetación de las imágenes: una sola ocupa el ancho; dos o cuatro van de dos en dos; tres, cinco o más, de tres en
  tres. Cada fila mide lo que piden sus imágenes (con un máximo) y cada marco se ajusta a su imagen. Se calcula lo que
  ocupa el resto (tabla, totales, pago, notas, despedida y firma): si encogiendo las imágenes hasta el 60 % cabe todo en
  la página, se encogen lo justo; si no, el presupuesto pasa entero a la página siguiente y las imágenes crecen
  (hasta el doble) para llenar la suya.
- La firma ocupa hasta 200 × 120 puntos (antes 170 × 70) para que quepa una firma con sello, que es casi cuadrada.

## Consecuencias

- Los datos de los clientes están solo en los aparatos de Ahèrs, cifrados; nada en el repositorio.
- Dos clientes con el mismo nombre se tratan como uno al registrarlos desde un documento sin `id`: si hiciera falta
  distinguirlos, hay que cambiar el nombre de uno en su ficha.
