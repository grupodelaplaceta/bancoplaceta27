'use client'
import { useEffect, useMemo, useState } from 'react'
import { runOp } from '../../lib/opsclient'
import { ROW_ACTIONS, SHORT, rowId, NFC_OPS } from '../../lib/opsui'
import { OPS_LABEL } from '../../lib/kinds'
import { useApp, Spinner, ErrorBox, Icon, Empty } from './ui'
import { Data } from './Data'
import { OpBtn } from './OpModal'

// Consola de gestión: TODAS las funciones de la cuenta activa, agrupadas. Las consultas sin datos se cargan solas
// (en tabla, con botones en cada fila) y las acciones abren su formulario.
export default function Console({ only }) {
  const { ops: allOps, iban, tick, opsKind, isApp } = useApp()
  const ops = useMemo(() => allOps.filter((o) => isApp || !NFC_OPS.includes(o.id)), [allOps, isApp])
  const groups = useMemo(() => {
    const m = {}; for (const o of ops) if (!only || only.includes(o.g)) (m[o.g] ||= []).push(o); return m
  }, [ops, only])
  const names = Object.keys(groups)
  const [g, setG] = useState(names[0] || '')
  useEffect(() => { if (!names.includes(g)) setG(names[0] || '') }, [names.join('|')]) // eslint-disable-line
  if (!names.length) return <Empty icon="lock" title="Sin funciones" text="Este tipo de cuenta no tiene funciones de gestión." />
  const list = groups[g] || []
  const reads = list.filter((o) => o.m === 'GET'), acts = list.filter((o) => o.m !== 'GET')
  return (
    <section className="panel stack">
      <div className="sec-h"><div><h2>{OPS_LABEL[opsKind] || 'Gestión'}</h2><p className="muted">Todas las funciones de esta cuenta, por áreas. Las consultas se cargan solas y cada acción abre su formulario.</p></div></div>
      <div className="chips" role="tablist" aria-label="Áreas">{names.map((n) => <button key={n} role="tab" aria-selected={n === g} className={'chipbtn' + (n === g ? ' on' : '')} onClick={() => setG(n)}>{n}<b>{groups[n].length}</b></button>)}</div>
      {acts.length > 0 && (
        <section><h3 className="sub">Acciones</h3>
          <div className="actgrid">{acts.map((o) => <OpBtn key={o.id + iban} id={o.id} small icon={o.m === 'DELETE' ? 'trash' : 'plus'} />)}</div></section>
      )}
      {reads.map((o) => <Read key={o.id + iban + tick} op={o} />)}
    </section>
  )
}

/** Una consulta: se lanza sola si no pide datos; con datos obligatorios muestra un botón. */
export function Read({ op, prefill, title }) {
  const { iban } = useApp()
  const needs = op.f.some((f) => f.req && !(prefill || {})[f.k])
  const [st, setSt] = useState({ data: null, error: null, loading: !needs }), [n, setN] = useState(0)
  useEffect(() => {
    if (needs) return
    let dead = false
    setSt((s) => ({ ...s, loading: true }))
    runOp(iban, op.id, prefill || {}).then((d) => !dead && setSt({ data: d, error: null, loading: false })).catch((e) => !dead && setSt({ data: null, error: e, loading: false }))
    return () => { dead = true }
  }, [op.id, iban, n, needs, JSON.stringify(prefill || {})]) // eslint-disable-line
  const acts = (ROW_ACTIONS[op.id] || [])
  const rowActions = acts.length ? (r) => acts.map((id) => <OpBtn key={id} id={id} small label={SHORT[id]} prefill={{ id: rowId(r) }} onDone={() => setN((x) => x + 1)} />) : undefined
  return (
    <section className="read">
      <div className="sec-h"><h3 className="sub">{title || op.l}</h3>
        {needs ? <OpBtn id={op.id} small icon="search" label="Consultar" prefill={prefill} /> : <button className="icon-btn" onClick={() => setN((x) => x + 1)} aria-label="Actualizar" title="Actualizar"><Icon n="refresh" size={16} /></button>}</div>
      {st.loading && <div className="boot sm"><Spinner /></div>}
      <ErrorBox error={st.error} onRetry={() => setN((x) => x + 1)} />
      {st.data && <Data data={st.data} rowActions={rowActions} />}
    </section>
  )
}
