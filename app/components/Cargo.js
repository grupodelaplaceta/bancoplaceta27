'use client'
import { useState } from 'react'
import { useRes } from '../../lib/client'
import { eur, fmtDate } from '../../lib/shape'
import { useApp, Skel, ErrorBox, Empty, Icon, Modal } from './ui'
import { Gastos, Nominas } from './CargoOps'
import CargoGestion from './CargoGestion'

function Movimientos({ iban }) {
  const r = useRes(`cargo/${iban}/movimientos`)
  const items = r.data?.movimientos || []
  return (
    <>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !items.length && <p className="muted">Sin movimientos.</p>}
      <ul className="rows">
        {items.map((m) => (
          <li key={m.id}>
            <div className="row">
              <span className="row-m"><b>{m.memo || m.tipo}</b><small>{fmtDate(m.fecha)}</small></span>
              <strong className="amt">{m.sentido === 'debit' ? '−' : '+'}{eur(m.importe)}</strong>
            </div>
          </li>
        ))}
      </ul>
      {items.length >= 50 && <p className="muted s">Se muestran los 50 más recientes.</p>}
    </>
  )
}

/** Cuentas del organismo que la persona ve por su puesto, con las operaciones que ese puesto permite. */
export default function Cargo() {
  const { tick } = useApp()
  const r = useRes('cargo', tick)
  const [sel, setSel] = useState(null)
  const items = r.data?.cuentas || []
  return (
    <>
    <section className="panel">
      <h2>Cuentas por tu cargo</h2>
      <p className="muted">Cuentas que puedes consultar por tu puesto. No son tuyas: lo que puedes hacer depende de tu puesto.</p>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !items.length && <Empty icon="building" title="No hay cuentas" text="Aparecen cuando tienes un puesto con permisos en una entidad con cuentas en este banco." />}
      <ul className="rows">
        {items.map((c) => (
          <li key={c.iban}>
            <button type="button" className="row" onClick={() => setSel(c)}>
              <span className="dot in"><Icon n="building" size={18} /></span>
              <span className="row-m"><b>{c.nombre}</b><small>{[c.entidad, c.unidad, c.cargo].filter(Boolean).join(' · ')}</small><small className="mono">{c.iban}</small></span>
              <strong className="amt">{eur(c.saldo)}</strong>
            </button>
          </li>
        ))}
      </ul>
      {sel && (
        <Modal title={sel.nombre} onClose={() => setSel(null)}>
          <p><span className="mono">{sel.iban}</span> · Saldo <b>{eur(sel.saldo)}</b> · Disponible {eur(sel.disponible)}</p>
          <Movimientos iban={sel.iban} />
        </Modal>
      )}
    </section>
    <Gastos />
    <Nominas />
    <CargoGestion />
    </>
  )
}
