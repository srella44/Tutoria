# Pendientes

## Ahèrs · Facturación y ventas

- [x] Probar el acceso directo, el editor de factura y la navegación de ambas lenguas entre 320 y 1366 px con datos ficticios. Comprobar borrador, número propuesto, emisor, IVA y emisión.
- [x] Cubrir meses sin cobros, cambio de año, material sin indicar, pérdidas y separación de saldos pendientes. Conservar el acceso al histórico desde Todo y Pretzhet.
- [ ] Validar en aranés «Mes actuau», «Ahèrs crubadi sense còst indicat», «Pendent de crubar de toti es mesi», la explicación del beneficio, «Opcions deth document», «Impòsti e totau», «Revisa» y «Prèsta entà eméter».
- [ ] Revisar el teclado decimal y la posición del total en iPhone y iPad físicos al editar varias líneas.

## Uso diario de TUTOR-ia (decisión 0053)

- [x] Actualizar Inicio con el horario, las siguientes sesiones y accesos a observaciones y pósits. Mostrar las citas de hoy antes de los recordatorios.
- [x] Anotar desde el listado de alumnos y desde citas pendientes. Comprobar el destinatario de borradores recuperados y proteger las reuniones privadas.
- [x] Probar en los dos idiomas los cambios de vista, la búsqueda y el menú de Alumnado en móvil y tableta con datos ficticios.
- [ ] Verificar el teclado, el bloqueo y el cierre de la hoja «Mès» en un iPhone y un iPad físicos.

## Navegación de Ahèrs (decisión 0052)

- [x] Acceso a las cuatro áreas, Todo y Facturas en la barra inferior, con recuentos y «Nueva factura» al principio de la pantalla.
- [x] Comprobar ambos idiomas, el enlace directo, la factura desde un encargo y el alta rápida al cambiar de sección con datos de prueba.
- [ ] Confirmar en iPhone y iPad físicos el margen del gesto inferior y la vuelta a la lista al cerrar el teclado de la app instalada.

## Revisión móvil (decisión 0051)

- [x] Separar borradores y facturas emitidas, incluir Cole en el tablero y en el alta rápida, destacar vencidos y hoy y permitir deshacer el último cobro.
- [x] Simplificar la captura, recuperar el texto cifrado, abrir las notas de reunión sin plantilla y ajustar cabeceras y pie en móvil.
- [ ] Contrastar en un iPhone físico el teclado de la captura y los selectores de fecha de las dos apps.

## Validación del aranés (Sergio)

- [ ] TUTOR-ia. Validar «Fiches», «Escafar era cèrca», «Naua», el final de las clases, la agenda vacía y la advertencia de borrado de reuniones (`vistaFichas`, `limpiarBusqueda`, `citaNuevaCorta`, `finClasesHoy`, `sinEventosHoy`, `confirmarBorrarCita`).
- [ ] Ahèrs. Revisar los mensajes separados para las dos listas vacías en «Factures» y «Pressupòsti» (`fcSinFacturas` y `fcSinPresupuestos`).
- [ ] TUTOR-ia. Revisar «Triar alumnes» (Elegir alumnos), «Agèr» (Ayer), «I a un brolhon pendent.» (Hay un borrador pendiente), «Vòs eliminar eth brolhon?» (¿Quieres borrar el borrador?), «Non s’a pogut daurir eth brolhon.» (No se ha podido abrir el borrador) y «Non s’a pogut enregistrar eth brolhon. Còpia eth tèxte abans de barrar.» (No se ha podido guardar el borrador. Copia el texto antes de cerrar).
- [ ] Ahèrs. Revisar «Aué» (Hoy), «Vençudi» (Vencidos), «Filtres» (Filtros), «Des·hèir» (Deshacer), «Non i a cap de resultat.» (Sin resultados), «Brolhon / Brolhons» (Borrador / Borradores), «Enregistrar brolhon» (Guardar borrador), «Eméter factura» (Emitir factura), «Numèro prepausat» (Número propuesto) y los avisos de numeración y requisitos en `src/lib/i18n.tsx` (`fcAvisoBorrador`, `fcRequisitos`).

- [x] 2026-11-27: validados y aplicados firmas y actas, PIN y cerradura, sincronización y copias, autorizaciones, horario, ajustes y Aué. Vocabulario unificado en toda la interfaz: carrèu, chifrar, emprenta, papèr, aparelh, emplegar, aplicacion, escafar, enregistrar.
- [x] 2026-11-27 (2.ª tanda): hoja oficial, borrador, citas, puntos, actas, Ahèrs, historial, Google Calendar, banco privado. Criterios: firma/firmes/firmar/firmat (no «signatura»), mercar, enregistrar (datos), triar, descargar, classa, d’auti; «guarda-la» solo para conservar algo físicamente.
- [x] 2026-12-13 (3.ª tanda, hoja de revisión): 405 textos revisados (Ahèrs, Mòde firma, actualización, Scenaris, rúbricas, IA, pòst-its, informe y notas finales); 82 corregidos y aplicados (decisión 0047). Criterios: «pressupòsti» (plural), «coma» (no «com»), «enviar» (no «mandar»), «Torna a ensajar» (no «Torna-i»), «donades» (no «dades»), «ahíger» (no «afegir»), «Eliminar» (no «Esborrar»), «a compdar de», «Següent», «Liejent», «ua huelha de calcul», «Alumne/a», «tutor o tutora», «Automatica» (no «Auto»), «IA» con artículo («Brolhon dera IA», «Prepausa dera IA»).
- [x] 2026-12-13 (4.ª tanda, hoja de revisión): 47 textos (ordenar e importancia, sellos por marca, calendarios de Google, áreas de las notas finales e instrucciones de la IA); 12 corregidos y aplicados. Criterios: «Cap» (ninguna), «Carga» (subir un archivo), «mèrca» en los textos de los sellos, «Calendaris visibles», «hèts» (no «fets»), «donades» (no «dades»), «ne» en negativas («ne nòms»), «airau» (área) en la instrucción de notas, «ton» y «longada».

