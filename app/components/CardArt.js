'use client'
// La tarjeta física/digital con su diseño. La API no dice qué diseño lleva cada tarjeta (GET …/cards no lo trae):
// se resuelve con lo que devuelva el banco si algún día lo incluye, con lo aplicado desde este dispositivo y, si no hay duda,
// con el contador `tarjetas_con_diseno` de GET /me/designs/comprados.
import { useCallback, useState, useEffect } from 'react'
import { store } from '../../lib/client'
import { pick, statusText } from '../../lib/shape'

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

/** Tarjeta virtual / Placeta Tap: la maqueta «Frente · oscura» (856×540). El fondo es el diseño que lleva la tarjeta; sin diseño, el patrón de rosetas.
 *  Todo va en cqw (relativo al ancho de la tarjeta) para que se vea igual en cualquier tamaño. */
export function CardFace({ card, design, off }) {
  const st = card.estadoTexto || statusText(card.estado)
  const hasArt = !!(https(design?.imagen_url) || https(design?.animacion_url))
  const warn = off || !/activ|vincul/i.test(st)
  return (
    <div className={'vcard' + (off ? ' off' : '') + (hasArt ? ' designed' : '')} role="img" aria-label={`Tarjeta ${pick(card, ['tipo'], 'La Placeta')}, terminada en ${card.ultimos4 || '····'}. ${st}.`}>
      {hasArt ? <DesignMedia design={design} /> : <img className="art vc-pat" src="/tarjeta/patron.png" alt="" />}
      <img className="vc-logo" src="/tarjeta/logo-banco.png" alt="" draggable="false" />
      {warn && <span className="vc-st">{st}</span>}
      <img className="vc-pz" src="/tarjeta/pz-nfc.png" alt="" draggable="false" />
      <span className="vc-num mono">••••&nbsp;{card.ultimos4 || '••••'}</span>
      <img className="vc-plan" src="/tarjeta/plan27.png" alt="" draggable="false" />
      <img className="vc-group" src="/tarjeta/grupo-plan2027.png" alt="" draggable="false" />
    </div>
  )
}
