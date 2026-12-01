'use client'
import { useState } from 'react'
import { api } from '../../lib/client'
import { eur } from '../../lib/shape'
import { useApp, Skel, ErrorBox, Empty, Icon, Modal, Spinner } from './ui'

const ACCIONES = ['proponer', 'aprobar', 'ejecutar', 'presupuestar', 'reasignar', 'retribuir', 'organigrama', 'cerrar']
const TIPOS = ['departamento', 'subdepartamento', 'proyecto', 'institucion', 'unidad_control', 'administracion']
const hoy = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
const IMPORTE = { k: 'importe', l: 'Importe (Pz)', req: true, num: true }
const MOTIVO = { k: 'motivo', l: 'Motivo', req: true, min: 5 }

/** Presupuestos, sueldos, organigrama y plantilla. Los botones siguen los permisos; el banco los vuelve a comprobar. */
export default function CargoGestion({ r, parte }) {
  const { can, toast, bumpAll } = useApp()
  const [id, setId] = useState(''), [form, setForm] = useState(null), [vals, setVals] = useState({})
  const [busy, setBusy] = useState(false), [error, setError] = useState(null)
  const ents = r.data?.entidades || []
  const ent = ents.find((e) => e.id === id) || ents[0]
  if (r.data && !ent) return null
  const puede = can('me:transfer')
  const unidades = ent?.unidades || []

  const abrir = (titulo, op, campos = [], fijos = {}) => {
    setError(null)
    setVals(Object.fromEntries(campos.map((c) => [c.k, c.v ?? c.opts?.[0]?.[0] ?? ''])))
    setForm({ titulo, op, campos, fijos })
  }
  const enviar = async (ev) => {
    ev.preventDefault(); setBusy(true); setError(null)
    try { await api('cargo/gestion', { method: 'POST', body: { entidad: ent.id, op: form.op, datos: { ...form.fijos, ...vals } } }); setForm(null); toast('Cambio guardado'); bumpAll(); r.reload() }
    catch (x) { setError(x) }
    finally { setBusy(false) }
  }
  const Boton = ({ children, onClick, primary }) => <button type="button" className={'chipbtn' + (primary ? ' cg-pri' : '')} onClick={onClick}>{children}</button>
  const Barra = ({ u }) => {
    if (u.presupuesto == null) return <span className="badge mut">Sin presupuesto</span>
    const pct = u.presupuesto > 0 ? Math.min(100, Math.round((u.gastado / u.presupuesto) * 100)) : 0
    return <span className="cg-bar2"><span className={'cg-fill' + (pct >= 90 ? ' bad' : pct >= 70 ? ' warn' : '')} style={{ width: pct + '%' }} /></span>
  }

  return (
    <>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {ents.length > 1 && <label className="cg-pick">Entidad<select value={ent.id} onChange={(e) => setId(e.target.value)}>{ents.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select></label>}
      {ent && parte === 'presupuesto' && (
        <>
          <section className="panel cg-top">
            <div><small className="muted">Presupuesto general {r.data.ejercicio}</small><div className="cg-big">{eur(ent.presupuesto_general || 0)}</div></div>
            {puede && ent.puede_presupuesto_general && <Boton primary onClick={() => abrir('Presupuesto general', 'presupuesto_general', [{ ...IMPORTE, v: String(ent.presupuesto_general || '') }])}>Cambiar</Boton>}
          </section>
          <div className="cg-grid">
            {unidades.map((u) => {
              const hermanas = unidades.filter((x) => x.padre === u.padre && x.id !== u.id)
              return (
                <article className="panel cg-unit" key={u.id}>
                  <h3>{u.nombre}</h3>
                  <Barra u={u} />
                  {u.presupuesto != null && <div className="cg-nums"><span><small>Asignado</small><b>{eur(u.presupuesto)}</b></span><span><small>Gastado</small><b>{eur(u.gastado)}</b></span><span><small>Disponible</small><b>{eur(u.presupuesto - u.gastado)}</b></span></div>}
                  {puede && (u.puede.presupuestar || (u.puede.reasignar && !!hermanas.length)) && <div className="chips">
                    {u.puede.presupuestar && <Boton onClick={() => abrir(`Presupuesto de ${u.nombre}`, 'presupuesto', [{ ...IMPORTE, v: String(u.presupuesto ?? '') }], { unidad: u.id })}>Fijar presupuesto</Boton>}
                    {u.puede.reasignar && !!hermanas.length && <Boton onClick={() => abrir(`Traspasar desde ${u.nombre}`, 'reasignar', [{ k: 'hasta', l: 'A la unidad', opts: hermanas.map((x) => [x.id, x.nombre]) }, IMPORTE, MOTIVO], { desde: u.id })}>Traspasar</Boton>}
                  </div>}
                </article>
              )
            })}
          </div>
        </>
      )}
      {ent && parte === 'organigrama' && (
        <div className="cg-grid">
          {unidades.filter((u) => u.puede.organigrama).map((u) => (
            <article className="panel cg-unit" key={u.id}>
              <div className="cg-uh"><h3>{u.nombre}</h3>
                {puede && <span className="chips" style={{ marginTop: 0 }}>
                  <Boton onClick={() => abrir(`Nueva unidad en ${u.nombre}`, 'unidad', [{ k: 'tipo', l: 'Tipo', opts: TIPOS.map((t) => [t, t.replace('_', ' ')]) }, { k: 'nombre', l: 'Nombre', req: true, min: 2 }], { unidad: u.id })}>+ Unidad</Boton>
                  <Boton onClick={() => abrir(`Nuevo puesto en ${u.nombre}`, 'puesto', [{ k: 'nombre', l: 'Nombre', req: true, min: 2 }, { k: 'titulares', l: 'Plazas', v: '1', num: true }], { unidad: u.id })}>+ Puesto</Boton>
                  {u.puede.cerrar && u.padre && <Boton onClick={() => abrir(`Cerrar ${u.nombre}`, 'cerrar', [MOTIVO], { unidad: u.id })}>Cerrar</Boton>}
                </span>}
              </div>
              {!u.puestos.length && <p className="muted s">Sin puestos.</p>}
              {u.puestos.map((p) => (
                <div className="cg-post" key={p.id}>
                  <b>{p.nombre}</b>
                  <div className="chips" style={{ marginTop: 6 }}>{p.permisos.length ? p.permisos.map((x) => <span key={x.accion} className="badge mut">{x.accion}{x.limite ? ` ≤ ${eur(x.limite)}` : ''}</span>) : <span className="muted s">sin permisos</span>}</div>
                  {p.personas.map((n) => <div className="cg-person" key={n.nombramiento}><span className="mono">{n.dip}</span>{puede && <button type="button" className="link s" onClick={() => abrir(`Cesar a ${n.dip}`, 'cesar', [MOTIVO], { nombramiento: n.nombramiento })}>Cesar</button>}</div>)}
                  {puede && <div className="chips">
                    <Boton onClick={() => abrir(`Nombrar: ${p.nombre}`, 'nombrar', [{ k: 'dip', l: 'DIP', req: true }, MOTIVO], { puesto: p.id })}>Nombrar</Boton>
                    <Boton onClick={() => abrir(`Permiso: ${p.nombre}`, 'permiso', [{ k: 'accion', l: 'Permiso', opts: ACCIONES.map((a) => [a, a]) }, { k: 'limite', l: 'Límite (Pz, vacío = sin límite)', num: true }], { puesto: p.id })}>Dar permiso</Boton>
                  </div>}
                </div>
              ))}
            </article>
          ))}
        </div>
      )}
      {ent && parte === 'sueldos' && (unidades.some((u) => u.puede.retribuir) || !!ent.sueldos?.length) && (
        <section className="panel">
          <div className="cg-bar"><h3 style={{ margin: 0 }}>Sueldos fijados</h3>
            {puede && <Boton primary onClick={() => abrir('Fijar sueldo', 'sueldo', [{ k: 'dip', l: 'DIP', req: true }, { ...IMPORTE, l: 'Importe mensual (Pz)' }, { k: 'concepto', l: 'Concepto', req: true, min: 3 }, { k: 'desde', l: 'Desde', type: 'date', v: hoy(), req: true }, MOTIVO])}>Fijar sueldo</Boton>}</div>
          {!ent.sueldos?.length && <Empty icon="users" title="Sin sueldos" text="Aún no hay sueldos vigentes en esta entidad." />}
          <ul className="rows">
            {(ent.sueldos || []).map((x, i) => (
              <li key={i}><div className="row static"><span className="row-m"><b className="mono">{x.dip}</b><small>{x.concepto} · desde {x.desde}{x.hasta ? ` hasta ${x.hasta}` : ''}</small></span><strong className="amt sens">{eur(x.importe)}</strong></div></li>
            ))}
          </ul>
        </section>
      )}
      {form && (
        <Modal title={form.titulo} onClose={() => setForm(null)}>
          <form onSubmit={enviar}>
            {form.campos.map((c) => (
              <label key={c.k}>{c.l}
                {c.opts
                  ? <select value={vals[c.k]} onChange={(e) => setVals({ ...vals, [c.k]: e.target.value })}>{c.opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  : <input type={c.type || 'text'} inputMode={c.num ? 'decimal' : undefined} value={vals[c.k]} required={c.req} minLength={c.min} maxLength={200} onChange={(e) => setVals({ ...vals, [c.k]: e.target.value })} />}
              </label>
            ))}
            <ErrorBox error={error} />
            <button type="submit" className="btn primary" disabled={busy}>{busy ? <Spinner /> : 'Guardar'}</button>
          </form>
        </Modal>
      )}
    </>
  )
}
