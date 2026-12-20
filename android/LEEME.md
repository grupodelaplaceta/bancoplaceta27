# App Android de Banco de La Placeta

Contenedor nativo (WebView) que abre tu web (`APP_URL`). Las claves del banco siguen **solo en el servidor**.
`targetSdk 36`, `minSdk 24`, paquete `org.laplaceta.banco`.

## Lo rápido: un solo comando
En Linux o GitHub Codespaces: `bash android/sacar-bundle.sh` → `BancoLaPlaceta.aab`.

## 1. APK de pruebas
GitHub → **Actions** → *Compilar APK de pruebas* → descargar `app-debug.apk`. No sirve para Google Play.
En local (Android Studio, o JDK 17 + Gradle 8.13): `gradle -p android assembleDebug`.

## 2. Clave de firma (una sola vez)
```sh
sh android/crear-clave.sh
cp android/keystore.properties.example android/keystore.properties   # y rellena las contraseñas
```
Guarda copia de `upload.jks` y las contraseñas fuera del repositorio. Si la app **ya se distribuye** firmada con otra clave, usa esa.

**Clave de subida perdida:** crea una nueva, exporta `certificado.pem` (lo hace `sacar-bundle.sh`) y pide en Play Console,
en el apartado de firma de la app, el cambio de la clave de subida. Google solo aceptará el bundle cuando lo apruebe.

## 3. Compilar para publicar
- En local: `gradle -p android bundleRelease assembleRelease` → `.aab` (Google Play) y `.apk` (instalación directa).
- En GitHub: crea los secretos `ANDROID_KEYSTORE_BASE64` (`base64 -w0 android/upload.jks`), `ANDROID_KEYSTORE_PASSWORD`,
  `ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD`, y sube la etiqueta `android-vX.Y.Z`.

## 4. Publicar una actualización
```sh
node scripts/android-version.mjs patch     # o minor / major
git commit -am "Android X.Y.Z" && git push
git tag android-vX.Y.Z && git push origin android-vX.Y.Z
```
Sube el `.aab` a Play Console. Cuando esté publicado, en Vercel:
- `ANDROID_LATEST_CODE` = nuevo `VERSION_CODE` → la app sugiere actualizar.
- `ANDROID_MIN_CODE` → obliga a actualizar (solo ante fallos graves y con la versión ya disponible).

## Ficha de Google Play
Icono: `store/google-play/icono_512.png`. Gráfico y capturas: carpeta `store/google-play/`.
Antes de enviar: URL de privacidad (`https://TU-DOMINIO/legal/privacidad`, completada), declaración de funciones financieras,
seguridad de los datos, clasificación de contenido, acceso de prueba para los revisores y, si se permite crear cuentas, forma de pedir su borrado.

## Qué hace la app
Bloqueo con PIN/huella tras 1 min en segundo plano, capturas de pantalla bloqueadas, solo HTTPS, enlaces externos fuera,
selector de archivos para el logo, CSV en Descargas, NFC con tarjeta virtual (etiqueta NDEF Tipo 4 por HCE, no EMV: AID `D2760000850101`;
`POST /api/nfc/token`, `/api/nfc/canjear` para quien cobra con la app y `/api/nfc/verify` con `NFC_VERIFY_KEY` para terminales; el AID propio `F0504C414345544101` se mantiene por compatibilidad) y lector nativo para cobrar (`nfcRead`).