- [x] Validar los textos nuevos del **Mòde firma paso a paso** (2026-12-04, decisión 0027): «Lectura», «Confirmar», «Acta d’amassada damb era familha», «Acta deth T’escoti», «Alumne», «Aspèctes tractats», «È liejut era acta» (grafía pedida por Sergio), «Lejatz era acta enquia era fin abans de firmar.», «Veir eth PDF original», «Tornar ara acta», «Firma anteriora», «Tornar a començar», «Seguent: confirmar», «Firma N de M», «Firmatz damb eth dit ena linha.», «Era firma s’afegirà ara acta d’aguesta amassada e non se pòt utilizar entà d’auti documents.», «Tot ei a punt?», «Repassatz es firmes. Quan confirmetz, era acta quedarà firmada e era aplicacion tornarà ath tutor/a.», «Firmada eth … a les …», «Corregir ua firma», «Tòca era firma que vòs corregir.», «Confirmar e tornar ath tutor/a», «Firmes hètes. Gràcies.», «Tornatz er iPad ath tutor/a. Era acta firmada se guarde ena aplicacion.», «Esborrar». Ojo: «utilizar» convive con «emplegar». **Revisado en la hoja de revisión (13/12/2026) y aplicado (decisión 0047).**
- [x] Validar los textos nuevos de la **actualización obligatoria y el aviso de instalar** (2026-12-04, decisión 0031): «Ia ua version naua dera aplicacion», «Entà seguir, cau actualizar era aplicacion.», «Es cambis son enregistradi.», «Actualizar ara», «Actualizant…», «Acabant d’enregistrar…», «Era version naua encara s’està publicant: se tornarà a ensajar soleta.», «Installa TUTOR-ia en aguest aparelh», «Ahig-la ara pantalha d’inici: se daurirà coma ua aplicacion, a pantalha complèta.», «Tòca eth boton Compartir dera barra de Safari.», «Tria «Añadir a pantalla de inicio».», «Confirma damb «Añadir».», «Er aparelh escriu aguestes opcions ena sua lengua.», «En iPhone e iPad, cau emplegar Safari.», «Tòca «Installar» e confirma.», «Tòca eth menú ⋮ deth navegador (amont, a man dreta).», «Tria «Instalar aplicación».», «Installar», «Ara non», «Non tornar a mostrar». Dudas: «pantalha», «enregistradi», «ensajar», «amont, a man dreta». Las opciones entre comillas en castellano son las del propio teléfono (salen en su idioma). **Revisado en la hoja de revisión (13/12/2026) y aplicado (decisión 0047).**
- [x] Validar los textos nuevos del **enlace con Scenaris y los informes de toda la clase** (2026-12-04, decisión 0032): «Scenaris», «Enllaç damb Scenaris», «Empega era clau d’enllaç que as creat en Scenaris (Eth mèn perfil › Enllaç damb Tutoria). Tutoria sonque liegerà, sense cambiar arren, es scenaris, es nòtes dera rubrica e es informes dera tua tutoria.», «Clau d’enllaç», «Era clau comence per «scn_» e a 47 caractèrs.», «Ensajar e enregistrar», «Sincronizar ara», «Desconnectar», «S’eliminen d’aguest quasèrn era clau e es donades de Scenaris. Es brolhons ja acceptadi demoren.», «Connectat», «Darrèra lectura», «alumnes», «Era clau non ei vàlida o s’a revocat en Scenaris.», «Massa intents. Torna-i en quauqui minuts.», «Sense connexion damb Scenaris.», «Scenaris non a responut coma calie. Torna-i dempús.», «Assignar er alumnat», «Cada alumne de Scenaris damb eth sòn alumne de Tutoria. Es qu’an eth madeish nòm e grop s’assignen soleti; es autes, tria-les aciu. Se recòrden.», «sense assignar», «Assignadi», «Non ei en Tutoria», «Triar…», «Suggeriment», «Encara non i a donades de Scenaris entad aguest alumne.», «Connecta Tutoria damb Scenaris en Ajustes › Enllaç damb Scenaris.», «Aguest alumne encara non ei assignat a cap alumne de Scenaris.», «Torn», «Punts fòrts», «A trabalhar», «Comentari des mèstres», «Tèxte entàs familhes», «Estat der informe», «sense avaloracion encara», «indicadors avaloradi», «Evidéncies de Scenaris», «Trimèstre de Scenaris», «Preparar es informes de tota era classa», «Era IA prepare un brolhon entà cada alumne, un darrèr der aute. Tu les revises un per un: arren s’aplique sense que l’acceptes.», «Observacions des deth», «Incloure es evidéncies de Scenaris», «Revisar çò que s’enviarà», «Aguest ei eth tèxte anonimizat de cada alumne. Daurís-lo entà veir-lo o cambiar-lo. Non s’envie arren enquia que confirmes.», «Confirmar e preparar», «preparats», «de», «era rèsta deman», «Contunhar», «Preparant…», «Següent», «Acceptar», «Tornar a generar», «Ometre», «Acceptat», «Omés», «En cua», «Non s’a pogut preparar», «Acabar e descartar era cua», «Es brolhons que non as acceptat s’eliminen. Es acceptadi ja son ena fiche de cada alumne.», «S’a arribat ath limit gratuït d’aué: era cua tornarà a començar deman (o tòca «Contunhar»).», «I a ua cua de brolhons en cors», «Informe trimestrau», «Començar», «Toti es brolhons son revisadi.», «Tornar». Cambiado según el glosario: «Borrador d’avaloracion» → «Brolhon d’avaloracion». **Revisado en la hoja de revisión (13/12/2026) y aplicado (decisión 0047).**
- [x] Validar los textos nuevos de las **rúbricas de Scenaris importadas de Word** (2026-12-04, decisión 0034): «Importar rubriques de Scenaris (Word)», «Tria es documents Word (.docx) des rubriques, o eth .zip baishat de Google Drive damb ua carpeta per alumne. Era aplicacion les liég en aguest aparelh (non se carguen en cap servidor), cerque eth nòm de cada alumne e te mòstre çò que tròbe abans d’enregistrar. Era rèsta de fichèrs (fòtos…) non se liegen.», «En aguesti fichèrs non i a cap rubrica de Scenaris.», «Importar N rubriques», «Hèt: N rubriques importades.», «Importat», «sense rubrica», «marques», «Trimèstre», «1èr trimèstre», «2au trimèstre», «3au trimèstre», «Sense marques: s’enregistre coma hèt, sense rubrica.», «I a marques mès non i a nòm de scenari. Non s’importen, senon qu’escrigues eth nòm.», «Nòm deth scenari», «Dues «x» en un indicador: aguest indicador non s’importe», «Scenari desconeishut: s’enregistre coma ei escrit.», «Aguest alumne ja a eth … importat.», «Remplaçar», «Un aute document va tanben entad aguest alumne e trimèstre.», «Editar es scenaris», «Ahíger scenaris a man», «Scenari de cada torn, sense rubrica. Deisha-lo vuet entà trèir-lo.», «damb rubrica», «Eliminar aguest trimèstre importat», «S’eliminen es scenaris e era rubrica importadi d’aguest trimèstre. Çò de Scenaris non cambie.», «Tanben i a scenaris importadi entad aguest trimèstre; se mòstre çò de Scenaris.». **Revisado en la hoja de revisión (13/12/2026) y aplicado (decisión 0047).**
- [ ] Rúbricas de Word (decisión 0034): importar el .zip real del 1.er trimestre en producción, elegir a mano la carpeta con nombre ambiguo y revisar en la ficha el T1 «Importat».
- [ ] Enlace con Scenaris: probar en producción con la clave real del tutor (crear la clave en Scenaris y empegarla en Tutoria) y revisar la calidad de los informes de la clase con datos reales.
- [ ] Gemini (decisión 0033): crear la clave en Google AI Studio en un proyecto **sin facturación** (no activarla nunca), añadir `GEMINI_API_KEY` como **Secret** en Workers & Pages › tutoria › Settings › Variables and Secrets (Production) y volver a desplegar. Después, probar «Ajuda IA» con texto ficticio y ver la nota «Gemini».
- [x] Validar los textos nuevos de la IA (decisión 0033): «Era IA ei ocupada ara. Torna-i dempús.», «Gemini sense quòta aué», «Gemini non a pogut respóner». Duda: «quòta». **Revisado en la hoja de revisión (13/12/2026) y aplicado (decisión 0047).**
- [ ] Revisar con Sergio el aranés de Gemini en informes ficticios (catalanismos que aún se escapen) y ampliar la lista del prompt si hace falta.
- [ ] Modelo de IA: cuando el token tenga permiso de Workers AI, probar en aranés con texto ficticio gemma-3-12b, mistral-small-3.1-24b y gpt-oss-20b (`IA_MODEL`), y cambiar solo si la calidad es igual (decisión 0032).
- [ ] Probar en un iPhone, un iPad y un Android reales el aviso de instalar y, tras un despliegue, la pantalla de actualización (también con el Mòde firma abierto: debe esperar a que se acabe).
- [x] [ ] Glosario: «Descargar» → «Baishar» (revisión 04/12/2026) aún no aplicado en la interfaz. (aplicado 04/12/2026)
- [x] Textos de la **Agenda**: **revisados por Sergio (29/11/2026) y aplicados** («Fixadi», «Trèir», «numèro de lista», «Arren anotat. Tòca + entà apondre ua nòta.»). Unificado con Mister: «Eliminar», «brolhon», «aué». Vocabulario común en `docs/glossari-aranes.md`.
- [x] Pendiente de comprobar: «Desfixar».

