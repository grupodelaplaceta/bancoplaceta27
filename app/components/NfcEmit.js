'use client'
// Tarjeta virtual por NFC (Placeta Tap virtual): pide un token de un solo uso (60 s) y la APK lo emite como una etiqueta NDEF
// por emulación de tarjeta (HCE). El móvil de quien cobra lo lee desde «Cobrar con NFC». Solo funciona en la app Android.
import { useEffect, useRef, useState } from 'react'
import { request } from '../../lib/client'
import { play } from '../../lib/sfx'
import { Icon } from './ui'

const Warn = ({ text, action, onClick }) => (
  <div style={{ textAlign: 'center', padding: '10px 0' }}>
    <div className="banner bad notice" role="alert">{text}</div>
    {action && <button className="btn primary" style={{ marginTop: 14 }} onClick={onClick}>{action}</button>}
  </div>
)

export default function NfcEmitBody({ iban, card, last, onClose }) {
  const [st, setSt] = useState('start') // start | none | off | nohce | web | armed | done | err
  const [left, setLeft] = useState(60), [msg, setMsg] = useState('')
  const timer = useRef(null)
  const bridge = () => (typeof window !== 'undefined' ? window.PlacetaApp : null)

  const stop = () => { clearInterval(timer.current); try { bridge()?.nfcDisarm?.() } catch {} }
  useEffect(() => () => stop(), []) // eslint-disable-line react-hooks/exhaustive-deps

  const arm = async () => {
    setMsg('')
    const b = bridge()
    if (!b?.nfcState) { setSt('web'); return }
    const s = b.nfcState()
    if (s !== 'ready') { setSt(s); return }
    try {
      const r = await request('/api/nfc/token', { method: 'POST', body: { iban, ref: String(card.ref) } })
      b.nfcArm(r.token, r.ttl || 60)
      setLeft(r.ttl || 60); setSt('armed'); play('nfc')
      clearInterval(timer.current)
      timer.current = setInterval(() => setLeft((x) => { if (x <= 1) { clearInterval(timer.current); setSt('start'); try { b.nfcDisarm() } catch {} return 0 } return x - 1 }), 1000)
    } catch (e) { setMsg(e.message); setSt('err') }
  }

  useEffect(() => {
    const onRead = () => { stop(); setSt('done'); play('ok') }
    window.addEventListener('pz-nfc-read', onRead)
    return () => window.removeEventListener('pz-nfc-read', onRead)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { arm() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="stack" style={{ textAlign: 'center' }}>
      {last ? <p className="muted s" style={{ margin: 0 }}>Tarjeta •••• {last}</p> : null}
      {st === 'armed' && (
        <>
          <div className="nfc-stage" aria-hidden="true"><span className="nfc-w w1" /><span className="nfc-w w2" /><span className="nfc-w w3" /><span className="nfc-i"><Icon n="nfc" size={44} /></span></div>
          <p className="lead" style={{ margin: 0 }}>Acércalo al móvil de quien cobra</p>
          <p className="muted s" style={{ margin: 0 }} aria-live="polite">Válido {left} s · con el móvil desbloqueado y esta pantalla abierta</p>
          <div className="sheet-f" style={{ justifyContent: 'center' }}><button className="btn" onClick={() => { stop(); setSt('start') }}>Cancelar</button></div>
        </>
      )}
      {st === 'done' && (
        <>
          <span className="okmark" style={{ margin: '8px auto' }}><Icon n="check" size={40} /></span>
          <h2>Enviado al terminal</h2>
          <p className="muted">Quien cobra ya tiene tu tarjeta. Confirmará el cobro en su móvil.</p>
          <div className="sheet-f" style={{ justifyContent: 'center' }}><button className="btn primary" onClick={onClose}>Listo</button></div>
        </>
      )}
      {(st === 'start' || st === 'err') && (
        <>
          {msg && <p className="err" role="alert">{msg}</p>}
          <div className="sheet-f" style={{ justifyContent: 'center' }}><button className="btn primary" onClick={arm}><Icon n="nfc" size={18} />{st === 'err' ? 'Reintentar' : 'Activar de nuevo'}</button></div>
        </>
      )}
      {st === 'off' && <Warn text="El NFC está desactivado en tu móvil." action="Abrir ajustes de NFC" onClick={() => bridge()?.nfcSettings?.()} />}
      {st === 'none' && <Warn text="Este móvil no tiene NFC." />}
      {st === 'nohce' && <Warn text="Este móvil no permite emular tarjetas por NFC." />}
      {st === 'web' && <Warn text="El pago por NFC solo funciona en la app Android de La Placeta. Actualízala si ya la tienes." />}
    </div>
  )
}
