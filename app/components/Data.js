'use client'
import { label, fmtVal, facts } from '../../lib/shape'
import { Badge, KV } from './ui'

const isPrim = (v) => v == null || typeof v !== 'object'
const rowsOf = (d) => (Array.isArray(d) ? d : null)
const SECRET = /(clave|secret|secreto|api_?key|token|signing|firma)/i

/** Respuesta del banco en forma legible: tablas para listas, fichas para objetos. Nunca muestra JSON a pelo salvo en «Ver JSON». */
export function Data({ data, rowActions, depth = 0 }) {
  if (data == null) return null
  const rows = rowsOf(data)
  if (rows) return <Table rows={rows} rowActions={rowActions} />
  if (typeof data !== 'object') return <p>{String(data)}</p>
  const entries = Object.entries(data)
  const lists = entries.filter(([, v]) => Array.isArray(v))
  // { clave: [..] } con una sola lista → es «la lista»
  if (lists.length === 1 && entries.filter(([, v]) => isPrim(v)).length <= 2 && depth === 0) {
    const meta = facts(Object.fromEntries(entries.filter(([k]) => k !== lists[0][0])))
    return <>{meta.length > 0 && <KV rows={meta} />}<Table rows={lists[0][1]} rowActions={rowActions} /></>
  }
  const simple = facts(data)
  const nested = entries.filter(([, v]) => v && typeof v === 'object')
  return (
    <div className="stack">
      {simple.length > 0 && <KV rows={simple.map(([l, v, k]) => [l, SECRET.test(k) && String(v).length >= 12 ? <code className="mono secret">{v}</code> : v])} />}
      {nested.map(([k, v]) => (
        <section key={k}><h4 className="sub">{label(k)}</h4>{depth < 2 ? <Data data={v} depth={depth + 1} /> : <pre className="mono json">{JSON.stringify(v, null, 2)}</pre>}</section>
      ))}
    </div>
  )
}

export function Table({ rows, rowActions }) {
  if (!rows.length) return <p className="muted s">Sin resultados.</p>
  if (rows.every(isPrim)) return <ul className="plain">{rows.map((r, i) => <li key={i}>{String(r)}</li>)}</ul>
  const sample = rows.slice(0, 30).filter((r) => r && typeof r === 'object')
  const cols = [...new Set(sample.flatMap((r) => Object.keys(r).filter((k) => isPrim(r[k]) && r[k] !== '')))].slice(0, 7)
  const extra = [...new Set(sample.flatMap((r) => Object.keys(r).filter((k) => !isPrim(r[k]))))]
  return (
    <div className="tbl" role="region" tabIndex={0} aria-label="Resultados">
      <table>
        <thead><tr>{cols.map((c) => <th key={c} scope="col">{label(c)}</th>)}{extra.length > 0 && <th scope="col">Más</th>}{rowActions && <th scope="col"><span className="sr">Acciones</span></th>}</tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r?.id ?? r?.codigo ?? i}>
            {cols.map((c) => <td key={c} data-l={label(c)}>{/^(estado|status)$/.test(c) ? <Badge s={r[c]} /> : SECRET.test(c) && String(r[c] ?? '').length >= 12 ? <code className="mono secret">{String(r[c])}</code> : r[c] == null ? '' : fmtVal(c, r[c])}</td>)}
            {extra.length > 0 && <td data-l="Más"><details><summary>Ver</summary><pre className="mono json">{JSON.stringify(Object.fromEntries(extra.filter((k) => r[k] != null).map((k) => [k, r[k]])), null, 2)}</pre></details></td>}
            {rowActions && <td className="acts">{rowActions(r)}</td>}
          </tr>))}</tbody>
      </table>
    </div>
  )
}

/** ¿La respuesta trae valores secretos que el banco no vuelve a mostrar? */
export const hasSecret = (d) => /("(?:clave|secret|secreto|api_?key|token|signing[a-z_]*|firma)"\s*:\s*"[^"]{12,})/i.test(JSON.stringify(d ?? {}))
