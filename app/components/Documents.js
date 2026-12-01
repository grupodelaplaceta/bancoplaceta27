'use client'
import { useEffect, useState } from 'react'
import { api, useRes } from '../../lib/client'
import { locales, sincronizar } from '../../lib/archivo'
import { list, sortTx, eur, fmtDate, toCSV, download, signed, txTitle, txDate, txRef } from '../../lib/shape'
import { DocHead, DocFoot } from './DocParts'
import { useApp, Modal, Icon, ErrorBox, Empty, Tabs, Spinner } from './ui'
import Receipts from './Receipts'
import { ContractView } from './Consent'

const pad = (n) => String(n).padStart(2, '0')
const last12 = () => Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); const y = d.getFullYear(), m = d.getMonth(); const end = new Date(y, m + 1, 0).getDate(); return { key: `${y}-${pad(m + 1)}`, label: d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }), from: `${y}-${pad(m + 1)}-01`, to: `${y}-${pad(m + 1)}-${pad(end)}` } })

export default function Documents() {
  const [tab, setTab] = useState('stmt')
  const { name } = useApp()
  const [tick, setTick] = useState(0)
  useEffect(() => { let vivo = true; sincronizar(name).then(() => vivo && setTick((x) => x + 1)); return () => { vivo = false } }, [name])
  const remoto = useRes('contracts', tick)
  const archivados = list(remoto.data, 'contratos').map((c) => ({ id: c.id, remoto: true, title: c.titulo, kind: c.tipo, hash: c.huella, at: c.firmado, client: c.firmante }))
  const ya = new Set(archivados.map((c) => c.hash + Date.parse(c.at)))
  const contracts = [...archivados, ...locales(name).filter((c) => !ya.has(c.hash + Date.parse(c.at)))].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  return (
    <section className="panel">
      <Tabs value={tab} onChange={setTab} items={[['stmt', 'Extractos'], ['rec', 'Recibos y certificados'], ['con', 'Contratos y autorizaciones', contracts.length || 0]]} />
      {tab === 'stmt' && <Statements />}
      {tab === 'rec' && <Receipts />}
      {tab === 'con' && <><ErrorBox error={remoto.error} /><Contracts items={contracts} /></>}
    </section>
  )
}

function Statements() {
  const { iban, accounts } = useApp()
  const cur = accounts.find((a) => a.iban === iban)
  const [busy, setBusy] = useState(''), [err, setErr] = useState(null), [open, setOpen] = useState(null)
  const get = async (m) => {
    setBusy(m.key); setErr(null)
    try { const d = await api(`accounts/${iban}/statement?desde=${m.from}&hasta=${m.to}`); setOpen({ m, d }) } catch (e) { setErr(e) } finally { setBusy('') }
  }
  return (
    <>
      <p className="muted">Extracto mensual de <b>{cur?.name}</b> <span className="mono">{iban}</span>. Imprímelo o guárdalo como PDF desde el diálogo de impresión, o descarga el CSV.</p>
      <ErrorBox error={err} />
      <ul className="rows">
        {last12().map((m) => (
          <li key={m.key}><button className="row" onClick={() => get(m)} disabled={!!busy}>
            <span className="dot in"><Icon n="doc" size={18} /></span>
            <span className="row-m"><b className="mes">{m.label}</b><small>{fmtDate(m.from)} – {fmtDate(m.to)}</small></span>
            {busy === m.key ? <Spinner /> : <span className="chipbtn">Abrir</span>}
          </button></li>
        ))}
      </ul>
      {open && <StatementModal {...open} iban={iban} cur={cur?.currency || 'PZ'} onClose={() => setOpen(null)} />}
    </>
  )
}

function StatementModal({ m, d, iban, cur, onClose }) {
  const rows = sortTx(list(d, 'movimientos')).reverse()
  const csv = () => download(`extracto-${iban}-${m.key}.csv`, toCSV([['Fecha', 'Concepto', 'Importe', 'Referencia'], ...rows.map((t) => [fmtDate(txDate(t)), txTitle(t), signed(t, iban).toFixed(2).replace('.', ','), txRef(t) || ''])]))
  return (
    <Modal title="Extracto" onClose={onClose} wide>
      <div className="print-area">
        <DocHead title={'Extracto ' + m.label} sub={iban} />
        <div className="stmt"><div><small>Saldo inicial</small><b>{eur(d.saldo_inicial, cur)}</b></div><div><small>Saldo final</small><b>{eur(d.saldo_final, cur)}</b></div></div>
        {!rows.length ? <Empty icon="list" title="Sin movimientos en el mes" /> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead><tr style={{ textAlign: 'left' }}><th>Fecha</th><th>Concepto</th><th style={{ textAlign: 'right' }}>Importe</th></tr></thead>
            <tbody>{rows.map((t, i) => <tr key={t.id || i} style={{ borderTop: '1px solid var(--line)' }}><td>{fmtDate(txDate(t), { day: 'numeric', month: 'short' })}</td><td>{txTitle(t)}</td><td style={{ textAlign: 'right' }}>{eur(signed(t, iban), cur)}</td></tr>)}</tbody>
          </table>
        )}
        <DocFoot />
        </div>
      <div className="sheet-f no-print"><button className="btn" onClick={csv} disabled={!rows.length}><Icon n="download" size={18} />CSV</button><button className="btn" onClick={() => window.print()}><Icon n="print" size={18} />Imprimir / PDF</button><button className="btn primary" onClick={onClose}>Cerrar</button></div>
    </Modal>
  )
}

function Contracts({ items }) {
  const [open, setOpen] = useState(null), [err, setErr] = useState(null)
  const ver = async (c) => {
    setErr(null)
    if (!c.remoto) return setOpen(c)
    try {
      const { contrato } = await api(`contracts/${c.id}`)
      setOpen({ ...c, rows: contrato.datos?.rows || [], clauses: contrato.datos?.clauses?.length ? contrato.datos.clauses : [['Texto', contrato.texto]] })
    } catch (e) { setErr(e) }
  }
  if (!items.length) return <Empty icon="doc" title="Aún no has firmado contratos" text="Cuando contrates un producto, programes un pago o autorices un alta, la copia firmada aparecerá aquí." />
  return (
    <>
      <p className="muted s">Tus contratos quedan archivados en la entidad, con su huella (SHA-256) y la fecha de aceptación. Los marcados «pendiente de archivar» solo están en este navegador.</p>
      <ErrorBox error={err} />
      <ul className="rows">
        {items.map((c) => <li key={c.id}><button className="row" onClick={() => ver(c)}><span className="dot in"><Icon n="doc" size={18} /></span><span className="row-m"><b>{c.title}</b><small>Aceptado {fmtDate(c.at)}{!c.remoto && !c.archivado ? ' · pendiente de archivar' : ''}</small></span><span className="chipbtn">Ver</span></button></li>)}
      </ul>
      {open && (
        <Modal title="Documento aceptado" onClose={() => setOpen(null)} wide>
          <ContractView c={{ ...open, at: new Date(open.at).toLocaleString('es-ES') }} />
          <div className="sheet-f no-print"><button className="btn" onClick={() => window.print()}><Icon n="print" size={18} />Imprimir / PDF</button><button className="btn primary" onClick={() => setOpen(null)}>Cerrar</button></div>
        </Modal>
      )}
    </>
  )
}
