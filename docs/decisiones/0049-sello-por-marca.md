# 0049 — Un sello por marca y elegir con qué se firma cada documento

- Estado: aceptada
- Fecha: 2026-12-13

## Contexto

El emisor tenía una sola firma para todos los documentos. Cada marca (Ink, Làser, Digitau…) tiene ahora su propio
sello con su color, y se quiere elegir en cada documento con cuál se firma.

## Decisión

- `MarcaEmisor.firma`: sello o firma propia de la marca (PNG reducido a 400 px, como la firma general). Se sube en
  «Tus datos», debajo de cada marca.
- `DocumentoVenta.firmaId`: «emisor» (la firma general), el id de una marca (su sello) o «ninguna». Sin valor es
  **automática**: el sello de la marca del documento o, si no tiene, la firma general (`firmaDe` en
  `src/lib/facturacion.ts`, con pruebas). Si la elegida ya no existe, vuelve a la automática.
- En el editor del documento, «Firma» muestra en miniatura las opciones: Automática, General, el sello de cada marca y
  Sin firma. Solo aparece si hay alguna firma subida. La factura hecha de un presupuesto conserva su elección.
- La caja de la firma en el PDF pasa de 170 × 70 a 200 × 115 puntos para que un sello redondo se lea (unos 4 cm).

- Con marcas, «Tus datos» ya no pide la firma general: solo aparece si no hay ninguna marca o si ya había una
  (para poder quitarla). Una firma general antigua se sigue usando y se puede elegir como «General».

## Consecuencias

- La fila del emisor crece con cada sello (unos pocos KB por imagen), cifrada y sincronizada como siempre.
- Una firma alargada sin sello sigue cabiendo por ancho, así que apenas cambia de tamaño.
