'use client'
import { useState } from 'react'
import { useRes, api } from '../../lib/client'
import { eur, fmtDate, fmtDateTime } from '../../lib/shape'
import { useApp, Skel, ErrorBox, Empty, Icon, Spinner, Modal, Badge } from './ui'

const MEMBRESIA = { active: 'Membresía al día', past_due: 'Membresía pendiente de renovar', expired: 'Membresía caducada', cancelled: 'Membresía cancelada' }
const iniciales = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()
const limite = (v) => (v == null || Number(v) === 0 ? 'Sin límite propio' : eur(v))

function bajarPdf(b64, nombre) {
  const bin = atob(b64), u = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i)
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u], { type: 'application/pdf' })); a.download = nombre; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

/** Impuestos del menor: los paga Capitalia; si alguna vez se cobran a su cuenta, aquí se ve. Justificante PDF de lo abonado en su nombre. */
function Impuestos({ m }) {
  const { tick, toast } = useApp()
  const r = useRes(`menores/${m.iban}/impuestos`, tick)
  const [bajando, setBajando] = useState(null)
  const lista = r.data?.impuestos || []
  const imp = m.impuestos || {}
  const justificante = async (x) => {
    setBajando(x.ref)
    try { const d = await api(`menores/${m.iban}/impuestos/${x.ref}/justificante`); bajarPdf(d.pdf, d.archivo || `justificante-${x.ref}.pdf`) }
    catch (e) { toast(e.message || 'No se pudo generar el justificante') } finally { setBajando(null) }
  }
  return (
    <div className="fm-sec">
      <div className="fm-h"><h4>Impuestos de {m.nombre.split(' ')[0]}</h4></div>
      <div className="fm-stats">
        <div><small>Pagados por Capitalia</small><b>{eur(imp.pagados_por_capitalia || 0)}</b></div>
        <div className={Number(imp.cobrados_al_menor) > 0 ? 'fm-warn' : ''}><small>Cobrados a su cuenta</small><b>{eur(imp.cobrados_al_menor || 0)}</b></div>
        <div><small>Pendientes</small><b>{imp.pendientes || 0}</b></div>
      </div>
      <p className="muted s">Los impuestos de un menor los paga Capitalia Bank; no se repercuten al menor ni al tutor. Si se llegara a cobrar alguno a su cuenta, aparecería marcado aquí.</p>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={2} />}
      {r.data && !lista.length && <p className="muted s">Todavía no hay impuestos a nombre de {m.nombre.split(' ')[0]}.</p>}
      {lista.map((x) => (
        <div key={x.ref} className="row static fm-imp">
          <span className="row-m"><b>{x.impuesto} · base {eur(x.base)}</b>
            <small>{x.ref} · {x.estado === 'paid' ? `pagado ${fmtDateTime(x.pagado_el)}` : x.vence ? `vence ${fmtDate(x.vence)}` : 'emitido'}</small>
            <small>{x.cobrado_al_menor ? <Badge s="bloqueada">Cobrado a la cuenta del menor</Badge> : x.estado === 'paid' ? <Badge s="ok">{x.pagador_capitalia ? 'Pagado por Capitalia' : `Pagado por ${x.pagador}`}</Badge> : <Badge s="pendiente">Pendiente</Badge>}</small></span>
          <span className="fm-r"><b>{eur(x.importe)}</b>
            {x.justificante && <button className="btn ghost sm" disabled={bajando === x.ref} onClick={() => justificante(x)}>{bajando === x.ref ? <Spinner /> : <><Icon n="doc" size={16} /> PDF</>}</button>}</span>
        </div>))}
    </div>
  )
}

function Control({ m, onClose, onSaved }) {
  const { toast } = useApp()
  const [f, setF] = useState({ op: m.limite_operacion ?? '', dia: m.limite_diario ?? '', mes: m.limite_mensual ?? '' })
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const guardar = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null)
    try {
      await api(`menores/${m.iban}/control`, { method: 'POST', body: { limite_operacion: f.op === '' ? null : f.op, limite_diario: f.dia === '' ? null : f.dia, limite_mensual: f.mes === '' ? null : f.mes } })
      toast('Límites guardados'); onSaved()
    } catch (x) { setErr(x.message || 'No se pudo guardar') } finally { setBusy(false) }
  }
  const campo = (k, t) => <label>{t}<input inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder="Sin límite propio" /></label>
  return (
    <Modal title={`Límites de ${m.nombre.split(' ')[0]}`} onClose={onClose}>
      <form className="stack" onSubmit={guardar}>
        <p className="muted s">Déjalos vacíos para no poner límite propio. Si una operación supera el límite, necesitará tu permiso.</p>
        {campo('op', 'Máximo por operación (Pz)')}{campo('dia', 'Máximo al día (Pz)')}{campo('mes', 'Máximo al mes (Pz)')}
        <ErrorBox error={err} />
        <button className="btn" disabled={busy}>{busy ? <Spinner /> : 'Guardar límites'}</button>
      </form>
    </Modal>
  )
}

