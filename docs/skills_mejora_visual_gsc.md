# Guía de Skills para la Mejora Visual de Game Show Center (GSC)

> **Ubicación de Skills:** `.gemini/config/skills/`  
> **Objetivo:** Catálogo de habilidades especializadas disponibles en el entorno para elevar el diseño, animación, microinteracciones y presencia visual de Game Show Center tanto en su versión Web (`frontend-react`) como en su versión de Escritorio Offline (`JavaFX / Runtime nativo`).

---

## 🎯 Resumen Ejecutivo

Para convertir Game Show Center en una plataforma con acabado de **estudio de televisión profesional (*broadcast-grade*)**, los skills instalados se han dividido en dos grandes bloques estratégicos:

1. **Creación y Desarrollo Web:** Habilidades centradas en tecnologías de vanguardia para navegador (React, Tailwind CSS, GSAP, Canvas, Three.js, Framer Motion y responsive design para transmisiones en OBS).
2. **Enfoque de la Aplicación y Experiencia de Concurso:** Habilidades centradas en la psicología del show, microinteracciones de alta tensión, diseño de sistemas de color y tipografía de proyector, sonido sincronizado y estados de interfaz para anfitriones y competidores en vivo.

---

## 🌐 PARTE 1: Skills Orientados a la Creación y Desarrollo Web (`frontend-react`)

Herramientas enfocadas en la arquitectura visual de la versión web, componentes dinámicos en React, layouts modernos y efectos especiales para pantalla.

---

### 1. `frontend-ui-dark-ts`
- **Explicación del skill:** Sistema integral de diseño para interfaces oscuras modernas basado en React, Tailwind CSS y Framer Motion. Proporciona patrones para tarjetas flotantes, glassmorphism controlado, iluminación perimetral y paletas oscuras de alto rendimiento.
- **Útil para:** Web.
- **Ejemplo de uso en caso de GSC:** Rediseñar la pantalla de la arena en vivo (`ArenaStage.jsx`) y el panel de configuración (`Settings.jsx`) con tarjetas de jugadores translúcidas, reflejos sutiles de neón en los bordes y barras de progreso energéticas que no deslumbran ni fatigan la vista durante transmisiones prolongadas.

---

### 2. `cinematic-ui-ux`
- **Explicación del skill:** Especialista en construir experiencias cinematográficas en la web utilizando GSAP 3.12+, tipografía cinética, transiciones de pantalla con scrubbing de canvas y cumplimiento de accesibilidad para movimientos intensos (WCAG 2.2).
- **Útil para:** Web.
- **Ejemplo de uso en caso de GSC:** Crear cortinillas cinemáticas de presentación estilo programa de televisión al pasar de un minijuego a otro (ejemplo: transición con zoom dramático y efecto de barrido visual entre *Zero Margin* y *TimeLine*), así como una intro impactante en el `LoadPage`.

---

### 3. `animejs-animation`
- **Explicación del skill:** Dominio avanzado de la librería Anime.js para orquestar animaciones complejas basadas en SVG, morfismo de trazados, secuencias cronometradas y microefectos escalonados.
- **Útil para:** Web.
- **Ejemplo de uso en caso de GSC:** Animar la desaceleración hiperrealista de la ruleta en `ArenaRouletteModal.jsx`, efectos de confeti vectorial SVG cayendo al declarar un ganador y la animación de conteo numérico rápido cuando los marcadores de los competidores suman o restan puntaje.

---

### 4. `threejs-animation`
- **Explicación del skill:** Desarrollo de animaciones 3D en la web mediante Three.js: cinemática de objetos, mezcla de esqueletos y clips GLTF, iluminación direccional y sombras volumétricas.
- **Útil para:** Web.
- **Ejemplo de uso en caso de GSC:** Incorporar un podio tridimensional interactivo en la pantalla final de ganadores (`WinnerStage.jsx`), con un trofeo dorado modelado en 3D que gira suavemente y proyecta destellos de luz reactivos según el competidor coronado.

---

