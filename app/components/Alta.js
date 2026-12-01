'use client'
import { useEffect, useRef, useState } from 'react'
import { request, api, newKey } from '../../lib/client'
import { list, pick, facts, parseAmount, eur } from '../../lib/shape'
import { buildContract, productKind, isCardProduct, KIND_NAME } from '../../lib/contract'
import { useApp, Modal, Icon, ErrorBox, KV, Skel } from './ui'
import Consent, { ContractView } from './Consent'

// Compatibilidad: otros ficheros importaban estas piezas desde aquí.
export { ContractView, isCardProduct }

const PERSONAL = { std: true, nombre: 'Cuenta personal estándar', descripcion: 'Cuenta corriente a tu nombre. Se abre al momento.' }
const LOAN = { loan: true, nombre: 'Préstamo personal', descripcion: 'Indica importe y cuotas. La entidad lo estudia y te responde.' }
const ICON = { cuenta: 'building', tarjeta: 'card', prestamo: 'cash', otro: 'bag' }
const FILTERS = [['todo', 'Todo'], ['cuenta', 'Cuentas'], ['tarjeta', 'Tarjetas'], ['prestamo', 'Préstamos'], ['otro', 'Otros']]
const pname = (p) => pick(p, ['nombre', 'name', 'titulo'], 'Producto')
const FACT_SKIP = ['id', 'activo', 'active', 'nombre', 'name', 'titulo', 'descripcion', 'description', 'tipo', 'type']

/**
 * Asistente de alta de productos bancarios. Cuentas, tarjetas, préstamos y demás productos van en UNA sola lista.
 * mode: 'producto' (lista completa) | 'cuenta' | 'tarjeta' (la lista abre ya filtrada) | 'prestamo' (va directo a los datos).
 * Pasos: elegir producto → datos → leer y firmar el contrato → enviar.
 */
