# GUION TÉCNICO Y DE LOCUCIÓN: VIDEO DEMOSTRATIVO DE GAME SHOW CENTER (VERSIÓN WEB)

> **Duración estimada:** 10 a 12 minutos (Rango objetivo: 8 a 14 minutos).  
> **Formato de grabación:** Captura de pantalla en OBS Studio (1080p a 60 FPS, navegador en pantalla completa con F11).  
> **Arquitectura demostrada:** Frontend React (`frontend-react`) y Backend Java (`backend-java`).  
> **Nota crucial:** **NO se profundiza en las mecánicas ni preguntas de ninguna actividad**, ya que cada una contará con su propio video dedicado e independiente.

---

## 🛠️ Checklist de Preparación Previa en OBS y Entorno

1. **Servidores Activos:**
   - Backend Java ejecutándose en puerto 8080.
   - Frontend React ejecutándose en puerto 5173 (o puerto configurado).
2. **Navegador:**
   - Chrome / Edge abierto en `http://localhost:5173`.
   - Limpiar `localStorage` previo o pulsar **Reset Settings** para iniciar desde cero.
   - Zoom al 100%, modo pantalla completa (`F11`).
3. **Escena en OBS Studio:**
   - Fuente principal: *Captura de Ventana* o *Captura de Pantalla* (1920x1080).
   - Audio del sistema (para efectos de sonido de la app) y Micrófono del presentador balanceados.
   - Opcional: Cámara web del presentador en esquina inferior derecha (o solo voz en off).
4. **Archivos Listos en Escritorio:**
   - Carpeta con 3 imágenes preparadas para los avatares:
     - `pablo.png` (o jpg)
     - `goofy.png` (o jpg)
     - `mimi.png` (o jpg)

---

## ⏱️ Estructura Temporal del Video

| Bloque | Sección | Minuto Aprox. |
| :---: | :--- | :---: |
| **0** | Introducción y Bienvenida | 00:00 - 00:50 |
| **1** | Main Menu: Formatos de Juego y Guía de Host | 00:50 - 02:45 |
| **2** | Página de Configuración (Match Settings Panel) | 02:45 - 05:00 |
| **3** | Página de Información, Contacto y Políticas Legales | 05:00 - 06:45 |
| **4** | Creación y Configuración de Partida de Prueba (Free for All) | 06:45 - 08:30 |
| **5** | Live Game Show Arena: Puntajes, Ruleta en Vivo, Navegación y Finalización | 08:30 - 11:45 |
| **6** | Podio Final (Leaderboard) y Cierre | 11:45 - 13:00 |

---

## 🎬 Guion Paso a Paso (Acciones y Palabras)

---

### BLOQUE 0: INTRODUCCIÓN Y BIENVENIDA (00:00 - 00:50)

#### 🖥️ Acción en Pantalla / Clics (OBS):
- **Escena:** Navegador en pantalla completa mostrando la pantalla principal (**LoadPage / Home**) de Game Show Center.
- El cursor se encuentra estático sobre el logotipo brillante superior de Game Show Center.
- Mantener la toma limpia con la música de fondo o el ambiente silencioso de la app.

#### 🎙️ Palabras del Presentador:
> *"¡Hola a todos y bienvenidos a esta demostración completa de **Game Show Center** en su versión web interactiva!*  
> 
> *Esta plataforma ha sido desarrollada con una arquitectura moderna en el frontend con React y respaldada por un backend robusto en Java, pensada especialmente para creadores de contenido, streamers, docentes y organizadores de eventos en vivo que buscan transmitir competencias televisivas profesionales con cero latencia.*  
> 
> *Un aviso muy importante antes de comenzar: en este video nos enfocaremos exclusivamente en el ecosistema general, la navegación del anfitrión, la configuración del evento y el control en vivo de la arena. **No entraremos en detalle en las reglas ni preguntas de las actividades**, ya que cada uno de los minijuegos tendrá su propio video dedicado y paso a paso en el canal.*  
> 
> *¡Acompáñenme a conocer la plataforma!"*

---

### BLOQUE 1: QUÉ VEMOS EN EL MAIN MENU (00:50 - 02:45)

#### 1.1) Los 3 Formatos o Modos de Juego (00:50 - 01:50)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Hacer un scroll suave hacia abajo hasta la sección titulada **"Three Tailored Game Modes for Any Audience"** (Formatos de Partido).
2. Con el cursor, señalar secuencialmente cada una de las tres tarjetas de modo:
   - Señalar la tarjeta azul izquierda: **1 vs 1 Head-to-Head**.
   - Señalar la tarjeta morada central: **Team Showdown**.
   - Señalar la tarjeta rosa derecha: **Free-For-All (FFA)**.

