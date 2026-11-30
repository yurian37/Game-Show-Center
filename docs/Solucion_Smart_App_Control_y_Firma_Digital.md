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

---

### Opción C: Usar la Versión Portable ZIP
En la carpeta `template-offline/release/` ya dispones de la versión portable comprimida (`GameShowCenter-Offline-v1.2.zip` o `GameShowCenter-v1.2.zip`).
- Simplemente descomprime el archivo ZIP en una carpeta local (por ejemplo `C:\GameShowCenter\`).
- Al no pasar por el proceso de un instalador en `Program Files`, el ejecutable `GameShowCenter.exe` puede iniciarse directamente sin activar la pantalla de bloqueo del instalador.

---

## 3. Cómo Implementar la Firma Digital en la Versión Offline

Hemos integrado en el proyecto la infraestructura necesaria para firmar tanto los ejecutables como el instalador.

Existen dos escenarios:

---

### Escenario 1: Firma Digital para Pruebas Internas / Desarrollo (Certificado Autofirmado)

Si no cuentas aún con un certificado comercial pagado, puedes generar un certificado de firma digital propio de **YonIA Enterprise** de forma gratuita:

#### Paso 1: Generar el Certificado y Firmar Binarios
Hemos creado el script interactivo [`template-offline/create-self-signed-cert.ps1`](file:///c:/Users/Administrador%20Pc/Desktop/game-show-center/template-offline/create-self-signed-cert.ps1). Ejecútalo en PowerShell:

```powershell
cd "c:\Users\Administrador Pc\Desktop\game-show-center\template-offline"
.\create-self-signed-cert.ps1 -SignBinaries
```

Este script:
- Genera un certificado RSA-2048 SHA256 válido por 3 años para `CN=YonIA Enterprise Code Signing`.
- Exporta los archivos a `template-offline/certs/YonIA_CodeSigning.pfx` y `YonIA_CodeSigning.cer`.
- Firma digitalmente `release\GameShowCenter-Setup.exe` y `release\GameShowCenter\GameShowCenter.exe` mediante el cmdlet nativo `Set-AuthenticodeSignature`.

#### Paso 2: Instalar el Certificado en la máquina del usuario (Una sola vez)
Para que Windows 11 reconozca a "YonIA Enterprise" como editor verificado en ese equipo:
1. Copia el archivo generado `template-offline\certs\YonIA_CodeSigning.cer` a la PC del usuario.
2. Haz doble clic en el archivo `.cer` y presiona **"Instalar certificado..."**.
3. Selecciona **"Equipo local"** (o *Usuario actual*) y pulsa **Siguiente**.
4. Elige **"Colocar todos los certificados en el siguiente almacén"** y pulsa **Examinar**.
5. Selecciona **"Entidades de certificación raíz de confianza"** (*Trusted Root Certification Authorities*) y confirma.
6. A partir de ese momento, todos los instaladores y ejecutables de Game Show Center firmados con ese certificado aparecerán con editor verificado: **"YonIA Enterprise"**.

---

### Escenario 2: Firma Digital para Producción y Clientes Comerciales (Solución Definitiva)

Para distribuir `GameShowCenter-Setup.exe` de forma pública y masiva sin que **ningún** equipo de Windows 11 en el mundo muestre advertencias ni bloqueos:

#### 1. Adquisición del Certificado de Code Signing
Se adquiere un certificado comercial de firma de código (*Standard Code Signing* o *EV Code Signing*) a través de una Autoridad de Certificación pública reconocida por Microsoft:
- **Proveedores recomendados:** Sectigo, DigiCert, GlobalSign, Certum, SSL.com.

#### 2. Configuración en el Proyecto
El script de compilación oficial del proyecto [`template-offline/build-cascara.ps1`](file:///c:/Users/Administrador%20Pc/Desktop/game-show-center/template-offline/build-cascara.ps1) y el archivo de Inno Setup [`template-offline/installer-setup.iss`](file:///c:/Users/Administrador%20Pc/Desktop/game-show-center/template-offline/installer-setup.iss) ya están 100% preparados.

Solo necesitas definir las variables de entorno antes de compilar:

```powershell
$env:GSC_SIGNING_CERT_PATH = "C:\ruta\al\certificado_comercial.pfx"
$env:GSC_SIGNING_CERT_PASSWORD = "TuPasswordSeguro"
```

Y luego compilar la distribución completa:
```powershell
.\build-cascara.ps1 -AppVersion "1.2.0" -ReleaseTag "v1.2"
```

El script firmará automáticamente tanto el ejecutable `GameShowCenter.exe` como el instalador final `GameShowCenter-Setup.exe` con:
- Algoritmo SHA-256.
- Estampillado de tiempo RFC 3161 (`http://timestamp.digicert.com`).
- Soporte para `signtool.exe` (Windows SDK) con fallback automático al cmdlet nativo de PowerShell `Set-AuthenticodeSignature`.

---

## 4. Resumen Rápido

| Objetivo | Acción Recomendada |
| :--- | :--- |
| **Instalar YA en la PC de la imagen** | Clic derecho en `GameShowCenter-Setup.exe` -> Propiedades -> Marcar **"Desbloquear"** -> Aceptar. |
| **Generar firma autofirmada de prueba** | Ejecutar `.\template-offline\create-self-signed-cert.ps1 -SignBinaries`. |
| **Lanzamiento comercial oficial** | Adquirir un certificado Code Signing comercial y compilar con `$env:GSC_SIGNING_CERT_PATH`. |
