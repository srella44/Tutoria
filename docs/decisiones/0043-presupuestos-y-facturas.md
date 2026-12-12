# 0043 — Presupuestos y facturas de Pretzhet en Ahèrs

- Estado: aceptada
- Fecha: 2026-12-12

## Contexto

Los encargos de Pretzhet ya tienen cliente, cosas con cantidad y precio, precio de venta y cobrado (decisión 0039).
Hacía falta sacar de ahí un presupuesto o una factura en PDF para mandarlos al cliente desde el iPhone.

## Decisión

- Página «?ver=facturas» de Ahèrs (como «?ver=ajustes»): lista de facturas y presupuestos por año, «Tus datos de
  facturación» y editor. Se entra desde la sección Pretzhet y desde cada encargo («Hacer un presupuesto», «Hacer la
  factura»), que abre el editor relleno con el cliente y sus cosas con precio (o el título y el precio escrito a mano).
- Tabla nueva **`facturacion`** con tres tipos de fila: los documentos (`DocumentoVenta`), una única fila `emisor`
  (`DatosEmisor`) y las imágenes de las propuestas (`ImagenDocumento`). Se cifra y sincroniza como las demás, pero **solo en Ahèrs**: TUTOR-ia no la descarga ni la sube
  (igual que `quehaceres`, decisión 0040).
- Numeración por tipo y año: `P2026-001`, `F2026-001`. Se propone la siguiente de la serie y se puede cambiar, pero
  no se guarda un número repetido del mismo tipo.
- Cálculo en céntimos (`src/lib/facturacion.ts`, con pruebas). Por defecto el IVA se suma al precio (como en las
  facturas de Pretzhet hasta ahora); con «Los precios ya llevan el IVA» el total es la suma de cantidad × precio y la
  base sale de él. La retención de IRPF, opcional, se resta de la base. En el PDF los precios por unidad e importes van
  sin IVA (hasta cuatro decimales en el precio por unidad para que cuadre), con base, IVA, IRPF y total.
- El PDF se genera en el aparato con pdf-lib (Helvetica, A4) y se comparte con la hoja del iPhone (`navigator.share`) o,
  si no se puede, se descarga. Lleva la despedida y la firma del emisor y, en las facturas, «Pago en N días».
- **Marcas**: el emisor tiene varias (`marcas`: nombre, logo y color), una por cada línea de negocio (Ink, Làser,
  Digitau…). Al subir un logo se recorta el blanco sobrante y se saca su color dominante (`src/lib/logos.ts`, con
  pruebas); nombre y color se pueden cambiar. Cada documento guarda su `marcaId` y se elige en un desplegable; un
  documento nuevo lleva la marca del último documento de ese cliente. El PDF usa el logo y el color de la marca (con texto
  oscuro sobre colores claros como el amarillo o el cian). Los logos los sube cada uno en la app: no están en el repositorio.
- **Propuesta de proyecto**: un presupuesto puede llevar imágenes del diseño (filas `imagen` de la misma tabla, reducidas
  a 1200 px en JPEG). Con imágenes, el PDF se titula «Propuesta de proyecto» y las muestra antes del presupuesto.
- Cada documento tiene su lengua (aranés o castellano) para los textos del PDF, con la del emisor por defecto.
- Un presupuesto se convierte en factura con un toque (mismas líneas y cliente, número y fecha nuevos, `presupuestoId`).

## Consecuencias

- Los datos fiscales del emisor y de los clientes no están en el repositorio: se escriben en la app y viajan cifrados.
- **VERI*FACTU**: según lo último conocido, los autónomos tendrán que facturar con software adaptado (registro
  encadenado, QR, envío a la AEAT) desde julio de 2027. Estas facturas no cumplen ese reglamento; la app lo avisa y
  queda en `docs/pendientes.md` decidir antes de esa fecha (aplicación de la AEAT, programa adaptado o adaptar Ahèrs).
- Las facturas se pueden editar y borrar. Una factura ya enviada no debería cambiarse: si hay un error, lo correcto
  es una factura rectificativa (no implementada).
