'use client'
import { useEffect, useRef, useState } from 'react'
import { runOp, newKey } from '../../lib/opsclient'
import { request } from '../../lib/client'
import { nfcSupported, readNfc, refFrom } from '../../lib/nfc'
import { parseAmount, eur, pick } from '../../lib/shape'
import { useApp, Icon, ErrorBox } from './ui'
import { SignCircle } from './Sign'
import { PayStatus, useMinDelay } from './PayStatus'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫']

/** Terminal de cobro: el comercio escribe el importe, el cliente acerca su tarjeta (NFC) y se firma el cobro. */
export default function NfcPay() {
  const { iban, ops, bumpAll, isApp } = useApp()
  const [step, setStep] = useState('amount') // amount | tap | sign | sending | done | rejected | pending
  const [amt, setAmt] = useState(''), [ref, setRef] = useState(''), [manual, setManual] = useState(false), [auto, setAuto] = useState(true)
  const [err, setErr] = useState(null), [res, setRes] = useState(null), [nfcErr, setNfcErr] = useState('')
  const idem = useRef(newKey()), ctl = useRef(null)
  const hold = useMinDelay(step === 'sending', 1100)
  const n = parseAmount(amt), canSettle = ops.some((o) => o.id === 'cargo_liquidar')
  const canNfc = nfcSupported()

  const press = (k) => setAmt((a) => k === '⌫' ? a.slice(0, -1) : k === ',' ? (a.includes(',') || !a ? a : a + ',') : /,\d{2}$/.test(a) || a.length >= 9 ? a : a + k)
  const stop = () => { ctl.current?.abort(); ctl.current = null }
  useEffect(() => stop, [])

  const startTap = async () => {
    setStep('tap'); setNfcErr(''); setRef('')
    if (!canNfc) { setManual(true); return }
    stop(); ctl.current = new AbortController()
    try {
      const r = await readNfc({ signal: ctl.current.signal })
      if (!r.ref && r.token) { // tarjeta virtual: se canjea el token de un solo uso por la referencia
        const c = await request('/api/nfc/canjear', { method: 'POST', body: { token: r.token } })
        setRef(c.ref); setStep('sign'); return
      }
      if (!r.ref) { setNfcErr('La etiqueta no contiene una referencia de tarjeta válida. Puedes escribirla a mano.'); setManual(true); return }
      setRef(r.ref); setStep('sign')
    } catch (e) {
      if (e.nfc === 'abort') return
      setNfcErr(e.nfc === 'denied' ? 'Has denegado el permiso de NFC. Puedes escribir la referencia a mano.' : e.message); setManual(!e.status)
    }
  }
  const sendManual = (e) => { e.preventDefault(); const r = refFrom(ref) || ref.trim(); if (r.length < 3) return; stop(); setRef(r); setStep('sign') }

  const charge = async () => {
    setStep('sending'); setErr(null)
    try {
      const d = await runOp(iban, 'cargo_crear', { card_ref: ref, importe: String(n) }, idem.current)
      const id = pick(d, ['id', 'cargo_id', 'cargo', 'charge_id'], '')
      let settled = false, settleErr = null
      if (auto && canSettle && id) {
        try { await runOp(iban, 'cargo_liquidar', { id: String(id) }, newKey()); settled = true } catch (e2) { settleErr = e2 }
      }
      setRes({ id: typeof id === 'object' ? '' : id, settled, settleErr, raw: d }); setStep('done'); bumpAll()
    } catch (e) {
      setErr(e)
      if (e.status === 0 || e.status >= 500 || e.status === 408) { setStep('pending') } else { idem.current = newKey(); setStep('rejected') }
    }
  }
  const settle = async () => {
    setErr(null)
    try { await runOp(iban, 'cargo_liquidar', { id: String(res.id) }, newKey()); setRes((r) => ({ ...r, settled: true, settleErr: null })); bumpAll() } catch (e) { setErr(e) }
  }
  const release = async () => {
    setErr(null)
    try { await runOp(iban, 'cargo_liberar', { id: String(res.id) }, newKey()); setRes((r) => ({ ...r, released: true })); bumpAll() } catch (e) { setErr(e) }
  }
  const reset = () => { stop(); setAmt(''); setRef(''); setManual(false); setErr(null); setRes(null); setNfcErr(''); idem.current = newKey(); setStep('amount') }
  const money = eur(n)
  if (!isApp) return <section className="panel onboard"><div className="onboard-i"><Icon n="phone" size={30} /></div><h2>Disponible en la app móvil</h2><p className="muted">El cobro por NFC solo funciona desde la aplicación móvil oficial de La Placeta. Ábrela en tu móvil para cobrar con tarjeta.</p></section>

  return (
    <section className="panel nfcpay">
      {step === 'amount' && (
        <div className="stack">
          <h2>Cobrar con NFC</h2>
          <p className="muted">Escribe el importe y pide al cliente que acerque su tarjeta.</p>
          <div className="pos-amt" aria-live="polite"><span>{amt || '0'}</span><small>Pz</small></div>
          <div className="keypad" role="group" aria-label="Teclado de importe">
            {KEYS.map((k) => <button key={k} className="key" onClick={() => press(k)} aria-label={k === '⌫' ? 'Borrar' : k}>{k}</button>)}
          </div>
          {canSettle && <label className="switch"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /><span>Liquidar el cobro al momento</span></label>}
          <button className="btn primary big" disabled={!(n > 0)} onClick={startTap}><Icon n="nfc" size={20} />Cobrar {n > 0 ? money : ''}</button>
        </div>
      )}

      {step === 'tap' && (
        <div className="stack tapstep">
          <h2>{money}</h2>
          <div className="nfc-stage" aria-hidden="true"><span className="nfc-w w1" /><span className="nfc-w w2" /><span className="nfc-w w3" /><span className="nfc-i"><Icon n="nfc" size={44} /></span></div>
          <p className="lead">{canNfc && !manual ? 'Acerca la tarjeta a la parte trasera del móvil' : 'Escribe la referencia de la tarjeta'}</p>
          {nfcErr && <p className="notice" role="alert">{nfcErr}</p>}
          {!canNfc && <p className="muted s">Este navegador no puede leer NFC (hace falta Chrome para Android con HTTPS). Usa la referencia manual.</p>}
          {manual ? (
            <form onSubmit={sendManual} className="stack">
              <label className="q"><span>Referencia de la tarjeta</span><input autoFocus value={ref} onChange={(e) => setRef(e.target.value)} autoComplete="off" maxLength={80} placeholder="Referencia o enlace de la tarjeta" /></label>
              <div className="sheet-f"><button type="button" className="btn" onClick={reset}>Cancelar</button><button className="btn primary" disabled={ref.trim().length < 3}>Continuar</button></div>
            </form>
          ) : (
            <div className="sheet-f"><button className="btn" onClick={reset}>Cancelar</button>{nfcErr && <button className="btn primary" onClick={startTap}>Leer otra vez</button>}<button className="btn" onClick={() => { stop(); setManual(true) }}>Escribir referencia</button></div>
          )}
        </div>
      )}

      {step === 'sign' && (
        <div className="stack">
          <h2>Firma el cobro</h2>
          <ul className="kvl"><li><span>Importe</span><b>{money}</b></li><li><span>Tarjeta</span><b className="mono">{ref}</b></li><li><span>Liquidación</span><b>{auto && canSettle ? 'Inmediata' : 'Solo autorizar'}</b></li></ul>
          <SignCircle onSigned={charge} label="Toca el círculo para cobrar" />
          <div className="sheet-f"><button className="btn" onClick={reset}>Cancelar</button></div>
        </div>
      )}

      {(step === 'sending' || (hold && step === 'done')) && <PayStatus state="processing" title="Cobrando" text="Autorizando el cargo en la tarjeta…" amount={money} />}
      {step === 'done' && !hold && res && (
        <PayStatus state="ok" title={res.released ? 'Cargo liberado' : res.settled ? 'Cobro aceptado' : 'Cargo autorizado'} amount={money}
          text={res.released ? 'No se ha cobrado nada al cliente.' : res.settled ? 'El importe ya está liquidado.' : res.settleErr ? 'Autorizado, pero no se pudo liquidar. Puedes reintentarlo.' : 'Falta liquidarlo para recibir el dinero.'}>
          <ErrorBox error={err || res.settleErr} />
          <div className="hactions">
            {!res.settled && !res.released && res.id && canSettle && <button className="btn primary" onClick={settle}>Liquidar</button>}
            {!res.settled && !res.released && res.id && <button className="btn" onClick={release}>Liberar</button>}
            <button className={'btn' + (res.settled || res.released ? ' primary' : '')} onClick={reset}>Nuevo cobro</button>
          </div>
        </PayStatus>
      )}
      {step === 'rejected' && <PayStatus state="rejected" title="Cobro rechazado" text={err?.message || 'La tarjeta no ha autorizado el cobro.'} amount={money} error={err}><div className="hactions"><button className="btn primary" onClick={() => setStep('tap')}>Probar de nuevo</button><button className="btn" onClick={reset}>Cancelar</button></div></PayStatus>}
      {step === 'pending' && <PayStatus state="pending" title="Cobro pendiente" text="No hemos recibido respuesta. Comprueba en Movimientos antes de repetirlo; si reintentas, el banco no lo duplica." amount={money} error={err}><div className="hactions"><button className="btn primary" onClick={charge}>Reintentar (sin duplicar)</button><button className="btn" onClick={reset}>Nuevo cobro</button></div></PayStatus>}
    </section>
  )
}
