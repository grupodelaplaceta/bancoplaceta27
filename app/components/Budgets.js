'use client'
import { useEffect, useMemo, useState } from 'react'
import { runOp } from '../../lib/opsclient'
import { normOrg, flatUnits } from '../../lib/org'
import { store } from '../../lib/client'
import { eur } from '../../lib/shape'
import { useApp, Modal, Tabs, Spinner, Skel, ErrorBox, Icon, Badge } from './ui'
import { OpBtn, ActionMenu } from './OpModal'
import { Read } from './Console'

const num = (d, keys) => { for (const k of keys) { const v = d?.[k]; if (v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v))) return Number(v) } return null }
/** Cifras del informe de una unidad (la API puede llamarlas de varias formas). */
export function figures(d) {
  const presupuesto = num(d, ['presupuesto', 'presupuestado', 'importe', 'anual', 'total'])
  const comprometido = num(d, ['comprometido', 'reservado', 'committed']) ?? 0
  const pagado = num(d, ['pagado', 'gastado', 'ejecutado', 'paid']) ?? 0
  let disponible = num(d, ['disponible', 'available'])
  if (disponible === null && presupuesto !== null) disponible = presupuesto - comprometido - pagado
  const raw = d?.meses || d?.mensual || d?.por_mes
  const meses = Array.isArray(raw) ? raw.map((m, i) => ({ mes: Number(m.mes ?? m.month ?? i + 1), presupuesto: num(m, ['presupuesto', 'importe', 'presupuestado']) ?? 0, pagado: num(m, ['pagado', 'gastado', 'ejecutado']) ?? 0 })) : []
  return { presupuesto, comprometido, pagado, disponible, meses }
}
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
// Primera acción a la vista; el resto, en el menú «Más» (menos botones, más claro)
const Bar = ({ ids, prefill, ...p }) => {
  const { ops } = useApp()
  const hay = ids.filter((id) => ops.some((o) => o.id === id))
  const [first, ...rest] = hay
  if (!first) return null
  return <div className="actgrid"><OpBtn id={first} primary={false} small icon="plus" prefill={prefill} {...p} />{rest.length > 0 && <ActionMenu text="Más" label="Más acciones" items={rest.map((id) => ({ op: id, prefill }))} />}</div>
}

