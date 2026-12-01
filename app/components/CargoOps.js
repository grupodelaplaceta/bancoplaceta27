'use client'
import { useRef, useState } from 'react'
import { useRes, api, newKey80 } from '../../lib/client'
import { eur } from '../../lib/shape'
import { useApp, Skel, ErrorBox, Empty, Icon, Modal, Spinner } from './ui'

const ESTADO = { propuesto: 'Propuesto', aprobado: 'Aprobado', pagado: 'Pagado', rechazado: 'Rechazado' }
const BADGE = { propuesto: 'warn', aprobado: 'ok', pagado: 'mut', rechazado: 'bad' }
const mes = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }).slice(0, 7)

function useEnvio(alAcabar) {
  const { toast, bumpAll } = useApp()
  const [busy, setBusy] = useState(false), [error, setError] = useState(null)
  const enviar = async (path, opts, ok) => {
    setBusy(true); setError(null)
    try { const d = await api(path, { method: 'POST', ...opts }); toast(typeof ok === 'function' ? ok(d) : ok); alAcabar(); bumpAll() }
    catch (x) { setError(x) }
    finally { setBusy(false) }
  }
  return { busy, error, enviar, limpiar: () => setError(null) }
}

/** Gastos de la entidad: cada botón aparece solo si el puesto lo permite; el banco lo vuelve a comprobar. */
export function Gastos({ r }) {
  const { can } = useApp()
  const [sel, setSel] = useState(null), [nuevo, setNuevo] = useState(false), [motivo, setMotivo] = useState('')
  const [f, setF] = useState({ unidad: '', importe: '', concepto: '', beneficiario_iban: '' })
  const key = useRef({})
  const e = useEnvio(() => { setSel(null); setNuevo(false); r.reload() })
  const gastos = r.data?.gastos || [], unidades = r.data?.unidades || [], puede = can('me:transfer')
  const proponer = (ev) => {
    ev.preventDefault()
    const body = { ...f, unidad: f.unidad || unidades[0]?.unidad }
    const sig = JSON.stringify(body)
    if (key.current.sig !== sig) key.current = { sig, k: newKey80() } // mismo envío → misma clave
    e.enviar('cargo/gastos', { body, idem: key.current.k }, 'Gasto propuesto')
  }
  const accion = (a, ok) => e.enviar(`cargo/gastos/${sel.id}`, { body: { accion: a, motivo } }, (d) => (d?.estado === 'pendiente_segunda_firma' ? 'Firmado: falta una segunda firma' : ok))
  const set = (k) => (ev) => setF({ ...f, [k]: ev.target.value })

  return (
    <section className="panel">
      <div className="cg-bar"><p className="muted">Proponer, aprobar y pagar lo hacen personas distintas.</p>
        </div>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={2} />}
      {puede && !!unidades.length && <button type="button" className="btn primary" onClick={() => { e.limpiar(); key.current = {}; setF({ unidad: '', importe: '', concepto: '', beneficiario_iban: '' }); setNuevo(true) }}>Proponer gasto</button>}
      {r.data && !gastos.length && <Empty icon="doc" title="Sin gastos" text="Cuando se proponga un gasto en tus unidades aparecerá aquí." />}
      <ul className="rows">
        {gastos.map((g) => (
          <li key={g.id}>
            <button type="button" className="row" onClick={() => { e.limpiar(); setMotivo(''); setSel(g) }}>
              <span className="row-m"><b>{g.concepto}</b><small>{g.entidad} · {g.unidad}{g.beneficiario ? ` · ${g.beneficiario}` : ''}</small></span>
              <span className={'badge ' + (BADGE[g.estado] || 'mut')}>{ESTADO[g.estado] || g.estado}</span>
              <strong className="amt">{eur(g.importe)}</strong>
            </button>
          </li>
        ))}
      </ul>
      {nuevo && (
        <Modal title="Proponer gasto" onClose={() => setNuevo(false)}>
          <form onSubmit={proponer}>
            <label>Unidad<select value={f.unidad || unidades[0]?.unidad} onChange={set('unidad')}>{unidades.map((u) => <option key={u.unidad} value={u.unidad}>{u.entidad} · {u.nombre}</option>)}</select></label>
            <label>Importe (Pz)<input inputMode="decimal" value={f.importe} onChange={set('importe')} required /></label>
            <label>Concepto<input value={f.concepto} onChange={set('concepto')} minLength={3} maxLength={200} required /></label>
            <label>IBAN que cobra<input className="mono" value={f.beneficiario_iban} onChange={set('beneficiario_iban')} required /></label>
            <ErrorBox error={e.error} />
            <button type="submit" className="btn primary" disabled={e.busy}>{e.busy ? <Spinner /> : 'Proponer'}</button>
          </form>
        </Modal>
      )}
      {sel && (
        <Modal title={sel.concepto} onClose={() => setSel(null)}>
          <p><b>{eur(sel.importe)}</b> · {ESTADO[sel.estado]}</p>
          <p className="muted s">{sel.entidad} · {sel.unidad}{sel.beneficiario && <> · cobra <span className="mono">{sel.beneficiario}</span></>}</p>
          <ErrorBox error={e.error} />
          {puede && sel.puede_aprobar && <button type="button" className="btn primary" disabled={e.busy} onClick={() => accion('aprobar', 'Gasto aprobado')}>Aprobar</button>}
          {puede && sel.puede_pagar && <button type="button" className="btn primary" disabled={e.busy} onClick={() => accion('pagar', 'Gasto pagado')}>Pagar {eur(sel.importe)}</button>}
          {puede && sel.puede_rechazar && (
            <form onSubmit={(ev) => { ev.preventDefault(); accion('rechazar', 'Gasto rechazado') }}>
              <label>Motivo del rechazo<input value={motivo} onChange={(ev) => setMotivo(ev.target.value)} minLength={5} maxLength={200} required /></label>
              <button type="submit" className="btn" disabled={e.busy}>Rechazar</button>
            </form>
          )}
        </Modal>
      )}
    </section>
  )
}

