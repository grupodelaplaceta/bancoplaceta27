'use client'
import { useState } from 'react'
import { useRes, api, newKey } from '../../lib/client'
import { list, pick, eur, fmtDate } from '../../lib/shape'
import { OpBtn } from './OpModal'
import Consent from './Consent'
import TapCards from './TapCards'
import NfcEmit from './NfcEmit'
import { CardFace, DesignMedia, uniqueDesigns, useCardDesigns } from './CardArt'
import { buildAuth } from '../../lib/contract'
import { useApp, Badge, Skel, ErrorBox, Empty, Icon, Modal, Spinner, Tabs, KV } from './ui'

const isOff = (st) => /susp|block|bloq|cancel|expir|caduc/i.test(st || '')

export default function Cards() {
  const { hint, isApp } = useApp()
  const [tab, setTab] = useState(hint?.tab || 'cards')
  return (
    <section className="stack">
      <Tabs value={tab} onChange={setTab} items={[['cards', 'Mis tarjetas'], ['shop', 'Tienda'], ['mine', 'Mis diseños'], ['tap', 'Placeta Tap']]} />
      {tab === 'cards' && isApp && <p className="nfc-note"><Icon n="nfc" size={18} /><span>Con una tarjeta activa puedes <b>pagar por NFC</b> acercándola al terminal del comercio. <a className="link" href="#/ayuda/pagar-nfc">Cómo funciona</a></span></p>}
      {tab === 'cards' && <MyCards />}
      {tab === 'shop' && <Shop />}
      {tab === 'mine' && <Owned />}
      {tab === 'tap' && <TapCards />}
    </section>
  )
}

