# 0052 · Navegación de Ahèrs y acceso al generador

## Contexto

El desplegable de tareas ocultaba las áreas en el móvil. Para crear una factura sin encargo hacía falta conocer el acceso dentro de Pretzhet.

## Decisión

Ahèrs tiene su propia barra con seis enlaces dentro de `/ahers/`. Conserva las direcciones `?s=…`, `?ver=ajustes` y `?ver=facturas`. Presupuestos y Clientes usan el parámetro opcional `tipo`. El acceso inferior a Facturas lo quita para que «Nueva factura» vuelva a estar a la vista. Los enlaces con `nuevo` y `de` siguen abriendo el editor desde un encargo y se limpian al entrar.

La barra ocupa su espacio debajo de la zona desplazable y respeta el margen inferior del dispositivo. Los editores a pantalla completa conservan sus propios botones. El arrastre usa los límites de la lista visible.

## Consecuencias

La sección y el enlace seleccionado proceden de la misma dirección. Se mantienen los recuentos de tareas abiertas aunque haya filtros. El alta rápida conserva su título y su área en memoria al cambiar de sección. Se mantienen intactos el cifrado, la numeración, la sincronización y la separación entre Ahèrs y TUTOR-ia.
