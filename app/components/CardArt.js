'use client'
// La tarjeta física/digital con su diseño. La API no dice qué diseño lleva cada tarjeta (GET …/cards no lo trae):
// se resuelve con lo que devuelva el banco si algún día lo incluye, con lo aplicado desde este dispositivo y, si no hay duda,
// con el contador `tarjetas_con_diseno` de GET /me/designs/comprados.
import { useCallback, useState, useEffect } from 'react'
import { store } from '../../lib/client'
import { pick, fmtDate, statusText } from '../../lib/shape'
import { Mark } from './Brand'

const KEY = 'pz:card-design'
const https = (u) => (typeof u === 'string' && /^https:\/\//i.test(u) ? u : '')

// Un mismo diseño puede aparecer en varias compras: una sola entrada por código.
export const uniqueDesigns = (designs, iban) => [...new Map(designs.filter((d) => !d.cuenta_iban || d.cuenta_iban === iban).map((d) => [d.codigo, d])).values()]

export function useCardDesigns(cards, designs, iban) {
  const [saved, setSaved] = useState({})
  useEffect(() => setSaved(store.get(KEY, {})), [])
  const remember = useCallback((ref, codigo) => setSaved(() => { const next = { ...store.get(KEY, {}), [ref]: codigo || '' }; store.set(KEY, next); return next }), [])
  const mine = uniqueDesigns(designs, iban)
  const designOf = (c) => {
    const direct = c.diseno
    if (direct) return typeof direct === 'object' ? direct : mine.find((d) => d.codigo === direct) || null
    const ref = String(c.ref)
    if (ref in saved) {
      const d = mine.find((x) => x.codigo === saved[ref])
      if (!saved[ref]) return null
      if (d && d.tarjetas_con_diseno !== 0) return d
    }
    return mine.find((d) => cards.length > 0 && Number(d.tarjetas_con_diseno) === cards.length) || null
  }
  return { designOf, remember }
}

export function DesignMedia({ design }) {
  const img = https(design?.imagen_url), anim = https(design?.animacion_url)
  const [still, setStill] = useState(true), [broken, setBroken] = useState('')
  useEffect(() => setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches), [])
  const video = /\.(mp4|webm)(\?|#|$)/i.test(anim)
  if (anim && video && !still && broken !== anim) return <video className="art" src={anim} poster={img || undefined} autoPlay muted loop playsInline onError={() => setBroken(anim)} />
  const src = anim && !video && !still && broken !== anim ? anim : img
  return src && broken !== src ? <img className="art" src={src} alt="" referrerPolicy="no-referrer" onError={() => setBroken(src)} /> : null
}

export function CardFace({ card, design, off }) {
  return (
    <div className={'plastic' + (off ? ' off' : '') + (design ? ' designed' : '')}>
      {design && <DesignMedia design={design} />}
      <span className="plastic-top"><span className="plastic-brand"><Mark size={30} /><b>La Placeta</b></span><span className="plastic-st">{card.estadoTexto || statusText(card.estado)}</span></span>
      <span className="plastic-pz" aria-hidden="true">PZ</span>
      <span className="plastic-chip" aria-hidden="true" />
      <span className="plastic-num mono">••••&nbsp;••••&nbsp;••••&nbsp;{card.ultimos4 || '••••'}</span>
      <span className="plastic-bot">
        <span><small>Tipo</small><b>{pick(card, ['tipo'], 'Tarjeta')}</b></span>
        {card.caduca && <span><small>Caduca</small><b>{fmtDate(card.caduca, { month: '2-digit', year: '2-digit' })}</b></span>}
        {design && <span><small>Diseño</small><b>{design.nombre || design.codigo}</b></span>}
      </span>
    </div>
  )
}