#### 🎙️ Palabras del Presentador:
> *"Lo primero que encontramos en el Menú Principal es la presentación de los **tres formatos de juego** que la plataforma ofrece para adaptarse a cualquier tipo de audiencia:*
> 
> *1. **1 vs 1 Head-to-Head:** Diseñado para duelos directos entre dos participantes. Ofrece tableros bilaterales, alternancia de turnos y una competencia intensa cara a cara.*  
> *2. **Team Showdown:** Pensado para competencias grupales de 2 a 4 equipos o escuadras. Ideal para salones de clase o eventos corporativos con capitanes y puntajes acumulativos.*  
> *3. **Free-For-All (FFA) o Todos Contra Todos:** Permite reunir desde 3 hasta 8 jugadores individuales en una misma arena abierta, con un leaderboard dinámico en tiempo real y una premiación automatizada en podio.*  
> 
> *Cualquiera de estos tres formatos se adapta dinámicamente según el tamaño de nuestro público."*

---

#### 1.2) Los 4 Pasos para hacer Host de un Evento (01:50 - 02:45)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Continuar el scroll suave hacia la sección **"Producer Guide: How to Host an Event in 4 Simple Steps"**.
2. Pasar el cursor destacando los números `01`, `02`, `03` y `04`:
   - Detener el cursor en **01 Set Roster**.
   - Detener el cursor en **02 Pick Mini-Games**.
   - Detener el cursor en **03 Tune Score Buttons**.
   - Detener el cursor en **04 Broadcast Live!**.
3. Hacer scroll de regreso a la parte superior de la página y posicionar el cursor sobre el botón principal brillante: **"Launch Match Settings Panel"**.

#### 🎙️ Palabras del Presentador:
> *"Justo debajo, la plataforma nos presenta la **Guía del Productor**, que resume en 4 sencillos pasos el flujo de trabajo de cualquier anfitrión:*  
> 
> *- **Paso 01: Set Roster:** Elegimos el formato y definimos los nombres de los competidores o escuadras.*  
> *- **Paso 02: Pick Mini-Games:** Seleccionamos qué dinámicas integrarán nuestra rutina de juego.*  
> *- **Paso 03: Tune Score Buttons:** Ajustamos los botones de puntaje rápido (+10, +20, penalizaciones) para sumar o restar con un solo clic en vivo.*  
> *- **Paso 04: Broadcast Live!:** Proyectamos la pantalla en un auditorio o la capturamos directamente en OBS Studio para nuestra transmisión en vivo.*  
> 
> *Demos clic ahora en el botón principal **'Launch Match Settings Panel'** para ver cómo se configuran todos estos elementos."*

#### 🖥️ Clic de Transición:
- **Clic:** Botón central púrpura **"Launch Match Settings Panel"** (o en la pestaña **Game Settings** del header).

---

### BLOQUE 2: PÁGINA DE CONFIGURACIÓN (MATCH SETTINGS PANEL) (02:45 - 05:00)

#### 2.1) Selección del Formato: La Escogencia Única (02:45 - 03:20)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Mostrar la cabecera del panel **Match Settings Panel**.
2. Bajar a la sección **"A) Game Mode"**.
3. Hacer clic primero en **"1 vs 1"** (notar cómo se ilumina en morado y abre los campos para Player 1 y Player 2).
4. Hacer clic luego en **"Team Battle"** (notar cómo se desmarca 1vs1 y aparecen los selectores de equipos).
5. Hacer clic finalmente en **"Free For All"** (notar cómo es una selección única y excluyente).

#### 🎙️ Palabras del Presentador:
> *"Ya estamos en el **Match Settings Panel**. Lo primero que encontramos en el apartado **A) Game Mode** es la selección del formato.*  
> 
> *Como pueden observar, la elección es **estrictamente única y excluyente**: si selecciono 1 vs 1 se habilitan dos contendientes; si elijo Team Battle puedo configurar de 2 a 4 equipos; y si elijo Free For All se activa la configuración individual para grupos de 3 a 8 jugadores.*  
> 
> *Al cambiar de modo, el sistema adapta automáticamente los formularios inferiores para evitar cualquier inconsistencia."*

---

