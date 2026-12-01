'use client'
import { useState } from 'react'
import { useRes, api } from '../../lib/client'
import { eur, fmtDate } from '../../lib/shape'
import { kindOf, KIND_LABEL } from '../../lib/kinds'
import { useApp, Skel, ErrorBox, Empty, Icon, Spinner, Modal } from './ui'

const hoy = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
const ESTADO = { pagada: 'Cobrado', pendiente: 'En revisión', rechazada: 'Rechazado' }

/** Bonos publicados por el banco: se piden una vez y se cobran en una cuenta personal propia. */
export default function Bonos() {
  const { accounts, iban, tick, can, toast, bumpAll } = useApp()
  const r = useRes('bonos', tick)
  const cobro = accounts.filter((a) => ['personal', 'junior', 'ahorro'].includes(kindOf(a.raw)))
  const [sel, setSel] = useState(null), [dest, setDest] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(null)
  const items = r.data?.bonos || []
  const abrir = (b) => { setError(null); setSel(b); setDest(cobro.some((a) => a.iban === iban) ? iban : cobro[0]?.iban || '') }
  const pedir = async (e) => {
    e.preventDefault(); setBusy(true); setError(null)
    try {
      const d = await api('bonos', { method: 'POST', body: { bono: sel.id, iban: dest } })
      setSel(null); toast(d?.solicitud?.estado === 'pagada' ? 'Bono ingresado en tu cuenta' : 'Solicitud enviada')
    } catch (x) { setError(x) }
    finally { setBusy(false); bumpAll(); r.reload() }
  }
  const sub = (b) => b.solicitud ? (b.solicitud.motivo || (b.solicitud.estado === 'pendiente' ? 'La entidad tiene que aprobarla' : fmtDate(b.solicitud.resuelta)))
    : b.impedimento || `Hasta el ${fmtDate(b.hasta)} · ${b.aprobacion === 'automatica' ? 'se cobra al momento' : 'requiere aprobación'}`

  return (
    <section className="panel">
      <h2>Bonos</h2>
      <p className="muted">Ayudas que puedes solicitar. Cada bono se pide una sola vez por persona.</p>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !items.length && <Empty icon="gift" title="No hay bonos ahora mismo" text="Cuando se publique uno aparecerá aquí." />}
      <ul className="rows">
        {items.map((b) => (
          <li key={b.id}>
            <button type="button" className="row" onClick={() => abrir(b)}>
              <span className="dot in"><Icon n="gift" size={18} /></span>
              <span className="row-m"><b>{b.nombre}</b><small>{b.solicitud ? `${ESTADO[b.solicitud.estado] || b.solicitud.estado} · ` : ''}{sub(b)}</small></span>
              <strong className="amt">{eur(b.importe)}</strong>
            </button>
          </li>
        ))}
      </ul>

      {sel && (
        <Modal title={sel.nombre} onClose={() => setSel(null)}>
          <p><b>{eur(sel.importe)}</b> · {sel.entidad}</p>
          {sel.descripcion && <p style={{ whiteSpace: 'pre-wrap' }}>{sel.descripcion}</p>}
          <p className="muted s">Plazo: del {fmtDate(sel.desde)} al {fmtDate(sel.hasta)}.</p>
          {sel.solicitud ? <p>{ESTADO[sel.solicitud.estado]}{sel.solicitud.iban && <> · <span className="mono">{sel.solicitud.iban}</span></>}{sel.solicitud.motivo ? ` · ${sel.solicitud.motivo}` : ''}</p>
            : sel.impedimento || sel.desde > hoy() ? <p className="muted">{sel.impedimento}</p>
            : !can('me:transfer') ? <p className="muted">Tu acceso actual no permite solicitar bonos.</p>
            : !cobro.length ? <p className="muted">Necesitas una cuenta personal a tu nombre para cobrarlo.</p>
            : (
              <form onSubmit={pedir}>
                <label>Cobrar en<select value={dest} onChange={(e) => setDest(e.target.value)} required>
                  {cobro.map((a) => <option key={a.iban} value={a.iban}>{KIND_LABEL[kindOf(a.raw)]} · {a.iban}</option>)}
                </select></label>
                <ErrorBox error={error} />
                <div className="sheet-f"><button className="btn primary" disabled={busy}>{busy ? <Spinner /> : 'Solicitar bono'}</button></div>
              </form>
            )}
        </Modal>
      )}
    </section>
  )
}
