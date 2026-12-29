'use client'
import { useEffect, useRef, useState } from 'react'
import { api, newKey80 } from '../../lib/client'
import { nfcSupported, readNfc } from '../../lib/nfc'
import { parseAmount, eur } from '../../lib/shape'
import { useApp, Icon, ErrorBox, Spinner } from './ui'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫']

/** Cobrar con Placeta Tap: escribes el importe, la persona acerca su tarjeta física y se cobra. */
export default function TapCobro() {
  const { iban, accounts, bumpAll, toast } = useApp()
  const cur = accounts.find((a) => a.iban === iban) || accounts[0]
  const esEmpresa = /business|empresa/i.test(cur?.type || '')
  const [step, setStep] = useState('amount') // amount | tap | sending | done
  const [amt, setAmt] = useState(''), [modo, setModo] = useState(esEmpresa ? 'comercial' : 'personal'), [concepto, setConcepto] = useState('')
  const [err, setErr] = useState(null), [res, setRes] = useState(null)
  const idem = useRef(newKey80()), ctl = useRef(null)
  const n = parseAmount(amt)
  useEffect(() => setModo(esEmpresa ? 'comercial' : 'personal'), [esEmpresa, iban])
  useEffect(() => () => ctl.current?.abort(), [])
  const press = (k) => setAmt((a) => k === '⌫' ? a.slice(0, -1) : k === ',' ? (a.includes(',') || !a ? a : a + ',') : /,\d{2}$/.test(a) || a.length >= 9 ? a : a + k)
  const cobrar = async () => {
    setErr(null); setStep('tap')
    if (!nfcSupported()) { setErr({ message: 'El NFC solo está disponible en la aplicación móvil de La Placeta.' }); setStep('amount'); return }
    ctl.current = new AbortController()
    try {
      const x = await readNfc({ signal: ctl.current.signal })
      if (!x.serial) throw new Error('No se ha leído la tarjeta. Acércala de nuevo.')
      setStep('sending')
      const d = await api('tap/cobrar', { method: 'POST', idem: idem.current, body: { iban, importe: n, uid: x.serial.toLowerCase(), ...(x.raw && { contenido: x.raw }), modo, ...(concepto && { concepto }) } })
      setRes(d.cobro || d); setStep('done'); bumpAll(); toast('Cobro realizado')
    } catch (e) { if (e.nfc === 'abort') return; setErr(e); setStep('amount'); idem.current = newKey80() }
  }
  const cancelar = () => { ctl.current?.abort(); setStep('amount') }
  const otro = () => { setAmt(''); setConcepto(''); setRes(null); setErr(null); idem.current = newKey80(); setStep('amount') }

  if (step === 'done') return (
    <div className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>
      <Icon n="check" size={40} /><h3>Cobro realizado</h3>
      <p className="tap-amt">{eur(res?.total ?? n)}</p>
      {Number(res?.iva) > 0 && <p className="muted">Base {eur(res.base)} + IVA {eur(res.iva)}</p>}
      {Number(res?.comision) > 0 && <p className="muted s">Comisión Placeta Tap: {eur(res.comision)}</p>}
      <button className="btn primary" onClick={otro}>Nuevo cobro</button>
    </div>)
  if (step === 'tap' || step === 'sending') return (
    <div className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>
      <p className="tap-amt">{eur(n)}</p>
      <div className="tap-pulse" aria-hidden="true">{step === 'sending' ? <Spinner /> : <Icon n="nfc" size={44} />}</div>
      <p>{step === 'sending' ? 'Cobrando…' : 'Pide a la persona que acerque su tarjeta Placeta Tap a la parte trasera del móvil.'}</p>
      {step === 'tap' && <button className="btn" onClick={cancelar}>Cancelar</button>}
    </div>)
  return (
    <div className="stack">
      <ErrorBox error={err} />
      <p className="tap-amt">{amt ? amt + ' Pz' : '0 Pz'}</p>
      <div className="tap-keys">{KEYS.map((k) => <button key={k} type="button" onClick={() => press(k)} aria-label={k === '⌫' ? 'Borrar' : k}>{k}</button>)}</div>
      <label className="field"><span>Concepto (opcional)</span><input value={concepto} onChange={(e) => setConcepto(e.target.value)} maxLength={140} /></label>
      <fieldset className="field"><legend>Tipo de cobro</legend>
        <label><input type="radio" name="modo" checked={modo === 'personal'} onChange={() => setModo('personal')} /> Personal: sin comisión ni IVA</label>
        <label><input type="radio" name="modo" checked={modo === 'comercial'} onChange={() => setModo('comercial')} /> Comercial: la persona paga el importe más IVA</label>
        {esEmpresa && modo === 'personal' && <p className="muted s">Una cuenta de empresa cobra como comercial: el servidor lo aplicará igualmente.</p>}
      </fieldset>
      <button className="btn primary" disabled={!n || n <= 0} onClick={cobrar}><Icon n="nfc" size={18} />Cobrar {n ? eur(n) : ''} con Placeta Tap</button>
      <p className="muted s">Cobrando en {cur?.name || iban}. Si algo falla y reintentas, nunca se cobra dos veces.</p>
    </div>)
}