- [x] Validar los textos de **presupuestos y facturas** en Ahèrs (2026-12-12, `fc*` en `src/lib/i18n.tsx`): «Pressuposts e factures», «Pressupòst», «Pressupòst nau», «Factura naua», «Hèr un pressupòst», «Hèr era factura», «Numèro», «Valid enquiath», «Adreça», «Corrèu», «Telefòn», «Concèptes», «Concèpte», «Quant.», «Prètz», «Impòrt», «Ahíger un concèpte», «Treir aguest concèpte», «Retencion IRPF», «Es prètzi ja pòrten er IVA», «Prètzi unitaris e impòrts sense IVA.», «Basa imposabla», «Totau», «Forma de pagament», «Compartir eth PDF», «Hèt eth PDF…», «Es tues donades de facturacion», «Nòm o empresa», «Tèxte ath pè», «Cambiar eth logo», «Es tues donades», «Puja ua imatge dera tua firma», «Marques», «Ahíger ua marca (logo)», «Nòm dera marca», «Treir aguesta marca», «Puja eth logo de cada marca: se retalhe e se trè eth sòn color. En cada document tries quina i va.», «Per defècte enes documents naus», «Facturat», «Entà» (destinatario), «Pagina», «Emplena es tues donades», «Color dera marca», «Tèxte de comiat», «Dies entà pagar», «Pagament en … dies», «Projècte», «Lengua deth document», «Prepausa de projècte», «Imatges deth dessenh», «Ahíger imatges», «Treir era imatge», «Grandor en PDF», «Petita», «Mejana», «Grana», «Abans», «Dempús», «Toca ua imatge entà cambiar era sua grandor o eth sòn orde en PDF.», «Petita: un tèrç der amplada · Mejana: era mitat · Grana: tota era amplada. Auto: se repartissen soletes.», «Clients», «Client nau», «Sense NIF ni contacte», «Es sòns pressupòsts e factures», «Eliminar aguest client? Es sòns pressupòsts e factures non cambien.», «Encara non i a clients. S’apunten solets en sauvar un pressupòst o ua factura, o pòts ahíger-les ací.», «Se sauve en Clients: era auta còp se rendren solets es sòns donades.» y los textos de ayuda y del aviso de VERI*FACTU. **Revisado en la hoja de revisión (13/12/2026) y aplicado (decisión 0047).**
- [x] Validar los textos de la fecha de entrega en Ahèrs (2026-12-12, `mpEntrega*`): «Data de liurament», «Liurament» y «Era ora ei opcionau. Aqueth dia er iPhone t’avisarà (a les 9:00 se non i a ora), encara qu’era aplicacion sigue barrada.» **Revisado en la hoja de revisión (13/12/2026) y aplicado (decisión 0047).**
- [x] Validar los textos nuevos de **Es mèns pendents y avisos** (2026-12-12, `mp*` y `avisos*` en `src/lib/i18n.tsx`): «Es mèns pendents», «Escòla», «Dia a dia», las etapas «Demanat», «Dessenhat», «Començat», «Acabat», «Liurat», «Pendent nau», «Qué cau hèr?», «Icona», «Procès», «Passi», «Apondre un pas», «Avís», «Avisi», «Treir er avís», «Prètz de venda», «Còst de material», «Cobrat», «Per cobrar», «Benefici», «Vendes de», «Liurats sense cobrar», «Veir es mesi e er an», «Mercar com hèt», «Veir es acabats», «Tablèr», «As un avís: tòca entà veder-lo.», «Ahèrs» como nombre de la app, «Tanben ena Agenda de TUTOR-ia», «Damb eth madeish PIN que TUTOR-ia; damb era sonque se partatge çò dera escòla. Se ja emplegues TUTOR-ia, tria» y los textos de ayuda de los avisos. **Revisado en la hoja de revisión (13/12/2026) y aplicado (decisión 0047).**
- [x] Validar los textos de **ordenar e importancia** en Ahèrs (2026-12-13, decisión 0048): «Eth mèn orde», «Importància», «Nauta», «Mejana», «Baisha», «Sense», «Sense importància», «Tirassa entà cambiar er orde» y «Tòca e tirassa ⠿ entà méter es ahèrs en orde que vòs. En «Importància», se deishes un ahèr sus un aute, pren era sua importància.». Dudas: «tirassar» (arrastrar) y «nauta/baisha» para la prioridad alta y baja. **Revisado en la hoja (4.ª tanda, 13/12/2026) y aplicado.**
- [ ] Validar «Plegar» y «Desplegar» (botón para contraer las tarjetas de Ahèrs, decisión 0050).
- [x] Validar los textos de los **sellos por marca** (2026-12-13, decisión 0049): «Generau», «Sagèth o firma dera marca», «Puja eth sagèth», «Automatica», «Sense firma» y «Automatica: eth sagèth dera marca deth document o, se non n’a, era firma generau.». Duda: «sagèth» (sello). **Revisado en la hoja (4.ª tanda, 13/12/2026) y aplicado.**