### 5. `spline-3d-integration`
- **Explicación del skill:** Integración e incrustación de escenas y componentes 3D interactivos creados en Spline dentro de aplicaciones React, aprovechando su API de eventos y variables en tiempo de ejecución.
- **Útil para:** Web.
- **Ejemplo de uso en caso de GSC:** Reemplazar los botones planos del anfitrión por "buzzers" (pulsadores de concurso) modelados en 3D interactivo que se comprimen con física de rebote realista al hacer clic, o un temporizador volumétrico con estilo reloj de arena futurista.

---

### 6. `magic-ui-generator`
- **Explicación del skill:** Generación, prototipado y comparación rápida de variantes de componentes de interfaz modernos y estilizados mediante bibliotecas de diseño curadas (Magic by 21st.dev).
- **Útil para:** Web.
- **Ejemplo de uso en caso de GSC:** Generar 3 o 4 variaciones estilísticas del menú selector de minijuegos (*Puzzle Deck*) y del banco de competidores (*Competitors Bench*), permitiendo al equipo elegir la opción visualmente más atractiva antes de implementarla definitivamente.

---

### 7. `tailwind-design-system`
- **Explicación del skill:** Construcción de sistemas de diseño estructurados y consistentes en Tailwind CSS, incluyendo tokens de diseño, variantes compuestas (`cva`), soporte responsive para proyectores y contenedores adaptativos.
- **Útil para:** Web.
- **Ejemplo de uso en caso de GSC:** Centralizar en un archivo de configuración de Tailwind todos los colores oficiales de GSC (azul medianoche `#0d111c`, púrpura de producción `#8b5cf6`, verde acierto `#10b981` y oro de victoria `#f59e0b`), asegurando que todos los minijuegos actuales y futuros hereden exactamente las mismas sombras, radios de curvatura y grosores de borde.

---

### 8. `ui-motion`
- **Explicación del skill:** Aplicación de personalidades de animación física (*StyleSeed Motions*: Spring, Silk, Snap, Float, Pulse) combinadas con patrones de entrada, salida, pulsación y reorganización de layout (*pop-in*, *shimmer*, *reveal-blur*).
- **Útil para:** Web.
- **Ejemplo de uso en caso de GSC:** Asignar una física elástica (*Spring*) a las tarjetas de los jugadores cuando reciben puntos, un efecto de sacudida seca (*Snap*) cuando reciben una penalización de puntaje, y un efecto de brillo deslizante (*shimmer*) sobre el participante que ocupa el primer lugar.

---

### 9. `iconsax-library`
- **Explicación del skill:** Catálogo exhaustivo de iconografía prémium en estilos lineal, relleno, bitono y efecto vidrio, con optimización SVG para aplicaciones de alta fidelidad.
- **Útil para:** Web (y exportable a Offline).
- **Ejemplo de uso en caso de GSC:** Reemplazar los emojis estándar del sistema operativo por iconos vectoriales consistentes con estética de televisión para las acciones del anfitrión (ruleta, configuración, inicio de partida, medallas de podio y switches de juegos).

---

### 10. `emil-design-eng`
- **Explicación del skill:** Guía avanzada inspirada en los principios de Emil Kowalski para el diseño y revisión de interfaces web: física de resortes, feedback háptico visual, estados de hover sofisticados y microinteracciones de precisión artesanal.
- **Útil para:** Web.
- **Ejemplo de uso en caso de GSC:** Afinar la experiencia de arrastre e interacción con los chips de concursantes en la ruleta, de modo que al excluir o incluir a un participante la rueda se redistribuya con una animación de amortiguación natural y fluida.

---

## 🏆 PARTE 2: Skills Orientados al Enfoque de la Aplicación y Experiencia de Show (`Web / Offline / JavaFX`)

Herramientas enfocadas en la experiencia de usuario (UX) de un concurso en vivo, la identidad gráfica global, legibilidad para auditorios/proyectores, tensión competitiva y consistencia entre la versión web y el cliente nativo de escritorio.

---

