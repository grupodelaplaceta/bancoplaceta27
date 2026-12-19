'use client'
import { useEffect, useState } from 'react'
import { useRes, api, newKey } from '../../lib/client'
import { list, pick, eur, fmtDateTime, fold } from '../../lib/shape'
import { isIban, normIban } from '../../lib/validate'
import { useApp, Icon, ErrorBox, Empty, Skel, Spinner, Tabs } from './ui'
import TapCobro from './TapCobro'

export default function Transfers() {
  const [tab, setTab] = useState('send')
  const { can, openTransfer } = useApp()
  return (
    <section className="panel xfer">
      <Tabs value={tab} onChange={setTab} items={[['send', 'Enviar'], ['sched', 'Programadas'], ['benef', 'Contactos'], ['tap', 'Cobrar con Tap']]} />
      {tab === 'send' && (
        <>
          {can('me:transfer')
            ? <div className="xfer-a"><button className="btn primary" onClick={() => openTransfer()}><Icon n="send" size={18} />Nueva transferencia</button><button className="btn" onClick={() => openTransfer({ schedule: true })}><Icon n="cal" size={18} />Programar</button></div>
            : <ErrorBox error={{ message: 'Tu sesión no tiene permiso para transferir.' }} />}
          <Quick />
          <p className="muted s xfer-n">Si algo falla y reintentas, nunca se cobra dos veces.</p>
        </>
      )}
      {tab === 'sched' && <Scheduled />}
      {tab === 'benef' && <Beneficiaries />}
      {tab === 'tap' && (can('me:transfer') ? <TapCobro /> : <ErrorBox error={{ message: 'Tu sesión no tiene permiso para cobrar.' }} />)}
    </section>
  )
}

function Quick() {
  const { tick, openTransfer, can } = useApp()
  const r = useRes('beneficiaries', tick)
  const items = list(r.data, 'beneficiarios')
  if (!items.length || !can('me:transfer')) return null
  return (
    <>
      <h4 className="xfer-h">Contactos</h4>
      <ul className="rows">
        {items.slice(0, 6).map((b) => (
          <li key={b.id || b.iban}><div className="row static">
            <span className="avatar">{String(b.alias || b.iban).slice(0, 1).toUpperCase()}</span>
            <span className="row-m"><b>{b.alias || b.iban}</b><small className="mono">{b.iban}</small></span>
            <button className="chipbtn" onClick={() => openTransfer({ to: b.iban })}>Enviar</button>
          </div></li>
        ))}
      </ul>
    </>
  )
}

function Scheduled() {
  const { tick, bump, toast, openTransfer, can } = useApp()
  const r = useRes('transfers/scheduled', tick)
  const items = list(r.data, 'programadas')
  const [sure, setSure] = useState(''), [busy, setBusy] = useState('')
  const cancel = async (id) => {
    setBusy(id)
    try { await api('transfers/scheduled/' + encodeURIComponent(id), { method: 'DELETE' }); toast('Transferencia cancelada'); setSure(''); bump() } catch (e) { toast(e.message) } finally { setBusy('') }
  }
  return (
    <>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !items.length && <Empty icon="cal" title="Sin transferencias programadas" text="Programa una transferencia única o periódica (alquiler, ahorro mensual…).">{can('me:transfer') && <button className="btn primary" onClick={() => openTransfer({ schedule: true })}>Programar una</button>}</Empty>}
      <ul className="rows">
        {items.map((p, i) => {
          const id = String(p.id ?? p.ref ?? i), every = pick(p, ['periodicidad_dias', 'periodicidad'])
          return (
            <li key={id}><div className="row static">
              <span className="dot out"><Icon n="cal" size={18} /></span>
              <span className="row-m">
                <b>{eur(pick(p, ['importe', 'amount'], 0))} → <span className="mono">{pick(p, ['destino', 'hacia_iban'], '—')}</span></b>
                <small>{fmtDateTime(pick(p, ['proxima', 'fecha']))}{every ? ` · cada ${String(every).replace(/^(\d+)$/, '$1 días').replace(' days', ' días')}` : ' · una vez'}{pick(p, ['concepto']) ? ' · ' + p.concepto : ''}</small>
              </span>
              {can('me:transfer') && (sure === id
                ? <><button className="chipbtn danger" disabled={busy === id} onClick={() => cancel(id)}>{busy === id ? <Spinner /> : 'Cancelar envío'}</button><button className="chipbtn" onClick={() => setSure('')}>No</button></>
                : <button className="icon-btn" aria-label="Cancelar transferencia programada" onClick={() => setSure(id)}><Icon n="trash" size={16} /></button>)}
            </div></li>
          )
        })}
      </ul>
    </>
  )
}