Todos los textos en aranés del prototipo son **provisionales** y deben revisarse según la normativa del IEA:

- [x] Etiquetas de interfaz en `src/lib/i18n.tsx` (objeto `oc`), en especial: «Enregistrar» (guardar), «Registre nau», «Donades», «Tipe», «Escríuer», «Trucar», «Neishement», «Pròximes amassades», «Daurir amassada», «Toti», «Inici», «Amassada naua», «Passades», «Pendents», «Ajustaments», «Data», «Ora», «vençut», «Bon dia», «Ahèrs pendents». **Validado por Sergio (27/11/2026) y aplicado.**
- [x] Validar los nuevos textos del calendario, las amassades, Claustre y los Ahèrs, incluidas las formas de los meses. Revisar también «Cercar alumnes». **Validado por Sergio (27/11/2026) y aplicado.**
- [x] Nombres de tipos de registro (`tipoLabel.oc`). **Validados por Sergio (27/11/2026)**: «Amassada damb eth logopèda», «Mentoria», «T’escoti», «Avaloracion» (también en la pestaña de la ficha y «T’escoti en seguiment»). Sin tipos nuevos.
- [x] Días de la semana en `src/lib/fechas.ts`. **Validado por Sergio (27/11/2026) y aplicado.**
- [x] Revisar también el aranés de las observaciones, los acuerdos y las fichas ficticias de `src/data/demo.ts`. **Validado por Sergio (27/11/2026) y aplicado** (también el horario de ejemplo).
- [x] Frases frecuentes de ejemplo en `src/data/demo.ts` (sustituir por las validadas del banco de expresiones). **Corregidas por Sergio (27/11/2026)**; las ya guardadas en los aparatos se actualizan solas si no se habían editado.

- [x] Validar «Veir eth calendari» (antes «Véder») y «Ahèrs vençuts». **Validado por Sergio (27/11/2026) y aplicado.**
- [x] Validar los textos de cursos, frases y orden: «Corses escolars», «Cors nau», «Grops», «Actiu», «Passar er alumnat actiu a aguest cors», «Grop nau entar alumnat (opcionau)», «Frasa naua», «Àrea», «Ton», «Lograt», «Progrès», «Dificultat», «Prepausa», «Pujar», «Baishar», «Fet», «Ordenar per», «Nº de lista». **Validado por Sergio (27/11/2026) y aplicado.**
- [x] Validar «Ora (opcionau)». **Validado por Sergio (27/11/2026) y aplicado.**
- [x] Validar «Barrar», «Tornar a daurir», «Barrada», «Data e ora», «Estat». **Validado por Sergio (27/11/2026) y aplicado.**
- [x] Validar los textos del importador: «Importar alumnat», «Triar fichèr», «Colomnes reconeishudes», «Damb es flèches separes eth nòm des cognòms.», «Ja existís», «Importar tanben es contactes des tutors», «Localitat», «Autorizacion d’imatge», «Non se tròbe ua colomna de nòms», «Non s’a pogut liéger eth fichèr.». **Validado por Sergio (27/11/2026) y aplicado.**
- [x] Validar los textos de las altas: «Alumne nau», «Nòm», «Cognòms», «Arxivar», «Arxivats», «Tornar a activar», «Contacte nau», «Relacion», «Telefòns», «Corrèus», «Separats per comes», «Tòca un aute còp entà confirmar», «Professionaus», «Professionau nau», «Ròtle», «Servici», «Encara non i a alumnes en aguest cors.», «Castelhan» y las relaciones sugeridas («Tutor legau», «Pairin», «Mairina»). **Validado por Sergio (27/11/2026) y aplicado.**
- [x] Validar los textos de Ajustes › Donades: «Guardat en aguest dispositiu», «Començar sense exemple», «Tornar a cargar er exemple», «Se borraràn totes es donades d’aguest dispositiu.», «Donades pròpies». **Validado por Sergio (27/11/2026) y aplicado.**

