# 0047 — Revisión del aranés pendiente (diciembre de 2026)

- Estado: aceptada
- Fecha: 2026-12-13

## Contexto

Se habían ido acumulando en `docs/pendientes.md` textos en aranés sin validar: Ahèrs (presupuestos y facturas,
pendientes, entregas y avisos), el modo firma, la actualización obligatoria, el enlace con Scenaris, las rúbricas de
Word, los textos de la IA, los pòst-its, el informe (decisión 0036) y las notas finales (decisión 0038).

## Decisión

- Se reunieron los 405 textos en una hoja de cálculo (sección, aranés actual, castellano, corrección, clave) y se
  revisaron uno a uno.
- Se aplican las 82 correcciones en `src/lib/i18n.tsx` tal como vienen de la revisión; los otros 323 textos quedan
  validados sin cambios.
- El aviso de facturación (`fcVerifactu`) cambia de sentido en la revisión: ya no da la fecha de VERI*FACTU, sino que
  dice que el programa no está adaptado al Reglamento de los sistemas informáticos de facturación (RRSIF). El texto en
  castellano se ajusta para decir lo mismo.
- Los criterios de vocabulario que salen de la revisión se apuntan en `docs/pendientes.md` (3.ª tanda) para los
  textos nuevos.

## Consecuencias

- Las instrucciones de la IA de `functions/api/ia.ts` y los nombres de las áreas de `src/lib/notes/arees.ts` no
  entraron en la hoja y siguen pendientes.
- Los tests que buscan botones por su texto en aranés (modo firma) se actualizan con los textos nuevos.
