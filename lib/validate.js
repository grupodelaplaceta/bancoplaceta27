// Validaciones compartidas (servidor y cliente). Nada aquí toca red ni cookies.

export const normIban = (v) => String(v ?? '').trim().toUpperCase().replace(/\s+/g, '')
export const isIban = (v) => /^[A-Z0-9][A-Z0-9-]{5,39}$/.test(v)

/** Clave de idempotencia aceptada: UUID o similar (8–100 caracteres seguros). */
export const isIdemKey = (k, max = 100) => typeof k === 'string' && k.length >= 8 && k.length <= max && /^[A-Za-z0-9_-]+$/.test(k)

/** Segmento de ruta seguro para reenviar al banco. */
export const isSegment = (s) => typeof s === 'string' && /^[A-Za-z0-9_.-]{1,80}$/.test(s) && s !== '.' && s !== '..'

/** Importe válido: número finito > 0, máximo 2 decimales y tope razonable. Devuelve null si no vale. */
export const cleanAmount = (v) => {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : v
  if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0 || n > 1e9) return null
  const r = Math.round(n * 100) / 100
  return Math.abs(r - n) < 1e-9 ? r : null
}

/** Número escrito en español: «1.234,56», «1.000» (mil), «12,5», «12.5». NaN si no se entiende. Sin redondear. */
export const toNumber = (v) => {
  let t = String(v ?? '').replace(/\s/g, '')
  if (!t) return NaN
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  const n = Number(t)
  return Number.isFinite(n) ? n : NaN
}

/** Texto del usuario → número ("1.234,56", "12,5", "12.5"). NaN si no se entiende. */
export const parseAmount = (s) => {
  const n = toNumber(String(s ?? '').replace(/€|pz/gi, ''))
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN
}

/** Código de diseño (DIS-00001). */
export const isDesign = (v) => typeof v === 'string' && /^DIS-[A-Za-z0-9-]{1,40}$/.test(v)
/** Fecha/hora ISO válida → ISO normalizado, o null. */
export const cleanDate = (v) => { const d = new Date(v); return typeof v === 'string' && !isNaN(d) ? d.toISOString() : null }
export const cleanText = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** DIP: mayúsculas, sin espacios ni guiones. */
export const cleanDip = (v) => String(v ?? '').toUpperCase().replace(/[\s-]/g, '')
export const isDip = (v) => /^[A-Z0-9]{5,15}$/.test(v)
