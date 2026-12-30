# Historial de versiones

Todas las versiones se pueden descargar en la sección **Releases** del repositorio.

## v2.20.0 — Revisión normativa domiciliaria

- Datos de esquema de origen TN-S/TN-C-S u otro, operador, documentación, unión general N–PE y alertas de interconexión aguas abajo.
- Comprobación parcial del PE de cobre en ramales y alimentadores según protección; no calcula el conductor al electrodo ni sustituye ajustes de diseño.
- Registro de mediciones del sistema de tierra, continuidad, ensayos diferenciales, evaluación de DPS y demanda por línea. Desequilibrio conectado con criterio de planificación configurable.
- Informe de revisión preliminar con exportación CSV y referencias al RETIE (Resolución 40284 de 2026); aprendizaje ampliado. No equivale a certificación.
- Mantiene interfaz, lanzador habitual, formato de proyectos y canal de actualización automática.

## v2.19.1 — Regreso al escritorio habitual

- Se restaura el lanzador Go en modo aplicación Edge/Chrome y la interfaz de v2.18.1, sin requerir WebView2.
- Se mantienen el formato de proyectos, el editor residencial, la normativa de referencia y los ejemplos; no se eliminan datos de perfiles anteriores.
- Se mantiene una versión ascendente para el actualizador. Si se instaló el ejecutable WebView2 de v2.19.0, exporte primero la biblioteca y después instale el ejecutable v2.19.1; restaure el respaldo si es necesario. En el ejecutable habitual no se requiere cambiar de perfil.
- Se conserva la sincronización de las pruebas de inicio con la bienvenida real.

## v2.19.0 — Escritorio Go + WebView2

- Ventana propia de Windows, sin abrir Edge o Chrome como aplicación externa. Perfil WebView2 persistente e independiente.
- Estación de trabajo compacta con explorador de circuitos y espacios, accesos a proyectos recientes y vistas planta, elevación, 3D y unifilar.
- Copia local de la biblioteca completa y copia anterior en `%LOCALAPPDATA%\DisenoElectrico\Biblioteca`. Restauración con conservación de proyectos existentes.
- Migración guiada desde Edge o Chrome mediante el respaldo JSON, sin borrar datos anteriores. Para cambiar el ejecutable 2.18.1 es necesario instalar una vez el nuevo instalador; el actualizador HTML conserva su protocolo.
- Se conserva el editor residencial, simbología, proyectos de ejemplo, alturas, RETIE, simulación, materiales y herramientas de las versiones anteriores.

## v2.18.1 — Simbología RETIE y diseño residencial
- Selector de pictogramas/símbolos RETIE por proyecto; aplica al plano, catálogo, SVG, PNG y PDF. Referencia: Libro 1, tabla 1.3.4.a, hojas 33–34. Las variantes complementarias se distinguen con asterisco.
- Biblioteca de cinco ejemplos de vivienda (apartaestudio y casas/apartamento de una a cuatro alcobas); ejemplos grandes con aire acondicionado y subtablero. Copias nuevas editables, sin alterar el proyecto abierto.
- Electrodomésticos frecuentes seleccionables con potencia activa y factor de potencia individuales. Simulación y cálculo de carga previstos separados de las cargas temporales.
- Ocupación de canalizaciones por tramo y agrupación por calibre, número de conductores, sección, límite y longitud. Incluye bajantes y alimentadores; exportación de cantidades y revisión de ajustes de ampacidad pendientes.
- Corrección de tres regresiones de v2.18.0: división de circuitos generales y aumento orientativo de calibre solo en circuitos recién generados de las propuestas y ejemplos. Se mantienen los límites de caída, y las pruebas de regresión usan el calibre real del ejemplo.
- Datos declarados de área, capacidad instalable, altitud y calentamiento de agua; revisión de excepciones domiciliarias del RETIE 3.28.1, sin exigir universalmente dos circuitos de cocina ni circuito exclusivo de baño.
- Lista de revisión residencial en aprendizaje. Las referencias y modelos no sustituyen la verificación técnica, inspección o certificación de conformidad.

