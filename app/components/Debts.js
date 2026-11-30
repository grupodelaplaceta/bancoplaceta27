'use client'
import { useRef, useState } from 'react'
import { useRes, api, newKey80 } from '../../lib/client'
import { list, pick, eur, fmtDate, facts, parseAmount, toDate } from '../../lib/shape'
import { buildAuth } from '../../lib/contract'
import { useApp, Badge, Skel, ErrorBox, Empty, Icon, Modal, Spinner, KV } from './ui'
import Consent from './Consent'

const paid = (d) => /pagad|paid|saldad|liquidad/i.test(String(pick(d, ['estado', 'status'], '')))
const total_ = (d) => Number(pick(d, ['pagado', 'principal', 'importe'], 0)) || 0
const owed = (d) => Number(pick(d, ['pendiente', 'importe_pendiente', 'saldo', 'importe', 'amount'], 0)) || 0
const dueOf = (d) => pick(d, ['vencimiento', 'vence', 'fecha_vencimiento', 'due'], '')
/** Una reclamación se puede abrir sobre una deuda pagada, hasta 60 días desde su vencimiento. */
export const disputeLeft = (d) => { const v = toDate(dueOf(d)); if (!v) return null; return 60 - Math.floor((Date.now() - v) / 864e5) }

/** Deudas del usuario (GET /me/deudas): pagar total o parcialmente (Idempotency-Key de 8–80 caracteres) y reclamar. */
export default function Debts() {
  const { tick, can } = useApp()
  const r = useRes('deudas', tick)
  const items = list(r.data, 'deudas')
  const [pay, setPay] = useState(null), [dispute, setDispute] = useState(null)
  const pending = items.filter((d) => !paid(d))
  const total = pending.reduce((s, d) => s + owed(d), 0)
  return (
    <>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !items.length && <Empty icon="cash" title="No tienes deudas" text="Cuando alguna cuenta a la que tienes acceso tenga una deuda, aparecerá aquí." />}
      {pending.length > 0 && <div className="stmt"><div><small>Pendiente de pago</small><b className="sens">{eur(total)}</b></div><div><small>Deudas abiertas</small><b>{pending.length}</b></div></div>}
      <ul className="rows">
        {items.map((d, i) => {
          const id = String(d.id ?? d.ref ?? i), left = disputeLeft(d), done = paid(d)
          return (
            <li key={id}>
              <details className="row static" style={{ display: 'block' }}>
                <summary style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', listStyle: 'none' }}>
                  <span className="dot in"><Icon n="cash" size={18} /></span>
                  <span className="row-m"><b>{pick(d, ['concepto', 'descripcion', 'nombre'], 'Deuda')}</b><small>{[dueOf(d) && 'vence ' + fmtDate(dueOf(d)), pick(d, ['acreedor', 'entidad'], '') && 'a ' + pick(d, ['acreedor', 'entidad'], '')].filter(Boolean).join(' · ') || ' '}</small></span>
                  <strong className="amt sens">{eur(owed(d))}</strong><Badge s={pick(d, ['estado', 'status'])} />
                </summary>
                <KV rows={facts(d, ['id'], 'PZ')} />
                <div className="sheet-f" style={{ justifyContent: 'flex-start' }}>
                  {!done && can('me:transfer') && <button className="chipbtn" onClick={() => setPay(d)}><Icon n="send" size={14} />Pagar</button>}
                  {done && can('me:disputas') && (left === null || left >= 0) && <button className="chipbtn" onClick={() => setDispute(d)}><Icon n="alert" size={14} />Reclamar{left !== null ? ` (${left} d)` : ''}</button>}
                  {done && left !== null && left < 0 && <small className="muted">El plazo de 60 días para reclamar ha terminado.</small>}
                </div>
              </details>
            </li>
          )
        })}
      </ul>
      <Disputes />
      {pay && <PayModal debt={pay} onClose={() => setPay(null)} />}
      {dispute && <DisputeModal debt={dispute} onClose={() => setDispute(null)} />}
    </>
  )
}

