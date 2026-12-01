'use client'
import { useState } from 'react'
import { useRes } from '../../lib/client'
import { eur } from '../../lib/shape'
import { useApp, Skel, ErrorBox, Empty, Icon, Modal } from './ui'
import { Gastos, Nominas } from './CargoOps'
import CargoGestion from './CargoGestion'
import Payroll from './Payroll'

const MOV = 50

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
            <div className="row static">
              <span className="dot" style={{ background: m.sentido === 'debit' ? 'var(--bad-soft)' : 'var(--ok-soft)' }}><Icon n={m.sentido === 'debit' ? 'out' : 'in'} size={16} /></span>
              <span className="row-m"><b>{m.memo || m.tipo}</b><small>{new Date(m.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}</small></span>
              <strong className="amt">{m.sentido === 'debit' ? '−' : '+'}{eur(m.importe)}</strong>
            </div>
          </li>
        ))}
      </ul>
      {items.length >= MOV && <p className="muted s">Se muestran los {MOV} más recientes.</p>}
    </>
  )
}

function Cuentas({ r }) {
  const [sel, setSel] = useState(null)
  const items = r.data?.cuentas || []
  return (
    <section className="panel">
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !items.length && <Empty icon="building" title="Sin cuentas por tu cargo" text="Tu puesto no da acceso a ninguna cuenta de este banco." />}
      <div className="cg-accts">
        {items.map((c) => (
          <button type="button" key={c.iban} className="cg-acct" onClick={() => setSel(c)}>
            <span className="cg-ico"><Icon n="building" size={20} /></span>
            <span className="cg-name">{c.nombre}</span>
            <span className="cg-sub">{[c.entidad, c.unidad].filter(Boolean).join(' · ')}</span>
            <span className="cg-amt">{eur(c.saldo)}</span>
            <span className="cg-iban mono">{c.iban}</span>
            <span className="badge mut">{c.cargo}</span>
          </button>
        ))}
      </div>
      {sel && (
        <Modal title={sel.nombre} onClose={() => setSel(null)}>
          <div className="stats">
            <div className="stat"><small>Saldo</small><b>{eur(sel.saldo)}</b></div>
            <div className="stat"><small>Disponible</small><b>{eur(sel.disponible)}</b></div>
          </div>
          <p className="muted s mono">{sel.iban}</p>
          <h3>Movimientos</h3>
          <Movimientos iban={sel.iban} />
        </Modal>
      )}
    </section>
  )
}

/** «Por tu cargo»: cuentas, gastos, nóminas, presupuestos, organigrama y plantilla del organismo, según el puesto. */
export default function Cargo() {
  const { tick } = useApp()
  const cu = useRes('cargo', tick), ga = useRes('cargo/gastos', tick), ge = useRes('cargo/gestion', tick)
  const [tab, setTab] = useState('cuentas')
  const ents = ge.data?.entidades || [], gastos = ga.data?.gastos || []
  const pendientes = gastos.filter((g) => ['propuesto', 'aprobado'].includes(g.estado)).length
  const unidades = ents.flatMap((e) => e.unidades || [])
  const total = unidades.filter((u) => !u.padre).reduce((a, u) => a + (u.presupuesto || 0), 0)
  const gastado = unidades.filter((u) => !u.padre).reduce((a, u) => a + (u.gastado || 0), 0)
  const saldo = (cu.data?.cuentas || []).reduce((a, c) => a + (c.saldo || 0), 0)
  const hayGastos = gastos.length || ga.data?.unidades?.length
  const tabs = [
    ['cuentas', 'Cuentas', true],
    ['gastos', 'Gastos', hayGastos],
    ['nominas', 'Nóminas', unidades.some((u) => u.puede.retribuir) || ents.some((e) => e.plantilla)],
    ['presupuesto', 'Presupuesto', ents.length],
    ['organigrama', 'Organigrama', unidades.some((u) => u.puede.organigrama)],
    ['plantilla', 'Plantilla', ents.some((e) => e.plantilla)],
  ].filter((t) => t[2])
  const cur = tabs.some((t) => t[0] === tab) ? tab : 'cuentas'

  return (
    <>
      <section className="panel cg-head">
        <div>
          <h2>Por tu cargo</h2>
          <p className="muted">Lo que puedes ver y hacer en tu organismo depende de los permisos de tu puesto.</p>
        </div>
        <div className="stats">
          <div className="stat"><small>Saldo de las cuentas</small><b>{eur(saldo)}</b></div>
          {!!ents.length && <div className="stat"><small>Presupuesto {ge.data?.ejercicio}</small><b>{eur(total)}</b><small>gastado {eur(gastado)}</small></div>}
          {!!pendientes && <div className="stat"><small>Gastos por resolver</small><b>{pendientes}</b></div>}
        </div>
      </section>
      <div className="seg tabs cg-tabs" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={cur === k} className={cur === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{k === 'gastos' && pendientes ? <span className="badge warn" style={{ marginLeft: 6 }}>{pendientes}</span> : null}</button>)}
      </div>
      {cur === 'cuentas' && <Cuentas r={cu} />}
      {cur === 'gastos' && <Gastos r={ga} />}
      {cur === 'nominas' && <><Nominas /><CargoGestion r={ge} parte="sueldos" /></>}
      {cur === 'presupuesto' && <CargoGestion r={ge} parte="presupuesto" />}
      {cur === 'organigrama' && <CargoGestion r={ge} parte="organigrama" />}
      {cur === 'plantilla' && <Plantilla ents={ents} />}
    </>
  )
}

function Plantilla({ ents }) {
  const con = ents.filter((e) => e.plantilla)
  const [i, setI] = useState(0)
  const e = con[i] || con[0]
  if (!e) return null
  return (
    <>
      {con.length > 1 && <label className="cg-pick">Entidad<select value={i} onChange={(x) => setI(Number(x.target.value))}>{con.map((x, n) => <option key={x.id} value={n}>{x.nombre}</option>)}</select></label>}
      <Payroll key={e.iban} cuenta={e.iban} />
    </>
  )
}