## v2.18.0 — Distribución y apoyo RETIE 2026
- Tablero principal y subtableros radiales con asignación de ramales, protección del alimentador, capacidad de barraje y longitud estimada o medida. Simulación ideal y conteo de materiales orientativo; vista interactiva de protecciones consolidada.
- Aire acondicionado 120 y 208/240 V, circuitos individuales, potencia aparente editable, W, factor de potencia, BTU/h, MCA y MOCP de placa. Alertas de carga y coordinación orientativa conductor/breaker.
- Caída de tensión independiente de acometida (3 %) y acumulada de alimentadores y ramales (5 %) a carga plena según RETIE Libro 3, Título 26 f; modelo resistivo aproximado con recorrido de ida y retorno.
- Aprender incluye referencias al RETIE Resolución 40284 de 2026 y a NTC 2050, con conceptos de diseño y advertencias sobre requisitos pendientes. No constituye certificación de la instalación ni sustituye cálculos de ingeniería.
- Se añade prueba funcional de distribución, simulación, antecedentes de placa, caída acumulada, persistencia y aprendizaje.

## v2.17.0 — Alturas de instalación y recorridos verticales
- Configure el nivel de canalización (techo, predeterminado, o piso), cotas de montaje y alturas automáticas por componente y espacio desde Proyecto. Los puntos existentes usan valores de referencia editables y los techos de cada espacio conservan las dimensiones previas.
- Edite uno o varios puntos desde Propiedades, con referencias para tomas, interruptores, mesones, televisor y aire acondicionado; restaure la altura automática cuando lo necesite.
- Vista de elevación de muros con edición numérica, alturas en 3D y visualización opcional de recorridos de conductores. Las cotas de planta conservan su orientación.
- El cálculo de cables, caída de tensión, tubería y presupuesto incorpora las bajantes y subidas, agrupando conductores de una misma caja y separando las entradas del tablero por circuito. Se estiman recorridos en un plano de canalización común; no representan un trazado constructivo certificado.
- Validación de alturas, exportación CSV y tabla en informes PDF. Los proyectos anteriores se abren sin alterar sus coordenadas horizontales; las estimaciones se recalculan con la nueva geometría.
- Se añaden pruebas de montaje, edición, persistencia, elevación y cálculo. Las alturas son referencias de diseño, no requisitos normativos universales.

## v2.16.0 — Inspector contextual y espacio de trabajo
- Propiedades responde a la herramienta activa o al elemento seleccionado. Cable muestra trazado, calibre, color, tiradores y acciones; Construcción muestra las medidas originales sin duplicar controles; Medir presenta el resultado en vivo.
- Nueva pestaña Proyecto: resumen de elementos, automatización, versiones, rótulo, imagen y colores en secciones plegables.
- Primeros pasos se oculta de forma predeterminada. Puede mostrarlo u ocultarlo desde Proyecto o Ayuda; la preferencia se conserva al reabrir.
- Cabecera contextual y pestañas más legibles, adaptadas a pantallas pequeñas. Pruebas de sincronización del inspector, selección, guía y construcción.

## v2.15.5 — Dos trazados de cable y continuidad de edición
- El menú Cable y las propiedades ofrecen únicamente Bézier y Ortogonal; las dos curvas predefinidas se sustituyen por Bézier.
- Cambie de modo durante un cable sin cancelar los puntos confirmados. Los tramos ortogonales mantienen ángulos rectos, incluso al cerrar en un borne.
- Shift mantiene la restricción de 45° en Bézier; Alt permite evitar el ajuste a cuadrícula y Alt/Ctrl separan los tiradores.
- Las curvas antiguas conservan su geometría al abrir un proyecto; los perfiles anteriores se adaptan a Bézier. Se añaden pruebas de compatibilidad, deshacer y trazado mixto.

