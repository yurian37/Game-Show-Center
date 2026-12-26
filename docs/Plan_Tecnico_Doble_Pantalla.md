# Plan Técnico Maestro — Arquitectura de Doble Pantalla (Game Show Center Web)

Este plan describe cómo implementar el modo **Doble Pantalla** en la versión web (`frontend-react/`) separando la **Cabina del Anfitrión (Pantalla 1)** de la **Presentación al Público / Proyector (Pantalla 2)** sin introducir dependencias externas, sin romper Vercel y sin filtrar spoilers.

---

## 1. Flujo de Pantallas Objetivo

* **Pantalla 1 (Anfitrión / Presentador):**
  `Menú Principal` → `Selección de Modo, Juegos y Botones de Puntos (Settings)` → `Configuración de Juegos (OnGameHost)` → `Inicio Arena (genera URL para Pantalla del Público)` → `Panel de Presentador` (Banca de Competidores, Asignación de puntos, Cambio entre actividades, Actividades de Oportunidad, Panel secreto con la respuesta activa, Finalizar Partida) → `Menú Principal`
* **Pantalla 2 (Presentación al Público / Proyector):**
  `Espera / Conexión` → `Arena Pública` (Banca de Competidores, Puntos por jugador con efectos y corona, Escenario de la actividad activa sin spoilers, Aparición sincronizada de Actividades de Oportunidad y transiciones) → `Podio (WinnerStage)` → `Cerrar Pantalla`

---

## 2. Arquitectura Técnica (Cero Costos de Servidor y Sin 404 en Vercel)

* **Ruta de Pantalla 2 compatible con Vercel (sin `react-router`):**
  ```text
  https://game-show-center.vercel.app/?stage=public&session=<SESSION_ID>
  ```
  En `frontend-react/src/main.jsx`, si `new URLSearchParams(window.location.search).get('stage') === 'public'`, se monta directamente `<AudienceStageApp />` en pantalla completa (sin menú de navegación ni banners laterales).
* **Canal de sincronización (`BroadcastChannel` + `localStorage`):**
  * **Pantalla 1 (Anfitrión)** es la única fuente de verdad: ejecuta la lógica del juego, guarda el último snapshot público en `localStorage` (`gsc_stage_state_<sessionId>`) y lo transmite por `BroadcastChannel('gsc_stage_<sessionId>')`.
  * **Pantalla 2 (Público)** es solo lectura: al abrirse emite `STAGE_HELLO`, recupera el snapshot actual y renderiza en espejo. Si se recarga (`F5`), recupera el estado en curso automáticamente.
* **Cero spoilers por diseño:** cada minijuego acepta `viewRole="host" | "audience"`. En `host`, el minijuego reporta dos estructuras separadas:
  * `publicState` → **sí viaja** a Pantalla 2 (tablero, pregunta, letras reveladas, cronómetro, pistas públicas).
  * `hostSecret` → **nunca sale de Pantalla 1** (respuesta correcta, palabra secreta, personaje, ubicación o canción).
* **Control de audio (SFX):** selector en la Cabina del Anfitrión (`Solo Público` | `Solo Anfitrión` | `Ambos`) para evitar eco duplicado entre las dos ventanas.

---

## 3. Modelo e Intensidad Recomendados en Antigravity

| Fase | Objetivo | Modelo | Intensidad |
| :--- | :--- | :--- | :--- |
| **Fase 0** | Crear rama aislada en Git | Terminal local | — |
| **Fase 1** | Motor `stageSync.js` + detección de ruta `?stage=public` | Máxima capacidad (Pro / Opus) | **Alta** |
| **Fase 2** | Cabina de Presentador (`ArenaStage`) + Escenario Público (`AudienceStageApp`) + Podio | Máxima capacidad | **Alta** |
| **Fase 3** | Sincronización de las 5 Actividades de Oportunidad (`Chance`) | Máxima capacidad | **Media–Alta** |
| **Fase 4** | Minijuegos Lote A (`Trivia Quiz`, `Hangman`, `Topic Takedown`) | Principal de código | **Media–Alta** |
| **Fase 5** | Minijuegos Lote B (`GeoLocation`, `Guess Character`, `Snap Solve`, `Rapid Rhythm`) | Principal de código | **Media–Alta** |
| **Fase 6** | Minijuegos Lote C (`TimeLine`, `TicTacToe`, `Zero Margin`) | Principal de código | **Media–Alta** |
| **Fase 7** | Auditoría anti-spoilers, modo 1 pantalla, Light/Dark Mode y merge | Estándar / Rápido | **Media** |

