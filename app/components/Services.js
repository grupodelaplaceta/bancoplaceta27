'use client'
import { useState } from 'react'
import { useRes } from '../../lib/client'
import { list, pick, eur } from '../../lib/shape'
import { kindOf, KIND_LABEL } from '../../lib/kinds'
import { useApp, Icon, Badge, Skel, Empty } from './ui'

/**
 * «Productos»: UNA sola lista con todos tus productos bancarios (cuentas y, dentro de cada una, sus tarjetas)
 * y un único sitio para contratar otros nuevos (cuentas, tarjetas, préstamos…) y para pedir ayudas.
 */
export default function Services() {
  const { go, openAlta, can, ops, accounts, iban, setIban, tick } = useApp()
  const hasOp = (id) => ops.some((o) => o.id === id)
  const more = [
    { i: 'cash', t: 'Mis deudas', d: 'Paga total o parcialmente y reclama.', run: () => go('plans', { tab: 'debts' }), help: 'deudas' },
    { i: 'gift', t: 'Solicitar bonos', d: 'Bono de bienvenida y otras ayudas publicadas.', run: () => go('bonos'), help: 'solicitar-bono' },
    { i: 'gift', t: 'Bonos de la RBU', d: 'Reclama bonos y mira el saldo de tu tarjeta prepago.', run: () => go('plans', { tab: 'rbu' }), help: 'solicitar-bono' },
    { i: 'building', t: 'Subvenciones y ayudas', d: hasOp('solicitud_crear') ? 'Presenta una solicitud a una convocatoria.' : 'Mira cómo pedirlas y consulta tus solicitudes.', run: () => (hasOp('solicitud_crear') ? go('ops') : go('plans', { tab: 'req' })), help: 'solicitar-subvencion' },
    { i: 'brush', t: 'Diseños de tarjeta', d: 'Tienda de diseños y cómo aplicarlos.', run: () => go('cards', { tab: 'shop' }), help: 'comprar-diseno' },
    { i: 'doc', t: 'Contratos y autorizaciones', d: 'Copias de todo lo que has firmado.', run: () => go('documents'), help: 'contratos' },
  ]
  return (
    <div className="stack">
      <section className="panel">
        <div className="sec-h">
          <div><h2>Mis productos</h2><p className="muted">Cuentas y tarjetas, en una sola lista.</p></div>
          {can('me:contratar') && <button className="btn primary" onClick={() => openAlta('producto')}><Icon n="plus" size={18} />Contratar un producto</button>}
        </div>
        {!accounts.length && <Empty icon="building" title="Aún no tienes productos" text="Contrata tu primera cuenta o tarjeta desde el botón de arriba." />}
        <ul className="rows products">
          {accounts.map((a) => <ProductRow key={a.iban} a={a} active={a.iban === iban} tick={tick} onOpen={() => { setIban(a.iban); go('movements') }} />)}
        </ul>
      </section>
      <section className="panel">
        <h2>Más cosas que puedes hacer</h2>
        <p className="muted">Todo con su guía paso a paso. Cada operación se firma tocando el círculo y lo importante pide leer y aceptar un contrato.</p>
        <ul className="hgrid">
          {more.map((x) => (
            <li key={x.t}>
              <div className="hcard">
                <button className="hcard-main" onClick={x.run}><span className="hicon sm"><Icon n={x.i} size={20} /></span><b>{x.t}</b><small>{x.d}</small></button>
                <button className="link s" onClick={() => go('help', { sub: x.help })}>Cómo funciona</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

/** Una cuenta y, al desplegarla, sus tarjetas (se cargan solo al abrir). */
function ProductRow({ a, active, tick, onOpen }) {
  const [open, setOpen] = useState(false)
  const r = useRes(open ? `accounts/${a.iban}/cards` : null, tick)
  const cards = list(r.data, 'tarjetas')
  return (
    <li>
      <details className={'row static prod' + (active ? ' on' : '')} style={{ display: 'block' }} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', listStyle: 'none' }}>
          <span className="dot in"><Icon n="building" size={18} /></span>
          <span className="row-m"><b>{a.name}</b><small>{KIND_LABEL[kindOf(a.raw)]} · <span className="mono">{a.iban}</span></small></span>
          <strong className="amt sens">{eur(a.available)}</strong>
          <Icon n="chev" size={16} />
        </summary>
        <ul className="rows nested">
          {r.loading && <li><Skel n={1} /></li>}
          {open && !r.loading && !cards.length && <li><p className="muted s" style={{ margin: 6 }}>Esta cuenta no tiene tarjetas.</p></li>}
          {cards.map((c, i) => (
            <li key={c.ref ?? i}><div className="row static"><span className="dot in"><Icon n="card" size={18} /></span><span className="row-m"><b>{pick(c, ['tipo'], 'Tarjeta')} •••• {c.ultimos4 || '••••'}</b><small>Tarjeta{c.diseno ? ' · ' + c.diseno : ''}</small></span><Badge s={c.estado} /></div></li>
          ))}
        </ul>
        <div className="sheet-f" style={{ justifyContent: 'flex-start' }}><button className="chipbtn" onClick={onOpen}>Ver movimientos</button></div>
      </details>
    </li>
  )
}
