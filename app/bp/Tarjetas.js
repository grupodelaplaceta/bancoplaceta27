'use client'
import { useState } from 'react'
import { api, useRes } from '../../lib/client'
import { list, pick } from '../../lib/shape'
import { CardFace } from '../components/CardArt'
import NfcEmit from '../components/NfcEmit'
import { useApp, Icon, Sheet, Skeleton, ErrBox, Empty, Spin } from './kit'

const isOff = (st) => /susp|block|bloq|cancel|expir|caduc/i.test(String(st || ''))

export default function Tarjetas() {
  const { iban, tick, bump, toast, can } = useApp()
  const r = useRes(iban ? `accounts/${iban}/cards` : null, tick)
  const cards = list(r.data, 'tarjetas')
  const [sel, setSel] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const [nfc, setNfc] = useState(null)

  const cambiar = async () => {
    const ref = String(sel.ref), next = isOff(sel.estado) ? 'active' : 'suspended'
    setBusy(true); setErr(null)
    try {
      await api('cards/' + encodeURIComponent(ref), { method: 'POST', body: { estado: next } })
      toast(next === 'suspended' ? 'Tarjeta suspendida' : 'Tarjeta reactivada')
      setSel(null); bump()
    } catch (e) { setErr(e) } finally { setBusy(false) }
  }

  return (
    <>
      <div className="page-head"><h1>Tarjetas</h1></div>
      <ErrBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skeleton n={2} />}
      {r.data && !cards.length && !r.error && (
        <Empty icon="card" title="Sin tarjetas" text="Esta cuenta todavía no tiene tarjetas asociadas." />
      )}

      {cards.map((c, i) => {
        const off = isOff(c.estado)
        const name = pick(c, ['nombre', 'tipo', 'alias', 'titular'], 'Tarjeta')
        const last = pick(c, ['ultimos4', 'ultimos_4', 'last4'], '')
        return (
          <article key={String(c.ref ?? i)} className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 14 }}>
            <div style={{ padding: 14 }}>
              <CardFace card={{ estado: c.estado, ultimos4: last, tipo: name }} off={off} />
              {c.caduca && <p className="tiny muted" style={{ margin: '8px 2px 0' }}>Caduca {String(c.caduca)}</p>}
            </div>
            {!off && (
              <div style={{ padding: '14px 16px 0' }}>
                <button className="btn primary" onClick={() => setNfc({ card: c, name, last })}><Icon n="nfc" size={20} />Pagar con NFC</button>
              </div>
            )}
            <div style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <span className="small muted">{off ? 'Reactívala cuando quieras para volver a usarla.' : 'Suspéndela si la pierdes o no la necesitas.'}</span>
              <button className={'btn sm ' + (off ? 'primary' : 'danger')} disabled={!can('me:seguridad')} onClick={() => { setErr(null); setSel(c) }}>
                {off ? 'Reactivar' : 'Suspender'}
              </button>
            </div>
          </article>
        )
      })}

      {nfc && <NfcSheet iban={iban} info={nfc} onClose={() => setNfc(null)} />}

      {sel && (
        <Sheet title={isOff(sel.estado) ? '¿Reactivar tarjeta?' : '¿Suspender tarjeta?'} onClose={() => setSel(null)}>
          <p className="muted" style={{ marginTop: 4 }}>
            {isOff(sel.estado)
              ? 'La tarjeta volverá a poder usarse en cuanto la reactives.'
              : 'Mientras esté suspendida no se podrá usar para pagar. Puedes reactivarla cuando quieras.'}
          </p>
          {err && <div className="banner bad" role="alert" style={{ marginTop: 14 }}>{err.message}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 20 }}>
            <button className="btn" onClick={() => setSel(null)}>Cancelar</button>
            <button className={'btn ' + (isOff(sel.estado) ? 'primary' : 'danger')} disabled={busy} onClick={cambiar}>
              {busy ? <Spin /> : isOff(sel.estado) ? 'Reactivar' : 'Suspender'}
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}

/** Pago por NFC con la tarjeta virtual (comparte lógica con la versión web). */
function NfcSheet({ iban, info, onClose }) {
  return <Sheet title="Pagar con NFC" onClose={onClose}><NfcEmit iban={iban} card={info.card} last={info.last} onClose={onClose} /></Sheet>
}