---

## 4. Fase 0 — Preparación en Git

Ejecuta en la terminal antes de iniciar la Fase 1:

```bash
git checkout -b feat/dual-screen-stage
```

---

## 5. Fase 1 — Motor de Sincronización y Ruta de Pantalla Pública

* **Modelo:** Máxima capacidad · **Intensidad:** Alta

### Prompt 1 (Antigravity)

```text
Actúa como arquitecto React/Vite. Trabaja únicamente dentro de frontend-react/.
Crea el motor base de sincronización para doble pantalla sin instalar librerías externas y sin modificar todavía los 10 minijuegos:

1. Crea frontend-react/src/services/stageSync.js usando BroadcastChannel + respaldo en localStorage (clave gsc_stage_state_<sessionId>).
   - Exporta: createStageSessionId(), buildAudienceStageUrl(sessionId) (usando ?stage=public&session=<id> sobre window.location.origin + window.location.pathname), createHostChannel(sessionId, { onAudienceConnect, onAudienceDisconnect }) y createAudienceChannel(sessionId, { onStateSync, onHostClosed }).
   - Define un esquema claro para STAGE_STATE_SYNC con: phase ('waiting' | 'arena' | 'winner' | 'closed'), theme ('dark' | 'light'), audioTarget ('audience' | 'host' | 'both'), gameMode, profiles, scores, scoreFx, leaderIds, currentGameIndex, selectedGames (solo metadatos públicos: name, plan), activeGamePublicState (NUNCA incluir hostSecret), gameTransition, activeChanceOverlay y winnerPayload.
   - Incluye handshake STAGE_HELLO / STAGE_ACK, heartbeat cada 3s para saber si Pantalla 2 está conectada, y limpieza al desmontar y en beforeunload.

2. En frontend-react/src/main.jsx, detecta si la URL tiene ?stage=public&session=.... Si existe, renderiza de forma lazy AudienceStageApp (frontend-react/src/components/stage/AudienceStageApp.jsx); de lo contrario renderiza <App /> normalmente.

3. Crea un esqueleto funcional de AudienceStageApp.jsx que sincronice data-theme y la clase .dark, muestre pantalla de espera en phase === 'waiting', muestre una vista base en phase === 'arena', muestre <WinnerStage /> con botón "Cerrar Pantalla" en phase === 'winner', y utilice los tokens de diseño existentes (bg-gsc-canvas, gsc-panel, etc.).

4. Al terminar ejecuta npm run build y npm run lint dentro de frontend-react/.
```

### Dónde revisar que se aplicó correctamente
* **Archivos nuevos:**
  * `frontend-react/src/services/stageSync.js`
  * `frontend-react/src/components/stage/AudienceStageApp.jsx`
* **Archivo editado:** `frontend-react/src/main.jsx`
* **Prueba manual:** abrir `http://localhost:3000/?stage=public&session=test123` en una pestaña nueva. Debe mostrar la pantalla limpia de espera (sin header ni paneles de sponsor) respetando el tema Claro/Oscuro.
* **Commit:** `git add . && git commit -m "feat(stage): add dual-screen sync engine and audience route"`

---

## 6. Fase 2 — Cabina de Presentador (Pantalla 1) y Escenario Público (Pantalla 2)

* **Modelo:** Máxima capacidad · **Intensidad:** Alta

### Prompt 2 (Antigravity)