## v2.15.4 — Orientación del plano y herramientas de edición
- Corrija la orientación de toda la casa desde la brújula: arrástrela o indique los grados; el norte permanece fijo.
- Rote los elementos seleccionados con el control Rotar elemento, independiente de la orientación general del plano.
- Incorpora controles de construcción y predios, capas visibles y bloqueables, edición de rutas y trazado Bézier con anclas y tiradores.
- Incorpora ajustes de entrada y perfiles de controles y atajos.
- Actualización acumulada del HTML de la aplicación desde v2.10.0, suministrado por el propietario.
- Conserva la orientación al reabrir y deshacer; evita recargar si no se puede conservar la sesión. Corrige la edición de medidas rechazadas y compacta las herramientas en pantallas pequeñas.
- Actualiza las pruebas de compatibilidad y añade comprobaciones de recuperación, orientación, rotación independiente y protección del proyecto.

## v2.10.0 — Curvas ajustables y operaciones en medidas
- Seleccione un cable curvo y arrastre el círculo azul para ajustar su forma. Use **Editar puntos de paso** para cambiar dobleces individuales.
- Escriba sumas, restas, multiplicaciones y divisiones en los campos de medidas. Puede usar paréntesis y coma decimal. Confirme con Enter o al salir del campo.
- El icono de Diseño Eléctrico aparece en la aplicación y en el ejecutable portátil. Para actualizar también el icono del ejecutable de Windows, use el instalador nuevo o el nuevo ZIP portátil.

## v2.9.0 — Cables curvos, puntas libres y espacios abiertos
- Elija el sentido de la curva al cablear o cambie el trazado en Propiedades. Las mediciones y derivaciones siguen la curva.
- Marque un punto y pulse **Dejar punta** o Enter. La punta se guarda con el proyecto y aparece en Revisión. Pulse el círculo con Cable para continuar.
- En Plano, seleccione el espacio y desmarque una pared para abrir ese lado. El cambio se refleja en las paredes compartidas, la vista 3D y las tomas automáticas. Puede restaurar la pared desde el mismo espacio.
- En Windows, use **Ayuda → Actualizaciones → Guardar y actualizar** para aplicar la versión desde el programa con el lanzador 2.8.

## v2.8.0 — Actualizaciones dentro del programa
- En Windows, **Guardar y actualizar** abre la nueva versión en la misma ventana. Recupera el proyecto y el encuadre del plano. Si falta espacio o hay un trazo sin terminar, la ventana sigue abierta.
- Elija **Más tarde** para continuar trabajando. La versión verificada se usará al volver a abrir el programa.
- Con el lanzador v2.8, **Ayuda → Actualizaciones** permite cambiar la preferencia, buscar manualmente y volver a intentar una descarga. Las comprobaciones automáticas se hacen al abrir y cada seis horas mientras el programa sigue activo.
- Desde v2.7 con las actualizaciones activadas, abra el programa con el acceso directo, dé tiempo a la descarga y vuelva a abrirlo. No necesita reinstalar para recibir la aplicación. El lanzador anterior conserva la búsqueda al iniciar y la configuración desde Inicio.
- Las actualizaciones renuevan la aplicación, no el ejecutable de Windows. El instalador sigue sin firma digital.

## v2.7.1 — Circuitos, mediciones y recuperación de actualizaciones
- Al reasignar una toma o carga bipolar con cableado automático compatible, también se traslada la conexión. La revisión identifica asignaciones que no coinciden con la alimentación del plano. El traslado se puede deshacer.
- Las protecciones térmicas siguen funcionando con el multímetro. El medidor muestra un guion cuando falta una referencia para medir.
- La estimación de caída de tensión considera los calibres de ida y retorno. El cálculo de tubería y materiales incluye los recorridos diagonales.
- Los pagos se conservan al completar la ficha de un taco. Las compras fuera de la lista actual se muestran por separado.
- En pantallas pequeñas, pulse **Tacos** para ampliar el seleccionado. El primer toque sobre un taco pequeño lo amplía y el siguiente lo acciona.
- El lanzador comprueba la huella SHA-256 de la actualización guardada en cada apertura. Si está dañada, recupera la versión incluida en el ejecutable.
- **Para actualizar el lanzador, ejecute el instalador nuevo o sustituya el ejecutable portátil.** La actualización automática solo renueva el HTML. El instalador no tiene firma digital.