#### 2.2) Múltiple Selección de Actividades y la Importancia del Orden (03:20 - 04:05)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Desplazarse a la sección **"B) Mini-Games Selection"**.
2. Señalar el diseño tipo *Puzzle Interlocking Deck* de 3 columnas (columna izquierda, columna central de control "Spine Control", y columna derecha).
3. Hacer clic a modo de prueba en una actividad cualquiera para que aparezca la insignia `#1` parpadeante en su lateral.
4. Luego hacer clic en una segunda actividad para mostrar cómo recibe la insignia `#2`.
5. Deseleccionar ambas para dejarlas libres momentáneamente.
6. Señalar la columna central **"Spine Control"** con sus indicadores LED (Status, Selected counter y la barra de energía).

#### 🎙️ Palabras del Presentador:
> *"En el bloque **B) Mini-Games Selection**, encontramos una de las joyas de Game Show Center: el deck interactivo de actividades.*  
> 
> *A diferencia del modo de juego que era único, aquí tenemos **selección múltiple**, y el **orden en el que damos clic es fundamental**.*  
> 
> *La primera actividad a la que le damos clic se convierte automáticamente en la Ronda #1, la siguiente será la Ronda #2, y así sucesivamente. Cada juego seleccionado muestra una etiqueta con su número de turno y un conector que se engancha visualmente con la columna central de control.*  
> 
> *Esta columna central monitorea el estado en tiempo real, indicándonos si el sistema está listo y cuántas actividades componen la partida."*

---

#### 2.3) Diferencia entre un Juego Básico y Premium (04:05 - 04:35)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Pasar el cursor sobre un juego como *Zero Margin* o *Trivia Quiz* (señalar la etiqueta con el ícono de gamepad: **Basic Game**).
2. Pasar el cursor sobre un juego como *Topic Takedown* o *GeoLocation* (señalar la etiqueta con el ícono de estrella dorada: **Premium Game**).
3. Mostrar en la esquina superior del panel el contador: **"0/1 Premium"**.

#### 🎙️ Palabras del Presentador:
> *"Notarán que cada juego cuenta con una etiqueta distintiva:*  
> *- Los **Basic Games** (con ícono de mando) son actividades esenciales sin restricción de uso en la rutina.*  
> *- Los **Premium Games** (con ícono de estrella dorada) incorporan mecánicas más avanzadas.*  
> 
> *En esta edición web gratuita podemos incluir hasta **1 actividad Premium por partida**, lo cual está indicado en este contador superior. Para eventos a gran escala que requieran dinámicas Premium ilimitadas, la plataforma cuenta con una versión Offline completa que veremos en proximos videos."*

---

#### 2.4) Los Score Presets y Definirlos Previo al Inicio (04:35 - 05:00)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Bajar a la sección **"C) Score Presets"**.
2. Señalar los 4 botones predeterminados: `10`, `20`, `40` y `-10`.
3. Dar clic en el botón superior derecho: **"+ Add Button"**.
4. Se agrega un nuevo recuadro: **Preset #5**.
5. Dar clic en el campo del nuevo botón y escribir el valor: `50`.

#### 🎙️ Palabras del Presentador:
> *"Por último, en la sección **C) Score Presets**, encontramos los botones de puntaje rápido.*  
> 
> *Es crucial definirlos **previo a iniciar las actividades**, ya que estos botones serán nuestras herramientas maestras durante la transmisión en vivo para premiar o penalizar a los participantes con un solo clic.*  
> 
> *Por defecto vienen configurados en +10, +20, +40 y -10, pero podemos personalizar los valores, eliminar los que no necesitemos o dar clic en **'+ Add Button'** para agregar nuevos valores, por ejemplo este botón de **50 puntos**.*  
> 
> *Podemos configurar desde un mínimo de 2 hasta un máximo de 8 botones de puntaje."*

---

### BLOQUE 3: PÁGINA DE INFORMACIÓN, CONTACTO Y POLÍTICAS (05:00 - 06:45)

#### 3.1) Cómo nos pueden Contactar y la Versión Offline (05:00 - 05:40)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Subir al encabezado (Header) de la aplicación y dar clic en el enlace **"Contact Us"** (o en el Footer).
2. Se abre el modal central: **"Information, Contact & Policies"**.
3. Asegurarse de que esté activa la pestaña **"Contact Us"** (borde verde esmeralda).
4. Señalar el correo oficial: `yoniadevs@gmail.com` y el botón **"Send Email"**.
5. Bajar un poco en el contenido del modal y señalar el recuadro sobre la **Complete Offline Standalone Edition** y el botón para copiar el asunto (*"I am interested in game-show-center"*).

