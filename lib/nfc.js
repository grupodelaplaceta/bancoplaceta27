// Lectura de etiquetas NFC dentro de la APK oficial: puente nativo `window.PlacetaApp.readNfc()` o Web NFC (NDEFReader) del WebView.
// En el navegador NO se ofrece (ver lib/appenv.js).
// IMPORTANTE: un navegador NO puede emular ni leer una tarjeta bancaria EMV; esto lee la etiqueta NDEF/serie
// de una tarjeta de La Placeta que lleve su referencia (texto o enlace). Si no hay lectura, se escribe a mano.

import { detectApp, nfcBridge } from './appenv'

/** NFC solo existe dentro de la APK (puente nativo o Web NFC del WebView). En el navegador siempre es false. */
export const nfcSupported = () => typeof window !== 'undefined' && detectApp() && (nfcBridge() || ('NDEFReader' in window && window.isSecureContext))

/** Token de una tarjeta virtual («PZ1.…»): hay que canjearlo en /api/nfc/canjear para obtener la referencia. */
export const tokenFrom = (raw) => { const m = String(raw || '').match(/PZ1\.[A-Za-z0-9_-]{40,}/); return m ? m[0] : '' }

/** Saca la referencia de tarjeta del contenido de la etiqueta: texto "card_ref:XXXX", URL con ?ref=/?card=, o texto plano. */
export function refFrom(raw) {
  const s = String(raw || '').trim(); if (!s) return ''
  try { const u = new URL(s); const v = u.searchParams.get('ref') || u.searchParams.get('card') || u.searchParams.get('card_ref'); if (v) return v.trim(); const last = u.pathname.split('/').filter(Boolean).pop(); if (last) return decodeURIComponent(last) } catch {}
  const m = s.match(/(?:card_ref|ref|tarjeta)\s*[:=]\s*([\w.\-]+)/i); if (m) return m[1]
  return /^[\w.\-]{3,80}$/.test(s) ? s : ''
}

/** Espera a que se acerque una etiqueta. Resuelve { ref, serial, raw }. Se cancela con el AbortSignal. */
export function readNfc({ signal } = {}) {
  return new Promise((resolve, reject) => {
    if (!nfcSupported()) return reject(Object.assign(new Error('El NFC solo está disponible en la aplicación móvil de La Placeta.'), { nfc: 'unsupported' }))
    if (typeof window.PlacetaApp?.nfcRead === 'function') { // APK nueva: lectura nativa por eventos (etiquetas NDEF y tarjetas virtuales)
      const off = () => { try { window.removeEventListener('pz-nfc-tag', onTag); signal?.removeEventListener('abort', onStop); window.PlacetaApp.nfcRead(false) } catch {} }
      const onTag = (ev) => { const d = ev.detail || {}; off(); resolve({ ref: refFrom(d.raw), token: tokenFrom(d.raw), serial: String(d.serial || ''), raw: String(d.raw || '') }) }
      const onStop = () => { off(); reject(Object.assign(new Error('Lectura cancelada'), { nfc: 'abort' })) }
      window.addEventListener('pz-nfc-tag', onTag); signal?.addEventListener('abort', onStop)
      try { window.PlacetaApp.nfcRead(true) } catch (e) { off(); reject(Object.assign(new Error('No se pudo activar el NFC.'), { nfc: 'read' })) }
      return
    }
    if (nfcBridge()) {
      Promise.resolve(window.PlacetaApp.readNfc()).then((x) => resolve({ ref: refFrom(x?.raw || x?.ref || ''), serial: String(x?.serial || ''), raw: String(x?.raw || x?.ref || '') }), (e) => reject(Object.assign(new Error(e?.message || 'No se pudo leer la tarjeta.'), { nfc: 'read' })))
      return
    }
    let r
    try { r = new window.NDEFReader() } catch (e) { return reject(Object.assign(e, { nfc: 'unsupported' })) }
    const done = (fn, v) => { try { signal?.removeEventListener('abort', onAbort) } catch {} fn(v) }
    const onAbort = () => done(reject, Object.assign(new Error('Lectura cancelada'), { nfc: 'abort' }))
    signal?.addEventListener('abort', onAbort)
    r.onreadingerror = () => done(reject, Object.assign(new Error('No se pudo leer la tarjeta. Acércala de nuevo.'), { nfc: 'read' }))
    r.onreading = (ev) => {
      let raw = ''
      for (const rec of ev.message?.records || []) {
        try { raw = new TextDecoder(rec.encoding || 'utf-8').decode(rec.data); if (raw) break } catch {}
      }
      done(resolve, { ref: refFrom(raw), token: tokenFrom(raw), serial: ev.serialNumber || '', raw })
    }
    r.scan({ signal }).catch((e) => done(reject, Object.assign(e, { nfc: e?.name === 'NotAllowedError' ? 'denied' : 'error' })))
  })
}