function Menor({ m }) {
  const { toast, bumpAll } = useApp()
  const [busy, setBusy] = useState(false), [abre, setAbre] = useState(false), [pestana, setPestana] = useState('resumen')
  const ajustar = async (cambio, ok) => {
    setBusy(true)
    try { await api(`menores/${m.iban}/control`, { method: 'POST', body: cambio }); toast(ok); bumpAll() } catch (x) { toast(x.message || 'No se pudo cambiar') } finally { setBusy(false) }
  }
  const mem = m.membresia
  return (
    <article className="panel fm-card">
      <header className="fm-top">
        <span className="fm-av" aria-hidden="true">{iniciales(m.nombre)}</span>
        <span className="fm-id"><b>{m.nombre}</b><small>{m.iban}</small></span>
        <span className="fm-bal"><small>Saldo</small><b>{eur(m.saldo)}</b></span>
      </header>
      <div className="fm-badges">
        {m.bloqueada ? <Badge s="bloqueada">Cuenta bloqueada</Badge> : <Badge s="ok">Cuenta activa</Badge>}
        <Badge s={m.tarjeta_activa ? 'ok' : undefined}>{m.tarjeta_activa ? 'Tarjeta permitida' : 'Tarjeta desactivada'}</Badge>
        {mem && <Badge s={mem.estado === "active" ? "ok" : "caducada"}>{MEMBRESIA[mem.estado] || mem.estado}</Badge>}
      </div>
      <nav className="fm-tabs" role="tablist" aria-label={`Opciones de ${m.nombre}`}>
        {[['resumen', 'Control'], ['impuestos', 'Impuestos']].map(([k, t]) => <button key={k} role="tab" aria-selected={pestana === k} className={pestana === k ? 'on' : ''} onClick={() => setPestana(k)}>{t}</button>)}
      </nav>
      {pestana === 'resumen' ? (
        <div className="fm-sec">
          <div className="fm-actions">
            <button className="btn ghost" disabled={busy} onClick={() => ajustar({ bloqueada: !m.bloqueada }, m.bloqueada ? 'Cuenta desbloqueada' : 'Cuenta bloqueada')}>
              <Icon n="lock" size={18} /> {m.bloqueada ? 'Desbloquear cuenta' : 'Bloquear cuenta'}</button>
            <button className="btn ghost" disabled={busy} onClick={() => ajustar({ tarjeta_activa: !m.tarjeta_activa }, m.tarjeta_activa ? 'Tarjeta desactivada' : 'Tarjeta permitida')}>
              <Icon n="card" size={18} /> {m.tarjeta_activa ? 'Desactivar tarjeta' : 'Permitir tarjeta'}</button>
            <button className="btn ghost" disabled={busy} onClick={() => setAbre(true)}><Icon n="pie" size={18} /> Límites</button>
          </div>
          <div className="fm-limits">
            <div><small>Por operación</small><b>{limite(m.limite_operacion)}</b></div>
            <div><small>Al día</small><b>{limite(m.limite_diario)}</b></div>
            <div><small>Al mes</small><b>{limite(m.limite_mensual)}</b></div>
            <div><small>Disponible</small><b>{eur(m.disponible)}</b></div>
          </div>
          {mem && <p className="muted s">Membresía hasta {fmtDate(mem.vence)} · {mem.renovacion_automatica ? 'se renueva sola' : 'sin renovación automática'}. Se renueva desde la cuenta de {m.nombre.split(' ')[0]}.</p>}
          {m.bloqueada && <p className="muted s">Con la cuenta bloqueada, {m.nombre.split(' ')[0]} no puede mover dinero.</p>}
        </div>
      ) : <Impuestos m={m} />}
      {abre && <Control m={m} onClose={() => setAbre(false)} onSaved={() => { setAbre(false); bumpAll() }} />}
    </article>
  )
}

/** Vista del tutor: las cuentas Junior de sus hijos, el control parental y los impuestos que paga Capitalia. */
export default function Familia() {
  const { tick } = useApp()
  const r = useRes('menores', tick)
  const lista = r.data?.menores || []
  return (
    <section className="stack">
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={2} />}
      {r.data && !lista.length && <Empty icon="users" title="Sin cuentas de menores" text="Aquí verás las cuentas Placeta Junior de las que eres tutor o tutora." />}
      {lista.length > 0 && <p className="muted s">Eres tutor o tutora de {lista.length === 1 ? 'una cuenta Placeta Junior' : `${lista.length} cuentas Placeta Junior`}. Solo tú puedes cambiar estos ajustes.</p>}
      {lista.map((m) => <Menor key={m.iban} m={m} />)}
    </section>
  )
}
