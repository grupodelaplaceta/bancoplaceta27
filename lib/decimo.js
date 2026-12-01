// Imagen del décimo a resolución fija (1600 × 940 px). Misma función en el panel (vista previa) y en el banco (visualización y descarga):
// lo que se ve en el diseño es exactamente lo que recibe la persona. Sin dependencias.
export const DECIMO_W = 1600
export const DECIMO_H = 940
const ESTILOS = { normal: { c1: '#4B2FA6', c2: '#2E1C73', ink: '#FFFFFF' }, win: { c1: '#F2C94C', c2: '#E0B02B', ink: '#2A1E00' }, lose: { c1: '#8B93A1', c2: '#6B7280', ink: '#FFFFFF' }, refund: { c1: '#64748B', c2: '#475569', ink: '#FFFFFF' } }
const HEX = /^#[0-9a-f]{6}$/i
const okImg = (u) => typeof u === 'string' && /^(data:image\/(png|jpeg|webp);base64,|https:\/\/)/.test(u)
const cargadas = new Set()

async function fuente(family, fontUrl) {
  try {
    if (fontUrl && !cargadas.has(fontUrl)) { const f = new FontFace(family, `url(${fontUrl})`, { weight: '100 800' }); await f.load(); document.fonts.add(f); cargadas.add(fontUrl) }
    await Promise.all([document.fonts.load(`800 60px ${family}`), document.fonts.load(`600 60px ${family}`)])
  } catch { /* si no carga, se usa la tipografía del sistema */ }
}
const imagen = (src) => new Promise((ok) => {
  if (!okImg(src)) return ok(null)
  const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src
})
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.closePath() }
// Reparte el texto en líneas que caben en maxW; nunca lo corta: reduce el cuerpo (y si hace falta usa más líneas) hasta que cabe entero.
function lineas(c, texto, maxW, fuente, size, min, maxLin) {
  const palabras = String(texto || '').split(/\s+/).filter(Boolean)
  for (let z = size; z >= min; z -= 2) {
    c.font = fuente(z)
    const out = []; let cur = ''
    for (const p of palabras) { const t = cur ? cur + ' ' + p : p; if (c.measureText(t).width <= maxW || !cur) { cur = t } else { out.push(cur); cur = p } }
    if (cur) out.push(cur)
    if (out.length <= maxLin && out.every((l) => c.measureText(l).width <= maxW)) return { out, z }
  }
  // Último recurso: al cuerpo mínimo, tantas líneas como hagan falta (nunca se corta).
  c.font = fuente(min); const out = []; let cur = ''
  for (const p of palabras) { const t = cur ? cur + ' ' + p : p; if (c.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = p } }
  if (cur) out.push(cur); return { out, z: min }
}
// Dibuja el texto ajustado; la última línea queda en la línea base y, si hay más, se apilan hacia arriba.
function ajustado(c, texto, x, base, maxW, fuente, size, min, maxLin, align) {
  const { out, z } = lineas(c, texto, maxW, fuente, size, min, maxLin); const lh = Math.round(z * 1.15)
  const antes = c.textAlign; c.font = fuente(z); c.textAlign = align || 'left'
  out.forEach((l, i) => c.fillText(l, x, base - (out.length - 1 - i) * lh))
  c.textAlign = antes; return { n: out.length, z }
}
// Dibuja la imagen dentro de la caja sin deformarla
function contiene(c, im, x, y, w, h) { const k = Math.min(w / im.width, h / im.height); const iw = im.width * k, ih = im.height * k; c.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih) }
function cubre(c, im, x, y, w, h) { const k = Math.max(w / im.width, h / im.height); const iw = im.width * k, ih = im.height * k; c.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih) }
const tracking = (c, px) => { if ('letterSpacing' in c) c.letterSpacing = px + 'px' }