function Beneficiaries() {
  const { tick, bump, toast, openTransfer, can, accounts } = useApp()
  const r = useRes('beneficiaries', tick)
  const items = list(r.data, 'beneficiarios')
  const [adding, setAdding] = useState(false), [q, setQ] = useState(''), [sure, setSure] = useState('')
  const del = async (id) => { try { await api('beneficiaries/' + encodeURIComponent(id), { method: 'DELETE' }); setSure(''); toast('Contacto borrado'); bump() } catch (e) { toast(e.message) } }
  const shown = items.filter((b) => fold(`${b.alias || ''} ${b.iban}`).includes(fold(q)))
  return (
    <div className="contacts">
      {can('me:transfer') && (adding
        ? <AddContact items={items} own={accounts} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); toast('Contacto guardado'); bump() }} />
        : <button type="button" className="cadd" onClick={() => setAdding(true)}><span aria-hidden="true"><Icon n="plus" size={18} /></span>Añadir contacto</button>)}
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !items.length && !adding && <Empty icon="users" title="Aún no tienes contactos" text="Guarda las cuentas a las que envías dinero con frecuencia." />}
      {items.length > 5 && <input type="search" className="csearch" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o IBAN" aria-label="Buscar contacto" />}
      {!!items.length && !shown.length && <p className="muted s">Ningún contacto coincide.</p>}
      <ul className="rows">
        {shown.map((b) => {
          const id = String(b.id ?? b.iban), nm = b.alias || b.iban
          return (
            <li key={id}><div className="row static">
              <span className="avatar" aria-hidden="true">{String(nm).slice(0, 1).toUpperCase()}</span>
              <span className="row-m"><b>{nm}</b><small className="mono">{b.iban}</small></span>
              {can('me:transfer') && (sure === id
                ? <><button className="chipbtn danger" onClick={() => del(id)}>Borrar</button><button className="chipbtn" onClick={() => setSure('')}>No</button></>
                : <><button className="icon-btn round csend" aria-label={'Enviar dinero a ' + nm} onClick={() => openTransfer({ to: b.iban })}><Icon n="send" size={16} /></button><button className="icon-btn" aria-label={'Borrar ' + nm} onClick={() => setSure(id)}><Icon n="trash" size={16} /></button></>)}
            </div></li>
          )
        })}
      </ul>
    </div>
  )
}

/** Alta de contacto: comprueba el IBAN con el banco mientras se escribe. */
function AddContact({ items, own, onClose, onSaved }) {
  const [alias, setAlias] = useState(''), [iban, setIban] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const [key, setKey] = useState(newKey), [look, setLook] = useState(null)
  const dest = normIban(iban)
  const saved = items.some((b) => normIban(b.iban) === dest)
  useEffect(() => {
    setLook(null)
    if (!isIban(dest)) return
    let dead = false
    const t = setTimeout(() => { api('lookup?iban=' + encodeURIComponent(dest)).then((d) => !dead && setLook(d)).catch(() => !dead && setLook({ error: true })) }, 450)
    return () => { dead = true; clearTimeout(t) }
  }, [dest])
  const missing = look && !look.error && !look.existe
  const ok = alias.trim() && isIban(dest) && !saved && !missing
  const add = async (e) => {
    e.preventDefault(); if (!ok) return; setBusy(true); setErr(null)
    try { await api('beneficiaries', { method: 'POST', body: { alias: alias.trim(), iban: dest }, idem: key }); onSaved() }
    catch (x) { if (x.definitive) setKey(newKey()); setErr(x); setBusy(false) }
  }
  return (
    <form className="cform" onSubmit={add}>
      <label>IBAN<input value={iban} onChange={(e) => setIban(e.target.value.toUpperCase())} className="mono" placeholder="PZ-0001-0009" autoComplete="off" spellCheck="false" autoFocus /></label>
      {saved && <p className="lookup no">Ya tienes guardada esta cuenta.</p>}
      {!saved && look && !look.error && <p className={'lookup ' + (look.existe ? 'ok' : 'no')}>{look.existe ? `✓ Cuenta encontrada${look.titular ? ' · titular ' + look.titular : ''}` : 'No existe ninguna cuenta con ese IBAN.'}</p>}
      {!saved && look?.error && <p className="muted s">No se ha podido comprobar el IBAN ahora.</p>}
      {own.some((a) => normIban(a.iban) === dest) && <p className="muted s">Es una de tus cuentas.</p>}
      <label>Nombre<input value={alias} onChange={(e) => setAlias(e.target.value)} maxLength={40} placeholder="Casa de mamá" /></label>
      <ErrorBox error={err} />
      <div className="cform-a"><button type="button" className="btn" onClick={onClose}>Cancelar</button><button className="btn primary" disabled={busy || !ok}>{busy ? <Spinner /> : 'Guardar'}</button></div>
    </form>
  )
}
