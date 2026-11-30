'use client'
import { Mark } from './Brand'
import { useEffect, useRef, useState } from 'react'
import { play } from '../../lib/sound'
import { errInfo } from '../../lib/errors'

/** Pantalla de carga de marca: logo con anillo orbitando. Sirve a pantalla completa o dentro de una sección. */
export function BrandLoader({ label = 'Cargando', full = false }) {
  return (
    <div className={'bl' + (full ? ' full' : '')} role="status" aria-live="polite">
      <div className="bl-orb" aria-hidden="true">
        <span className="bl-ring" /><span className="bl-ring r2" />
        <span className="bl-logo"><Mark size={64} /></span>
        <i className="bl-dot d1" /><i className="bl-dot d2" /><i className="bl-dot d3" />
      </div>
      <p className="bl-t">{label}<span className="bl-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></p>
    </div>
  )
}

const COPY = {
  processing: { t: 'Procesando el pago', d: 'No cierres esta pantalla. Solo tarda unos segundos.' },
  ok: { t: 'Pago aceptado', d: 'El dinero ya está en camino.' },
  rejected: { t: 'Pago rechazado', d: 'No se ha realizado ningún cargo.' },
  pending: { t: 'Pago pendiente', d: 'Estamos esperando la confirmación del banco.' },
}

/** Estado de un pago con animación: procesando · aceptado · rechazado · pendiente. */
export function PayStatus({ state = 'processing', title, text, amount, detail, error, children, compact = false }) {
  const c = COPY[state] || COPY.processing
  const ei = error ? errInfo(error) : null
  useEffect(() => { if (state === 'ok' || state === 'rejected' || state === 'pending') { const t = setTimeout(() => play(state), 450); return () => clearTimeout(t) } }, [state])
  return (
    <div className={'ps ps-' + state + (compact ? ' compact' : '')} role="status" aria-live="polite">
      <div className="ps-stage" aria-hidden="true">
        {state === 'ok' && <>{Array.from({ length: 12 }, (_, i) => <i key={i} className="ps-spark" style={{ '--a': i * 30 + 'deg', '--d': (i % 3) * 60 + 'ms' }} />)}<span className="ps-wave" /></>}
        {state === 'processing' && <><span className="ps-spin" /><span className="ps-spin s2" /></>}
        {state === 'pending' && <span className="ps-pulse" />}
        <svg className="ps-ico" viewBox="0 0 80 80" width="96" height="96">
          <circle className="ps-c" cx="40" cy="40" r="34" />
          {state === 'ok' && <path className="ps-p" d="M25 41l11 11 20-23" />}
          {state === 'rejected' && <><path className="ps-p" d="M28 28l24 24" /><path className="ps-p p2" d="M52 28L28 52" /></>}
          {state === 'pending' && <><path className="ps-hand" d="M40 40V24" /><path className="ps-hand h2" d="M40 40l11 6" /></>}
        </svg>
      </div>
      {amount && <div className="ps-amt">{amount}</div>}
      <h3 className="ps-h">{title || c.t}</h3>
      <p className="ps-d">{text || c.d}</p>
      {ei && <p className="ps-code"><code>{ei.code}</code><a className="link" href="#/ayuda/codigos-de-error">¿Qué significa?</a></p>}
      {detail}
      {children}
    </div>
  )
}

/** Muestra «procesando» al menos `min` ms desde que `active` pasa a true, aunque el resultado llegue antes. Devuelve true mientras toca seguir mostrando «procesando». */
export function useMinDelay(active, min = 900) {
  const [hold, setHold] = useState(false)
  const timer = useRef(null)
  useEffect(() => {
    if (active) { setHold(true); clearTimeout(timer.current); timer.current = setTimeout(() => setHold(false), min) }
  }, [active, min])
  useEffect(() => () => clearTimeout(timer.current), [])
  return hold
}