## v2.7.0 — Instalador de Windows y actualizaciones opcionales
- Descargue el archivo terminado en `-Instalador-x64.exe` para instalar Diseño Eléctrico en Windows 10/11 de 64 bits. Incluye un acceso en Inicio, escritorio opcional y desinstalador.
- El asistente permite activar o desactivar las actualizaciones al abrir el programa. Después puede cambiar la opción en **Inicio → Configurar actualizaciones de Diseño Eléctrico**.
- El lanzador verifica el HTML de la aplicación con SHA-256 y aplica la actualización en la siguiente apertura. Para renovar el lanzador, ejecute el instalador nuevo.
- **Ayuda → Buscar actualizaciones** permite consultar las novedades y descargar manualmente el instalador. También está disponible el ZIP portátil.
- El instalador no tiene firma digital. Su huella SHA-256 figura al final de estas notas.

## v2.6.0 — Acometida y tablero en vivo
- Pulse T para seguir la energía desde la red del proveedor hasta los circuitos, con medidor, totalizador y tablero en una misma vista ampliable.
- Simule un corte total o la pérdida de una fase en suministros de dos líneas. El plano, el multímetro y el diagnóstico responden al cambio. Un polo puede seguir energizado aunque una carga entre líneas deje de funcionar.
- Pruebe luces y aparatos desde el circuito seleccionado. El medidor muestra las corrientes, la potencia, el costo estimado por hora y los kWh acumulados durante la sesión.
- La vista es un esquema de simulación ideal. No representa instrucciones de montaje ni certifica el cumplimiento del RETIE o la NTC 2050.

## v2.5.0 — Tableros, protecciones y suministro residencial
- Elija 120 V bifilar, 120/240 V trifilar o dos fases y neutro de 120/208 V. Los proyectos anteriores conservan 120/240 V. El multímetro, el cuadro de cargas y el unifilar usan el perfil seleccionado.
- Se añadieron tableros metálicos de sobreponer, termoplásticos de empotrar y protecciones RCBO en riel DIN. En DIN, la fase se elige por circuito y se conserva al mover el taco.
- La ficha registra barraje, grado IP, referencia, cortocircuito disponible y ubicación declarada de la unión neutro–tierra. Cada protección permite registrar datos de placa. La revisión señala incompatibilidades o datos pendientes.
- El plano marca las canalizaciones estimadas que exceden el catálogo. El presupuesto, las listas de materiales y sus exportaciones advierten cuando faltan tramos por dimensionar.
- Las estimaciones y la simulación sirven de apoyo. Verifique la instalación con un profesional competente, las fichas, las condiciones del operador y la normativa colombiana aplicable. Esta versión no certifica cumplimiento.

## v2.4.1 — Recordatorios de respaldo
- El recordatorio de respaldo espera a que termine el aviso en pantalla y se cierre el diálogo activo. Si se hace una copia mientras espera, el recordatorio se cancela.
- Se añadió una prueba para evitar que el recordatorio tape la confirmación al restaurar una versión.

## v2.4.0 — Diagnóstico en el plano y vista previa del diseño
- Revisión permite filtrar los resultados y localizar circuitos, espacios, cables y aparatos. En los avisos de caída de tensión se resalta el recorrido calculado hasta la salida más lejana. Editar abre el elemento indicado y Volver a revisión recupera la vista anterior.
- El diseño automático de toda la casa muestra una propuesta por espacio, con cantidades y advertencias. Se puede cancelar sin modificar el proyecto o aplicar y deshacer en un solo paso.
- El informe A4 horizontal incluye plano, diagrama unifilar y cargas, materiales y una revisión con ubicaciones. Las listas largas continúan en páginas adicionales.
- En la vista 3D se puede ampliar y desplazar la casa con dos dedos. Centrar recupera el encuadre general. Se corrigió el inicio del recorrido en planos con muros sueltos sin espacios.

