# Mini-Manual: Scripts de Git (`pull-web.bat` y `push-web-docs.bat`)

Este repositorio incluye dos archivos Batch (`.bat`) en la carpeta raíz del proyecto para sincronizar con GitHub únicamente las carpetas deseadas, sin afectar `template-offline` ni otros archivos locales.

---

## 1. `pull-web.bat` (Descargar solo `frontend-react` y `backend-java`)

### ¿Qué hace?
- Descarga el estado más reciente de la rama `main` desde GitHub (`git fetch origin main`).
- Actualiza **únicamente** las carpetas `frontend-react` y `backend-java` en tu equipo.
- **No modifica** `template-offline`, `docs` ni ningún otro archivo fuera de esas dos carpetas.

### ¿Cómo usarlo?
1. Ve a la carpeta raíz del proyecto (`game-show-center`).
2. Haz **doble clic** en `pull-web.bat` (o ejecútalo desde la terminal con `.\pull-web.bat`).
3. Espera a que aparezca el mensaje `LISTO: frontend-react y backend-java actualizados.` y presiona cualquier tecla para cerrar la ventana.

---

## 2. `push-web-docs.bat` (Subir `backend-java`, `frontend-react` y `docs`)

### ¿Qué hace?
- Descarga el estado más reciente de `origin/main` desde GitHub (`git fetch origin main`).
- Crea un espacio temporal seguro (`git worktree`) y copia únicamente los cambios de `backend-java`, `frontend-react` y `docs` (omitiendo `node_modules`, `dist` y `target`).
- Te muestra un resumen de los archivos modificados.
- Te pide escribir un **mensaje de commit** (si presionas `Enter` sin escribir nada, usará `chore: update backend-java, frontend-react and docs`).
- Crea el commit directamente sobre `origin/main` y hace push a GitHub (`git push origin HEAD:main`), evitando errores por cambios locales sin guardar en `template-offline`.
- Limpia el espacio temporal automáticamente al terminar. **Nunca toca ni sube `template-offline`**.

### ¿Cómo usarlo?
1. Guarda tus cambios en `backend-java`, `frontend-react` o `docs`.
2. Ve a la carpeta raíz del proyecto (`game-show-center`).
3. Haz **doble clic** en `push-web-docs.bat` (o ejecútalo desde la terminal con `.\push-web-docs.bat`).
4. Escribe una descripción breve de tus cambios cuando te lo pida y presiona `Enter`.
5. Espera a que aparezca el mensaje `LISTO: Cambios subidos exitosamente a GitHub.` y presiona cualquier tecla para cerrar.

---

## Notas y solución de problemas
- **No hay cambios para subir:** Si ejecutas `push-web-docs.bat` y no modificaste nada dentro de `backend-java`, `frontend-react` o `docs`, el script te avisará y se cerrará sin crear commits vacíos.
- **Conflictos al hacer push:** Si alguien más modificó el mismo archivo en GitHub y ocurre un conflicto durante `git pull --rebase origin main`, el script se detendrá y te avisará. Resuelve el conflicto en tu editor, ejecuta `git add <archivo>`, luego `git rebase --continue` y finalmente `git push origin main`.
- **Carpeta `template-offline`:** Fue eliminada únicamente del repositorio en GitHub y agregada al `.gitignore`, por lo que tus archivos locales de `template-offline` permanecen intactos en tu PC.