- [x] Validar los textos del horario: «Orari», «Session naua», «Matèria», «Jo e era classe», «Solament jo», «Solament era classe», «Jo», «Classe», «Dies», «Ora d’inici», «Ora de fin», «Lòc», «Qui la hè ara classe», «Ara», «Dempús», «enquia», «Setmana», «Aué non i a classes.» y los textos de ayuda. **Validado por Sergio (27/11/2026) y aplicado.**
- [x] Horario: importar desde Excel en cuadrícula.
- [x] Validar «Importar orari», «Sessions liejudes», «Se substituirà er orari actuau…» y la ayuda del importador. **Validado por Sergio (27/11/2026) y aplicado.**

- [x] Validar «Religion», «Hè religion», «Marcar qui hè religion», «Tòca es alumnes que hèn religion», «Marcar ara classe», «Pendents», «Exportar PDF», «Descargar», «Marca es donades que vòs que gessen en PDF…», «Era religion ei ua donada sensibla…». **Validado por Sergio (27/11/2026) y aplicado.**

## Fase 4 · Google Calendar, icono y publicar Mister (siguiente, sesión guiada en el ordenador con Claude in Chrome)

Cuenta personal de Gmail del tutor; el centro le comparte su calendario. La app ya lee el principal y los compartidos
y escribe solo en el principal (`src/lib/googleCalendar.ts`). Falta la configuración:

- [x] Google Cloud: crear proyecto «Tutoria» (`tutoria-516122`, cuenta srella87@gmail.com).
- [x] Activar Google Calendar API.
- [x] Pantalla de consentimiento OAuth: Externo, modo de prueba, correo del tutor como usuario de prueba.
- [x] Credenciales: ID de cliente OAuth tipo «Aplicación web» («TUTOR-ia web»), origen `https://tutoria.pretzhet.app`.
- [x] `VITE_GOOGLE_CALENDAR_CLIENT_ID` en `.env.production` (es público; el panel de Cloudflare solo admite secretos porque las variables vienen de `wrangler.toml`).
- [x] Conectar en la Agenda y aceptar permisos (cuentas de prueba: srella87@gmail.com y srella@xtec.cat; selector de calendarios, decisión 0025).
- [x] Conexión permanente (decisión 0026): secreto `GOOGLE_CLIENT_SECRET` en Cloudflare, app de Google en producción, conectada.
- [x] Enviar una cita de prueba a Google, actualizarla y quitarla. **Hecho (29/11/2026): envío automático en verde salvia, probado por Sergio (decisión 0027).**
- [x] Decidir si se automatiza el envío de citas al cambiarlas (ahora es manual). **Hecho (29/11/2026): envío automático en verde salvia, probado por Sergio (decisión 0027).**

Icono del iPhone (sale una «T» porque Cloudflare Access bloquea el icono):

- [x] Zero Trust › Access › Applications: aplicación «TUTOR-ia icona» (creada el 29/11/2026) con rutas `apple-touch-icon.png`, `favicon.svg`, `manifest.webmanifest` y `privacitat.html` (política de privacidad pública que pide Google), política **Bypass › Everyone** (ver `docs/despliegue.md` §3.5).
- [x] En el iPhone: recargar tutoria.pretzhet.app y volver a añadirla a la pantalla de inicio; comprobar el icono.

Publicar **Mister** (app de entrenadores, repositorio `srella44/CONVOCATOR-ia`; pasos en su `docs/despliegue.md`):

- [x] Poner el repositorio CONVOCATOR-ia en privado antes de meter datos reales.
- [x] Cloudflare › D1: crear la base `convocatoria` y ejecutar `migrations/0001_inicial.sql`, `0002_entrenos.sql` y `0003_camps.sql`.
- [x] Pegar el id de la base en `wrangler.toml` (descomentar el bloque `[[d1_databases]]`) y subirlo.
- [x] Workers & Pages: proyecto desde GitHub, rama `main`, build `npm run build`, salida `dist`; vínculo D1 `DB`.
- [x] Secreto `CLAU_INICI` (frase solo del responsable) y volver a desplegar.
- [x] Dominio `mister.pretzhet.app` (sin Cloudflare Access: la app tiene su propio PIN).
- [x] Primera entrada: responsable y temporada 2026-2027 (U11) creados.
- [x] Histórico de cuadernU11 migrado a Mister (29/11/2026, desde CSV): temporada 2026-2027 con 28 jugadores, 4 entrenadores, 12 partidos, 16 jornadas y 1 entreno.
- [x] En el iPhone: añadir a la pantalla de inicio y comprobar el icono.
- [x] Anotacions muestra, en el día tocado, sus amassades y los eventos de Google (decisión 0023).

## Fase 3 · Reuniones (completada 2026-11-27)

- [x] Plantilla oficial guardada una vez y sincronizada; borradores sincronizados (sustituye «Unificar los borradores oficiales con la llave de datos»).
- [x] Modo firma con salida por PIN.
- [x] Acta definitiva bloqueada con versión y huella; versiones nuevas.
- [x] Acta generada por la app para las amassades sin plantilla oficial (profesionales, EAP, logopèda, auta): acta «popurrí» sin firmas, por decisión del tutor (0019).
- [x] Plantilla oficial de reunión con profesionales: no existe; se usa el acta propia «Libreta de classa».
- [x] Convertir los acuerdos del acta en Ahèrs de seguimiento al firmar (se pueden desmarcar; revisión a un mes por defecto).
- [x] Validar: «Mòde signatura», «Signatz enes caselhes…», «Acabar», «Escriu eth PIN de TUTOR-ia entà tornar ara app.», «Signatures hètes…», «Generar er acta definitiva», «Acta signada», «Er acta ei blocada…», «Version», «Version naua», «Empremta», «signat eth», «Manquen signatures…», «Sonque cau triar-la un còp…», «Aguest PDF ei massa gran…».

## Material del centro (anonimizado)

- [x] Plantilla oficial de reunión con familias (PDF recibido)
- [x] Plantilla oficial de reunión con profesionales: no existe en el centro.
- [x] Plantilla oficial de Te escoti (PDF recibido)
- [ ] Actas de ejemplo: no hay antiguas (el tutor estuvo de permiso); hará 2 este curso con la app como prueba.
- [ ] 1 evaluación y 1 informe trimestral de ejemplo, indicando el programa de origen
- [ ] 10–20 informes antiguos anonimizados para el banco de expresiones
- [ ] Confirmar cifrado de extremo a extremo (asumido como sí)

## Fase 0 · lo que queda