/** Nóminas pendientes de un mes, para quien tiene permiso de retribuir. */
export function Nominas() {
  const { tick, can } = useApp()
  const [periodo, setPeriodo] = useState(mes)
  const r = useRes(/^\d{4}-\d{2}$/.test(periodo) ? `cargo/nominas?periodo=${periodo}` : null, tick)
  const [sel, setSel] = useState(null)
  const e = useEnvio(() => { setSel(null); r.reload() })
  const items = r.data?.nominas || []

  return (
    <section className="panel">
      <div className="cg-bar"><p className="muted">Nóminas pendientes de pago del mes elegido.</p>
        <input type="month" className="cg-month" aria-label="Mes" value={periodo} max={mes()} onChange={(ev) => setPeriodo(ev.target.value)} /></div>
      {r.data && !items.length && <Empty icon="users" title="Nada pendiente" text="No hay nóminas por pagar en este mes." />}
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={1} />}
      <ul className="rows">
        {items.map((n) => (
          <li key={n.entidad}>
            <button type="button" className="row" disabled={!!n.impedimento || !can('me:transfer')} onClick={() => { e.limpiar(); setSel(n) }}>
              <span className="row-m"><b>{n.nombre}</b><small>{n.impedimento || `${n.pagos} pagos pendientes · tocar para pagar`}</small></span>
              <strong className="amt">{eur(n.total)}</strong>
            </button>
          </li>
        ))}
      </ul>
      {sel && (
        <Modal title="Pagar nóminas" onClose={() => setSel(null)}>
          <p>{sel.nombre} · {sel.periodo}</p>
          <p><b>{eur(sel.total)}</b> en {sel.pagos} pagos. No se puede deshacer desde aquí.</p>
          <ErrorBox error={e.error} />
          <button type="button" className="btn primary" disabled={e.busy} onClick={() => e.enviar('cargo/nominas', { body: { entidad: sel.entidad, periodo: sel.periodo, total: sel.total } }, 'Nóminas pagadas')}>{e.busy ? <Spinner /> : 'Confirmar pago'}</button>
        </Modal>
      )}
    </section>
  )
}
