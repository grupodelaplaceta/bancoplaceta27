'use client'
import { useEffect, useRef, useState } from 'react'
import { newKey } from '../../lib/client'
import { guardarContrato } from '../../lib/archivo'
import { sha256, fold } from '../../lib/contract'
import { DocHead, DocFoot } from './DocParts'
import { useApp, Icon, ErrorBox, Spinner, KV } from './ui'

/** Contrato o autorización imprimible (también se reutiliza en Documentos). */
export function ContractView({ c }) {
  return (
    <div className="print-area contract">
      <DocHead title={c.title} sub={c.kind && c.kind !== 'cuenta' && c.kind !== 'tarjeta' && c.kind !== 'prestamo' && c.kind !== 'otro' ? 'Autorización' : 'Contrato'} />
      <KV rows={c.rows} />
      {c.clauses.map(([h, t]) => <div key={h}><h4 className="mt">{h}</h4><p className="muted" style={{ margin: 0 }}>{t}</p></div>)}
      {c.hash && <p className="muted s mono" style={{ wordBreak: 'break-all' }}>Aceptado el {c.at} · SHA-256 {c.hash}</p>}
      <DocFoot />
    </div>
  )
}

/** Calcula la huella y devuelve { hash, at, proof, save }. `save()` guarda la copia y la archiva en la entidad (llamar tras el éxito). */
export async function prepareProof(contract, name, id = newKey()) {
  const hash = await sha256(contract.text), at = new Date().toISOString()
  const proof = `Contrato SHA-256:${hash.slice(0, 16)} aceptado ${at.slice(0, 16)}Z`
  const save = () => guardarContrato({ id, title: contract.title, rows: contract.rows, clauses: contract.clauses, text: contract.text, kind: contract.kind, hash, at, client: name })
  return { hash, at, proof, save, id }
}

/**
 * Paso de autorización: hay que leer hasta el final, marcar la aceptación y escribir el nombre completo.
 * onAccept(proofObj) se llama al firmar; el que lo usa envía la operación y, si sale bien, llama a proofObj.save().
 */
export default function Consent({ contract, onAccept, onBack, busy = false, error = null, cta = 'Aceptar y firmar', maxH = '42vh', disabled = false }) {
  const { name } = useApp()
  const [read, setRead] = useState(false), [ok, setOk] = useState(false), [sign, setSign] = useState(''), [hashing, setHashing] = useState(false)
  const box = useRef(null)
  const signed = fold(sign) === fold(name)
  const onScroll = (e) => { const el = e.currentTarget; if (el.scrollTop + el.clientHeight >= el.scrollHeight - 8) setRead(true) }
  useEffect(() => { setRead(false); setOk(false); setSign('') }, [contract?.text])
  useEffect(() => { if (box.current && box.current.scrollHeight <= box.current.clientHeight + 8) setRead(true) }, [contract?.text])
  const go = async () => { setHashing(true); try { onAccept(await prepareProof(contract, name)) } finally { setHashing(false) } }
  return (
    <div className="stack consent">
      <div ref={box} onScroll={onScroll} className="consent-box" style={{ maxHeight: maxH }} tabIndex={0} aria-label="Texto del contrato">
        <ContractView c={contract} />
      </div>
      {!read && <p className="hint ok"><Icon n="info" size={14} /> Baja hasta el final para poder aceptarlo.</p>}
      <label className="check"><input type="checkbox" disabled={!read} checked={ok} onChange={(e) => setOk(e.target.checked)} />He leído el documento y lo acepto</label>
      <label>Firma: escribe tu nombre completo <small className="muted">({name})</small><input value={sign} onChange={(e) => setSign(e.target.value)} disabled={!ok} autoComplete="off" /></label>
      <ErrorBox error={error} />
      <div className="sheet-f no-print">
        {onBack && <button type="button" className="btn" onClick={onBack} disabled={busy}>Volver</button>}
        <button type="button" className="btn" onClick={() => window.print()}><Icon n="print" size={18} />Imprimir</button>
        <button type="button" className="btn primary" disabled={!ok || !signed || busy || hashing || disabled} onClick={go}>{busy || hashing ? <Spinner /> : cta}</button>
      </div>
    </div>
  )
}