- [x] Probar en el iPhone real (instalar como PWA desde Safari) y anotar ajustes táctiles.
- [x] Publicar en Cloudflare Pages (`tutoria.pretzhet.app`) detrás de Cloudflare Access.
- [x] Icono PNG 180×180 para `apple-touch-icon` (`public/apple-touch-icon.png`, generado del favicon).

## Fase 2 · Seguridad y sincronización (en curso)

- [x] Cifrado AES-GCM de todos los datos en el dispositivo, PIN, bloqueo automático y clave de recuperación (decisión 0009).
- [x] Un único PIN para todos los dispositivos; unir un aparato con el PIN (decisión 0012). Face ID retirado.
- [x] Validar «Non se pòt contactar damb eth servidor…», «Ja i a ua compte de TUTOR-ia…», «Unir aguest dispositiu ara compte».
- [x] Validar «Escriu eth PIN de TUTOR-ia…», «Encara non se pòt entrar damb eth PIN…», «He desbrembat eth PIN…», «Entrar damb eth PIN».
- [x] Validar «Cifrat damb PIN», «Blocatge automatic sense usatge», «1 ora», «8 ores (tota era jornada)».
- [x] Sincronización cifrada (Pages Functions + D1), probada en local con dos dispositivos (decisión 0010). Dispositivo nuevo con la clave de recuperación.
- [x] Desplegado en Cloudflare: D1 `tutoria`, Pages `tutoria-7y6.pages.dev` desde `main`, Access («Solo Sergio») y comprobación del token en la API.
- [x] Dominio propio `tutoria.pretzhet.app` (Pages › Custom domains) protegido por la misma aplicación de Access.
- [x] Vincular por QR: descartado, a Sergio le basta con el PIN (29/11/2026).
- [x] Validar «Sincronizacion», «Activar era sincronizacion», «Sincronizar ara», «Darrèra sincronizacion», «Ja utilizi TUTOR-ia en un aute dispositiu», «Descargant es donades…».
- [x] Copia de seguridad cifrada descargable y restaurable, con prueba de restauración (decisión 0013).
- [x] Validar «Importar autorizacions», «Alumnes reconeishudi», «Non reconeishudi…», «Naua», «Ignorar», «Aplicar a», «Es caselhes vuedes…».
- [x] Validar «Autorizacions», «Autorizacion naua», «Gestionar autorizacions», «Icòna», «Òc», «Non», «A viatges», «Tostemp», «Tres opcions…», «Tòca ua tarja entà cambiar…».
- [x] Validar «Damb» (etiqueta «Damb 4au B» del horario) y la nueva ayuda del Orari: «En cada franja, en gròs çò que hès tu; dejós, mès petit, çò que hè era classe quan non ès damb era».
- [x] Comprobar en el iPhone que el valor de los campos de fecha y hora queda centrado (ajuste en `src/index.css`).
- [ ] Comprobar en el iPhone que el valor de los campos de fecha y hora queda centrado (ajuste en `src/index.css`).
- [x] Validar «Pòst-it», «Pòst-its», «Pòst-it nau», «Tòca + entà apegar un pòst-it a Inici.», «Alumne (opcionau)», «Data (opcionau)», «Cap», «Veir toti», «Veir mens». **Revisado en la hoja de revisión (13/12/2026) y aplicado (decisión 0047).**
- [ ] Pòst-its protegidos (texto oculto en Inici) cuando exista el desbloqueo extra de registros protegidos.
- [x] Validar «Generau» y «Seguretat» (apartados de la consola de ajustes).
- [x] Validar «Descargar còpia de seguretat», «Restaurar ua còpia», «Darrèra còpia», «Còpia comprovada…», «Aguesta còpia ei d’un aute aparelh…», «Se substituiràn totes es donades…».
- [x] Unificar los borradores oficiales con la llave de datos (Fase 3).
- [x] Validar los textos de la cerradura: «Crea eth tèn PIN», «Repetís eth PIN», «Desblocar», «Clau de recuperacion», «L’è apuntada en paper», «Contunhar», «Massa intents…», «Utilizar era clau de recuperacion», «Blocar ara», «Cambiar eth PIN», «Cifrant es donades…», «Borrar tot e començar de nau».

## Fase 1 · Núcleo local (completada)