/** o: { numero, codigo, organiza, lema, precio, sorteo, estado, premio, revelacion, estilo, color1, color2, logo, foto, patrocinadores:[{nombre,logo}], family, fontUrl } */
export async function renderDecimo(o) {
  const family = o.family || 'Sora'
  await fuente(family, o.fontUrl)
  const st = ESTILOS[o.estilo] || ESTILOS.normal
  const c1 = o.estilo && o.estilo !== 'normal' ? st.c1 : (HEX.test(o.color1 || '') ? o.color1 : st.c1)
  const c2 = o.estilo && o.estilo !== 'normal' ? st.c2 : (HEX.test(o.color2 || '') ? o.color2 : st.c2)
  const [logo, foto, ...pats] = await Promise.all([imagen(o.logo), imagen(o.foto), ...(o.patrocinadores || []).slice(0, 6).map((p) => imagen(p.logo))])
  const cv = document.createElement('canvas'); cv.width = DECIMO_W; cv.height = DECIMO_H
  const c = cv.getContext('2d'); const F = (w, s) => `${w} ${s}px ${family}, system-ui, sans-serif`
  const SX = Math.round(DECIMO_W * 0.68), PAD = 76
  // Fondo plano y talón
  c.save(); rr(c, 0, 0, DECIMO_W, DECIMO_H, 76); c.clip()
  c.fillStyle = c1; c.fillRect(0, 0, DECIMO_W, DECIMO_H)
  c.fillStyle = c2; c.fillRect(SX, 0, DECIMO_W - SX, DECIMO_H)
  c.strokeStyle = o.estilo === 'win' ? 'rgba(42,30,0,.5)' : 'rgba(255,255,255,.7)'; c.lineWidth = 8; c.setLineDash([26, 22]); c.beginPath(); c.moveTo(SX, 0); c.lineTo(SX, DECIMO_H); c.stroke(); c.setLineDash([])
  c.restore()
  c.fillStyle = st.ink; c.textBaseline = 'alphabetic'
  // Cabecera: si hay logo, solo el logo (sin el nombre); si no, el nombre del organizador. Más el código del sorteo.
  const yTop = 80, hLogo = 130, cod = String(o.codigo || '')
  tracking(c, 6); c.font = F(700, 42); const wCod = c.measureText(cod).width
  const maxIzq = SX - PAD * 2 - wCod - 40
  if (logo) {
    const w = Math.min(maxIzq, Math.max(140, hLogo * (logo.width / logo.height) + 36)); c.fillStyle = '#fff'; rr(c, PAD, yTop, w, hLogo, 30); c.fill()
    contiene(c, logo, PAD + 18, yTop + 14, w - 36, hLogo - 28)
  } else {
    c.fillStyle = st.ink; tracking(c, 2)
    const { out, z } = lineas(c, o.organiza || '', maxIzq, (z) => F(700, z), 54, 28, 3)
    const lh = Math.round(z * 1.15), y0 = yTop + hLogo / 2 + z * 0.35 - ((out.length - 1) * lh) / 2
    c.font = F(700, z); out.forEach((l, i) => c.fillText(l, PAD, y0 + i * lh))
  }
  c.fillStyle = st.ink; c.font = F(700, 42); tracking(c, 6); c.textAlign = 'right'; c.fillText(cod, SX - PAD, yTop + hLogo / 2 + 15); c.textAlign = 'left'
  // Centro: número y foto
  tracking(c, 14); c.font = F(600, 44); c.globalAlpha = .85; c.fillText('DÉCIMO Nº', PAD, 395); c.globalAlpha = 1
  const dispo = (foto ? SX - PAD - 300 - 60 : SX - PAD) - PAD; let tam = 250
  tracking(c, 8); c.font = F(800, tam); while (tam > 90 && c.measureText(String(o.numero)).width > dispo) { tam -= 6; c.font = F(800, tam) }
  c.fillText(String(o.numero), PAD, 640)
  if (foto) { const s = 300, fx = SX - PAD - s, fy = 340; c.fillStyle = '#fff'; rr(c, fx - 10, fy - 10, s + 20, s + 20, 50); c.fill(); c.save(); rr(c, fx, fy, s, s, 42); c.clip(); cubre(c, foto, fx, fy, s, s); c.restore() }
  // Pie: lema y patrocinadores
  tracking(c, 0); c.fillStyle = st.ink; c.font = F(500, 58)
  const hayPat = (o.patrocinadores || []).some((p, i) => pats[i])
  c.fillStyle = st.ink; tracking(c, 0); ajustado(c, `${o.lema || ''}${o.precio ? ' · ' + o.precio : ''}`, PAD, hayPat ? 772 : 830, SX - PAD * 2, (z) => F(500, z), 58, 30, 2)
  const ps = (o.patrocinadores || []).map((p, i) => ({ p, im: pats[i] })).filter((a) => a.im)
  if (ps.length) {
    c.font = F(600, 38); tracking(c, 8); c.globalAlpha = .85; c.fillText('CON', PAD, 872); c.globalAlpha = 1
    let px = PAD + 130; for (const { im } of ps) { const w = Math.min(230, Math.max(110, 92 * (im.width / im.height))); if (px + w > SX - PAD) break; c.fillStyle = '#fff'; rr(c, px, 810, w, 92, 22); c.fill(); contiene(c, im, px + 14, 820, w - 28, 72); px += w + 22 }
  }
  // Talón
  c.fillStyle = st.ink; c.textAlign = 'center'; const cx = SX + (DECIMO_W - SX) / 2, cw = DECIMO_W - SX - 70
  tracking(c, 8); c.font = F(600, 40); c.globalAlpha = .9; c.fillText('SORTEO', cx, 360); c.globalAlpha = 1
  tracking(c, 0); c.font = F(800, 66); ajustado(c, o.sorteo || '', cx, 445, cw, (z) => F(800, z), 66, 24, 1, 'center')
  tracking(c, 6); c.font = F(600, 40); ajustado(c, String(o.estado || '').toUpperCase(), cx, 530, cw, (z) => F(600, z), 40, 22, 1, 'center')
  if (o.premio) { tracking(c, 0); c.font = F(800, 70); ajustado(c, o.premio, cx, 630, cw, (z) => F(800, z), 70, 24, 1, 'center') }
  else if (o.revelacion) {
    c.fillStyle = o.estilo === 'win' ? 'rgba(42,30,0,.14)' : 'rgba(255,255,255,.22)'; rr(c, cx - cw / 2, 570, cw, 150, 36); c.fill()
    c.fillStyle = st.ink; tracking(c, 0); c.font = F(700, 38); c.fillText('Premios el', cx, 630); c.font = F(800, 46); c.fillText(o.revelacion, cx, 685)
  }
  c.textAlign = 'left'; tracking(c, 0)
  return cv
}
export const decimoUrl = async (o) => (await renderDecimo(o)).toDataURL('image/png')
export async function descargarDecimo(o, nombre) {
  const cv = await renderDecimo(o)
  const b = await new Promise((r) => cv.toBlob(r, 'image/png'))
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${nombre || 'decimo'}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
