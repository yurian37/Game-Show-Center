# Mapa Escalable de Sonidos por Dinámica — Game Show Center (Fase 2)

> **Arquitectura Modular (Cero Carpeta Compartida):**  
> Cada pantalla o dinámica posee su propia carpeta dedicada dentro de `frontend-react/src/assets/<dinamica>/`.  
> El cargador automático en [`soundManager.js`](file:///c:/Users/Administrador%20Pc/Desktop/game-show-center/frontend-react/src/services/soundManager.js) utiliza `import.meta.glob('../assets/*/*.{mp3,wav,ogg}')` para descubrir y reproducir los archivos **automáticamente** en cuanto los coloques en su carpeta correspondiente.  
> **Formatos soportados:** `.mp3` (recomendado), `.wav` o `.ogg`. Si un archivo aún no existe, el juego funciona en silencio sin errores ni caídas.

---

## 🎛️ 1. Configuración y Arena Global

### A) Match Settings Panel (`frontend-react/src/assets/settings/`)
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `mode_select.mp3` | Al elegir formato (`1 vs 1`, `Team Battle`, `Free For All`) | `subtle ui click switch toggle` | `0.15s – 0.3s` |
| `game_lock.mp3` | Al seleccionar/enganchar un juego en el Puzzle Deck (`#1`, `#2`, `#3`) | `mechanical puzzle lock snap pop` | `0.2s – 0.4s` |
| `game_unlock.mp3` | Al deseleccionar un juego del Puzzle Deck | `soft ui deselect unclick` | `0.15s – 0.3s` |
| `start_match.mp3` | Al pulsar **Start Match** con la partida válida | `game show stage start chime swoosh` | `0.8s – 1.5s` |

### B) Live Game Show Arena (`frontend-react/src/assets/arena/`)
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `score_up.mp3` | Al sumar puntos positivos (`+10`, `+20`, `+40`) | `game show positive points ding chime` | `0.4s – 0.8s` |
| `score_down.mp3` | Al restar puntos negativos (`-10`) | `game show buzzer penalty wrong low tone` | `0.4s – 0.8s` |
| `lead_change.mp3` | **Design Spell:** Cuando un jugador rebasa al líder y la corona flotante cambia de dueño | `power up overtake fanfare sparkle chime` | `0.7s – 1.2s` |
| `game_switch.mp3` | Al cambiar de actividad con `Next Game`, `Previous Game` o píldoras | `tv broadcast transition whoosh swoosh` | `0.3s – 0.6s` |

### C) Winner Podium Stage (`frontend-react/src/assets/winner/`)
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `champion_fanfare.mp3` | Al cargar el podio final y revelar al campeón | `triumphant game show winner brass fanfare applause` | `2.5s – 4.5s` |

---

## 🎮 2. Actividades / Minijuegos (Carpeta Propia por Dinámica)

### D) Trivia Quiz (`frontend-react/src/assets/triviaquiz/`)
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `question_next.mp3` | Al avanzar a la siguiente pregunta | `quiz card flip whoosh pop` | `0.2s – 0.5s` |
| `answer_reveal.mp3` | Al pulsar **Show Answer** para revelar la respuesta | `quiz answer reveal ding sparkle` | `0.5s – 1.0s` |
| `round_complete.mp3` | Al terminar todas las preguntas de la ronda | `quiz round complete victory chime` | `1.2s – 2.0s` |

### E) TimeLine (`frontend-react/src/assets/timeline/`)
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `place_correct.mp3` | Al ubicar un hito histórico en el lugar correcto *(reemplaza al chime sintético)* | `correct answer bright bell chime` | `0.4s – 0.8s` |
| `place_wrong.mp3` | Al fallar la posición cronológica *(reemplaza al chime sintético)* | `wrong answer soft error buzz` | `0.4s – 0.8s` |
| `round_complete.mp3` | Al colocar el último hito del mazo | `stage clear victory jingle` | `1.2s – 2.0s` |

### F) Zero Margin (`frontend-react/src/assets/zeromargin/`) *(carpeta ya existente)*
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `timer_start.mp3` | Al iniciar el cronómetro (`Start Timer` / `Enter`) | `digital stopwatch start beep` | `0.2s – 0.4s` |
| `timer_stop.mp3` | Al detener el cronómetro (`Stop Timer` / `Enter`) | `stopwatch stop click lock` | `0.2s – 0.4s` |
| `bullseye.mp3` | Cuando el jugador acierta con margen casi perfecto (`≤ 0.15s`) | `jackpot bullseye perfect hit chime` | `0.8s – 1.5s` |

### G) Hangman (`frontend-react/src/assets/hangman/`) *(carpeta ya existente)*
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `letter_hit.mp3` | Al acertar una letra de la palabra | `word game letter tile correct pop` | `0.2s – 0.4s` |
| `letter_miss.mp3` | Al fallar una letra y perder un corazón | `heart damage lose life thud` | `0.3s – 0.6s` |
| `word_solved.mp3` | Al resolver la palabra completa | `puzzle solved victory chime` | `1.0s – 1.8s` |
| `round_lost.mp3` | Al quedarse sin corazones | `game over descending trombone synth` | `1.0s – 1.8s` |

### H) TicTacToe (`frontend-react/src/assets/tictactoe/`) *(carpeta ya existente)*
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `mark_place.mp3` | Al colocar una ficha (X u O) en una casilla | `board game wooden piece pop tap` | `0.15s – 0.3s` |
| `line_win.mp3` | Al completar 3 en línea | `three in a row arcade win fanfare` | `1.0s – 1.8s` |
| `draw.mp3` | Al terminar en empate | `neutral tie game double tone` | `0.5s – 1.0s` |

### I) Roulette (`frontend-react/src/assets/roulette/`) *(ya implementada)*
- `flip.mp3` ✅ ya instalado
- `win.mp3` ✅ ya instalado

---

## ⭐ 3. Juegos Premium (Carpeta Propia por Dinámica)

### J) GeoLocation (`frontend-react/src/assets/geolocation/`)
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `start_game.mp3` | Al iniciar la ronda (`Start Round`) | `map radar ping adventure start chime` | `0.4s – 0.8s` |
| `next_image.mp3` | Al revelar la siguiente imagen pista (`Next Image`) | `camera shutter slide photo whoosh` | `0.2s – 0.5s` |
| `reveal_answer.mp3` | Al revelar el lugar secreto (`Reveal Answer`) | `location found bright discovery chime` | `0.6s – 1.2s` |

### K) Guess Character (`frontend-react/src/assets/guessthecharacter/`) *(carpeta ya existente)*
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `start_game.mp3` | Al iniciar el turno y arrancar el cronómetro (`Start Turn`) | `game show spotlight turn start chime` | `0.4s – 0.8s` |
| `next_image.mp3` | Al pasar a la siguiente imagen de personaje (`Next Image`) | `fast card flip swish transition` | `0.2s – 0.4s` |
| `time_over.mp3` | Cuando el contador llega a `00:00` (*Time is Over*) | `game show time up buzzer alarm` | `0.8s – 1.5s` |
| `round_end.mp3` | Al finalizar todas las rondas programadas (*End of round*) | `round complete celebration fanfare chime` | `1.2s – 2.0s` |

### L) Rapid Rhythm (`frontend-react/src/assets/rapidrhythm/`)
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `reveal_answer.mp3` | Al pulsar **Reveal Answer** *(detiene el clip musical limpiamente y revela la canción)* | `music quiz answer reveal sparkle ding` | `0.6s – 1.2s` |

### M) Snap Solve (`frontend-react/src/assets/snapsolve/`)
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `start_game.mp3` | Al iniciar el turno con la imagen distorsionada (`Start Turn`) | `glitch sci fi lens focus start` | `0.4s – 0.8s` |
| `next_filter.mp3` | Al reducir la dificultad del filtro (`Continue Guessing`: Max → Med → Easy → Original) | `camera lens focus zoom clarity chime` | `0.25s – 0.5s` |
| `next_image.mp3` | Al avanzar a la siguiente imagen (`Next Image`) | `digital slide photo snap transition` | `0.25s – 0.5s` |

### N) Topic Takedown (`frontend-react/src/assets/topictakedown/`)
| Archivo recomendado | Momento exacto (ya programado) | Búsqueda / Prompt recomendado en Soundza | Duración ideal |
| :--- | :--- | :--- | :---: |
| `pick_card.mp3` | Al abrir una tarjeta disponible del tablero (`Pick a card`) | `game show jeopardy tile select flip` | `0.25s – 0.5s` |
| `return_card.mp3` | Al cerrar la tarjeta y regresar al tablero (`Return card to board`) | `soft card return swoosh close` | `0.2s – 0.4s` |
| `card_unavailable.mp3` | Al intentar hacer clic en una tarjeta ya revelada/bloqueada | `locked button invalid thud deny` | `0.2s – 0.4s` |
| `board_complete.mp3` | Al cerrar la última tarjeta y completar todo el tablero (*All board revealed*) | `grand board cleared victory fanfare` | `1.5s – 2.5s` |

---

## 💡 Cómo agregar un nuevo sonido en el futuro (Escalabilidad)
Para cualquier nueva actividad futura (por ejemplo `NewGame`):
1. Crea su carpeta de assets: `frontend-react/src/assets/newgame/`.
2. Coloca dentro sus audios (ej. `hit.mp3`).
3. En su `Play.jsx`, invoca simplemente:
   ```js
   soundManager.playDynamicSfx('newgame', 'hit', 0.85);
   ```
   No necesitas registrar rutas globales ni editar `soundManager.js`.