- [x] Persistencia en IndexedDB con Dexie (`src/data/db.ts`): registros, acuerdos y Ahèrs se guardan al cambiar; alumnado, contactos, profesionales, cursos y frases se cargan de la base (su edición llega con las altas).
- [x] Altas y edición de alumnos (con archivado), contactos y profesionales. Los alumnos se archivan, no se borran.
- [x] Vista en dos columnas (lista + ficha) desde 1024 px.
- [x] Cursos escolares: crear (con paso del alumnado), editar grupos, cambiar el activo. La promoción por grupos y el archivo de antiguos alumnos siguen en la Fase 6.
- [x] Gestión de frases frecuentes (añadir, editar, borrar, ordenar).
- [x] Orden propio del alumnado (modo Ordenar en Alumnat).
- [x] Documentos del alumno: pestaña «Documents» en la ficha con las actas en PDF y sus versiones (adjuntos sueltos, pendiente).
- [x] Importación del alumnado desde Excel (.xlsx) o CSV, con vista previa (`src/lib/importar.ts`, `src/pages/Importar.tsx`).
- [x] Formularios y diálogos con componentes propios (`src/components/Hoja.tsx`); shadcn/ui no ha hecho falta (ver `docs/decisiones/0002`).
- [x] Editar y cerrar incidencias; editar y borrar registros, acuerdos y Ahèrs.
- [x] Google Calendar: pasa a la Fase 4. **Hecho (29/11/2026): envío automático en verde salvia, probado por Sergio (decisión 0027).**
- [x] Automatizar el envío ante cambios locales, una vez que existan edición y persistencia de citas. **Hecho (29/11/2026): envío automático en verde salvia, probado por Sergio (decisión 0027).**
- [x] Validar las etiquetas de historial, borradores y Ahèrs vinculados en aranés.
- [ ] Desplegar almacenamiento cifrado y autenticado para recuperar el mismo banco y los registros en distintos ordenadores.
- [x] Validar las etiquetas del banco privado y la asignación por alumnado en aranés.
- [x] Ayuda de IA con anonimización y revisión local (decisión 0028).
- [ ] Probar la ayuda de IA con textos reales y valorar la calidad del aranés; si es floja, probar otro modelo de Workers AI.
- [ ] Material que pasará Sergio: documentos de evaluación (actuales y de otros cursos) y ejemplos de actas de familias, Claustre y Te escoti, para mejorar los prompts y el banco de expresiones.
- [x] Validar los textos de «Importar as fiches»: «Importar as fiches», la ayuda, «En aguest document non se tròbe cap tabla…», «— Sense alumne —», «Contrasenhes», «Importar N ath alumnat», «Fet: N nòtes e N comptes d’ordinador ahijudi enes fiches.», «Compte der ordinador», «Corrèu», «Copiat».
- [x] Validar «Familha» y «EAP» (botones cortos de Registre nau).
- [x] Validar los textos de la ayuda de IA: «Ajuda IA», «Qué vòs hèr», «Corregir er aranés», «Melhorar entara acta», «Suggeriments», «Barrar», «Prepausar punts», «Tanben s’enviarà (context)», «Redactar er informe», «Resumir», «Çò que s’enviarà ara IA», el aviso de privacidad, «Enviar ara IA», «Pensant…», «Proposta dera IA», «Revisa-la abans d’aplicar-la…», «Aplicar», «Tornar ath tèxte» y los mensajes de error.
- [x] Validar las etiquetas de la hoja oficial, las firmas y el guardado del borrador en aranés.
- [x] Validar los textos de actas y documentos originales en aranés.
- [x] Validar las etiquetas de estado y de puntos de una cita en aranés.
- [x] Validar «Anotacions», «Tot eth dia» y las abreviaturas de los días en Aué.
- [x] Validar las nuevas etiquetas de Google Calendar, citas personalizadas y alumnado de otros cursos en aranés.
- [x] Validar el nuevo aviso de «Version naua» (firmas conservadas) en aranés.
- [x] Validar «Logo dera escòla» (Cursos) en aranés.
- [x] Validar en aranés el aviso del paso PDF del acta propia («Era acta s’enregistre aciu. Cada PDF nau correspon a ua version naua.»).
- [x] Revisar en un iPhone el PDF «popurrí» generado: título de etiquetadora y tiras de colores, puntos y notas sobre la pauta, Ahèrs, logo, sello y páginas de continuación.

- «Tornar naut» (botón del pie para volver arriba), indicado por Sergio.

- [x] Validar «Calendaris que se veden» y «principau» (selector de calendarios de Google en la Agenda). **Revisado en la hoja (4.ª tanda, 13/12/2026) y aplicado.**

> Revisión de Sergio del 29/11/2026 aplicada a todos los textos que estaban por validar (ver `docs/glossari-aranes.md`).

## Informe, sesión de evaluación y estilo (decisión 0036)

- [ ] **Cloudflare Access**: si se llegó a crear la aplicación Bypass `TUTOR-ia aportar`, eliminarla (`docs/despliegue.md`, punto 6). Opcional: borrar las tablas `aportacions_*` con `migrations/0003_treure_aportacions.sql`.
- [ ] **PDF de imagen**: unos 20 informes del curso 2023-24 (Canva de 5 páginas) no tienen texto. Sin OCR gratuito razonable en el navegador; si se quieren, exportarlos otra vez de Canva «con texto» o pasarlos a Word.
- [x] Rúbricas de Scenaris de otro curso: resuelto en la decisión 0037 (el id lleva el curso escolar).
- [ ] Nombres que coinciden con palabras comunes en minúscula (p. ej. un apellido que también es un nombre común) no se pueden quitar sin romper el texto: en la validación quedó 1 fichero de 173 (2 apariciones). La revisión antes de guardar es la barrera.
- [x] Modos: T1 escala, T2 cualitativo, T3 notas finales de Esfer@ (decisión 0038).
- [x] Asistencia: frase «Era assisténcia ei regulara… a N faltes» validada por el usuario (05/12/2026).
- [x] Validar en aranés los textos nuevos (`src/lib/i18n.tsx`, bloque «decisión 0036»): «Brolhon IA», «Hèt», «{n}/{m} redactades», «{n} hètes», «Copiar tot», «Concordança», «Alumna / Alumne», «Semblant a…», «Cerca un nòm», «Suggeriments», «En comun», «Adaptar damb IA», «Adaptar tot er informe», «Aplicar es triadi», «Mandant {n}/{m}…», «Tèxte actuau», «Sense tèxte entad aguesta seccion», «Frases de salut: non van ara IA», «S’an trèt {n} frases de salut o de servicis…», «Session d’avaloracion», «Acta dera session d’avaloracion», «Classa», «Tutor/a», «Cors», «OBSERVACIONS», «Observacion», «Acòrds», «Es acòrds non se manden ara IA», «Sonque damb tèxte», «Toti», «Baishar .docx», «Estil», «Importar informes», «Aprendre des mèns tèxtes», «Guida d’estil», «Analizar eth mèn estil», «Eliminar tot», «Totes es seccions», «Toti es tipes», «Toti es corsi», «Qualitatiu / Rubrica / Acta / Observacions», «Importat / Acceptat / Escrit», «Triar fichèrs», «Triar ua carpeta», «Liegent {n}/{m}…», «noms cambiadi», «noms probables», «frases de salut trèites», «dates e numèros trèits», «sense tèxte (imatge)», «repetidi», «non legidi», «Enregistrar {n} exemples e {m} alumnes», «Ometre eth fichèr», «nòm der alumne», «aute nòm», «Passar ath cors vienent», «Istoric», «actuau», «Cors {any}» (historial, decisión 0037); y las instrucciones de la IA nuevas en `functions/api/ia.ts` (acta, adaptar, estil). **Los textos de la app: revisados (13/12/2026) y aplicados (decisión 0047).**
- [x] Validar en aranés las instrucciones de la IA nuevas en `functions/api/ia.ts` (acta, adaptar, estil): no entraron en la hoja de revisión del 13/12/2026. **Revisado en la hoja (4.ª tanda, 13/12/2026) y aplicado.**

## Notas finales del T3 (decisión 0038)