## v2.3.0 — Editor adaptable, catálogo y navegación táctil
- El editor incorpora tema oscuro, pantalla completa, paneles ajustables y acceso directo a Guardar archivo.
- En pantallas pequeñas hay una barra inferior para acceder a los paneles, la revisión, la simulación y la vista 3D. El zoom con dos dedos mantiene el punto de interés sin insertar aparatos.
- La búsqueda encuentra componentes de todo el catálogo. Intro selecciona el primer resultado. Las estrellas guardan favoritos y el catálogo recuerda los últimos componentes usados.
- Mis proyectos muestra miniaturas de los últimos planos y permite gestionar la biblioteca desde una pantalla estrecha.
- Los resultados de la revisión tienen controles accesibles por teclado. Se añadieron pruebas de favoritos, tema, proyectos recientes y gestos táctiles.

## v2.2.1 — Correcciones de proyectos, revisión y compras
- La revisión detecta tableros en baños y avisa cuando faltan cables.
- El respaldo incorpora la edición activa aunque falle el guardado local y avisa si falta una imagen.
- Duplicar conserva las versiones disponibles y eliminar el proyecto abierto evita que reaparezca al elegir otro.
- Se conserva el importe de cada compra al actualizar la lista de precios. Las compras antiguas sin importe registrado toman el subtotal al abrir Costos y permiten corregirlo.

## v2.2.0 — Proyectos más seguros y editor adaptable
- La restauración conserva los proyectos existentes y recupera las versiones en una copia independiente cuando coincide el identificador.
- En ventanas estrechas, los paneles de componentes y propiedades se abren cuando se necesitan y el plano conserva el ancho de la ventana.
- Los diálogos admiten Escape y devuelven el foco al control de origen. Las plantillas y los aparatos son accesibles con el teclado.
- La bienvenida ofrece crear un proyecto o explorar el ejemplo. Las acciones de guardado local, archivo y respaldo tienen etiquetas distintas.
- Los disparos de simulación son temporales. La revisión comprueba la capacidad mínima de los circuitos de baño y lavandería.
- El lanzador informa errores de preparación y arranque. Se ampliaron las pruebas de restauración, teclado y simulación.

## v2.1.0 — Solidez: seguridad, respaldos y pruebas automáticas
- **Archivos seguros**: todo proyecto que se abre (archivo, Mis proyectos o versión guardada) se revisa antes de usarlo. Un archivo preparado con código malicioso ya no puede ejecutar nada, y un archivo dañado o incompleto no se abre y **deja intacto el proyecto actual**, con un mensaje claro de qué falló.
- **Imagen de fondo liviana**: se reduce sola a máximo 2000 px y se guarda aparte del proyecto, así una foto grande ya no llena el almacenamiento ni impide guardar. Los proyectos antiguos con imagen se convierten solos.
- **🛟 Respaldo completo**: en 📂 Mis proyectos, «Respaldar todo» descarga un solo archivo con todos los proyectos, sus versiones, imágenes y precios; «Restaurar respaldo» los recupera (también en otro computador). Opción de **copia diaria automática a una carpeta** y recordatorio si pasa más de una semana sin respaldo.
- **Actualizaciones verificadas**: el `.exe` comprueba la huella SHA-256 de la versión nueva, que esté completa y que venga de GitHub antes de usarla.
- **GFCI que se dispara**: en la simulación, el botón **TEST** del tomacorriente GFCI lo dispara (luz roja, sin energía) y **RESET** lo restablece; el diagnóstico lo detecta. Con **taco diferencial**, una falla a tierra la corta el diferencial, con su explicación.
- El diseño automático de toda la casa agrega y conecta la **varilla de puesta a tierra** si falta.
- **Recorrido de bienvenida** de 8 pasos la primera vez (y en Ayuda → «Recorrido rápido»). La Ayuda explica la vista 3D, el GFCI y los respaldos.
- La barra de herramientas ya **no se parte en dos líneas** en portátiles (1280–1366 px): los botones muestran solo el ícono y el nombre aparece al pasar el ratón. Se unificó el término **taco** (antes se mezclaba con «breaker»).
- **20 pruebas automáticas** en el repositorio (`tests/`) y pruebas del actualizador; GitHub las ejecuta en Linux y prueba el `.exe` en una máquina **Windows real** antes de publicar cada versión. Si algo falla, la versión no se publica.