export default function Budgets() {
  const { iban, tick, ops } = useApp()
  const def = (id) => ops.find((o) => o.id === id) || { id, l: id, m: 'GET', f: [] }
  const [tab, setTab] = useState('resumen'), [units, setUnits] = useState([])
  const [unit, setUnit] = useState(() => store.get('pz:unit', '')), [year, setYear] = useState(new Date().getFullYear())
  useEffect(() => { runOp(iban, 'org_ver').then((d) => setUnits(flatUnits(normOrg(d)))).catch(() => setUnits([])) }, [iban, tick])
  useEffect(() => { store.set('pz:unit', unit) }, [unit])
  const pre = useMemo(() => ({ ...(unit ? { unidad: unit } : {}), ejercicio: String(year) }), [unit, year])
  const uname = unit ? units.find((u) => u.id === unit)?.path || unit : 'General de la entidad'

  return (
    <section className="panel">
      <div className="sec-h"><div><h2>Presupuestos</h2><p className="muted">Dinero asignado, comprometido y pagado por unidad.</p></div></div>
      <div className="field-row">
        <label>Unidad<select value={unit} onChange={(e) => setUnit(e.target.value)}><option value="">General de la entidad</option>{units.map((u) => <option key={u.id} value={u.id}>{'  '.repeat(u.depth)}{u.name}</option>)}</select></label>
        <label>Ejercicio<input type="number" min="2000" max="2100" value={year} onChange={(e) => setYear(Number(e.target.value) || new Date().getFullYear())} /></label>
      </div>
      <Tabs value={tab} onChange={setTab} items={[['resumen', 'Resumen'], ['gastos', 'Gastos'], ['recurrentes', 'Recurrentes'], ['solicitudes', 'Solicitudes'], ['personal', 'Nóminas y tareas'], ['fondos', 'Fondos y planes'], ['subv', 'Subvenciones y bonos']]} />
      {tab === 'resumen' && <Summary pre={pre} uname={uname} unit={unit} year={year} />}
      {tab === 'gastos' && <Spending pre={pre} unit={unit} />}
      {tab === 'recurrentes' && (
        <div className="stack"><p className="muted">Pagos que se repiten (alquileres, suministros, cuotas). Se autorizan una vez y cada periodo se generan sus propuestas de gasto.</p>
          <Bar ids={['recurrente_auto', 'recurrente_gen']} prefill={{ ...(unit ? { unidad: unit } : {}) }} /></div>
      )}
      {tab === 'solicitudes' && (
        <div className="stack"><p className="muted">Las unidades piden prórrogas, ampliaciones, reservas extra o financiación; la entidad las concede o las deniega, o abre una convocatoria interna.</p>
          <Bar ids={['solicitud_crear', 'solicitud_resolver', 'convocatoria_abrir', 'entidad_config']} prefill={{ ...(unit ? { unidad: unit } : {}) }} /></div>
      )}
      {tab === 'personal' && (
        <div className="stack">
          <Bar ids={['nomina_pagar', 'retrib_fijar', 'tarea_registrar', 'tarea_accion', 'expediente']} prefill={{ ...(unit ? { unidad: unit } : {}) }} />
          <Read op={def('nominas_ver')} /><Read op={def('planes_ver')} />
        </div>
      )}
      {tab === 'fondos' && (
        <div className="stack"><p className="muted">Un <b>fondo</b> reserva dinero para una finalidad concreta; un <b>plan plurianual</b> fija un sobre para varios ejercicios.</p>
          <Bar ids={['fondo_crear', 'presup_plan']} prefill={{ ...(unit ? { unidad: unit } : {}) }} /></div>
      )}
      {tab === 'subv' && <Grants def={def} />}
    </section>
  )
}
function Summary({ pre, uname, unit, year }) {
  const { iban, tick } = useApp()
  const [st, setSt] = useState({ data: null, error: null, loading: true }), [n, setN] = useState(0), [split, setSplit] = useState(false)
  useEffect(() => {
    let dead = false
    setSt((s) => ({ ...s, loading: true }))
    runOp(iban, 'pres_ver', pre).then((d) => !dead && setSt({ data: d, error: null, loading: false })).catch((e) => !dead && setSt({ data: null, error: e, loading: false }))
    return () => { dead = true }
  }, [iban, n, tick, pre.unidad, pre.ejercicio]) // eslint-disable-line
  const f = useMemo(() => figures(st.data), [st.data])
  const used = f.presupuesto ? Math.min(100, ((f.pagado + f.comprometido) / f.presupuesto) * 100) : 0
  const paid = f.presupuesto ? Math.min(100, (f.pagado / f.presupuesto) * 100) : 0
  const reload = () => setN((x) => x + 1)
  const maxM = Math.max(1, ...f.meses.map((m) => Math.max(m.presupuesto, m.pagado)))
  return (
    <div className="stack">
      <ErrorBox error={st.error} onRetry={reload} />
      {st.loading && !st.data && <Skel n={3} />}
      {st.data && (
        <>
          <h3 className="sub">{uname} · {year}</h3>
          <div className="stats">
            <div className="stat"><small>Presupuesto</small><b>{f.presupuesto === null ? '—' : eur(f.presupuesto)}</b></div>
            <div className="stat"><small>Comprometido</small><b>{eur(f.comprometido)}</b></div>
            <div className="stat"><small>Pagado</small><b>{eur(f.pagado)}</b></div>
            <div className={'stat' + (f.disponible !== null && f.disponible < 0 ? ' bad' : ' good')}><small>Disponible</small><b>{f.disponible === null ? '—' : eur(f.disponible)}</b></div>
          </div>
          {f.presupuesto > 0 && <div className="pbar" role="img" aria-label={`Pagado ${paid.toFixed(0)}% y comprometido hasta ${used.toFixed(0)}% del presupuesto`}><i className="p1" style={{ width: paid + '%' }} /><i className="p2" style={{ width: Math.max(0, used - paid) + '%' }} /></div>}
          {f.meses.length > 0 && (
            <div className="mbars" role="img" aria-label="Presupuesto y gasto por mes">{f.meses.map((m) => (
              <div key={m.mes}><span className="mb"><i className="b1" style={{ height: (m.presupuesto / maxM) * 100 + '%' }} /><i className="b2" style={{ height: (m.pagado / maxM) * 100 + '%' }} /></span><small>{MES[(m.mes - 1) % 12]}</small></div>))}</div>
          )}
        </>
      )}
      <div className="actgrid">
        <OpBtn id="pres_fijar" primary icon="plus" label="Fijar presupuesto" prefill={pre} onDone={reload} />
        <button className="btn" onClick={() => setSplit(true)}><Icon n="cal" size={18} />Repartir en 12 meses</button>
        <ActionMenu text="Más" label="Más acciones de presupuesto" items={[
          { op: 'presup_mensual', label: 'Fijar un mes concreto', icon: 'cal', prefill: pre, onDone: reload },
          { op: 'pres_reasignar', label: 'Mover presupuesto a otra unidad', icon: 'swap', prefill: { ...(unit ? { desde: unit } : {}), ejercicio: pre.ejercicio }, onDone: reload },
        ]} />
      </div>
      {split && <Split12 unit={unit} year={year} base={f.presupuesto} onClose={() => setSplit(false)} onDone={reload} />}
    </div>
  )
}