- [ ] Validar con el tutor el **mapeo de áreas** de la propuesta (`src/lib/notes/prepausa.ts`):
  - Escala del T1: aranés, catalán, castellano, francés, inglés, matemáticas y educación física → su área; entorn → medi natural y medi social; música y plástica → artística; transversal → ninguna.
  - Scenaris (título del bloque): «aran», «catal», «castel», «franc», «angl/engl», «matemàt/número/càlcul/geometria/mesura», «natur/ciència/experiment», «social/cultur/història/geografia», «artíst/música/plàstica/dansa», «física/cos/motr», «digital/tecnolog/ordinador/robòtica».
  - Textos del T2: comunicación oral, comprensión lectora, expresión escrita y ortografía → las tres lenguas; lenguas extranjeras → inglés y francés; EXPLORAMAT → matemáticas; INVESTIGAM y proyecto → medi natural y social; música y plástica → artística; educación física → física.
  - Umbrales (media 0–3): < 0,75 NA · < 1,6 AS · < 2,4 AN · AE. Religión/Valores y Competència digital casi nunca tienen evidencias («—»).
- [x] Validar en aranés los textos nuevos (`src/lib/i18n.tsx`, bloque «decision 0038»): «Nòtes finaus», «Qualificacions finaus entà Esfer@…», «{n} de {m} alumnes complèts», «Prepausa», «Per qué», «Acceptar era prepausa», «Deishar vueta», «Non i a pro evidéncies entà prepausar ua nòta», «Acceptar totes es prepauses», «Se meteràn {n} nòtes prepausades enes cases vueites…», «Prepausa IA», «Era IA recep sonque evidéncies anonimizades…», «Acceptar es prepauses dera IA (cases vueites)», «Taula copiada: empega-la en un huelh de calcul», «Baishar CSV», «Imprimir», «Arees», «Nòm en aranés», «Nòm oficiau (catalan)», «Opcionau (non toti es alumnes l’an)», «Ahíger ua area», «Tornar as arees per defècte», «Trèir era area», «Ena session d’avaloracion», «Alumnes damb un NA o damb ua nòta fòrça diferenta des evidéncies», «Cap d’alerta…», «Ahíger ara acta», «Alertes entara session: {n}», «Tèxtes deth 3au trimèstre (anteriors)», «Tornar as nòtes finaus», «Barrar»; los nombres de las áreas en aranés y los cortos de la tabla (`src/lib/notes/arees.ts`); y la instrucción `notes` de `functions/api/ia.ts`. **Los textos de la app: revisados (13/12/2026) y aplicados (decisión 0047).**
- [x] Validar en aranés los nombres de las áreas y los cortos de la tabla (`src/lib/notes/arees.ts`) y la instrucción `notes` de `functions/api/ia.ts`: no entraron en la hoja de revisión del 13/12/2026. **Revisado en la hoja (4.ª tanda, 13/12/2026) y aplicado.**

## Ahèrs y avisos (decisiones 0039 y 0040)

- [ ] Dar de alta `ahers.pretzhet.app` (docs/despliegue.md §6): dominio del proyecto de Pages, añadirlo a la aplicación
      de Access y dejar sin sesión `ahers/manifest.webmanifest` y los iconos de `/ahers/`.
- [ ] Instalar Ahèrs en el iPhone: Safari › `ahers.pretzhet.app` › Compartir › Añadir a pantalla de inicio; entrar con
      «Ya uso TUTOR-ia en otro dispositivo» y el PIN.
- [ ] Avisos (docs/despliegue.md §5): token de Cloudflare como secreto `CLOUDFLARE_API_TOKEN` en GitHub, «Run workflow»
      de *Worker de avisos* y aviso de prueba en Ahèrs. Tablas y claves ya no hacen falta (decisión 0041).
- [ ] Probar en el iPhone real: activar avisos, aviso de prueba, un pendiente con aviso dentro de 2 minutos y un Ahèr
      con fecha y hora.
- [ ] Opcional: importar los pendientes que hubiera en el artefacto de Claude «Mis pendientes», si se usó.
- [ ] Presupuestos y facturas (decisión 0043): rellenar «Tus datos de facturación» en Ahèrs y probar a compartir un PDF
      desde el iPhone (WhatsApp, Mail).
- [ ] Antes de que entre en vigor VERI*FACTU para autónomos (prevista para julio de 2027; confirmar la fecha): decidir si
      las facturas se hacen con la aplicación gratuita de la AEAT o con un programa adaptado, o adaptar Ahèrs (registro
      encadenado con huella, QR y envío a la AEAT). Los presupuestos no están afectados.

- [ ] Validar «Carpetes» y «Auti» en aranés y probar en el iPhone habitual una cita sin conexión, la reconexión con Cloudflare Access y la recepción en un segundo dispositivo.

- [ ] Verificar el selector y la escritura con la unidad SMB real en Windows, probar un corte de Tailscale y validar en aranés el bloque nasTitulo a nasActivar.

- [ ] Comprobar en el recurso SMB real dos reuniones con el mismo título y versiones sucesivas. Revisar si se quieren conservar las copias antiguas con nombre técnico.

- [ ] Verificar tras reiniciar Chrome con la carpeta de red real y revisar en aranés nasParar, nasPermiso, nasAutorizar, nasMemoria y nasAviso.

- [ ] Validar en el Mac mini real el instalador, el permiso de escritura y el reinicio de la sesión. Probar desde Safari en el iPad por Tailscale con Windows apagado. Revisar los textos macTitulo, macGuardado, macEnviando, macAyuda, macCodigo, macConectar, macVinculado, macError y macPendiente en aranés.

Comprobar en el iPad la entrega de un PDF ficticio a Ubuntu por Tailscale Serve en 8447 con Windows apagado.

Comprobar en iPad con teclado en pantalla el paso de Preparar a Anotar con un orden del día largo.

Validar en Safari de iPad el formulario de Samba, la reapertura de la aplicación y las traducciones nasServidor, nasEntrar y nasAcceso.

## Copia automática al NAS (0060)

Verificar con un PDF de prueba sin datos personales en el NAS real, tanto en el dispositivo habitual como después de reconectar. Las nuevas cadenas `nasActa*` en aranés quedan pendientes de validación por Sergio.