function MyCards() {
  const { iban, tick, bump, toast, can, openAlta, isApp } = useApp()
  const r = useRes(iban ? `accounts/${iban}/cards` : null, tick)
  const cards = list(r.data, 'tarjetas')
  const owned = useRes('designs/comprados', tick)
  const { designOf, remember } = useCardDesigns(cards, list(owned.data, 'disenos'), iban)
  const [paint, setPaint] = useState(null), [busy, setBusy] = useState(''), [pay, setPay] = useState(null)
  const toggle = async (c) => {
    const ref = String(c.ref), next = isOff(c.estado) ? 'active' : 'suspended'
    setBusy(ref)
    try { await api('cards/' + encodeURIComponent(ref), { method: 'POST', body: { estado: next } }); toast(next === 'suspended' ? 'Tarjeta suspendida' : 'Tarjeta reactivada'); bump() } catch (e) { toast(e.message) } finally { setBusy('') }
  }
  return (
    <>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      <div className="actgrid">{can('me:contratar') && <button className="btn primary" onClick={() => openAlta('tarjeta')}><Icon n="plus" size={18} />Contratar una tarjeta</button>}{isApp && <OpBtn id="nfc_fijar" icon="nfc" label="Dar de alta NFC de una tarjeta" note="Vincula el identificador NFC de una tarjeta de tu entidad para poder cobrar con ella por NFC. Puedes leerlo acercando la tarjeta." onDone={bump} />}</div>
      {!r.loading && !r.error && !cards.length && <Empty icon="card" title="Sin tarjetas" text="Esta cuenta no tiene tarjetas asociadas. Puedes contratar una desde el catálogo de tu entidad." />}
      <div className="cards-grid">
        {cards.map((c, i) => {
          const off = isOff(c.estado), ref = String(c.ref ?? i)
          return (
            <div key={ref} className="stack" style={{ gap: 8 }}>
              <CardFace card={c} design={designOf(c)} off={off} />
              {isApp && !off && <button className="btn primary" onClick={() => setPay(c)}><Icon n="nfc" size={18} />Pagar con NFC</button>}
              {can('me:seguridad') && (
                <div className="sheet-f" style={{ justifyContent: 'flex-start', margin: 0 }}>
                  <button className={'chipbtn' + (off ? '' : ' danger')} disabled={busy === ref} onClick={() => toggle(c)}>{busy === ref ? <Spinner /> : <><Icon n="lock" size={14} />{off ? 'Reactivar' : 'Suspender'}</>}</button>
                  {isApp && <OpBtn id="nfc_fijar" small icon="nfc" label="NFC" prefill={{ ref }} hidden={['ref']} onDone={bump} />}
                  <button className="chipbtn" onClick={() => setPaint(c)}><Icon n="gift" size={14} />Diseño</button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {pay && <Modal title="Pagar con NFC" onClose={() => setPay(null)}><NfcEmit iban={iban} card={pay} last={pay.ultimos4 || pay.ultimos_4 || pay.last4} onClose={() => setPay(null)} /></Modal>}
      {paint && <PaintModal card={paint} current={designOf(paint)} iban={iban} onClose={() => setPaint(null)} onDone={(codigo) => { remember(String(paint.ref), codigo); setPaint(null); toast(codigo ? 'Diseño aplicado' : 'Diseño quitado'); bump() }} />}
    </>
  )
}

function PaintModal({ card, current, iban, onClose, onDone }) {
  const [pre, setPre] = useState(current)
  const { tick } = useApp()
  const r = useRes('designs/comprados', tick)
  const mine = uniqueDesigns(list(r.data, 'disenos'), iban)
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const apply = async (codigo) => { setBusy(true); setErr(null); try { await api('cards/' + encodeURIComponent(card.ref) + '/diseno', { method: 'POST', body: { codigo } }); onDone(codigo) } catch (e) { setErr(e); setBusy(false) } }
  return (
    <Modal title={'Diseño de la tarjeta •••• ' + (card.ultimos4 || '')} onClose={onClose}>
      <CardFace card={card} design={pre} />
      <ErrorBox error={r.error} />
      {r.loading && <Skel n={2} />}
      {r.data && !mine.length && <Empty icon="gift" title="No tienes diseños para esta cuenta" text="Compra uno en la tienda de diseños y vuelve aquí." />}
      <ul className="rows">
        {mine.map((d) => (
          <li key={d.codigo}><div className="row static"><button type="button" className="dmini" onClick={() => setPre(d)} aria-label={'Vista previa de ' + d.nombre}><DesignMedia design={d} /></button>
            <span className="row-m"><b>{d.nombre}</b><small>{d.codigo} · {d.rareza}</small></span>
            <button className="chipbtn" disabled={busy} onClick={() => apply(d.codigo)}>Aplicar</button></div></li>
        ))}
      </ul>
      <ErrorBox error={err} />
      <div className="sheet-f">{current && <button className="btn" disabled={busy} onClick={() => apply(null)}>Quitar diseño</button>}<button className="btn primary" onClick={onClose}>Cerrar</button></div>
    </Modal>
  )
}

const Thumb = ({ d }) => <div className="dimg" role="img" aria-label={d.nombre}><Icon n="gift" size={28} /><DesignMedia design={d} /></div>

const cap = (t) => String(t).charAt(0).toUpperCase() + String(t).slice(1)
const RARITY = { comun: 'Común', epica: 'Épica', epico: 'Épico', legendaria: 'Legendaria' }
const LEVEL = { basico: 'Básico' }
const meta = (d) => [d.nivel && (LEVEL[d.nivel] || cap(d.nivel)), d.rareza && (RARITY[d.rareza] || cap(d.rareza))].filter(Boolean).join(' · ')

function Shop() {
  const { tick } = useApp()
  const r = useRes('designs', tick)
  const items = list(r.data, 'disenos')
  const [buy, setBuy] = useState(null), [filter, setFilter] = useState('all')
  const open = (d) => !d.ya_adquirido && d.stock_disponible !== 0
  const shown = items.filter((d) => filter === 'all' || (filter === 'buy' ? open(d) : d.ya_adquirido))
  return (
    <>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={4} />}
      {r.data && !items.length && <Empty icon="gift" title="Sin diseños disponibles" text="Tu entidad no tiene diseños a la venta ahora mismo." />}
      {!!items.length && (
        <div className="shop-f" role="group" aria-label="Filtrar diseños">
          {[['all', 'Todos'], ['buy', 'Disponibles'], ['own', 'Adquiridos']].map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
        </div>
      )}
      {!!items.length && !shown.length && <p className="muted">No hay diseños en este filtro.</p>}
      <div className="dgrid shop">
        {shown.map((d) => (
          <article key={d.codigo} className="dcard">
            <Thumb d={d} />
            <div className="dbody">
              <h3>{d.nombre}</h3>
              <small className="muted">{meta(d)}</small>
              {d.descripcion && <p className="muted ddesc">{d.descripcion}</p>}
              <div className="dact">
                <b>{eur(d.precio)}</b>
                {d.ya_adquirido ? <Badge s="active">Adquirido</Badge> : d.stock_disponible === 0 ? <Badge s="expired">Agotado</Badge> : <button className="chipbtn solid" onClick={() => setBuy(d)} aria-label={'Comprar ' + d.nombre}>Comprar</button>}
              </div>
            </div>
          </article>
        ))}
      </div>
      {buy && <BuyModal design={buy} onClose={() => setBuy(null)} />}
    </>
  )
}

function BuyModal({ design: d, onClose }) {
  const { accounts, iban, bumpAll, toast, can, name, info } = useApp()
  const [terms, setTerms] = useState(false)
  const [from, setFrom] = useState(iban || accounts[0]?.iban), [busy, setBusy] = useState(false), [err, setErr] = useState(null), [key, setKey] = useState(newKey)
  const a = accounts.find((x) => x.iban === from)
  const short = a && Number(d.precio) > a.available
  const go = async (proof) => {
    setBusy(true); setErr(null)
    try { await api('designs/' + encodeURIComponent(d.codigo) + '/buy', { method: 'POST', body: { iban: from }, idem: key }); proof?.save?.(); toast('Diseño comprado'); bumpAll(); onClose() }
    catch (e) { if (e.definitive) setKey(newKey()); setErr(e); setBusy(false) }
  }
  return (
    <Modal title={'Comprar ' + d.nombre} onClose={onClose}>
      <Thumb d={d} />
      <KV rows={[['Precio', eur(d.precio)], ['Código', d.codigo], ...(d.licencia ? [['Licencia', d.licencia]] : []), ...(d.stock_disponible !== undefined ? [['Stock', d.stock_disponible]] : [])]} />
      <label>Pagar con
        <select value={from} onChange={(e) => setFrom(e.target.value)}>{accounts.map((x) => <option key={x.iban} value={x.iban}>{x.name} · {x.iban} · {eur(x.available, x.currency)}</option>)}</select>
      </label>
      {short && <p className="hint">Saldo insuficiente en esa cuenta.</p>}
      <ErrorBox error={terms ? null : err} />
      {!can('me:transfer') && <ErrorBox error={{ message: 'Tu sesión no tiene permiso para pagar.' }} />}
      {terms
        ? <Consent maxH="28vh" busy={busy} error={err} cta={'Aceptar y pagar ' + eur(d.precio)} onBack={() => setTerms(false)} onAccept={go}
            contract={buildAuth({ kind: 'diseno', bank: info?.banco, client: name, subject: d.nombre, rows: [['Diseño', d.nombre], ['Código', d.codigo], ['Precio', eur(d.precio)], ['Cuenta de cargo', from], ...(d.licencia ? [['Licencia', d.licencia]] : [])] })} />
        : <div className="sheet-f"><button className="btn" onClick={onClose}>Cancelar</button><button className="btn primary" onClick={() => setTerms(true)} disabled={short || !can('me:transfer')}>Ver condiciones</button></div>}
    </Modal>
  )
}

function Owned() {
  const { tick } = useApp()
  const r = useRes('designs/comprados', tick)
  const items = list(r.data, 'disenos')
  return (
    <>
      <ErrorBox error={r.error} onRetry={r.reload} />
      {r.loading && !r.data && <Skel n={3} />}
      {r.data && !items.length && <Empty icon="gift" title="Aún no has comprado diseños" text="Personaliza tus tarjetas desde la tienda." />}
      <div className="dgrid shop">
        {items.map((d) => (
          <article key={d.codigo + (d.transaccion || '')} className="dcard">
            <Thumb d={d} />
            <div className="dbody">
              <h3>{d.nombre}</h3>
              <small className="muted">{meta(d)}</small>
              <small className="muted">{d.comprado ? `Comprado ${fmtDate(d.comprado)}` : 'Diseño gratuito'} · <span className="mono">{d.cuenta_iban}</span></small>
              <small>{d.tarjetas_con_diseno ? `En ${d.tarjetas_con_diseno} ${d.tarjetas_con_diseno === 1 ? 'tarjeta' : 'tarjetas'}` : 'Sin aplicar a ninguna tarjeta'}</small>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
