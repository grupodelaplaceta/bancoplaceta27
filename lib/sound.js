// Sonidos sintetizados con WebAudio (sin archivos). Suenan solo tras un gesto del usuario y se pueden silenciar.
const KEY = 'pz:sound'
let ctx = null
let on = true
try { const v = localStorage.getItem(KEY); if (v !== null) on = JSON.parse(v) !== false } catch {}

export const soundEnabled = () => on
export function setSound(v) {
  on = !!v
  try { localStorage.setItem(KEY, JSON.stringify(on)) } catch {}
  if (on) play('tap')
}

function tone(c, t, f, d, { type = 'sine', gain = 0.12, to } = {}) {
  const o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02)
}

const SOUNDS = {
  tap: (c, t) => tone(c, t, 760, 0.07, { gain: 0.07 }),
  sign: (c, t) => { [523.25, 659.25, 783.99].forEach((f, i) => tone(c, t + i * 0.09, f, 0.22, { type: 'triangle', gain: 0.11 })) },
  ok: (c, t) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, t + i * 0.1, f, 0.32, { type: 'sine', gain: 0.13 })) },
  rejected: (c, t) => { tone(c, t, 220, 0.22, { type: 'sawtooth', gain: 0.07, to: 150 }); tone(c, t + 0.2, 165, 0.3, { type: 'sawtooth', gain: 0.07, to: 110 }) },
  pending: (c, t) => { tone(c, t, 440, 0.16, { gain: 0.08 }); tone(c, t + 0.22, 440, 0.16, { gain: 0.08 }) },
  notify: (c, t) => { tone(c, t, 988, 0.12, { gain: 0.08 }); tone(c, t + 0.12, 1318, 0.2, { gain: 0.08 }) },
}

export function play(name) {
  if (!on || typeof window === 'undefined') return
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return
    ctx = ctx || new AC()
    if (ctx.state === 'suspended') ctx.resume()
    SOUNDS[name]?.(ctx, ctx.currentTime + 0.01)
  } catch {}
}
export const vibrate = (ms = 25) => { try { navigator.vibrate?.(ms) } catch {} }
