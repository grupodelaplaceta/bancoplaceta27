# Integración de la APK oficial

La app móvil abre esta misma plataforma web. Las funciones propias del móvil (NFC) solo se muestran si la web detecta la APK
(`lib/appenv.js`). **La entidad debe confirmar cuál de estas señales emite su APK** (basta una):

1. **User-Agent** con el texto `PlacetaApp` (recomendado). WebView: `settings.userAgentString += " PlacetaApp/1.0"`.
2. Parámetro `?app=1` en la URL inicial (se recuerda durante la sesión).
3. Actividad web de confianza (TWA): se detecta por `document.referrer` = `android-app://…`.
4. Puente nativo `window.PlacetaApp` inyectado por la APK.

## Lectura NFC
- Si existe `window.PlacetaApp.readNfc()` se usa. Debe devolver (o resolver) `{ serial, raw }` con el número de serie y/o el contenido NDEF.
- Si no, se usa Web NFC (`NDEFReader`) del WebView, que requiere HTTPS.
- Un móvil no puede leer ni emular una tarjeta EMV: se lee la etiqueta NDEF/serie que lleve la referencia de la tarjeta.

## Sin verificar
No probado en dispositivo real ni con la APK oficial (no disponible en este entorno).