export default function Alta({ mode = 'producto', onClose }) {
  const { name, info, afterOpen, bumpAll, accounts, iban: activeIban, can } = useApp()
  const [step, setStep] = useState(mode === 'prestamo' ? 'data' : 'choose')
  const [cat, setCat] = useState({ loading: true, items: [], error: null })
  const [filter, setFilter] = useState(mode === 'cuenta' ? 'cuenta' : mode === 'tarjeta' ? 'tarjeta' : 'todo')
  const [product, setProduct] = useState(mode === 'prestamo' ? LOAN : null)
  const [nombre, setNombre] = useState(''), [importe, setImporte] = useState(''), [cuotas, setCuotas] = useState('12'), [motivo, setMotivo] = useState('')
  const [cuenta, setCuenta] = useState(activeIban || accounts[0]?.iban || '')
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null), [done, setDone] = useState(null)
  const key = useRef(newKey())

  useEffect(() => {
    request('/api/catalog').then((d) => setCat({ loading: false, items: list(d, 'productos'), error: null })).catch((e) => setCat({ loading: false, items: [], error: e }))
  }, [])

  const kind = product ? productKind(product) : 'cuenta'
  const n = parseAmount(importe), q = Number(cuotas)
  const dataBad =
    kind === 'tarjeta' ? (!cuenta ? 'Elige la cuenta de la tarjeta.' : '') :
    kind === 'prestamo' ? (!(n > 0) ? 'Indica el importe.' : !(Number.isInteger(q) && q >= 1 && q <= 360) ? 'Las cuotas deben ser de 1 a 360.' : '') :
    kind === 'cuenta' ? (!nombre.trim() ? 'Ponle un nombre a la cuenta.' : '') : ''
  const contract = step === 'contract' && product
    ? buildContract({ kind: product.loan ? 'prestamo' : product.std ? 'cuenta' : 'producto', bank: info?.banco, cuenta, client: name, product: product.std || product.loan ? null : product, data: { nombre: nombre.trim(), importe: n, cuotas: q, motivo: motivo.trim() } })
    : null

  const pickProduct = (p) => { setProduct(p); setNombre(p.std || productKind(p) !== 'cuenta' ? '' : pname(p)); setErr(null); setStep('data') }
  const code = (p) => p.codigo || p.code || p.id || '-'

  const submit = async (proof) => {
    setBusy(true); setErr(null)
    try {
      let msg
      if (product.std) {
        const d = await api('accounts', { method: 'POST', body: { nombre: nombre.trim() }, idem: key.current })
        msg = { open: pick(d, ['cuenta', 'iban']) }
      } else {
        const body = product.loan
          ? { tipo: 'prestamo', importe: n, cuotas: q, motivo: `${motivo.trim().slice(0, 90)} · ${proof.proof}` }
          : kind === 'tarjeta'
            ? { tipo: 'cuenta', product_id: product.id ?? product.codigo, motivo: `Tarjeta: ${pname(product).slice(0, 40)} (${code(product)}) para ${cuenta} · ${proof.proof}` }
            : { tipo: 'cuenta', product_id: product.id ?? product.codigo, motivo: `${KIND_NAME[kind]}: ${pname(product).slice(0, 50)} (${code(product)}) · ${proof.proof}` }
        const d = await api('requests', { method: 'POST', body, idem: key.current })
        // La entidad da de alta cuentas y tarjetas al firmar; si no puede, queda pendiente.
        msg = d?.alta?.estado === 'aprobada' ? { open: d.alta.cuenta, alta: true } : { pending: true }
      }
      proof.save() // copia del contrato aceptado, disponible en Documentos
      bumpAll(); setDone({ ...msg, kind }); setStep('done')
      if (msg.open) await afterOpen(msg.open)
    } catch (e) { if (e.definitive) key.current = newKey(); setErr(e) } finally { setBusy(false) }
  }

  const items = [...(can('me:contratar') ? [PERSONAL, LOAN] : []), ...cat.items]
  const shown = items.filter((p) => filter === 'todo' || productKind(p) === filter)
  const count = (k) => (k === 'todo' ? items.length : items.filter((p) => productKind(p) === k).length)
  const title = { choose: 'Contratar', data: kind === 'prestamo' ? 'Solicitar un préstamo' : 'Datos de la contratación', contract: 'Contrato', done: 'Todo listo' }[step]

  return (
    <Modal title={title} onClose={onClose} wide>
      {step === 'choose' && (
        <>
          <div className="chips pfilters" role="tablist" aria-label="Tipo de producto">
            {FILTERS.filter(([k]) => k === 'todo' || count(k) > 0).map(([k, l]) => <button key={k} role="tab" aria-selected={filter === k} className={'chipbtn' + (filter === k ? ' on' : '')} onClick={() => setFilter(k)}>{l}<b>{count(k)}</b></button>)}
          </div>
          <ul className="plist">
            {shown.map((p, i) => {
              const k = productKind(p)
              return (
                <li key={p.id || p.codigo || p.code || (p.std ? 'std' : p.loan ? 'loan' : i)}><button type="button" className={'pitem k-' + k} onClick={() => pickProduct(p)}>
                  <span className="pitem-i" aria-hidden="true"><Icon n={ICON[k]} size={20} /></span>
                  <span className="pitem-t"><b>{pname(p)}</b><small>{pick(p, ['descripcion', 'description'], 'Requiere aprobación de la entidad')}</small><i className={p.std ? 'now' : ''}>{p.std ? 'Al momento' : KIND_NAME[k] + ' · con aprobación'}</i></span>
                  <Icon n="right" size={18} />
                </button></li>
              )
            })}
          </ul>
          {cat.loading && <Skel n={2} />}
          {!cat.loading && !cat.error && !shown.length && <p className="notice">Tu entidad no tiene productos de este tipo a la venta ahora mismo.</p>}
          <ErrorBox error={cat.error} />
          <p className="muted s pnote">Antes de enviar verás todos los datos y el contrato.</p>
        </>
      )}

      {step === 'data' && product && (
        <form onSubmit={(e) => { e.preventDefault(); if (!dataBad) setStep('contract') }}>
          {!product.loan && (
            <>
              <p style={{ margin: '0 0 6px' }}><b>{pname(product)}</b> <span className="badge">{KIND_NAME[kind]}</span></p>
              {pick(product, ['descripcion', 'description'], '') && <p className="muted" style={{ margin: '0 0 8px' }}>{pick(product, ['descripcion', 'description'], '')}</p>}
              {!product.std && <KV rows={facts(product, FACT_SKIP, 'PZ')} />}
            </>
          )}
          {kind === 'tarjeta' && (accounts.length
            ? <label>Cuenta a la que se asocia<select value={cuenta} onChange={(e) => setCuenta(e.target.value)}>{accounts.map((a) => <option key={a.iban} value={a.iban}>{a.name || a.nombre || 'Cuenta'} · {a.iban}</option>)}</select></label>
            : <p className="notice">Necesitas una cuenta para asociar la tarjeta. Contrata primero una cuenta.</p>)}
          {kind === 'cuenta' && <label>Nombre de la cuenta<input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Cuenta de ahorro" autoFocus /></label>}
          {kind === 'prestamo' && (
            <>
              <div className="field-row">
                <label>Importe (Pz)<input inputMode="decimal" value={importe} onChange={(e) => setImporte(e.target.value)} placeholder="3000" autoFocus /></label>
                <label>Cuotas<input type="number" min="1" max="360" value={cuotas} onChange={(e) => setCuotas(e.target.value)} /></label>
              </div>
              <label>Finalidad <small className="muted">(opcional)</small><input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={90} placeholder="Ej. Reforma" /></label>
              {n > 0 && q > 0 && <p className="hint ok"><Icon n="info" size={14} /> Cuota orientativa sin intereses: {eur(n / q)} al mes. Las condiciones reales las fija la entidad.</p>}
            </>
          )}
          {dataBad && (nombre || importe) && <p className="hint">{dataBad}</p>}
          <div className="sheet-f">{mode !== 'prestamo' && <button type="button" className="btn" onClick={() => setStep('choose')}>Volver</button>}<button className="btn primary" disabled={!!dataBad}>Ver contrato</button></div>
        </form>
      )}

      {step === 'contract' && contract && (
        <Consent contract={contract} busy={busy} error={err} onBack={() => setStep('data')} onAccept={submit} cta="Aceptar y contratar" />
      )}

      {step === 'done' && (
        <>
          <div className="done"><span className="done-i"><Icon n="check" size={30} /></span><b>{done?.pending ? 'Solicitud enviada' : done?.kind === 'tarjeta' ? 'Tarjeta dada de alta' : 'Cuenta abierta'}</b><span className="muted">{done?.pending ? 'Queda pendiente hasta que la entidad la resuelva. Puedes seguirla en Planes y ayudas → Solicitudes. Tienes una copia del contrato en Documentos.' : 'Ya puedes usarla. Tienes una copia del contrato en Documentos.'}</span></div>
          <div className="sheet-f"><button className="btn primary" onClick={onClose}>Listo</button></div>
        </>
      )}
    </Modal>
  )
}
