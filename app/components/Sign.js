'use client'
import { useEffect, useRef, useState } from 'react'
import { play, vibrate } from '../../lib/sound'
import { Icon } from './ui'

/**
 * Firma de una operación con un toque en un círculo animado.
 * Un toque inicia la firma (el aro se llena en ~1 s); otro toque mientras tanto la cancela.
 * Al completarse suena, vibra y llama a onSigned(). Funciona con ratón, táctil y teclado (Enter/Espacio).
 */
export function SignCircle({ onSigned, disabled = false, busy = false, label = 'Toca el círculo para firmar', ms = 1000 }) {
  const [st, setSt] = useState('idle') // idle | signing | signed
  const t1 = useRef(null), t2 = useRef(null)
  useEffect(() => () => { clearTimeout(t1.current); clearTimeout(t2.current) }, [])
  useEffect(() => { if (disabled && st === 'signing') cancel() }, [disabled]) // eslint-disable-line

  const cancel = () => { clearTimeout(t1.current); setSt('idle') }
  const press = () => {
    if (disabled || busy || st === 'signed') return
    if (st === 'signing') return cancel()
    setSt('signing'); play('tap'); vibrate(12)
    t1.current = setTimeout(() => {
      setSt('signed'); play('sign'); vibrate([20, 40, 30])
      t2.current = setTimeout(() => onSigned?.(), 650)
    }, ms)
  }
  const text = st === 'signing' ? 'Firmando… toca para cancelar' : st === 'signed' ? 'Firmado' : label
  return (
    <div className={'sign sign-' + st + (disabled ? ' off' : '')}>
      <button type="button" className="sign-btn" onClick={press} disabled={disabled || busy} aria-label={text} aria-pressed={st !== 'idle'} style={{ '--ms': ms + 'ms' }}>
        <span className="sign-r r1" /><span className="sign-r r2" /><span className="sign-r r3" />
        <svg className="sign-svg" viewBox="0 0 120 120" aria-hidden="true">
          <circle className="sign-track" cx="60" cy="60" r="52" />
          <circle className="sign-prog" cx="60" cy="60" r="52" />
        </svg>
        <span className="sign-i"><Icon n={st === 'signed' ? 'check' : 'fingerprint'} size={st === 'signed' ? 40 : 46} /></span>
      </button>
      <p className="sign-t" aria-live="polite">{text}</p>
    </div>
  )
}
