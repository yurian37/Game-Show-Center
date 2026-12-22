# Solución a Smart App Control en Windows 11 y Guía de Firma Digital (Code Signing)

> **Documento Técnico para:** Game Show Center Offline (YonIA Enterprise)  
> **Problema:** Bloqueo de `GameShowCenter-Setup.exe` en Windows 11 por Smart App Control (*"Smart App Control blocked an app that may be unsafe because we could not verify its publisher"*).

---

## 1. ¿Por qué ocurre este bloqueo en Windows 11?

En la captura se observa el mensaje:
> *"Smart App Control blocked an app that may be unsafe... We blocked ...\GameShowCenter-Setup.exe because we could not verify its publisher to confirm it was safe to run."*

Este bloqueo **NO es el SmartScreen azul tradicional** (que suele incluir un enlace de *"Más información"* -> *"Ejecutar de todas formas"*). 

Se trata de **Smart App Control (SAC)**, una función de seguridad estricta introducida por Microsoft en Windows 11 (versión 22H2 en adelante) para equipos nuevos o restablecidos:
1. **Falta de Firma Digital Reconocida:** El archivo `GameShowCenter-Setup.exe` fue compilado sin un certificado digital de firma de código (*Code Signing*) emitido por una Autoridad de Certificación comercial de confianza pública (DigiCert, Sectigo, etc.).
2. **Marca de Internet (*Mark of the Web / MOTW*):** Como el archivo se descargó o se sincronizó a través de **OneDrive** (se observa en la ruta `...\OneDrive\Escritorio\Marlon\...`), Windows le adjunta un atributo oculto de zona de internet (`Zone.Identifier`).
3. **Smart App Control en modo estricto:** Al no tener reputación en la nube de Microsoft ni firma comercial válida, SAC **bloquea la ejecución por completo** y no muestra el botón de omitir.

---

## 2. Soluciones Inmediatas para Desbloquear e Instalar Ya en ese Equipo

Si necesitas que el cliente o el equipo de pruebas lo instale de inmediato en esa máquina con Windows 11, aplica cualquiera de estas soluciones:

### Opción A: Desbloquear el archivo (Quitar la marca de Internet) ⭐ *(La más rápida)*
1. Haz **clic derecho** sobre `GameShowCenter-Setup.exe` y selecciona **Propiedades**.
2. En la pestaña **General**, abajo del todo, busca la sección **Seguridad**.
3. Marca la casilla **"Desbloquear"** (o *Unblock*).
4. Haz clic en **Aplicar** y luego en **Aceptar**.
5. Vuelve a hacer doble clic en el instalador.

*Vía PowerShell (en una sola línea):*
```powershell
Unblock-File -Path "C:\Users\Marjorie\OneDrive\Escritorio\Marlon\GameShowCenter-Setup.exe"
```

---

### Opción B: Desactivar temporalmente Smart App Control en Windows 11
Si Windows 11 sigue impidiendo la apertura por la política estricta de SAC:
1. Abre el menú **Inicio** y escribe **Seguridad de Windows**.
2. Ve a **Control de aplicaciones y explorador** (*App & browser control*).
3. Haz clic en **Configuración de Control inteligente de aplicaciones** (*Smart App Control settings*).
4. Cámbialo de **Activado** a **Desactivado** (o modo de *Evaluación*).
5. Ejecuta nuevamente `GameShowCenter-Setup.exe`.