#### 🎙️ Palabras del Presentador:
> *"Antes de configurar nuestra partida en vivo, demos un vistazo al modal de información y soporte. Damos clic en **'Contact Us'** en la barra superior.*  
> 
> *Aquí encontramos el canal oficial de comunicación con **YonIA Enterprise** a través del correo `yoniadevs@gmail.com`. Con el botón directo podemos redactar una consulta técnica o comercial.*  
> 
> *Asimismo, se destaca aquí la **Complete Offline Standalone Edition** para Windows. Esta versión nativa funciona 100% sin conexión a internet, con latencia cero, soporte multipantalla para proyectores independientes, audio de baja latencia y sin ningún límite de juegos Premium, ideal para auditorios y torneos presenciales.
Con capacidades de personalización propia de cada presentandor, como el uso de IA Generativa Local para la generacion de las configuraciones de cada juego y una
ampliación hasta una clase de 30 participantes al mismo tiempo"*

---

#### 3.2) Políticas de Privacidad (05:40 - 06:15)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. En el mismo modal, hacer clic en la segunda pestaña: **"Privacy Policy"** (borde azul índigo).
2. Desplazar suavemente el texto para mostrar las secciones de almacenamiento local y protección de datos.

#### 🎙️ Palabras del Presentador:
> *"Si pasamos a la pestaña **'Privacy Policy'**, podemos comprobar el estricto compromiso de privacidad de la plataforma.*  
> 
> *Game Show Center opera bajo un esquema orientado a la privacidad del usuario: los nombres de los competidores, puntajes y fotos **no se transmiten a servidores externos ni se comercializan**; todo reside en la memoria local (`localStorage`) de su propio navegador web.*  
> 
> *Esto brinda total tranquilidad a instituciones educativas y eventos privados."*

---

#### 3.3) Sobre Game Show Center (About Us) (06:15 - 06:45)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Dar clic en la cuarta pestaña: **"About Us"** (borde rosa).
2. Recorrer brevemente el texto sobre la visión del proyecto y el equipo de desarrollo.
3. Hacer clic en el botón de cerrar **"✕"** en la esquina superior derecha del modal.

#### 🎙️ Palabras del Presentador:
> *"Finalmente, en **'About Us'**, se detalla la visión de Game Show Center como un ecosistema interactivo que busca transformar presentaciones cotidianas en auténticos espectáculos de televisión.*  
> 
> *Una vez revisada esta sección, cerramos el modal dando clic en la equis superior para volver a nuestra configuración."*

#### 🖥️ Clic de Transición:
- **Clic:** Botón **"✕"** del modal `LegalModal`. Quedamos en la pantalla de `Settings`.

---

### BLOQUE 4: CONFIGURACIÓN DE LA PARTIDA DE PRUEBA (06:45 - 08:30)

#### 4.1) Selección de Modo Free for All 3 Players y Orden de Actividades (06:45 - 07:30)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. En **A) Game Mode**:
   - Dar clic en **"Free For All"**.
   - En el menú desplegable **"Number of Players"**, seleccionar **3 Players**.