### 1. `design-spells`
- **Explicación del skill:** Catálogo de detalles visuales, trucos de diseño y microinteracciones singulares que aportan "magia", sorpresa y alta recordación a las aplicaciones.
- **Útil para:** Ambas (Web y Offline).
- **Ejemplo de uso en caso de GSC:** Añadir un efecto dinámico de "corona flotante" con partículas doradas que viaje suavemente de una foto a otra cuando un competidor supera en puntos al líder actual, generando emoción visual instantánea para el público del show.

---

### 2. `better-ui`
- **Explicación del skill:** Auditoría y corrección milimétrica de interfaces: alineación óptica de textos e iconos, radios de curvatura consistentes, jerarquía de capas, sombras con caída natural y estados de botones activos/inactivos.
- **Útil para:** Ambas (Web y Offline).
- **Ejemplo de uso en caso de GSC:** Corregir desalineaciones en la cabecera del estudio de producción (`Spine Control`), garantizando que los textos de puntuación, medallas y temporizadores conserven una lectura limpia y profesional sin solaparse al redimensionar la ventana.

---

### 3. `better-colors`
- **Explicación del skill:** Construcción de sistemas cromáticos accesibles, generación de paletas semánticas equilibradas y medición estricta de contraste según normativas WCAG.
- **Útil para:** Ambas (Web y Offline).
- **Ejemplo de uso en caso de GSC:** Definir una paleta con contraste calibrado para proyectores de auditorio y pantallas LED secundarias, evitando que los colores oscuros de fondo "laven" los números de puntuación o que los textos verdes/rojos pierdan legibilidad a distancia.

---

### 4. `better-typography`
- **Explicación del skill:** Optimización del renderizado de texto: escalas tipográficas armónicas, espaciado entre letras (*tracking*), ligaduras numéricas monoespaciadas y control de truncamiento elegante.
- **Útil para:** Ambas (Web y Offline).
- **Ejemplo de uso en caso de GSC:** Configurar cifras monoespaciadas tabulares en los marcadores de puntos y cronómetros de los minijuegos. Esto evita que el ancho del texto salte o vibre visualmente cuando los números cambian con rapidez (por ejemplo, al pasar de 9 a 10 o de 99 a 100 puntos).

---

### 5. `emotional-arc-designer`
- **Explicación del skill:** Diseño de interfaces guiadas por la curva emocional del usuario (anticipación, tensión, clímax y celebración catártica).
- **Útil para:** Ambas (Web y Offline).
- **Ejemplo de uso en caso de GSC:** Programar una progresión visual en la arena: las primeras rondas mantienen colores azules y tranquilos; en las rondas finales la iluminación de la interfaz se intensifica hacia tonos violetas y ámbar con pulsaciones de ritmo rápido; y en la pantalla de campeón estalla en dorados y fuegos artificiales.

---

### 6. `ui-states`
- **Explicación del skill:** Diseño exhaustivo de estados de pantalla que suelen olvidarse: estado inicial (vacío), estado de carga, estado de desconexión, pausas técnicas y confirmaciones de seguridad.
- **Útil para:** Ambas (Web y Offline).
- **Ejemplo de uso en caso de GSC:** Crear un estado visual de "Pausa Técnica / Intermedio de Transmisión" para cuando el anfitrión necesite suspender la partida momentáneamente en un evento sin que la pantalla se vea rota o descuidada.

---

### 7. `ux-feedback`
- **Explicación del skill:** Incorporación de estados claros de retroalimentación en tiempo real (indicadores de confirmación, advertencias visuales inmediatas y salvaguardas contra errores humanos).
- **Útil para:** Ambas (Web y Offline).
- **Ejemplo de uso en caso de GSC:** Agregar una animación de advertencia luminosa pulsante en el botón *"End Match"* y en las alertas de penalizaciones, previniendo que el presentador cierre la partida o descuente puntos por accidente durante la adrenalina del vivo.

---

### 8. `soundza`
- **Explicación del skill:** Búsqueda, audición, integración y generación de efectos de sonido, fanfarrias y música ambiental diseñados para videojuegos y aplicaciones interactivas.
- **Útil para:** Ambas (Web y Offline).
- **Ejemplo de uso en caso de GSC:** Acompañar los elementos visuales con un paisaje sonoro sincronizado: sonido de "tick-tick" mecánico al girar la ruleta, sonido de error contundente en respuestas fallidas, tic-tac tenso en los últimos 5 segundos del cronómetro y fanfarria orquestal triunfante al revelar el podio.