```text
Trabaja únicamente en frontend-react/. Conecta ArenaStage.jsx, GameArenaDriver.jsx, WinnerStage.jsx, soundManager.js, App.jsx y AudienceStageApp.jsx usando src/services/stageSync.js:

1. En ArenaStage.jsx (Pantalla 1 — Anfitrión):
   - Al montar, genera un sessionId y abre createHostChannel.
   - Agrega una barra compacta de "Cabina de Presentador" en la parte superior con:
     * URL de Pantalla del Público (buildAudienceStageUrl(sessionId)).
     * Botón "Copiar URL" y enlace/botón "Abrir Pantalla Público" (<a target="_blank" rel="noopener noreferrer">).
     * Indicador de estado ("Público conectado" / "Esperando pantalla").
     * Selector de audio SFX ("Solo Público" | "Solo Anfitrión" | "Ambos", por defecto "Solo Público" cuando Pantalla 2 está conectada).
   - Mantén la Banca de Competidores, los botones de asignación de puntos, el cambio entre actividades y el botón Finalizar Partida.
   - Agrega un recuadro exclusivo del anfitrión ("Guía / Respuesta del Anfitrión") que muestre hostSecret ({ title, answer, hint, details }) cuando el juego activo lo reporte, etiquetado como "Solo visible para el anfitrión — oculto al público".
   - Al pulsar Finalizar Partida: emite phase: 'winner' con winnerPayload (profiles, scores, gameMode, selectedGames) hacia Pantalla 2 para mostrar el Podio, conserva el snapshot en localStorage para que Pantalla 2 no pierda el podio, y navega Pantalla 1 al Menú Principal (onNavigate('home')).

2. En GameArenaDriver.jsx:
   - Acepta props opcionales: viewRole = 'host' ('host' | 'audience'), syncedPublicState = null y onSyncState (({ publicState, hostSecret }) => void).
   - Reenvía estas props a <PlayComponent />. En viewRole === 'audience', oculta controles exclusivos del host y prioriza legibilidad de proyector.

3. En AudienceStageApp.jsx (Pantalla 2 — Público):
   - En phase === 'arena': renderiza Banca de Competidores con puntajes en vivo, animaciones scoreFx, corona al líder, <GameArenaDriver viewRole="audience" syncedPublicState={activeGamePublicState} /> y <CinematicGameTransition /> al cambiar actividad.
   - En phase === 'winner': renderiza <WinnerStage /> en modo público y sustituye la navegación por el botón principal "Cerrar Pantalla" (ejecuta window.close() y, si el navegador lo bloquea, muestra un aviso limpio indicando que ya puede cerrar la pestaña).

4. Ajusta soundManager.js para respetar audioTarget y evitar audio duplicado entre ambas ventanas.
5. Ejecuta npm run build y npm run lint al finalizar.
```

### Dónde revisar que se aplicó correctamente
* **Archivos editados:** `ArenaStage.jsx`, `GameArenaDriver.jsx`, `AudienceStageApp.jsx`, `WinnerStage.jsx`, `soundManager.js`, `App.jsx`.
* **Prueba en 2 ventanas (`localhost:3000`):**
  * Menú → Settings → Host → Iniciar Arena → Abrir Pantalla Público en segunda ventana.
  * El indicador cambia a **Público conectado**.
  * Sumar/restar puntos en Pantalla 1 actualiza puntos, animación y corona en Pantalla 2 sin eco de audio.
  * Cambiar de actividad dispara la transición cinemática en Pantalla 2.
  * Pulsar **Finalizar Partida** lleva Pantalla 2 al **Podio** (con botón *Cerrar Pantalla*) y devuelve Pantalla 1 al **Menú Principal**.
* **Commit:** `git add . && git commit -m "feat(stage): wire host presenter deck and public audience stage"`

---

## 7. Fase 3 — Actividades de Oportunidad (`Chance`) en Doble Pantalla

* **Modelo:** Máxima capacidad · **Intensidad:** Media–Alta

### Prompt 3 (Antigravity)

```text
Trabaja únicamente en frontend-react/. Sincroniza las 5 actividades de oportunidad entre Pantalla 1 (Anfitrión) y Pantalla 2 (Público):
- frontend-react/src/components/chance/ChanceLauncher.jsx
- frontend-react/src/components/ArenaRouletteModal.jsx
- frontend-react/src/components/chance/ArenaDiceModal.jsx
- frontend-react/src/components/chance/ArenaCoinFlipModal.jsx
- frontend-react/src/components/chance/ArenaMagic8BallModal.jsx
- frontend-react/src/components/chance/ArenaMysteryBoxesModal.jsx

Requisitos:
1. Cuando el anfitrión abre una herramienta desde ChanceLauncher, ArenaStage emite activeChanceOverlay: { toolId, state, nonce } hacia Pantalla 2.
2. Cada modal acepta viewRole = 'host' | 'audience', syncedState y onEmitState:
   - En host: calcula el giro/resultado y lo emite en onEmitState.
   - En audience: el modal se abre automáticamente sobre Pantalla 2 sin botones de edición ni cierre, reproduciendo exactamente la misma animación y resultado que disparó el anfitrión; al cerrarlo en Pantalla 1, se cierra en Pantalla 2.
   - En ArenaMysteryBoxesModal: las cajas cerradas jamás envían su contenido oculto en syncedState hacia Pantalla 2 hasta que el anfitrión las abre.
3. Conserva intactos los estilos de Modo Claro (amarillo tenue) y Modo Oscuro.
4. Ejecuta npm run build y npm run lint al finalizar.
```

