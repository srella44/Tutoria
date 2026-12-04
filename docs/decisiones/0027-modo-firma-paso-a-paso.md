# 0027 · Mòde firma paso a paso

**Estado:** aceptada · 2026-12-04 · modifica la 0016 (modo firma)

## Contexto
El modo firma mostraba el PDF pequeño en un iframe y las casillas de firma debajo, todo en una sola pantalla. En el iPad
la familia no leía bien el acta, las casillas eran pequeñas y no quedaba claro cuándo se había terminado.

## Decisión
- Ceremonia en tres pasos con indicador «Lectura · Firmes · Confirmar», según la maqueta aprobada:
  lectura del acta como hoja HTML a tamaño de lectura (mismos datos que el PDF; el PDF rellenado sigue en «Veir eth PDF
  original»), una pantalla entera por firmante y una pantalla de confirmación con las firmas colocadas.
- Al confirmar (o con «Acabar» en cualquier momento) se pasa a una pantalla de PIN a pantalla completa con teclado
  numérico. Sigue usando `useCerradura().verificarPin` y el bloqueo del botón «atrás»; además la app de debajo queda `inert`.
  Con 4 cifras o más el PIN se prueba en silencio (el PIN tiene de 4 a 8 cifras y su longitud no se guarda).
- Sin huellas, códigos ni verificaciones a la vista de la familia: la huella sigue solo en el acta definitiva (paso PDF).
- El modelo de datos no cambia: `firmas` del borrador sigue siendo un array de PNG (data URL, 640 × 200). La superficie
  grande recorta el trazo y lo encaja en ese tamaño, así el PDF y los borradores guardados siguen funcionando.
- Lógica de pasos pura en `src/lib/ceremoniaFirma.ts`; primeras pruebas automáticas del proyecto con Vitest
  (`npm test`; jsdom y Testing Library para los componentes).
- Siempre tema claro (decisión 0007): sin modo oscuro.

## Consecuencias
Las firmas nuevas llenan mejor la casilla del PDF que las de la superficie antigua. Las casillas pequeñas del paso «Firmes»
de la reunión (`FirmaPdf`) se mantienen para que el tutor pueda firmar sin entregar el iPad.
