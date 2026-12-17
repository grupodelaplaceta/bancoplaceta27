'use client'
import { PLAY_URL } from '../../lib/store'
import { useMemo } from 'react'
import { useRes } from '../../lib/client'
import { list, sortTx, signed, txDate, toDate, eur, account, greeting } from '../../lib/shape'
import { kindOf, QUICK, ACTIONS, KIND_LABEL } from '../../lib/kinds'
import { useApp, AccountCard, TxRow, FlowChart, Skel, ErrorBox, Empty, Icon, CopyBtn, KV } from './ui'

export default function Overview() {
  const { name, accounts, iban, setIban, tick, go, openTransfer, openAlta, openDetail, unread, can, isApp } = useApp()
  const cur = accounts.find((a) => a.iban === iban) || accounts[0]
  const raw = cur?.raw
  const tx = useRes(iban ? `accounts/${iban}/transactions?limite=100` : null, tick)
  const det = useRes(iban ? `accounts/${iban}` : null, tick)
  const prev = useRes('previsiones', tick)
  const txs = useMemo(() => sortTx(list(tx.data, 'movimientos')), [tx.data])
  const next = useMemo(() => list(prev.data, 'previsiones').slice(0, 3), [prev.data])

  const month = useMemo(() => {
    const since = Date.now() - 30 * 864e5
    let inn = 0, out = 0
    for (const t of txs) { const d = toDate(txDate(t)); if (!d || d < since) continue; const n = signed(t, iban); if (n < 0) out += -n; else inn += n }
    return { inn, out }
  }, [txs, iban])

  const totals = useMemo(() => {
    const m = {}
    for (const a of accounts) m[a.currency] = (m[a.currency] || 0) + a.balance
    return Object.entries(m)
  }, [accounts])

  const d = det.data ? account(det.data) : null

  return (
    <div className="stack">
      <section className="hero" aria-label="Resumen">
        <div>
          <p className="hi">{greeting()}, {String(name).split(' ')[0]}</p>
          <div className="net sens">{totals.length ? totals.map(([c, v]) => eur(v, c)).join(' + ') : '—'}</div>
          <small>Saldo total en {accounts.length} {accounts.length === 1 ? 'cuenta' : 'cuentas'}</small>
          <div className="hero-a">
            {can('me:transfer') && <button className="btn" onClick={() => openTransfer()}><Icon n="send" size={18} />Transferir</button>}
            <button className="btn ghost" onClick={() => go('movements')}><Icon n="list" size={18} />Movimientos</button>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true"><i /><i /><i /></div>
      </section>

      <section className="quick" aria-label="Acciones rápidas">
        {(QUICK[kindOf(raw)] || QUICK.personal).map((id) => {
          const x = ACTIONS[id]; if ((x.needs && !can(x.needs)) || (x.view === 'nfc' && !isApp)) return null
          const run = () => (x.view ? go(x.view) : x.run === 'transfer' ? openTransfer() : x.run === 'schedule' ? openTransfer({ schedule: true }) : openAlta('producto'))
          return <button key={id} className="qa" onClick={run}><span className="ros" aria-hidden="true"><Icon n={x.icon} size={22} /></span><span className="qa-t">{x.label}</span></button>
        })}
      </section>

      {unread > 0 && (
        <button className="notice warn slim" onClick={() => go('notifications')}>
          <Icon n="bell" size={20} />
          <span><b>{unread} {unread === 1 ? 'aviso nuevo' : 'avisos nuevos'}</b></span>
          <Icon n="right" size={18} />
        </button>
      )}

      <section className="accs" aria-label="Tus cuentas">
        <div className="sec-h"><h2>Tus cuentas</h2></div>
        <div className="cards-row">
          {accounts.map((a) => <AccountCard key={a.iban} acc={a} active={a.iban === iban} onClick={() => setIban(a.iban)} />)}
          {can('me:contratar') && <button className="pcard add" onClick={() => openAlta('producto')}><Icon n="plus" size={22} /><span>Abrir cuenta nueva</span></button>}
        </div>
      </section>

      {cur && (
        <section className="panel" aria-label="Detalle de la cuenta">
          <div className="sec-h"><h2>{cur.name}</h2><span className="s muted">{KIND_LABEL[kindOf(raw)]}</span></div>
          <div className="ibanline"><b className="mono">{cur.iban}</b><CopyBtn text={cur.iban} /></div>
          <ErrorBox error={det.error} onRetry={det.reload} />
          {det.loading && !det.data ? <Skel n={2} /> : (
            <KV rows={[
              ['Saldo', <span className="sens">{eur(d?.balance ?? cur.balance, cur.currency)}</span>],
              ['Disponible', <span className="sens">{eur(d?.available ?? cur.available, cur.currency)}</span>],
              ...(d?.reserved !== undefined ? [['Reservado', <span className="sens">{eur(d.reserved, cur.currency)}</span>]] : []),
              ...(d?.dailyLimit !== undefined ? [['Límite diario', eur(d.dailyLimit, cur.currency)]] : []),
              ...(d?.overdraft !== undefined ? [['Descubierto', d.overdraft ? 'Sí' : 'No']] : []),
            ]} />
          )}
        </section>
      )}

      <div className="two">
        <section className="panel" aria-label="Actividad reciente">
          <div className="sec-h"><h2>Últimos 14 días</h2></div>
          {tx.loading && !tx.data ? <Skel n={3} /> : <FlowChart txs={txs} iban={iban} />}
          <div className="legend"><span><i className="sw in" />Entradas <b className="sens">{eur(month.inn, cur?.currency)}</b></span><span><i className="sw out" />Salidas <b className="sens">{eur(month.out, cur?.currency)}</b></span><small className="muted">últimos 30 días</small></div>
        </section>

        <section className="panel" aria-label="Últimos movimientos">
          <div className="sec-h"><h2>Últimos movimientos</h2><button className="link" onClick={() => go('movements')}>Ver todos</button></div>
          <ErrorBox error={tx.error} onRetry={tx.reload} />
          {tx.loading && !tx.data && <Skel n={4} />}
          {!tx.loading && !tx.error && !txs.length && <Empty icon="list" title="Aún no hay movimientos" text="Cuando envíes o recibas dinero aparecerá aquí." />}
          <ul className="rows">{txs.slice(0, 6).map((t, i) => <TxRow key={t.id || i} t={t} iban={iban} onClick={() => openDetail('Movimiento', t)} />)}</ul>
        </section>
      </div>

      {!!next.length && (
        <section className="panel" aria-label="Próximos movimientos">
          <div className="sec-h"><h2>Próximos movimientos</h2><button className="link" onClick={() => go('movements')}>Ver previsión</button></div>
          <ul className="rows">{next.map((t, i) => <TxRow key={t.id || i} t={t} iban={iban} onClick={() => openDetail('Previsión', t)} />)}</ul>
        </section>
      )}

      <section aria-label="Información útil">
        <div className="sec-h"><h2>Bueno saber</h2></div>
        <div className="info">
          <div className="tip"><span className="tip-i"><Icon n="shield" size={22} /></span><b>Pagos que nunca se duplican</b><p>Si se corta la conexión, vuelve a pulsar enviar: el banco reconoce la operación y no la cobra dos veces.</p></div>
          <div className="tip"><span className="tip-i"><Icon n="eye" size={22} /></span><b>Modo discreto</b><p>Pulsa el ojo de la parte superior para ocultar saldos cuando haya alguien mirando tu pantalla.</p></div>
          <div className="tip"><span className="tip-i"><Icon n="bell" size={22} /></span><b>Avisos al momento</b><p>Cada ingreso o cargo en tus cuentas aparece en Avisos, sin tener que buscarlo.</p></div>
          {!isApp && <div className="tip dark"><span className="tip-i"><Icon n="download" size={22} /></span><b>Llévala en el móvil</b><p>La app para Android ya está disponible.</p><a className="btn" href={PLAY_URL} target="_blank" rel="noopener noreferrer">Google Play</a></div>}
        </div>
      </section>
    </div>
  )
}
