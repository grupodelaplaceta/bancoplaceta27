'use client'
import { useApp, Icon } from './ui'

/** «Solicitar y contratar»: un solo sitio con los flujos de alta, cada uno con su guía. */
export default function Services() {
  const { go, openAlta, can, ops } = useApp()
  const hasOp = (id) => ops.some((o) => o.id === id)
  const items = [
    can('me:contratar') && { i: 'plus', t: 'Contratar una cuenta', d: 'Elige un producto, acepta el contrato y listo.', run: () => openAlta('cuenta'), help: 'contratar-cuenta' },
    can('me:contratar') && { i: 'cash', t: 'Solicitar un préstamo', d: 'Importe y cuotas. Sigue el estado en Solicitudes.', run: () => openAlta('prestamo'), help: 'solicitar-prestamo' },
    { i: 'gift', t: 'Solicitar un bono (RBU)', d: 'Reclama los bonos que tengas disponibles.', run: () => go('plans', { tab: 'rbu' }), help: 'solicitar-bono' },
    { i: 'building', t: 'Subvenciones y ayudas', d: hasOp('solicitud_crear') ? 'Presenta una solicitud a una convocatoria.' : 'Mira cómo pedirlas y consulta tus solicitudes.', run: () => (hasOp('solicitud_crear') ? go('ops') : go('plans', { tab: 'req' })), help: 'solicitar-subvencion' },
    { i: 'card', t: 'Pedir o gestionar tarjetas', d: 'Activa, suspende y revisa tus tarjetas.', run: () => go('cards'), help: 'pagar-nfc' },
    { i: 'brush', t: 'Comprar un diseño de tarjeta', d: 'Tienda de diseños y cómo aplicarlos.', run: () => go('cards', { tab: 'shop' }), help: 'comprar-diseno' },
  ].filter(Boolean)
  return (
    <section className="panel">
      <h2>Solicitar y contratar</h2>
      <p className="muted">Todo lo que puedes pedir, con su guía paso a paso. Cada operación se firma tocando el círculo.</p>
      <ul className="hgrid">
        {items.map((x) => (
          <li key={x.t}>
            <div className="hcard">
              <button className="hcard-main" onClick={x.run}><span className="hicon sm"><Icon n={x.i} size={20} /></span><b>{x.t}</b><small>{x.d}</small></button>
              <button className="link s" onClick={() => go('help', { sub: x.help })}>Cómo funciona</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
