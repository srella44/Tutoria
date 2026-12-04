# 0030 · Barra inferior permanente y pòst-its en Inici

**Estado:** aceptada · 2026-12-01 · sustituye en parte a las decisiones 0003, 0006 y 0020 (Inici sin barra)

## Contexto
Inici era una pantalla de botones grandes sin barra inferior; para cambiar de sección había que volver a Inici.
El tutor quiere la barra siempre a mano y usar Inici para recordatorios muy visuales.

## Decisión
- Móvil: barra inferior siempre visible, también en Inici: Alumnat · Amassades · **+** · Claustre · Agenda.
  A Inici se vuelve tocando el logo (el reloj de la marca en la cabecera de cada sección; el logotipo entero en Inici).
- Inici deja los botones de sección y muestra: horario (Ara / Dempús), pòst-its y lo de hoy (Aué).
- Los pòst-its son `Aher` con `clase: 'postit'`, `color` y `alumnoId` opcionales: se cifran y sincronizan como el resto,
  sin tabla nueva. No aparecen en la Agenda ni en Apunts.
- Se crean con el «+» (primera opción de la captura) o desde el hueco vacío de Inici; se quitan con la marca de hecho
  (`completado`) y se editan o eliminan tocándolos. Se ven 6 y «Veir toti» muestra el resto.
- Privacidad: en Inici, del alumno vinculado solo se muestran las iniciales.
- Pendiente: pòst-its protegidos (texto oculto) cuando exista el desbloqueo extra de los registros protegidos.
- El «+» se abre siempre en la pantalla de elegir tipo (ya no recuerda el último usado), para ver todas las opciones, también Amassades y Claustre. Excepciones: desde la ficha de un alumno (Observacion) y desde el hueco vacío de pòst-its (Pòst-it).