### Dónde revisar que se aplicó correctamente
* **Prueba en 2 ventanas:** abrir Ruleta, Dados, Moneda, Bola 8 y Cajas Misteriosas desde el botón **Chance** en Pantalla 1 y confirmar que aparecen, se animan con el mismo resultado exacto y se cierran en Pantalla 2.
* **Commit:** `git add . && git commit -m "feat(stage): sync all 5 chance overlays to audience screen"`

---

## 8. Fase 4 — Minijuegos Lote A (`Trivia Quiz`, `Hangman`, `Topic Takedown`)

* **Modelo:** Principal de código · **Intensidad:** Media–Alta

### Prompt 4 (Antigravity)

```text
Adapta únicamente estos 3 minijuegos para doble pantalla (viewRole = 'host' | 'audience', syncedPublicState, onSyncState), manteniendo compatibilidad con modo 1 pantalla y los estilos Light/Dark Mode actuales:

1. frontend-react/src/components/games/basic-plan/Trivia Quiz/Play.jsx
   - host: emite en hostSecret la respuesta correcta antes de revelarla; controla selección de opción, revelar y siguiente pregunta.
   - audience: muestra pregunta, número de ronda y opciones limpias (sin marcar la correcta hasta que el host revele o responda).

2. frontend-react/src/components/games/basic-plan/Hangman/Play.jsx
   - host: emite la palabra secreta completa y la pista en hostSecret; controla el teclado A–Z y cambio de palabra.
   - audience: muestra el ahorcado visual, guiones/letras adivinadas, vidas restantes y pista si fue revelada (NUNCA incluir la palabra oculta en publicState antes de ganar o perder).

3. frontend-react/src/components/games/premium-plan/Topic Takedown/Play.jsx
   - host: al abrir una casilla emite la respuesta correcta en hostSecret; controla tablero, revelar respuesta y cerrar pregunta.
   - audience: muestra tablero de categorías/puntajes y la pregunta activa en grande sin mostrar la respuesta hasta que el host pulse revelar.

Ejecuta npm run build y npm run lint al finalizar.
```

### Dónde revisar que se aplicó correctamente
* **Prueba anti-spoiler (crítica):** abre DevTools (`F12` → *Application → Local Storage*) en Pantalla 2 e inspecciona `gsc_stage_state_<id>`. Verifica que la palabra secreta de Hangman y las respuestas de Trivia y Topic Takedown **no existan** en `publicState` antes de revelar.
* **Commit:** `git add . && git commit -m "feat(games): dual-screen support for Trivia Quiz, Hangman, Topic Takedown"`

---

## 9. Fase 5 — Minijuegos Lote B (`GeoLocation`, `Guess Character`, `Snap Solve`, `Rapid Rhythm`)

* **Modelo:** Principal de código · **Intensidad:** Media–Alta

### Prompt 5 (Antigravity)

```text
Adapta únicamente estos 4 minijuegos multimedia para doble pantalla (viewRole = 'host' | 'audience', syncedPublicState, onSyncState), asegurando que las imágenes y audios locales funcionen en Pantalla 2 sin enlaces rotos:

1. frontend-react/src/components/games/premium-plan/GeoLocation/Play.jsx
   - host: emite el nombre exacto de la ubicación en hostSecret; controla pistas, revelar y siguiente.
   - audience: muestra la imagen/pista visual y el nombre solo cuando se revela.

2. frontend-react/src/components/games/premium-plan/Guess Character/Play.jsx
   - host: emite el nombre del personaje en hostSecret; controla temporizador, revelar y siguiente.
   - audience: muestra la imagen/silueta, reloj LED sincronizado y el nombre solo al revelar.

3. frontend-react/src/components/games/premium-plan/Snap Solve/Play.jsx
   - host: emite la respuesta correcta en hostSecret; controla nivel de filtro/distorsión y revelar.
   - audience: renderiza exactamente el mismo filtro y nivel de nitidez en tiempo real.

4. frontend-react/src/components/games/premium-plan/Rapid Rhythm/Play.jsx
   - host: emite título/artista en hostSecret; controla Play/Pause/fragmento/revelar.
   - audience: muestra el ecualizador animado y estado de reproducción sin revelar el título hasta que el host lo indique, respetando audioTarget para que la música no suene duplicada.

Ejecuta npm run build y npm run lint al finalizar.
```

