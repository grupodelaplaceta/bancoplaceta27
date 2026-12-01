'use client'
import { useState } from 'react'
import { useRes, api } from '../../lib/client'
import { eur } from '../../lib/shape'
import { useApp, Skel, ErrorBox, Modal, Spinner } from './ui'
import Payroll from './Payroll'

const ACCIONES = ['proponer', 'aprobar', 'ejecutar', 'presupuestar', 'reasignar', 'retribuir', 'organigrama', 'cerrar']
const TIPOS = ['departamento', 'subdepartamento', 'proyecto', 'institucion', 'unidad_control', 'administracion']
const hoy = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
const IMPORTE = { k: 'importe', l: 'Importe (Pz)', req: true, num: true }
const MOTIVO = { k: 'motivo', l: 'Motivo', req: true, min: 5 }

/** Presupuestos, sueldos, organigrama y plantilla. Los botones siguen los permisos; el banco los vuelve a comprobar. */
export default function CargoGestion() {
  const { tick, can, toast, bumpAll } = useApp()
  const r = useRes('cargo/gestion', tick)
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
  const Boton = ({ children, onClick }) => <button type="button" className="btn" onClick={onClick}>{children}</button>

  return (
    <>
      <section className="panel">
        <h2>Gestión</h2>
        <ErrorBox error={r.error} onRetry={r.reload} />
        {r.loading && !r.data && <Skel n={3} />}
        {ents.length > 1 && <label>Entidad<select value={ent.id} onChange={(e) => setId(e.target.value)}>{ents.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select></label>}
        {ent && (
          <>
            <p><b>{ent.nombre}</b> · Presupuesto general {eur(ent.presupuesto_general || 0)} · {r.data.ejercicio}</p>
            {puede && ent.puede_presupuesto_general && <Boton onClick={() => abrir('Presupuesto general', 'presupuesto_general', [{ ...IMPORTE, v: String(ent.presupuesto_general || '') }])}>Cambiar presupuesto general</Boton>}
            {unidades.map((u) => {
              const hermanas = unidades.filter((x) => x.padre === u.padre && x.id !== u.id)
              return (
                <details key={u.id}>
                  <summary><b>{u.nombre}</b> <small className="muted">{u.presupuesto == null ? 'sin presupuesto' : `${eur(u.presupuesto)} · gastado ${eur(u.gastado)} · disponible ${eur(u.presupuesto - u.gastado)}`}</small></summary>
                  {puede && <div className="sheet-f" style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
                    {u.puede.presupuestar && <Boton onClick={() => abrir(`Presupuesto de ${u.nombre}`, 'presupuesto', [{ ...IMPORTE, v: String(u.presupuesto ?? '') }], { unidad: u.id })}>Presupuesto</Boton>}
                    {u.puede.reasignar && !!hermanas.length && <Boton onClick={() => abrir(`Traspasar desde ${u.nombre}`, 'reasignar', [{ k: 'hasta', l: 'A la unidad', opts: hermanas.map((x) => [x.id, x.nombre]) }, IMPORTE, MOTIVO], { desde: u.id })}>Traspasar</Boton>}
                    {u.puede.organigrama && <Boton onClick={() => abrir(`Nueva unidad en ${u.nombre}`, 'unidad', [{ k: 'tipo', l: 'Tipo', opts: TIPOS.map((t) => [t, t.replace('_', ' ')]) }, { k: 'nombre', l: 'Nombre', req: true, min: 2 }], { unidad: u.id })}>Nueva unidad</Boton>}
                    {u.puede.organigrama && <Boton onClick={() => abrir(`Nuevo puesto en ${u.nombre}`, 'puesto', [{ k: 'nombre', l: 'Nombre', req: true, min: 2 }, { k: 'titulares', l: 'Plazas', v: '1', num: true }], { unidad: u.id })}>Nuevo puesto</Boton>}
                    {u.puede.cerrar && u.padre && <Boton onClick={() => abrir(`Cerrar ${u.nombre}`, 'cerrar', [MOTIVO], { unidad: u.id })}>Cerrar unidad</Boton>}
                  </div>}
                  <ul className="rows">
                    {u.puestos.map((p) => (
                      <li key={p.id}>
                        <div className="row">
                          <span className="row-m"><b>{p.nombre}</b><small>{p.permisos.map((x) => x.accion + (x.limite ? ` ≤ ${eur(x.limite)}` : '')).join(', ') || 'sin permisos'}</small></span>
                        </div>
                        {p.personas.map((n) => (
                          <p key={n.nombramiento} className="s"><span className="mono">{n.dip}</span> {puede && u.puede.organigrama && <button type="button" className="link s" onClick={() => abrir(`Cesar a ${n.dip}`, 'cesar', [MOTIVO], { nombramiento: n.nombramiento })}>Cesar</button>}</p>
                        ))}
                        {puede && u.puede.organigrama && <p>
                          <button type="button" className="link s" onClick={() => abrir(`Nombrar: ${p.nombre}`, 'nombrar', [{ k: 'dip', l: 'DIP', req: true }, MOTIVO], { puesto: p.id })}>Nombrar</button>{' · '}
                          <button type="button" className="link s" onClick={() => abrir(`Permiso: ${p.nombre}`, 'permiso', [{ k: 'accion', l: 'Permiso', opts: ACCIONES.map((a) => [a, a]) }, { k: 'limite', l: 'Límite (Pz, vacío = sin límite)', num: true }], { puesto: p.id })}>Dar permiso</button>
                        </p>}
                      </li>
                    ))}
                  </ul>
                </details>
              )
            })}
            {(unidades.some((u) => u.puede.retribuir) || !!ent.sueldos?.length) && (
              <>
                <h3>Sueldos</h3>
                {puede && <Boton onClick={() => abrir('Fijar sueldo', 'sueldo', [{ k: 'dip', l: 'DIP', req: true }, { ...IMPORTE, l: 'Importe mensual (Pz)' }, { k: 'concepto', l: 'Concepto', req: true, min: 3 }, { k: 'desde', l: 'Desde', type: 'date', v: hoy(), req: true }, MOTIVO])}>Fijar sueldo</Boton>}
                <ul className="rows">
                  {(ent.sueldos || []).map((s, i) => (
                    <li key={i}><div className="row"><span className="row-m"><b className="mono">{s.dip}</b><small>{s.concepto} · desde {s.desde}{s.hasta ? ` hasta ${s.hasta}` : ''}</small></span><strong className="amt sens">{eur(s.importe)}</strong></div></li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>
      {ent?.plantilla && <Payroll key={ent.iban} cuenta={ent.iban} />}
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