## v2.0.0 — Vista 3D y recorrido caminando
- **🧊 Vista 3D** (botón 3D o tecla 3): la casa en 3D con muros, vanos de puertas y ventanas, pisos por espacio, muebles y cada aparato eléctrico a su altura real (tomas a 0,30 m, interruptores a 1,20 m, luces en el techo, tablero a 1,45 m).
- **Luces reales**: las luces encendidas en la simulación iluminan la casa; modo **🌙 Noche** para verlas mejor. Los ventiladores y extractores giran.
- **🚶 Caminar** en primera persona por la casa (ratón para mirar, W A S D o flechas), sin atravesar muros, y **accionar interruptores, tacos y tomacorrientes con un clic** dentro del 3D.
- **Girar**, desplazar y acercar la casa; opción de **muros bajos** para ver la distribución desde arriba.
- Usa la librería three.js (licencia MIT), incluida dentro del programa: funciona sin internet.

## v1.9.0 — Cables por los muros, presupuesto y actualizaciones automáticas
- **Cables por los muros**: la conexión automática y los cables nuevos siguen los muros, como en una obra real (idea adaptada de *house-planner*, MIT). Los metros de cable, la tubería y la caída de tensión salen más exactos. Botón para rehacer todas las rutas.
- **💲 Presupuesto** (pestaña Costos): precios de ejemplo editables que se recuerdan para todos los proyectos, mano de obra, misceláneos, IVA, casillas de «comprado» con el valor pagado, exportación a Excel y cotización para imprimir.
- **Actualizaciones automáticas**: el programa avisa cuando hay una versión nueva y muestra sus novedades. Con el `.exe`, la versión nueva se descarga sola en segundo plano y se usa la próxima vez que se abra.
- **Plano de fondo**: calibración exacta con dos puntos sobre una medida conocida y opción para mover la imagen.
- **Versiones dentro de un proyecto**: guardar y restaurar momentos del diseño.
- **Resumen de áreas** y plantillas nuevas de **1 alcoba** y **4 alcobas**.

