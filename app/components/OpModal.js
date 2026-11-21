'use client'
import { useEffect, useRef, useState } from 'react'
import { runOp, newKey } from '../../lib/opsclient'
import { useApp, Modal, Spinner, ErrorBox, Icon, CopyBtn } from './ui'
import { Data, hasSecret } from './Data'
import { SignCircle } from './Sign'
import { nfcSupported, readNfc } from '../../lib/nfc'
import Consent from './Consent'
import { buildAuth } from '../../lib/contract'

/** Formulario de una operación de gestión (campos, confirmación, resultado). El servidor valida todo; aquí solo se piden los datos. */
export function OpModal({ id, prefill = {}, hidden = [], title, onClose, onDone, note, context }) {
  const { ops, iban, toast, name, info } = useApp()
  const op = ops.find((o) => o.id === id)
  const proofRef = useRef(null)
  const [vals, setVals] = useState(prefill), [step, setStep] = useState(op?.m === 'GET' && !op.f.some((f) => f.req && !prefill[f.k]) ? 'run' : 'form')
  const [typed, setTyped] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(null), [res, setRes] = useState(null)
  const idem = useRef(newKey()), started = useRef(false)
  // consultas sin datos obligatorios: se lanzan al abrir
  useEffect(() => { if (step === 'run' && !started.current) { started.current = true; run() } }) // eslint-disable-line
  if (!op) return <Modal title="No disponible" onClose={onClose}><p>Esta función no está disponible para este tipo de cuenta.</p></Modal>

  const visibles = op.f.filter((f) => !hidden.includes(f.k))
  const hayObligatorios = visibles.some((f) => f.req)
  const fields = hayObligatorios ? visibles.filter((f) => f.req) : visibles
  const opcionales = hayObligatorios ? visibles.filter((f) => !f.req) : []
  const fijos = op.f.filter((f) => hidden.includes(f.k) && String(vals[f.k] ?? '').trim()) // datos ya conocidos: se muestran como contexto
  const set = (k, v) => setVals((x) => ({ ...x, [k]: v }))
  const [reading, setReading] = useState('')
  const scan = async (f) => { setReading(f.k); setErr(null); try { const r = await readNfc(); const v = f.k === 'nfc_id' ? (r.serial || r.raw) : (r.ref || r.raw); if (v) set(f.k, v); else setErr({ status: 400, message: 'La etiqueta no trae ningún dato útil.' }) } catch (e) { if (e.nfc !== 'abort') setErr({ status: 400, message: e.message }) } finally { setReading('') } }
  const missing = op.f.filter((f) => f.req && !String(vals[f.k] ?? '').trim())

  const run = async () => {
    setBusy(true); setErr(null)
    try {
      const d = await runOp(iban, op.id, vals, op.idem ? idem.current : undefined)
      proofRef.current?.save?.(); setRes(d); setStep('done'); if (op.m !== 'GET') toast('Operación realizada')
      onDone?.(d, vals)
    } catch (e) {
      setErr(e); setStep('form')
      if (e.status >= 400 && e.status < 500) idem.current = newKey() // rechazo definitivo: la próxima vez, clave nueva
    } finally { setBusy(false) }
  }
  const submit = (e) => { e.preventDefault(); if (missing.length) return; (op.confirm || op.auth) && op.m !== 'GET' ? setStep('confirm') : run() }


  const campo = (f) => (
              <label key={f.k} className="q">
                <span>{f.l}{f.req ? ' *' : ''}</span>
                {f.t === 'sel' ? (
                  <select value={vals[f.k] ?? ''} onChange={(e) => set(f.k, e.target.value)} required={f.req}><option value="">Elige…</option>{f.opts.map((x) => <option key={x} value={x}>{x}</option>)}</select>
                ) : f.t === 'json' ? (
                  <textarea rows={3} placeholder='{"campo":"valor"}' value={vals[f.k] ?? ''} onChange={(e) => set(f.k, e.target.value)} />
                ) : f.t === 'color' ? (
                  <span className="colorrow"><input type="color" value={/^#[0-9a-f]{6}$/i.test(vals[f.k] || '') ? vals[f.k] : '#5B2FD9'} onChange={(e) => set(f.k, e.target.value)} aria-label={f.l} /><input value={vals[f.k] ?? ''} onChange={(e) => set(f.k, e.target.value)} placeholder="#5B2FD9" maxLength={7} className="mono" /></span>
                ) : (
                  <input type={f.t === 'date' ? 'date' : 'text'} inputMode={f.t === 'num' ? 'decimal' : undefined} maxLength={f.max || undefined}
                    placeholder={f.t === 'period' ? 'AAAA-MM' : f.t === 'iban' ? 'PZ-0001-0002' : f.t === 'origin' ? 'https://tu-web.com' : f.t === 'list' ? 'valor1, valor2' : undefined}
                    value={vals[f.k] ?? ''} onChange={(e) => set(f.k, f.t === 'iban' ? e.target.value.toUpperCase() : e.target.value)} />
                )}
                {f.nfc && nfcSupported() && <button type="button" className="btn sm nfcbtn" onClick={() => scan(f)} disabled={!!reading}><Icon n="nfc" size={16} />{reading === f.k ? 'Acerca la tarjeta…' : 'Leer con NFC'}</button>}
              </label>
            )

  return (
    <Modal title={title || op.l} onClose={onClose} wide>
      {note && <p className="muted">{note}</p>}
      {step === 'form' && (
        <form onSubmit={submit} className="stack">
          {context && <p className="ctx">{context}</p>}
          {fijos.length > 0 && <div className="ctx-chips">{fijos.map((f) => <span key={f.k} className="chip-ro"><small>{f.l.replace(/\s*\(.*\)/, '')}</small><b>{String(vals[f.k])}</b></span>)}</div>}
          {fields.map(campo)}
          {opcionales.length > 0 && <details className="more" open={opcionales.some((f) => String(vals[f.k] ?? '').trim())}><summary>Más opciones</summary><div className="stack">{opcionales.map(campo)}</div></details>}
          <ErrorBox error={err} />
          <div className="sheet-f"><button type="button" className="btn" onClick={onClose}>Cancelar</button><button className="btn primary" disabled={busy || missing.length > 0}>{busy ? <Spinner /> : op.m === 'GET' ? 'Consultar' : op.confirm ? 'Revisar y confirmar' : 'Ejecutar'}</button></div>
        </form>
      )}
      {step === 'run' && <div className="boot"><Spinner /></div>}
      {step === 'confirm' && op.auth && (
        <div className="stack">
          <p>Vas a ejecutar <b>{op.l}</b>. Lee y firma la autorización:</p>
          {op.typed && <label className="q"><span>Escribe {op.typed} para confirmar</span><input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" /></label>}
          <Consent maxH="30vh" busy={busy} error={err} disabled={!!(op.typed && typed !== op.typed)} cta="Autorizar y ejecutar" onBack={() => setStep('form')} onAccept={(p) => { proofRef.current = p; run() }}
            contract={buildAuth({ kind: op.auth, bank: info?.banco, client: name, subject: op.l, rows: op.f.filter((f) => f.t !== 'json' && String(vals[f.k] ?? '').trim()).map((f) => [f.l.replace(/\s*\(.*\)/, ''), String(vals[f.k])]) })} />
        </div>
      )}
      {step === 'confirm' && !op.auth && (
        <div className="stack">
          <p>Vas a ejecutar <b>{op.l}</b>:</p>
          <ul>{op.f.filter((f) => String(vals[f.k] ?? '').trim()).map((f) => <li key={f.k}>{f.l}: <b>{String(vals[f.k])}</b></li>)}</ul>
          <p className="notice">Esta acción tiene efectos reales y no se puede deshacer desde esta pantalla.</p>
          {op.typed && <label className="q"><span>Escribe {op.typed} para confirmar</span><input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" /></label>}
          <SignCircle onSigned={run} busy={busy} disabled={busy || !!(op.typed && typed !== op.typed)} label={op.typed && typed !== op.typed ? `Escribe ${op.typed} para poder firmar` : 'Toca el círculo para firmar'} />
          <ErrorBox error={err} />
          <div className="sheet-f"><button className="btn" onClick={() => setStep('form')} disabled={busy}>Volver</button></div>
        </div>
      )}
      {step === 'done' && (
        <div className="stack" aria-live="polite">
          <p className="hint"><Icon n="check" size={14} /> Respuesta del banco</p>
          {hasSecret(res) && <div className="notice"><b>Cópialo ahora:</b> el banco no vuelve a mostrar claves ni secretos. <CopyBtn text={JSON.stringify(res)} label="Copiar respuesta" /></div>}
          <Data data={res} />
          <details><summary className="s muted">Ver JSON</summary><pre className="mono json">{JSON.stringify(res, null, 2)}</pre></details>
          <div className="sheet-f"><button className="btn primary" onClick={onClose}>Cerrar</button></div>
        </div>
      )}
    </Modal>
  )
}

/** Botón que abre el formulario de una operación. No sale si la cuenta activa no la tiene. */
export function OpBtn({ id, prefill, hidden, label, icon, primary, small, title, onDone, note, context, className = '' }) {
  const { ops } = useApp()
  const [open, setOpen] = useState(false)
  const op = ops.find((o) => o.id === id)
  if (!op) return null
  return (
    <>
      <button type="button" className={(small ? 'chipbtn ' : 'btn ') + (primary ? 'primary ' : '') + className} onClick={() => setOpen(true)}>{icon && <Icon n={icon} size={small ? 14 : 18} />}{label || op.l}</button>
      {open && <OpModal id={id} prefill={prefill} hidden={hidden} title={title} note={note} context={context} onClose={() => setOpen(false)} onDone={onDone} />}
    </>
  )
}

/** Menú «⋯» de acciones: cada entrada abre su operación. Las que la cuenta no tiene, no salen. */
export function ActionMenu({ items, label = 'Más acciones', text, small = true, align = 'right' }) {
  const { ops } = useApp()
  const [open, setOpen] = useState(false), [cur, setCur] = useState(null), box = useRef(null)
  useEffect(() => {
    if (!open) return
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc) }
  }, [open])
  const ok = items.filter((i) => i.onClick || ops.some((o) => o.id === i.op))
  if (!ok.length) return null
  const pick = (i) => { setOpen(false); i.onClick ? i.onClick() : setCur(i) }
  return (
    <span className="menu" ref={box}>
      <button type="button" className={text ? 'chipbtn' : 'icon-btn'} aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label} onClick={() => setOpen(!open)}>
        <Icon n="dots" size={18} />{text && <span>{text}</span>}
      </button>
      {open && (
        <ul className={'menu-list ' + align} role="menu">
          {ok.map((i, n) => (
            <li key={n} role="none"><button type="button" role="menuitem" className={i.danger ? 'danger' : ''} onClick={() => pick(i)}>{i.icon && <Icon n={i.icon} size={16} />}{i.label || ops.find((o) => o.id === i.op)?.l}</button></li>
          ))}
        </ul>
      )}
      {cur && <OpModal id={cur.op} prefill={cur.prefill} hidden={cur.hidden} title={cur.title || cur.label} note={cur.note} context={cur.context} onClose={() => setCur(null)} onDone={cur.onDone} />}
    </span>
  )
}