### Dónde revisar que se aplicó correctamente
* **Prueba multimedia:** sube una imagen local en `Snap Solve` o `Guess Character` y un MP3 local en `Rapid Rhythm`. Verifica que la imagen cargue correctamente en Pantalla 2 y que el audio no se reproduzca doble.
* **Commit:** `git add . && git commit -m "feat(games): dual-screen support for GeoLocation, Guess Character, Snap Solve, Rapid Rhythm"`

---

## 10. Fase 6 — Minijuegos Lote C (`TimeLine`, `TicTacToe`, `Zero Margin`)

* **Modelo:** Principal de código · **Intensidad:** Media–Alta

### Prompt 6 (Antigravity)

```text
Adapta los últimos 3 minijuegos para doble pantalla (viewRole = 'host' | 'audience', syncedPublicState, onSyncState):

1. frontend-react/src/components/games/basic-plan/TimeLine/Play.jsx
   - host: emite el orden cronológico correcto y años en hostSecret; controla reordenamiento y verificación.
   - audience: muestra las tarjetas en el orden actual sin revelar años hasta que el host verifique.

2. frontend-react/src/components/games/basic-plan/TicTacToe/Play.jsx
   - host: controla turno activo, marcado de casillas (X/O) y reinicio del tablero.
   - audience: muestra el tablero 3×3 sincronizado, turno activo y línea ganadora en grande.

3. frontend-react/src/components/games/basic-plan/Zero Margin/Play.jsx
   - host: controla el objetivo de tiempo, inicio/parada del cronómetro (normal o ciego) y cambio de turno.
   - audience: sincroniza startedAt / elapsedMs para mostrar el cronómetro LED exacto (ocultándose en modo ciego igual que en el host) y el resultado al detenerlo sin saturar mensajes por segundo.

Ejecuta npm run build y npm run lint al finalizar.
```

### Dónde revisar que se aplicó correctamente
* **Prueba en 2 ventanas:** valida que `Zero Margin` muestre exactamente el mismo tiempo final en ambas pantallas y que `TimeLine` no filtre años en Pantalla 2 antes de verificar.
* **Commit:** `git add . && git commit -m "feat(games): dual-screen support for TimeLine, TicTacToe, Zero Margin"`

---

## 11. Fase 7 — Auditoría Final y Salida a Producción

* **Modelo:** Estándar / Rápido · **Intensidad:** Media

### Prompt 7 (Antigravity)

```text
Realiza una auditoría final de la arquitectura de doble pantalla en frontend-react/:
1. Verifica que ningún archivo emita hostSecret ni respuestas sin revelar a través de stageSync.js o localStorage.
2. Verifica que el modo de una sola pantalla siga funcionando intacto si el anfitrión decide NO abrir Pantalla 2.
3. Verifica que el cambio entre Modo Claro (amarillo tenue) y Modo Oscuro se sincronice al instante entre Pantalla 1 y Pantalla 2.
4. Ejecuta npm run build y npm run lint en frontend-react/ y corrige cualquier error o warning nuevo.
```

### Checklist Manual Antes de Hacer Merge a `main`

- [ ] **Flujo completo:** Menú → Settings → Host → Arena → Abrir Pantalla Público → jugar al menos 1 juego de cada lote → abrir 1 actividad de oportunidad → alternar Claro/Oscuro → Finalizar Partida → Pantalla 2 muestra Podio con *Cerrar Pantalla* y Pantalla 1 vuelve al Menú Principal.
- [ ] **Prueba de recarga (`F5`) en Pantalla 2:** recargar el proyector a mitad de partida recupera automáticamente juego activo, puntajes y banca.
- [ ] **Prueba en Vercel:** tras el merge a `main`, abrir `https://game-show-center.vercel.app/?stage=public&session=demo` directamente en otra pestaña y confirmar que carga sin error 404.