function PayModal({ debt: d, onClose }) {
  const { accounts, bumpAll, toast } = useApp()
  const from = pick(d, ['cuenta', 'cuenta_iban'], '')
  const [partial, setPartial] = useState(false), [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const key = useRef({ sig: '', k: '' })
  const a = accounts.find((x) => x.iban === from), due = owed(d), n = partial ? parseAmount(amount) : due
  const bad = partial && !(n > 0 && n <= due) ? `Indica un importe entre 0,01 y ${eur(due)}.` : a && n > a.available ? 'Saldo insuficiente en esa cuenta.' : ''
  const go = async () => {
    setBusy(true); setErr(null)
    const body = { importe: n }, sig = JSON.stringify(body)
    if (key.current.sig !== sig) key.current = { sig, k: newKey80() } // mismo pago → misma clave → no se suma dos veces
    try { await api('deudas/' + encodeURIComponent(d.id) + '/pagar', { method: 'POST', body, idem: key.current.k }); toast('Pago realizado'); bumpAll(); onClose() }
    catch (e) { if (e.definitive) key.current = { sig: '', k: '' }; setErr(e); setBusy(false) }
  }
  return (
    <Modal title="Pagar una deuda" onClose={onClose}>
      <KV rows={[['Deuda', pick(d, ['concepto', 'descripcion', 'nombre'], 'Deuda')], ['Pendiente', eur(due)]]} />
      {from && <KV rows={[['Se cobra de', a ? a.name + ' · ' + from : from]]} />}
      <div className="seg" role="tablist" aria-label="Importe"><button type="button" role="tab" aria-selected={!partial} className={!partial ? 'on' : ''} onClick={() => setPartial(false)}>Total</button><button type="button" role="tab" aria-selected={partial} className={partial ? 'on' : ''} onClick={() => setPartial(true)}>Parcial</button></div>
      {partial && <label>Importe (Pz)<input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" autoFocus /></label>}
      {bad && (partial ? amount : true) && <p className="hint">{bad}</p>}
      <p className="hint ok"><Icon n="info" size={14} /> Si se corta la conexión puedes volver a pulsar pagar: el banco no sumará el pago dos veces.</p>
      <ErrorBox error={err} />
      <div className="sheet-f"><button className="btn" onClick={onClose} disabled={busy}>Cancelar</button><button className="btn primary" onClick={go} disabled={busy || !!bad}>{busy ? <Spinner /> : 'Pagar ' + eur(n || 0)}</button></div>
    </Modal>
  )
}

function DisputeModal({ debt: d, onClose }) {
  const { bumpAll, toast, name, info } = useApp()
  const [monto, setMonto] = useState(() => String(total_(d) || '').replace('.', ',')), [motivo, setMotivo] = useState(''), [step, setStep] = useState('form'), [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const send = async (proof) => {
    setBusy(true); setErr(null)
    try { await api('deudas/' + encodeURIComponent(d.id) + '/disputa', { method: 'POST', body: { motivo: motivo.trim(), monto: parseAmount(monto) } }); proof.save(); toast('Reclamación enviada'); bumpAll(); onClose() }
    catch (e) { setErr(e); setBusy(false) }
  }
  return (
    <Modal title="Reclamar sobre una deuda pagada" onClose={onClose} wide>
      {step === 'form' ? (
        <form onSubmit={(e) => { e.preventDefault(); if (motivo.trim().length >= 10 && parseAmount(monto) > 0) setStep('sign') }}>
          <p className="muted">Tienes 60 días desde el vencimiento. La reclamación la resuelve el banco acreedor.</p>
          <KV rows={[['Deuda', pick(d, ['concepto', 'descripcion', 'nombre'], 'Deuda')]]} />
          <label>Importe que reclamas (Pz)<input inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="0,00" /></label>
          <label>¿Qué ha pasado?<textarea rows={4} value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500} placeholder="Describe el problema con detalle (mínimo 10 caracteres)" autoFocus /></label>
          <div className="sheet-f"><button type="button" className="btn" onClick={onClose}>Cancelar</button><button className="btn primary" disabled={motivo.trim().length < 10 || !(parseAmount(monto) > 0)}>Continuar</button></div>
        </form>
      ) : (
        <Consent busy={busy} error={err} cta="Firmar y enviar" onBack={() => setStep('form')} onAccept={send}
          contract={buildAuth({ kind: 'disputa', bank: info?.banco, client: name, rows: [['Deuda', pick(d, ['concepto', 'descripcion', 'nombre'], 'Deuda')], ['Importe reclamado', eur(parseAmount(monto))], ['Motivo', motivo.trim()]] })} />
      )}
    </Modal>
  )
}

/** Mis reclamaciones (GET /me/disputas). */
function Disputes() {
  const { tick } = useApp()
  const r = useRes('disputas', tick)
  const items = list(r.data, 'disputas', 'reclamaciones')
  if (!items.length) return null
  return (
    <>
      <h4 className="mt">Mis reclamaciones</h4>
      <ul className="rows">
        {items.map((x, i) => (
          <li key={x.id || i}><div className="row static"><span className="dot in"><Icon n="scale" size={18} /></span>
            <span className="row-m"><b>{pick(x, ['motivo', 'concepto'], 'Reclamación')}</b><small>{[x.creada && fmtDate(x.creada), pick(x, ['resolucion', 'decision'], '')].filter(Boolean).join(' · ') || ' '}</small></span>
            <Badge s={pick(x, ['estado', 'status'])} /></div></li>
        ))}
      </ul>
    </>
  )
}