## v1.8.0 — Diseño automático, tubería, multímetro y retos
- **🔌 Tomas automáticas**: por espacio o para toda la casa, según la regla de 1,80 m, sin tapar puertas y con GFCI en baños, cocina y zonas húmedas; quedan conectadas al tablero.
- **💡 Luz con interruptor en un clic**: al poner una luz en un espacio sin interruptor, el programa ubica el interruptor junto a la puerta y lo conecta (con dos puertas usa conmutables). Ctrl+Z quita solo el interruptor.
- **✨ Diseño automático de toda la casa** desde Propiedades del proyecto.
- **Tubería (conduit)** calculada a partir de los cables: diámetro (½", ¾", 1"…) según la ocupación de la NTC 2050, número de cables por tramo, metros, tubos de 3 m y curvas. Se ve en el plano con la casilla «tubería».
- **🔧 Multímetro** (tecla U): mida el voltaje entre dos bornes (120 V, 240 V, 0 V, 12 V) con explicación.
- **🔍 ¿Por qué no prende?**: clic derecho en una luz o toma durante la simulación para ver el diagnóstico paso a paso (falta el neutro, el retorno no llega, el taco está disparado, el interruptor está apagado…).
- **🎯 Retos de práctica**: 6 ejercicios que el programa revisa probando todas las posiciones de los interruptores.
- **Aparatos nuevos**: dimmer, sensor de movimiento, fotocelda, extractor de baño, transformador 120/12 V con timbre/citófono de 12 V, toma de TV y toma de datos. Nuevas guías de sensor y timbre de 12 V.
- Menú **📁 Archivo** que agrupa nuevo, abrir, guardar, exportar e imprimir.

## v1.7.0 — Proyectos, planos profesionales y herramientas
- **📂 Mis proyectos**: cada proyecto se guarda por separado en el equipo. «Nuevo», «Casa de ejemplo» y «Abrir archivo» ya no reemplazan el trabajo actual; se puede abrir, duplicar y eliminar proyectos.
- **Impresión / PDF profesional en 3 hojas** con **rótulo** (proyecto, dirección, propietario, diseñó, matrícula, fecha, hoja y firma) y **convenciones** de aparatos y colores de cable.
- **📐 Diagrama unifilar** generado automáticamente: red, medidor, totalizador, barraje, cada taco con su calibre, carga y fase, y la puesta a tierra.
- **Caída de tensión (ΔV %)** por circuito, calculada con la longitud real de los cables dibujados; aviso cuando supera el 3 %.
- **📏 Medir** distancias en el plano (tecla D), con imán a esquinas y bordes.
- **Notas de texto** en el plano para aclaraciones al instalador.
- **⌨ Atajos de teclado** (tecla ? o F1).
- Datos del rótulo en Propiedades del proyecto; barra de colores más compacta.

## v1.6.0 — Guías, glosario y capacidad del tablero
- **📖 Guías rápidas** de las instalaciones más comunes, con diagrama real, pasos, materiales y un botón para insertarlas en el plano y probarlas: interruptor sencillo, doble, luz desde 2 sitios (conmutables), desde 3 o más sitios (cruce), tomas con polo a tierra, GFCI, interruptor + toma, timbre, ducha/estufa 240 V, puesta a tierra y derivaciones.
- **Glosario** con buscador: fase, neutro, retorno, viajeros, COM, S1/S2, V1/V2, tándem, totalizador, AWG y más.
- Cada aparato explica en Propiedades qué significa cada borne, y tiene un botón a su guía.
- El tablero del plano ahora **cambia según la capacidad elegida**: muestra los espacios libres y avisa si no caben los tacos.
- Número de versión visible en el programa.

## v1.5.0 — Derivaciones de cable
- Con la herramienta Cable, un clic sobre un cable crea un **empalme** y arranca un ramal del mismo color y calibre.
- Clic derecho → «Derivar un cable desde aquí»; al borrar un empalme de dos tramos el cable se vuelve a unir.

## v1.4.0 — Mover espacios con anclaje
- Los espacios se arrastran desde cualquier punto y **se anclan solos** a los vecinos (guías rosadas); llevan su contenido.
- Manijas en lados y esquinas con imán, aviso de superposición, doble clic para renombrar.

## v1.3.0 — Plano fácil y modelos de tablero
- Muros automáticos a partir de los espacios, arrastrar muros, cotas, puertas y ventanas que se insertan en el muro, muebles y plantillas.
- Modelos de tablero (metálico de empotrar, blanco de sobreponer, riel DIN) y tipos de taco (sencillo, tándem, bipolar, diferencial).
- Salidas del tablero por una bornera inferior rotulada.

## v1.2.0 — Tablero realista e interactivo
- Vista del tablero con tapa, frente con tacos e interior; tacos con animación, TRIP y rearme.
- Medidor de energía en vivo, aparatos conectables, disparo por sobrecarga y sonidos.

## v1.1.0 — Facilidad de uso
- Barra compacta, aparatos que se pegan al muro, menú de clic derecho, copiar/pegar, filtro por circuito, cablear todo, primeros pasos.

## v1.0.0 — Versión inicial
- Plano base, aparatos realistas, cables de colores, tablero y circuitos, conexión automática, simulación, revisión RETIE / NTC 2050, cuadro de cargas, materiales y lanzador para Windows.
