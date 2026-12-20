'use client'
// Entorno de ejecución: navegador o APK oficial de La Placeta.
// La APK carga esta misma plataforma web. Las funciones que solo existen en el móvil (NFC) se muestran
// únicamente dentro de la APK; en el navegador no aparecen ni como botón desactivado.
//
// La APK se reconoce por CUALQUIERA de estas señales (la entidad debe confirmar cuál emite su APK):
//   1. User-Agent con el texto «PlacetaApp» (lo recomendado: `settings.userAgentString += " PlacetaApp/1.0"`).
//   2. Parámetro `?app=1` en la primera URL que abre la APK (se recuerda durante la sesión).
//   3. Actividad web de confianza (TWA): `document.referrer` empieza por `android-app://`.
//   4. Android WebView genérico: su User-Agent lleva «; wv)» (un navegador normal nunca lo lleva).
//   5. Puente nativo `window.PlacetaApp` (si la APK lo inyecta). Si trae `readNfc()`, se usa para leer tarjetas.
import { useEffect, useState } from 'react'

const KEY = 'pz:inapp'
const UA = /PlacetaApp|;\s*wv\)/i

export function detectApp() {
  if (typeof window === 'undefined') return false
  try {
    if (UA.test(navigator.userAgent || '') || window.PlacetaApp) { localStorage.setItem(KEY, '1'); return true }
    if (String(document.referrer || '').startsWith('android-app://')) { sessionStorage.setItem(KEY, '1'); localStorage.setItem(KEY, '1'); return true }
    if (new URLSearchParams(location.search).get('app') === '1') { sessionStorage.setItem(KEY, '1'); return true }
    if (localStorage.getItem(KEY) === '1') return true
    return sessionStorage.getItem(KEY) === '1'
  } catch { return false }
}

/** true solo dentro de la APK. En el primer pintado del servidor es false (así el navegador nunca ve funciones de móvil). */
export function useIsApp() {
  const [app, setApp] = useState(false)
  useEffect(() => setApp(detectApp()), [])
  return app
}

/** ¿Puede esta APK leer NFC? Puente nativo o Web NFC del WebView. */
export const nfcBridge = () => typeof window !== 'undefined' && (typeof window.PlacetaApp?.readNfc === 'function' || typeof window.PlacetaApp?.nfcRead === 'function')
