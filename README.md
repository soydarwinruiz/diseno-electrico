# ⚡ Diseño Eléctrico Residencial (RETIE / NTC 2050)

Programa sencillo para Windows para diseñar la instalación eléctrica de una casa, con aparatos dibujados de forma realista en lugar de símbolos.

![Casa de ejemplo en modo simulación](docs/captura-simulacion.png)

## Descargar y usar en Windows 10/11 de 64 bits

1. En la [última versión](https://github.com/soydarwinruiz/diseno-electrico/releases/latest) descargue el archivo que termina en `-Instalador-x64.exe` y ejecútelo. La instalación es para su usuario y no requiere permisos de administrador.
2. Elija si desea **recibir actualizaciones automáticas** y si quiere un acceso directo en el escritorio. En la primera instalación la búsqueda está activada por defecto. Las reinstalaciones conservan su elección.
3. Abra **Diseño Eléctrico** en Inicio. Puede trabajar sin internet. Para quitar el programa, utilice **Configuración → Aplicaciones** en Windows.

El instalador no está firmado digitalmente. Puede comprobar el SHA-256 del archivo con `Get-FileHash` en PowerShell y compararlo con la huella del instalador publicada en GitHub.

**Edición portátil.** Si prefiere el ZIP, descargue el archivo que termina en `-Windows.zip`, descomprímalo y abra `DisenoElectrico.exe`. El ejecutable utiliza la misma ruta de datos que la instalación normal. Los proyectos se guardan en el perfil del navegador. Antes de cambiar de navegador, de perfil o de pasar del HTML suelto al ejecutable, use **Mis proyectos → Respaldar biblioteca**.

## Funciones

### Curvas ajustables y operaciones en medidas en v2.10.0

- Seleccione un cable curvo y arrastre su círculo azul para ajustar la curva. Use **Editar puntos de paso** si necesita mover o agregar un doblez.
- En los campos de medidas puede escribir operaciones como `(2,5 + 1) / 2`. Confirme con **Enter** o salga del campo.
- El icono aparece en la aplicación y en el ejecutable portátil. Para actualizar el icono del ejecutable de Windows, descargue la nueva versión del instalador o del ZIP portátil.

### Cableado y espacios abiertos en v2.9.0

- En **Cable**, elija **Recto** o uno de los dos sentidos de curva. Marque los puntos de paso y termine en un borne. Para cambiar un cable existente, selecciónelo y elija **Propiedades → Trazado**.
- Para seguir después, marque un punto y pulse **Dejar punta** o **Enter**. El círculo discontinuo queda guardado con el proyecto. Con **Cable**, pulse el círculo para continuar. **Esc** descarta el tramo en curso. **Revisión** señala las puntas pendientes y las que tienen tensión en la simulación.
- En **Plano**, seleccione el interior del espacio. En **Paredes del espacio**, desmarque un lado para abrirlo y vuelva a marcarlo para cerrarlo. Si hay otro espacio al lado, se abre el tramo compartido. Revise las puertas, ventanas y aparatos que quedan en el plano.
- Si ya usa el lanzador 2.8, abra **Ayuda → Actualizaciones**, busque la nueva versión y pulse **Guardar y actualizar**.

### Revisión de circuitos y mediciones en v2.7.1

- En **Propiedades → Circuito**, una toma o carga bipolar con conexiones automáticas compatibles se reconecta al nuevo circuito. **Ctrl+Z** deshace el traslado. Si hay conexiones manuales, controles asociados o cables personalizados que impiden el traslado, el programa conserva la asignación y muestra un aviso. En **Revisión** puede localizar diferencias entre el circuito declarado y la alimentación dibujada.
- En el tablero móvil, **Tacos** amplía y centra la protección seleccionada. Toque una protección pequeña para ampliarla antes de accionarla. El botón del porcentaje vuelve a la vista completa.
- El multímetro mantiene activa la simulación de sobrecarga. Un guion indica que la tensión no se puede determinar con las dos puntas elegidas.
- La caída de tensión se estima con la carga de diseño concentrada en la salida más lejana. Se suma la resistencia de los tramos de ida y retorno según sus calibres y se añaden 2,5 m por trayecto al calibre del circuito. La tubería sigue siendo una estimación geométrica, ahora con tramos diagonales. Revise las cantidades antes de cotizar.
- Al editar la ficha de una protección se conserva el pago registrado. Si una partida pagada deja de figurar en el diseño, aparece como compra anterior en **Costos**.

### Simular la entrada del proveedor en v2.6

Abra la casa de ejemplo y pulse **T** o **Tablero → Simular acometida y tablero**. En un plano nuevo, coloque primero el tablero.

![Entrada de energía, medidor, totalizador y circuitos](docs/acometida-260.png)

1. Seleccione un circuito en la lista para inspeccionarlo sin cambiar su estado. Pruebe una tecla, conecte un aparato o encienda una carga de dos líneas. **Ver en plano** permite seguir ese circuito.
2. Pulse un taco en el dibujo para accionarlo. Con el totalizador abierto, la entrada sigue con tensión si hay servicio. **Cortar servicio** interrumpe la red simulada antes del medidor.
3. Con dos líneas, pruebe **Sin fase A** o **Sin fase B**. Los circuitos de la otra fase siguen disponibles. Un taco bipolar puede conservar un polo energizado. El símbolo **—** indica que ya no se dispone del par de líneas.
4. **Volver al plano** mantiene la simulación para que pueda usar el multímetro. **Interior** permite reorganizar los tacos. **Configurar** abre los ajustes del suministro y de las protecciones.

El medidor acumula la potencia simulada a lo largo del tiempo y estima el costo por hora según la tarifa del proyecto. El corte de red y los kWh se descartan al salir de simulación y multímetro o al cambiar de suministro. Los cambios manuales de interruptores y aparatos se guardan en el proyecto. El dibujo separa el totalizador para explicar su función. No determina la ubicación física de los equipos ni modela retornos por cargas, pérdida del neutro o generación de respaldo.

### Tablero y suministro de la vivienda en v2.5
1. En **Tablero**, seleccione el suministro contratado. Los proyectos anteriores se abren con el perfil original de 120/240 V. También puede elegir 120 V bifilar o 120/208 V con dos fases y neutro.
2. Indique el totalizador y la corriente nominal del barraje. En **Ficha del tablero y cortocircuito** registre referencia, grado IP, corriente de cortocircuito disponible (Icc), capacidad de corte del totalizador y ubicación de la unión neutro–tierra según el diseño. Esta última se representa en la vista interior.
3. Seleccione el modelo y su capacidad. En cada circuito puede registrar curva, poder de corte y, cuando corresponda, sensibilidad diferencial. Para un tablero DIN, elija la fase de los circuitos de una línea. Mover el dispositivo conserva esa fase.
4. En **Revisión**, compruebe los datos pendientes y las incompatibilidades. Active **Tubería** para localizar los tramos que exceden el catálogo. Se muestran en rojo y se excluyen de la cantidad presupuestada hasta resolverlos.

![Tablero DIN y ficha del suministro](docs/tablero-din-250.png)

**Alcance de los cálculos.** Se modela un tablero residencial. Los voltajes son nominales y la simulación usa cargas ideales de potencia constante. Las curvas y sensibilidades son datos de placa. Los disparos simulados no reproducen el comportamiento de un equipo específico. En 120/208 V se requiere un cálculo de demanda por línea y comprobar las cargas rotuladas a 240 V. En 120 V, los circuitos de dos líneas quedan sin alimentar. Las canalizaciones se estiman a partir del trazado y no sustituyen el diseño físico. Los colores son configurables y deben comprobarse para el suministro. La revisión no acredita conformidad con el RETIE ni la NTC 2050.

### Revisión en el plano y diseño automático en v2.4
- Abra **Revisión** y filtre los errores, advertencias o notas. Seleccione una observación con ubicación para centrar el plano. Los avisos de caída de tensión resaltan el trayecto estimado y la salida más lejana.
- Pulse **Editar** para consultar las propiedades del elemento o el circuito. Use **Volver a revisión** para recuperar el encuadre anterior.
- En **Propiedades**, sin elementos seleccionados, elija **Diseñar todos los espacios**. Revise la propuesta y los avisos antes de pulsar **Aplicar diseño**. Puede cancelar o deshacer el conjunto con **Ctrl+Z**.

![Recorrido de un circuito en la revisión](docs/revision-circuito.png)

### Editor y catálogo en v2.3
- Para retomar un plano, abra **Mis proyectos** y elija una miniatura. **Guardar archivo** descarga una copia del proyecto activo. **Respaldar biblioteca** incluye también los demás proyectos y sus versiones.
- Busque componentes desde cualquiera de las pestañas del catálogo. Pulse **Intro** para seleccionar el primer resultado o marque una estrella para guardar un favorito.
- Arrastre los bordes de los paneles para cambiar su ancho. También puede enfocar el separador con **Tab** y usar las flechas. La barra superior permite ocultar los paneles, cambiar el tema y activar la pantalla completa.
- En pantallas pequeñas, use la barra inferior para abrir el catálogo o revisar el plano. Junte o separe dos dedos sobre el plano para cambiar el zoom.

### Plano fácil (pestaña 🏠 Plano)
- Elija el tipo de espacio y arrastre un rectángulo: **los muros y las cotas se dibujan solos** (15 cm exteriores, 12 cm interiores).
- **Arrastre un espacio** desde cualquier punto para moverlo: **se ancla solo** al borde del vecino (guía rosada) y lleva consigo sus muebles, puertas, ventanas y aparatos. Alt: mover sin imán.
- **Arrastre un muro** para mover la pared: los espacios vecinos se ajustan y los aparatos pegados al muro lo acompañan.
- Manijas en esquinas y lados para cambiar medidas (también con imán); aviso en rojo si un espacio queda encima de otro.
- Doble clic en un espacio para cambiarle el nombre; al borrarlo se van también sus muebles y aberturas.
- Puertas (sencilla, doble, corrediza) y ventanas que **se insertan en el muro** y abren hacia el lado elegido.
- **Muebles** básicos (camas, sofá, comedor, sanitario, lavamanos, ducha, estufa, nevera, lavadora, mesón).
- **Plantillas**: apartaestudio, casa de 2 alcobas, casa de 3 alcobas.

![Plano fácil](docs/plano-facil.png)

### Modelos de tablero y de tacos
- Tableros metálicos empotrados y sobrepuestos, termoplástico de empotrar, blanco de sobreponer y modular de riel DIN. Se avisa si falta espacio.
- Tacos **sencillos**, **dobles tándem (2 en 1 espacio)**, **bipolares**, **diferenciales** y **bipolares diferenciales**, además de **RCBO 1P+N y 2P** para riel DIN.
- En el plano, todas las salidas del tablero bajan por una **bornera inferior** rotulada (C1, C2… N, T).

![Modelos de tablero](docs/tablero-modelos.png)

### Novedades v2.1 (solidez)
- Archivos revisados antes de abrirse: un archivo malicioso no ejecuta nada y uno dañado no estropea el proyecto actual.
- **🛟 Respaldo completo** de todos los proyectos (y copia diaria automática a una carpeta), imagen de fondo liviana guardada aparte.
- Actualizaciones verificadas con SHA-256; GFCI con TEST/RESET en la simulación; recorrido de bienvenida.
- Pruebas automáticas en Linux y en Windows antes de cada publicación.

### 🧊 Vista 3D y recorrido
- En el modo **Girar**, arrastre con un dedo para girar y use dos dedos para cambiar el zoom o desplazar la vista. **Centrar** restablece el encuadre.
- La casa en 3D con muebles y los aparatos eléctricos a su altura real; las luces encendidas en la simulación iluminan la casa.
- **Caminar** por dentro en primera persona y accionar interruptores con un clic.

![Vista 3D de noche](docs/3d-noche.png)
![Recorrido](docs/3d-recorrido.png)

### Novedades v1.9
- Cables trazados **por los muros**, **presupuesto** con precios editables y cotización, **actualizaciones automáticas**, calibración del plano de fondo con 2 puntos, versiones del proyecto y plantillas de 1 y 4 alcobas. Créditos en [CREDITOS.md](CREDITOS.md).

### Diseño automático y práctica
- **Tomas automáticas** (regla de 1,80 m, GFCI en zonas húmedas) y **luz con interruptor junto a la puerta** en un clic; diseño automático de toda la casa.
- **Tubería** calculada desde los cables, con diámetro según la NTC 2050.
- **🔧 Multímetro**, **¿por qué no prende?** (diagnóstico paso a paso) y **🎯 retos** de práctica revisados por el programa.
- Dimmer, sensor de movimiento, fotocelda, extractor, timbre/citófono de 12 V, tomas de TV y datos.

### Proyectos y planos para entregar
- **📂 Mis proyectos**: varios proyectos guardados en el equipo (abrir, duplicar, eliminar).
- El [informe PDF de ejemplo](docs/ejemplo-planos.pdf) incluye plano con convenciones, diagrama unifilar, cuadro de cargas, materiales y revisión completa. La impresión en A4 horizontal añade páginas si hace falta.
- Herramientas **📏 Medir** y **notas de texto**; atajos de teclado con la tecla **?**.

### Guías y glosario
- **📖 Guías rápidas** de las instalaciones más comunes (sencillo, doble, 2 sitios, 3 o más sitios, tomas, GFCI, timbre, 240 V, puesta a tierra, derivaciones) con diagrama, pasos y botón para insertarlas en el plano.
- **Glosario** con buscador: COM, S1, viajero, retorno, tándem, AWG…

![Guías](docs/guias.png)

### Diseño eléctrico

- **Plano base:** muros, espacios (alcoba, sala, cocina, baño, lavadero…), puertas, ventanas e imagen de fondo del plano.
- **Aparatos realistas:** bombillo, plafón LED, aplique, ventilador, interruptor sencillo/doble/triple, conmutable (3 vías), cruce (4 vías), interruptor + tomacorriente, tomacorriente doble, GFCI, 240 V, ducha eléctrica, timbre, empalme, varilla de puesta a tierra.
- **Cables de colores y calibres AWG**, conectados a los bornes de cada aparato (fase, neutro, tierra).
- **Derivaciones**: con la herramienta Cable, un clic sobre un cable existente crea un empalme y desde ahí sale un cable nuevo del mismo color y calibre (cable principal con ramales).
- **Tablero** con breakers configurables (polos, amperaje, calibre, fase, diferencial).
- **Conexión automática:** luces desde 1, 2 o 3+ sitios; tomacorrientes encadenados.
- **▶ Simulación:** accione interruptores y breakers; detecta cortocircuitos.
- **Revisión RETIE / NTC 2050**, cuadro de cargas, balance de fases y lista de materiales (exportable a Excel).
- Guardar/abrir proyectos, exportar imagen, imprimir / PDF.

### Tablero realista e interactivo
- Vista del tablero con **tapa** (señal de riesgo eléctrico RETIE), **frente** con los tacos rotulados y **interior** con barras de cobre, barra de neutro, barra de tierra, puente equipotencial y acometida.
- Clic en un taco para subirlo/bajarlo; un taco disparado muestra **TRIP** y se rearma OFF → ON.
- En el modelo enchufable con dos líneas, la fase A/B depende de la fila. En riel DIN se asigna en Tablero.
- **Medidor de energía** en vivo: kW, corriente en fase A, fase B y neutro, costo por hora.
- En simulación: clic en tomacorrientes para **conectar aparatos** (TV, licuadora, plancha…), ducha y estufa encendibles. Si se excede la capacidad, los cables se ponen naranja y el taco **se dispara por sobrecarga**.
- Sonidos de interruptores, tacos y timbre (se pueden silenciar).

![Tablero interactivo](docs/tablero-interactivo.png)

### Facilidad de uso
- Interruptores y tomacorrientes **se pegan al muro** y miran hacia el espacio (Alt: ubicación libre).
- **Clic derecho** para menú contextual: rotar, duplicar, asignar circuito, cablear…
- **Ver un solo circuito** (selector *Ver:* o 👁 en la pestaña Tablero).
- **Cablear todo lo que falta** con un clic, espacio por espacio.
- Paleta con **búsqueda** y **arrastrar y soltar**; lista de **primeros pasos**.
- Ctrl+C / Ctrl+V / Ctrl+D, flechas para mover fino, Ctrl+Z / Ctrl+Y.

![Ver un solo circuito](docs/ver-circuito.png)

## Estructura

| Carpeta | Contenido |
|---|---|
| `app/DisenoElectrico.html` | La aplicación completa (HTML + JavaScript, un solo archivo) |
| `launcher/` | Lanzador en Go que incrusta el HTML y lo abre en una ventana de Edge |
| `dist/` | ZIP listo para Windows |
| `installer/` | Asistente para Windows, icono y prueba de instalación. En Windows con Inno Setup 6.3 o posterior, ejecute `./installer/build.ps1` después de `build.sh`. |
| `build.sh` | Compila el `.exe`, arma el ZIP y la huella SHA-256 (requiere Go y zip) |
| `tests/` | Pruebas automáticas del programa (Playwright + Chromium) |
| `launcher/main_test.go` | Pruebas del actualizador (`go test`) |

El ejecutable de Windows incluye el recurso `launcher/icon_windows_amd64.syso`. Si cambia `installer/icon.ico`, regenere el recurso desde la raíz del repositorio con `go run github.com/akavel/rsrc@v0.10.2 -arch amd64 -ico installer/icon.ico -o launcher/icon_windows_amd64.syso`. Actualice también el SVG incrustado en el favicon del HTML si cambia el diseño.

## Aviso

Herramienta de apoyo para diseño y aprendizaje. El diseño definitivo debe ser revisado y firmado por un profesional competente con matrícula, conforme al RETIE y la NTC 2050 vigentes.

## Versiones

### Actualizar en Windows desde v2.8

- Al recibir el aviso, pulse **Guardar y actualizar**. Se guarda el proyecto localmente y se recarga la ventana con el mismo plano y encuadre. Si no se puede guardar, la aplicación permanece abierta. Termine los trazos pendientes antes de actualizar. Una recarga reinicia la simulación y el historial de deshacer.
- **Más tarde** permite seguir trabajando. El programa usará la descarga verificada cuando se vuelva a abrir. En **Ayuda → Actualizaciones** puede retomar la actualización.
- Con el lanzador v2.8, **Ayuda → Actualizaciones** permite buscar, reintentar y activar o desactivar las descargas. La búsqueda manual funciona incluso con las automáticas desactivadas. Con las automáticas activadas se busca al abrir y cada seis horas mientras la ventana está abierta. Sin internet puede continuar con la versión local.
- El lanzador comprueba la versión y la huella SHA-256 de la aplicación descargada del ZIP de GitHub. Verifica la copia guardada al volver a abrir y recupera la incorporada si falla. La ventana consulta el lanzador por un puerto local temporal de 127.0.0.1 con una clave de sesión. Si se pierde esa conexión, vuelva a abrir el programa desde Inicio.

**Si tiene v2.7.x**, abra Diseño Eléctrico desde Inicio o con el ejecutable del ZIP, permita que termine la descarga y vuelva a abrirlo. Puede ignorar el enlace del aviso anterior. Si desactivó las descargas, use **Inicio → Configurar actualizaciones de Diseño Eléctrico** o ejecute `.\DisenoElectrico.exe --actualizaciones` desde PowerShell en la carpeta del ZIP. La aplicación puede actualizarse sin reinstalar. El lanzador anterior descarga al abrir y la nueva interfaz detecta la versión cuando está en disco. Para disponer también de las consultas en segundo plano durante la sesión y del cambio de preferencia dentro de Ayuda, se necesita el ejecutable v2.8. El instalador y el ZIP comparten la preferencia.

**HTML independiente.** En Ayuda puede activar los avisos y actualizar el archivo con permiso de escritura en navegadores compatibles. Si el navegador no permite reemplazar archivos, se ofrece la copia HTML verificada. No necesita instalar el programa para abrir ese archivo.

El historial está en [CHANGELOG.md](CHANGELOG.md). Para publicar una versión nueva:

1. Cambie `APP_VERSION` en `app/DisenoElectrico.html` (por ejemplo `2.7.0`).
2. Agregue la sección `## v2.7.0 — Título` al inicio de `CHANGELOG.md`.
3. Ejecute `./build.sh` y suba los cambios a `main`.

GitHub Actions prueba la aplicación en Chromium y el actualizador en Linux y Windows. En Windows compila el instalador, comprueba las dos opciones de actualización, reinstala y desinstala. Publica el instalador probado, el ZIP y la huella SHA-256 del HTML cuando todas las pruebas pasan.

Para correr las pruebas en su equipo:

```bash
cd tests && npm install && npx playwright install chromium && npm test
```

### Revisión normativa domiciliaria (v2.20.0)

En **Proyecto → Revisión normativa · RETIE 2026**, registre el esquema confirmado por el operador, la ubicación de la unión N–PE, el electrodo, los ensayos de continuidad y diferencial, la evaluación de DPS y la memoria de demanda por línea. El informe distingue errores, advertencias y datos pendientes; se puede exportar como CSV. El dimensionamiento PE es una comprobación tabular parcial para cobre, no para el conductor del electrodo. El desequilibrio se calcula a partir de corrientes conectadas y el umbral es un criterio de planificación, no un límite reglamentario.

Referencia: [RETIE, Resolución 40284 de 2026](https://minenergia.gov.co/documents/16522/Resolucion-40284-23062026-compilada.pdf). Deben verificarse la vigencia aplicable al proyecto, las condiciones del operador de red, las fichas y mediciones de campo con un profesional competente. El informe no certifica conformidad. Proyectos anteriores mantienen sus datos; los nuevos campos quedan pendientes hasta completarse.

### Regreso al lanzador habitual (v2.19.1)

Se vuelve al lanzador Go que abre el editor en modo aplicación de Edge o Chrome y a la interfaz de v2.18.1. No requiere WebView2. El actualizador mantiene sus descargas verificadas del HTML y las preferencias existentes.

**Si instaló v2.19.0:** antes de instalar el nuevo ejecutable, abra Mis proyectos → Respaldar biblioteca y guarde el JSON. Instale v2.19.1 desde Releases y restaure el respaldo si sus proyectos del perfil WebView2 no aparecen. No se borran perfiles ni archivos locales. Si creó una copia de biblioteca con v2.19.0, puede recuperarla desde `%LOCALAPPDATA%\DisenoElectrico\Biblioteca\respaldo.json`. El actualizador de HTML por sí solo no reemplaza el ejecutable. Quienes conservaron el lanzador habitual pueden actualizar como antes.