---

### 9. `theme-factory`
- **Explicación del skill:** Paquetes curados de temas gráficos completos con combinaciones tipográficas y paletas de color con roles definidos para aplicar cambios estéticos coherentes de forma instantánea.
- **Útil para:** Ambas (Web y Offline).
- **Ejemplo de uso en caso de GSC:** Permitir al anfitrión elegir "Skins de Programa" (por ejemplo: *Theme Neon Esports*, *Theme Golden Gala TV*, *Theme Retro Arcade 80s* o *Theme Kids Carnival*), transformando toda la identidad visual del evento con un solo selector sin alterar la lógica de juego.

---

### 10. `anti-slop-design` / `anti-ui-slop`
- **Explicación del skill:** Filtro crítico de diseño que identifica y erradica patrones genéricos de IA (*frontend slop*, bordes sobredimensionados sin sentido, sombras excesivas y cajas repetitivas), imponiendo jerarquías visuales intencionadas y con identidad de autor.
- **Útil para:** Ambas (Web y Offline).
- **Ejemplo de uso en caso de GSC:** Auditar la interfaz completa para asegurar que Game Show Center no luzca como una plantilla estándar de dashboard web, sino como un software de entretenimiento profesional con ADN propio y calidad de estudio televisivo.

---

## 📊 Matriz Comparativa y Recomendación de Adopción

| Skill | Ámbito Principal | Impacto Visual en GSC | Complejidad de Integración |
| :--- | :---: | :---: | :---: |
| **`frontend-ui-dark-ts`** | Web | ⭐⭐⭐⭐⭐ (Base estructural de la UI oscura) | Baja |
| **`design-spells`** | Web / Offline | ⭐⭐⭐⭐⭐ (Efecto "magia" y corona de líder) | Media |
| **`better-colors`** | Web / Offline | ⭐⭐⭐⭐⭐ (Contraste para proyectores y TV) | Baja |
| **`better-typography`** | Web / Offline | ⭐⭐⭐⭐⭐ (Números tabulares sin saltos) | Baja |
| **`animejs-animation`** | Web | ⭐⭐⭐⭐ (Ruleta y saltos de marcador) | Media |
| **`soundza`** | Web / Offline | ⭐⭐⭐⭐ (Audio sincronizado con la animación) | Media |
| **`ui-motion`** | Web | ⭐⭐⭐⭐ (Física de rebote en competidores) | Media |
| **`cinematic-ui-ux`** | Web | ⭐⭐⭐⭐ (Transiciones épicas entre rondas) | Alta |
| **`threejs-animation`** | Web | ⭐⭐⭐ (Podio y trofeo 3D en WinnerStage) | Alta |
| **`theme-factory`** | Web / Offline | ⭐⭐⭐⭐ (Múltiples skins para shows) | Media |

---

## 🚀 Hoja de Ruta Sugerida para Mejorar GSC

1. **Fase 1 (Fundaciones - 1 a 2 días):**
   - Utilizar **`better-colors`** y **`better-typography`** para fijar la escala tipográfica con números monoespaciados y contrastes aprobados para proyección en pantallas grandes.
   - Aplicar **`anti-slop-design`** para depurar inconsistencias visuales en márgenes, sombras y bordes.
2. **Fase 2 (Sensación de Concurso en Vivo - 2 a 3 días):**
   - Integrar **`design-spells`** y **`ui-motion`** para la corona dinámica de líder, vibraciones al penalizar puntos y transiciones de podio.
   - Sincronizar efectos de audio con **`soundza`** en la ruleta, pulsadores y final de ronda.
3. **Fase 3 (Espectáculo Visual Avanzado - 3 a 5 días):**
   - Implementar cortinillas de cambio de juego con **`cinematic-ui-ux`**.
   - Diseñar el podio de victoria con trofeo en 3D usando **`threejs-animation`** o **`spline-3d-integration`**.