/** Reparte el presupuesto anual en 12 meses iguales (la última cuota absorbe el redondeo). */
function Split12({ unit, year, base, onClose, onDone }) {
  const { iban, toast } = useApp()
  const [total, setTotal] = useState(base ? String(base) : ''), [busy, setBusy] = useState(false), [done, setDone] = useState(0), [err, setErr] = useState(null)
  const amount = Number(String(total).replace(',', '.'))
  const go = async () => {
    setBusy(true); setErr(null)
    const cents = Math.round(amount * 100), each = Math.floor(cents / 12)
    try {
      for (let m = 1; m <= 12; m++) { await runOp(iban, 'presup_mensual', { ...(unit ? { unidad: unit } : {}), ejercicio: String(year), mes: String(m), importe: ((m === 12 ? cents - each * 11 : each) / 100).toFixed(2) }); setDone(m) }
      toast('Presupuesto repartido en 12 meses'); onDone(); onClose()
    } catch (e) { setErr(e) } finally { setBusy(false) }
  }
  return (
    <Modal title="Repartir en 12 meses" onClose={onClose}>
      <div className="stack">
        <p className="muted">Se fijará el presupuesto de cada mes de {year} con la misma cantidad.</p>
        <label className="field-row"><span>Total anual (Pz)</span><input inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} /></label>
        {amount > 0 && <p className="s">12 meses de <b>{eur(Math.floor((amount * 100) / 12) / 100)}</b></p>}
        <ErrorBox error={err} />
        <div className="sheet-f"><button className="btn" onClick={onClose}>Cancelar</button><button className="btn primary" disabled={busy || !(amount > 0)} onClick={go}>{busy ? <><Spinner /> {done}/12</> : 'Repartir'}</button></div>
      </div>
    </Modal>
  )
}

/** Gastos: la API permite proponer y resolver, pero no listar; guardamos aquí los de esta sesión para poder aprobarlos y pagarlos. */
function Spending({ pre, unit }) {
  const { iban } = useApp()
  const key = 'pz:gastos:' + iban
  const [items, setItems] = useState(() => store.get(key, []))
  useEffect(() => { setItems(store.get(key, [])) }, [key])
  const add = (d, v) => {
    const id = d?.id ?? d?.gasto?.id ?? d?.gasto_id
    const it = { id: id != null ? String(id) : '', concepto: v.concepto, importe: v.importe, unidad: v.unidad || unit, estado: d?.estado || d?.status || 'propuesto', creado: new Date().toISOString() }
    const next = [it, ...items].slice(0, 30); setItems(next); store.set(key, next)
  }
  const drop = (i) => { const next = items.filter((_, j) => j !== i); setItems(next); store.set(key, next) }
  return (
    <div className="stack">
      <p className="muted">Propón un gasto a cargo de una unidad; después se aprueba (o se rechaza) y se paga. El banco comprueba presupuesto, permisos y doble firma.</p>
      <div className="actgrid"><OpBtn id="gasto_proponer" primary icon="plus" prefill={pre} onDone={add} /><OpBtn id="gasto_accion" small icon="check" label="Resolver por id…" /></div>
      {items.length > 0 && (
        <ul className="rows">{items.map((g, i) => (
          <li key={g.creado + i}><div className="row static" style={{ flexWrap: 'wrap' }}>
            <span className="dot in"><Icon n="receipt" size={18} /></span>
            <span className="row-m"><b>{g.concepto}</b><small>{g.unidad ? 'Unidad ' + g.unidad + ' · ' : ''}{g.id ? 'Gasto ' + g.id : 'sin id'}</small></span>
            <strong className="amt">{eur(Number(String(g.importe).replace(',', '.')))}</strong><Badge s={g.estado} />
            {g.id && <span className="actgrid"><OpBtn id="gasto_accion" small label="Aprobar" prefill={{ id: g.id, accion: 'aprobar' }} /><OpBtn id="gasto_accion" small label="Rechazar" prefill={{ id: g.id, accion: 'rechazar' }} /><OpBtn id="gasto_accion" small label="Pagar" prefill={{ id: g.id, accion: 'pagar' }} /></span>}
            <button className="icon-btn" onClick={() => drop(i)} aria-label="Quitar de la lista"><Icon n="x" size={16} /></button>
          </div></li>))}</ul>
      )}
      <p className="muted s"><Icon n="info" size={14} /> La lista guarda en este navegador los gastos que propones aquí; la API no tiene un listado de gastos.</p>
    </div>
  )
}

/** Subvenciones y bonos: programas, concesiones, justificaciones y reglas de uso. */
function Grants({ def: get }) {
  return (
    <div className="stack">
      <p className="muted">Un <b>programa</b> reparte dinero (subvención o bono); a cada beneficiario se le <b>concede</b> un máximo, y lo que gasta se <b>justifica</b>. Las <b>reglas de uso</b> dicen dónde se puede gastar.</p>
      <Bar ids={['prog_crear', 'just_crear', 'pol_crear']} />
      <Read op={get('prog_ver')} /><Read op={get('just_ver')} /><Read op={get('pol_ver')} />
      <div className="actgrid"><OpBtn id="categorias_ver" small icon="search" /><OpBtn id="comercios_ver" small icon="search" /><OpBtn id="destinos_ver" small icon="search" /></div>
    </div>
  )
}