2. En **B) Mini-Games Selection**:
   - Dar clic en **Zero Margin** (se marca como **#1**).
   - Dar clic en **TimeLine** (se marca como **#2**).
   - Dar clic en **Trivia Quiz** (se marca como **#3**).
3. Verificar que en la columna central *Spine Control* aparezca el indicador en verde: **"READY TO PLAY! (3 / 10)"**.
4. Dar clic en el botón verde central: **"Start Match 🚀"**.

#### 🎙️ Palabras del Presentador:
> *"Ahora sí, preparemos nuestra partida en vivo.*  
> 
> *1. En el modo de juego elegimos **Free For All** y en la cantidad de participantes seleccionamos **3 Players**.*  
> *2. En la selección de minijuegos, elegiremos exactamente estas 3 actividades en el siguiente orden:*  
>    *- Primero: **Zero Margin**, que queda como actividad número 1.*  
>    *- Segundo: **TimeLine**, que toma la posición número 2.*  
>    *- Tercero: **Trivia Quiz**, que será nuestra actividad número 3.*  
> 
> *Observen cómo la columna central confirma que tenemos 3 juegos listos. Damos clic en **'Start Match'** para pasar al Estudio de Producción y registrar a los competidores."*

#### 🖥️ Clic de Transición:
- **Clic:** Botón verde **"Start Match 🚀"**. La vista cambia a `OnGameHost`.

---

#### 4.2) Carga de Participantes (Pablo, Goofy, Mimi) y Valores por Defecto (07:30 - 08:30)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. **Paso 1: Players & Teams:**
   - Participante 1: Borrar el texto por defecto y escribir `Pablo`.
     - Dar clic en el recuadro con borde punteado de la foto del primer participante.
     - En el explorador de archivos, seleccionar `pablo.png`.
   - Participante 2: Escribir `Goofy`.
     - Dar clic en el recuadro de foto y seleccionar `goofy.png`.
   - Participante 3: Escribir `Mimi`.
     - Dar clic en el recuadro de foto y seleccionar `mimi.png`.
   - Clic en el botón inferior derecho: **"Save Participants & Continue →"**.

2. **Paso 2: Zero Margin Settings:**
   - **NO explicar la mecánica**.
   - Simplemente mostrar la pantalla y dar clic directo en **"Save & Confirm Zero Margin →"**.

3. **Paso 3: TimeLine Settings:**
   - **NO explicar la mecánica**.
   - Dar clic directo en **"Save & Confirm TimeLine →"**.

4. **Paso 4: Trivia Quiz Settings:**
   - **NO explicar la mecánica**.
   - Dar clic directo en **"Save & Confirm Trivia Quiz →"**.

5. **Paso 5: All Set for the Big Match! (Confirm & Launch):**
   - Mostrar el resumen: Modo `freeforall`, 3 participantes listos, 3 minijuegos seleccionados.
   - Dar clic en el botón principal: **"Enter Arena & Play!"**.

#### 🎙️ Palabras del Presentador:
> *"Llegamos al panel del Host. En el **Paso 1**, personalizamos a nuestros 3 concursantes:*  
> *- Al primer participante le ponemos el nombre **Pablo** y cargamos su foto haciendo clic en el recuadro de avatar.*  
> *- Al segundo le asignamos el nombre **Goofy** y subimos su respectiva imagen.*  
> *- Al tercer participante lo llamamos **Mimi** y cargamos su imagen de perfil.*  
> 
> *Damos clic en **'Save Participants & Continue'**.*  
> 
> *A partir de aquí, el asistente nos mostrará la configuración interna de cada juego seleccionado: Zero Margin, TimeLine y Trivia Quiz. Como les mencioné al inicio, hoy no tocaremos las reglas ni preguntas de cada dinámica; dejaremos todos los valores por defecto.*  
> 
> *- Confirmamos Zero Margin dando clic en **'Save & Confirm'**.*  
> *- Confirmamos TimeLine con **'Save & Confirm'**.*  
> *- Y confirmamos Trivia Quiz con **'Save & Confirm'**.*  
> 
> *Llegamos a la pantalla de confirmación final: todo está listo. ¡Damos clic en **'Enter Arena & Play!'** para encender las luces del escenario!"*

---

### BLOQUE 5: INICIA LA ARENA EN VIVO (08:30 - 11:45)

#### 5.1) Sistema de Puntajes: Puntos Positivos, Negativos y Reset (08:30 - 09:30)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Al cargar la **Live Game Show Arena**, señalar la barra superior que indica: `Live Game Show Arena | Mode: freeforall | Zero Margin (Game 1 of 3)`.
2. Señalar el **Competitors Bench** con las tarjetas de Pablo, Goofy y Mimi (mostrando sus fotos y marcador inicial en `0 pts`).
3. Hacer clic sobre la tarjeta de **Pablo** (se ilumina con borde azul y aparece en el panel de control inferior como *Selected Competitor*).
   - En los botones de **Quick Score Adjuster**, pulsar `+10 pts` (su marcador sube a 10).
   - Pulsar `+20 pts` (su marcador sube a 30).
4. Hacer clic sobre la tarjeta de **Goofy**:
   - Pulsar `+40 pts` (su marcador sube a 40).
   - Simular una equivocación: pulsar `-10 pts` (su marcador baja a 30).
5. Hacer clic sobre la tarjeta de **Mimi**:
   - Pulsar `+20 pts` dos veces (su marcador sube a 40).
   - Demostrar el botón **"Reset Points (0)"** en la esquina del panel para dejarla en 0 si fuera necesario, y volverle a sumar `+20 pts`.

#### 🎙️ Palabras del Presentador:
> *"¡Bienvenidos a la **Live Game Show Arena**! Esta es la vista que verán sus espectadores durante la transmisión en OBS o en la pantalla gigante del evento.*  
> 
> *En la parte superior tenemos el **Competitors Bench**, donde siempre están a la vista los iconos y los puntajes de todos los participantes.*  
> 
> *El sistema de puntuación es sumamente intuitivo:*  
> *- Si doy clic en **Pablo**, se convierte en el competidor activo. Con los botones rápidos puedo sumarle **+10** o **+20 puntos**, y observen cómo su tarjeta se actualiza en verde al instante.*  
> *- Si cambio a **Goofy**, puedo otorgarle **+40 puntos**, o si cometió una infracción, pulsar **-10 puntos** para aplicarle una deducción inmediata, marcándose en rojo.*  
> *- Y en caso de cualquier error de cálculo con algún participante, el botón **'Reset Points'** permite reiniciar su marcador a cero en cualquier momento.*  
> 
> *Todo el control de la competencia está en manos del anfitrión con cero fricción."*

---

#### 5.2) Uso de la Ruleta en Vivo: Sorteo de Turnos y Extracción de Jugadores (09:30 - 10:30)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. En la barra superior derecha de la arena (al lado del botón de finalizar), posicionar el cursor sobre el botón: **"Roulette 🎰"**.
2. Dar clic en **"Roulette"**.
3. Se despliega el modal central: **"Arena Roulette: Quick Draw • Equal Probability"**.
4. Mostrar los componentes de la ruleta:
   - La rueda SVG multicolor con sectores iguales para los tres jugadores activos: **Pablo**, **Goofy** y **Mimi**, con sus respectivos nombres y colores.
   - El puntero superior dorado a las 12 en punto.
   - La barra de chips de competidores: `Contestants (3 / 3 active) * Minimum 2 to spin`.
5. **Demostración de cómo extraer / excluir a un jugador de la ruleta:**
   - Señalar el chip de **Mimi** (muestra una cruz roja `✕`).
   - Dar clic sobre el chip de **Mimi**: su nombre pasa a estado tachado (`line-through`), su botón se atenúa y muestra un icono verde `+`.
   - Mostrar la rueda: **se recalcula en tiempo real a 2 sectores iguales (Pablo y Goofy al 50% cada uno)**, excluyendo a Mimi del sorteo.
   - Explicar la regla de seguridad: el sistema exige un mínimo de 2 participantes para poder girar. Si intentamos quitar a otro, los botones se bloquean con un icono de candado.
6. **Demostración de reincorporación:**
   - Dar clic nuevamente sobre el chip tachado de **Mimi**: se reincorpora al instante y la rueda vuelve a dividirse en 3 porciones equilibradas (33.3% cada una).
7. **Girar la ruleta:**
   - Dar clic en el botón principal inferior: **"Spin Wheel 🎯"**.
   - La rueda gira con aceleración y sonido de flip durante 3.5 segundos.
   - La rueda se detiene con precisión bajo el puntero dorado.
   - Se escucha la fanfarria de victoria y aparece el banner festivo: **"Contestant Selected!"** anunciando al concursante elegido (por ejemplo, *Goofy*).
8. **Regresar al juego:**
   - Dar clic en el botón gris **"Back to Arena"** (o en el botón superior "Close") para cerrar la ruleta y retomar el flujo del juego.

#### 🎙️ Palabras del Presentador:
> *"Muchas veces durante un show en vivo necesitamos decidir al azar quién responde primero, quién elige categoría o a quién le toca participar. Para eso contamos con una herramienta esencial integrada directamente en la arena: la **Ruleta en Vivo**.*  
> 
> *Damos clic en el botón superior **'Roulette'** y se abre este panel de sorteo rápido con probabilidades perfectamente equilibradas.*  
> 
> *Aquí vemos a nuestros tres participantes con sus porciones de rueda asignadas. Pero presten mucha atención a esta función clave: **la posibilidad de extraer o excluir a un jugador de la ruleta**.*  
> 
> *Supongamos que Mimi ya participó en el turno anterior y queremos que el próximo turno se dispute únicamente entre Pablo y Goofy. Simplemente hacemos clic sobre el chip de **Mimi**:*  
> *- Su nombre queda tachado temporalmente.*  
> *- Y observen la ruleta: se recalcula de inmediato dividiéndose al 50% entre Pablo y Goofy.*  
> 
> *Si queremos que vuelva a participar, damos un clic más sobre su nombre y se reintegra automáticamente al 100% de la rueda.*  
> 
> *Damos clic en **'Spin Wheel'**: la ruleta gira a toda velocidad con sus efectos de sonido y, tras unos segundos, el sistema proclama con fanfarria al participante seleccionado.*  
> 
> *Cerramos dando clic en **'Back to Arena'** y continuamos con nuestro evento sin haber perdido un solo segundo."*

---

#### 5.3) Posibilidad de Cambiar entre Actividades (10:30 - 11:15)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Dirigir el cursor a la barra de navegación del juego activo (justo encima del área central de la dinámica).
2. Señalar las tres píldoras: `1. Zero Margin`, `2. TimeLine`, `3. Trivia Quiz`.
3. Dar clic en el botón derecho **"Next Game →"** (o en la píldora `2. TimeLine`).
   - El título superior cambia a: **TimeLine (Game 2 of 3)**.
   - Señalar que los puntajes acumulados de Pablo, Goofy y Mimi **se mantienen intactos**.
4. Dar clic en la píldora `3. Trivia Quiz`.
   - El título superior cambia a: **Trivia Quiz (Game 3 of 3)**.
5. Dar clic en **"← Previous Game"** para regresar a TimeLine o Zero Margin.

#### 🎙️ Palabras del Presentador:
> *"Otra gran ventaja que ofrece Game Show Center es la **total flexibilidad para alternar entre actividades** durante la transmisión.*  
> 
> *En esta barra superior tenemos acceso directo tanto a los botones de **'Next Game'** y **'Previous Game'**, como a las píldoras individuales de cada dinámica.*  
> 
> *Si por razones de tiempo o dinámica del evento necesitamos saltar de Zero Margin a **TimeLine**, simplemente hacemos un clic. Noten que al cambiar de actividad, **los puntajes de Pablo, Goofy y Mimi se conservan intactos** en el bench superior.*  
> 
> *Podemos ir a **Trivia Quiz** y regresar a las actividades anteriores tantas veces como deseemos, sin perder el estado del marcador global."*

---

#### 5.4) Finalizar Ronda / Terminar la Partida (11:15 - 11:45)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Dejar claro al espectador que no ejecutaremos ninguna acción dentro de los juegos.
2. Llevar el cursor a la esquina superior derecha de la arena.
3. Posicionar el cursor sobre el botón dorado: **"End Match & Announce Winner 🏁"**.
4. Dar clic en **"End Match & Announce Winner"**.
5. Se despliega el modal de confirmación centrado:
   - Título: **"End Match?"**
   - Mensaje: *"Are you sure you want to finish the match and declare the final champion?"*
6. Dar clic en el botón azul de confirmación: **"Yes, End Match"**.

#### 🎙️ Palabras del Presentador:
> *"No jugaremos las rondas internas en este video para no hacer spoiler de los tutoriales dedicados.*  
> 
> *Una vez que el show llega a su clímax y queremos dar por finalizada la partida, nos dirigimos a la esquina superior derecha y damos clic en el botón dorado **'End Match & Announce Winner'**.*  
> 
> *El sistema nos solicitará una confirmación de seguridad para evitar cierres accidentales. Confirmamos dando clic en **'Yes, End Match'**."*

---

#### 5.5) Pantalla de Ganadores y Leaderboard Final (11:45 - 12:20)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Se carga la pantalla **WinnerStage** con efectos dorados, corona y luces.
2. Señalar el círculo central del podio (**Champion Spotlight**):
   - Muestra la foto grande del ganador, su nombre y la insignia parpadeante de **Winner 👑**.
3. Bajar la vista a la sección **"Final Match Standings & Leaderboard"**:
   - Señalar las medallas:
     - 🥇 **1st Place** (medalla dorada).
     - 🥈 **2nd Place** (medalla plateada).
     - 🥉 **3rd Place** (medalla de bronce).
4. Señalar los botones de acción inferior: **"Play Again / Configure Match"** y **"Main Menu"**.

#### 🎙️ Palabras del Presentador:
> *"¡Y este es el espectacular cierre de gala de Game Show Center!*  
> 
> *La pantalla de premiación genera automáticamente la celebración del campeón con fanfarria visual, destacando a quien obtuvo la puntuación más alta con su corona, foto en primer plano y puntaje final.*  
> 
> *Y justo debajo tenemos el **Leaderboard definitivo**, que clasifica a todos los concursantes con sus respectivas medallas de primer, segundo y tercer lugar.*  
> 
> *Desde aquí, el anfitrión tiene la opción de volver a la configuración con **'Play Again'** para iniciar una revancha inmediata, o regresar al menú principal."*

---

### BLOQUE 6: CIERRE DEL VIDEO Y DESPEDIDA (12:20 - 13:00)

#### 🖥️ Acción en Pantalla / Clics (OBS):
1. Dar clic en el botón **"Main Menu"** (o en el logo de Game Show Center en el header).
2. Quedar nuevamente en la pantalla principal (Home).
3. El cursor reposa suavemente en el centro de la pantalla.
4. Transición final de OBS a cámara completa del presentador o fundido a negro con tarjetas finales de suscripción.

#### 🎙️ Palabras del Presentador:
> *"Regresamos al Menú Principal dando clic en **'Main Menu'**, completando así el ciclo completo de una producción en vivo con Game Show Center.*  
> 
> *Como pudieron apreciar, la plataforma combina una interfaz atractiva para el espectador con herramientas ágiles y precisas para el productor del evento.*  
> 
> *No olviden seguirnos, aqui os dejo el QR tanto del sitio web para que hagan sus pruebas como de nuestro facebook, hay encontraran en la publicación fijada donde me ayudarian un monton en completarla, en los siguientes videos desglosaremos cada una de las actividades paso a paso: Zero Margin, TimeLine, Trivia Quiz, como la version definitiva para Windows y mucho más.*  
> 
> *Si desean implementar esta solución en su escuela, empresa o canal de streaming, recuerden revisar los enlaces en la descripción y contactar al equipo oficial de YonIA Studio.*  
> 
> *¡Muchas gracias por acompañarnos y nos vemos en el próximo video de Game Show Center!"*

---

## 📌 Resumen Rápido de Clics para el Grabador (Cheat-Sheet de Mano)

Imprime o ten abierta esta chuleta rápida en un segundo monitor mientras grabas en OBS:

```
[00:00] HOME
├── Mostrar Hero y Título.
├── Scroll a "Three Tailored Game Modes" (1vs1, Team, FFA).
├── Scroll a "How to Host an Event in 4 Simple Steps".
└── CLIC: "Launch Match Settings Panel".

[02:45] SETTINGS PANEL
├── Mostrar "A) Game Mode": Probar 1vs1 -> Team -> Dejar en Free For All (3 Players).
├── Mostrar "B) Mini-Games Selection": Explicar orden (#1, #2, #3) y Basic vs Premium.
├── Mostrar "C) Score Presets": CLIC "+ Add Button" -> Escribir "50".
└── CLIC: "Contact Us" (en header).

[05:00] MODAL LEGAL
├── Tab "Contact Us": Mostrar correo y versión offline.
├── Tab "Privacy Policy": Explicar localStorage y privacidad.
├── Tab "About Us": Visión de la app.
└── CLIC: "✕" (cerrar modal).

[06:45] REGISTRO Y ONGAMEHOST
├── En Settings: Verificar FFA (3 Players) + Zero Margin (#1) + TimeLine (#2) + Trivia Quiz (#3).
├── CLIC: "Start Match 🚀".
├── Step 1 Profiles:
│   ├── Player 1: "Pablo" + subir pablo.png
│   ├── Player 2: "Goofy" + subir goofy.png
│   ├── Player 3: "Mimi" + subir mimi.png
│   └── CLIC: "Save Participants & Continue →".
├── Step 2 (Zero Margin): CLIC "Save & Confirm Zero Margin →" (sin explicar).
├── Step 3 (TimeLine): CLIC "Save & Confirm TimeLine →" (sin explicar).
├── Step 4 (Trivia Quiz): CLIC "Save & Confirm Trivia Quiz →" (sin explicar).
└── Step 5 (Launch): CLIC "Enter Arena & Play!".

[08:30] LIVE ARENA - PUNTAJES
├── Explicar Bench superior y tarjetas de competidores.
├── Clic Pablo -> Subir puntos (+10, +20).
├── Clic Goofy -> Subir (+40) y restar (-10).
└── Clic Mimi -> Subir (+20, +20) y mostrar botón "Reset Points (0)".

[09:30] LIVE ARENA - RULETA Y EXTRACCIÓN
├── CLIC: Botón "Roulette 🎰" (en cabecera de la arena).
├── Explicar rueda y los chips de Contestants (Pablo, Goofy, Mimi).
├── Demostrar extracción: Clic en chip de "Mimi" (se tacha y rueda se divide en 2).
├── Reincorporar: Clic nuevamente en "Mimi" (vuelve a 3 sectores iguales).
├── CLIC: "Spin Wheel 🎯" (esperar 3.5s de giro y fanfarria).
└── CLIC: "Back to Arena" (cerrar ruleta).

[10:30] LIVE ARENA - NAVEGACIÓN Y CIERRE
├── Navegación entre juegos: Clic "Next Game" (TimeLine) y clic "Trivia Quiz".
│   (Resaltar que los puntajes no se pierden).
├── CLIC: "End Match & Announce Winner 🏁".
└── CLIC MODAL: "Yes, End Match".

[11:45] WINNER PODIUM & LEADERBOARD
├── Mostrar Champion Spotlight (corona, foto, puntos).
├── Mostrar Leaderboard con medallas (1st, 2nd, 3rd).
├── CLIC: "Main Menu".
└── [13:00] Despedida y fin de grabación.
```
