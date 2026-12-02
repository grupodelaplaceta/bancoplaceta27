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
// Tiñe un logo de un solo color sin perder el detalle: la luminosidad de cada punto decide cuánta tinta lleva (lo más oscuro, tinta plena; el fondo claro, transparente).
function tenir(im, color) {
  const k = Math.min(1, 700 / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k))
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h)
  const d = g.getImageData(0, 0, w, h), px = d.data
  let lo = 1, hi = 0
  for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 24) continue; const L = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255; if (L < lo) lo = L; if (L > hi) hi = L }
  const rango = hi - lo, r = parseInt(color.slice(1, 3), 16), gg = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16)
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3] / 255; const L = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255
    const tinta = rango < 0.08 ? 1 : Math.pow(1 - (L - lo) / rango, 0.75) // un solo tono: se conserva la silueta; varios tonos: se conserva el relieve
    px[i] = r; px[i + 1] = gg; px[i + 2] = b; px[i + 3] = Math.round(255 * a * tinta)
  }
  g.putImageData(d, 0, 0); return cv
}
// Código de barras Code 128 (juego B). Anchos de 6 barras/espacios por símbolo; la parada lleva una barra final de 2.
const C128 = ["212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213", "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132", "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211", "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313", "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331", "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111", "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214", "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111", "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141", "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141", "114131", "311141", "411131", "211412", "211214", "211232", "233111"]
function code128(texto) {
  const t = String(texto || '').replace(/[^\x20-\x7e]/g, '?'); const v = [104]
  for (let i = 0; i < t.length; i++) v.push(t.charCodeAt(i) - 32)
  let suma = 104; for (let i = 1; i < v.length; i++) suma += v[i] * i
  v.push(suma % 103)
  return (v.map((x) => C128[x]).join('') + C128[106] + '2').split('').map(Number) // anchos alternos: barra, espacio, barra…
}
function barras(c, texto, x, y, w, h, tinta) {
  const a = code128(texto), total = a.reduce((p, q) => p + q, 0), m = w / (total + 20) // 10 módulos de silencio a cada lado
  let px = x + 10 * m, barra = true; c.fillStyle = tinta
  for (const n of a) { if (barra) c.fillRect(px, y, n * m, h); px += n * m; barra = !barra }
}
const tracking = (c, px) => { if ('letterSpacing' in c) c.letterSpacing = px + 'px' }

/** o: { numero, codigo, organiza, lema, precio, sorteo, estado, premio, revelacion, estilo, color1, color2, logo, foto, patrocinadores:[{nombre,logo}], family, fontUrl } */
export async function renderDecimo(o) {
  const family = o.family || 'Sora'
  await fuente(family, o.fontUrl)
  const st = ESTILOS[o.estilo] || ESTILOS.normal
  const c1 = o.estilo && o.estilo !== 'normal' ? st.c1 : (HEX.test(o.color1 || '') ? o.color1 : st.c1)
  const c2 = o.estilo && o.estilo !== 'normal' ? st.c2 : (HEX.test(o.color2 || '') ? o.color2 : st.c2)
  let [logo, foto, ...pats] = await Promise.all([imagen(o.logo), imagen(o.foto), ...(o.patrocinadores || []).slice(0, 6).map((p) => imagen(p.logo))])
  const tinte = HEX.test(o.tinte || '') ? o.tinte : null
  if (tinte) { if (logo) logo = tenir(logo, tinte); pats = pats.map((p) => (p ? tenir(p, tinte) : p)) }
  const k = Math.min(1, Math.max(0.1, Number(o.escala) || 1)) // miniaturas: se dibuja más pequeño (menos memoria y CPU)
  const cv = document.createElement('canvas'); cv.width = Math.round(DECIMO_W * k); cv.height = Math.round(DECIMO_H * k)
  const c = cv.getContext('2d'); c.scale(k, k); const F = (w, s) => `${w} ${s}px ${family}, system-ui, sans-serif`
  const SX = Math.round(DECIMO_W * 0.68), PAD = 76
  // Fondo plano y talón
  c.save(); rr(c, 0, 0, DECIMO_W, DECIMO_H, 76); c.clip()
  c.fillStyle = c1; c.fillRect(0, 0, DECIMO_W, DECIMO_H)
  c.fillStyle = c2; c.fillRect(SX, 0, DECIMO_W - SX, DECIMO_H)
  c.strokeStyle = o.estilo === 'win' ? 'rgba(42,30,0,.5)' : 'rgba(255,255,255,.7)'; c.lineWidth = 8; c.setLineDash([26, 22]); c.beginPath(); c.moveTo(SX, 0); c.lineTo(SX, DECIMO_H); c.stroke(); c.setLineDash([])
  c.restore()
  c.fillStyle = st.ink; c.textBaseline = 'alphabetic'
  // Cabecera: si hay logo, solo el logo (sin el nombre); si no, el nombre del organizador. El código del sorteo va en el talón como código de barras.
  const yTop = 80, hLogo = 130
  const FW = 360, FH = 360, FY = 80
  const maxIzq = (foto ? SX - PAD - FW - 40 : SX - PAD) - PAD
  if (logo) {
    if (tinte) { const w = Math.min(maxIzq, Math.max(140, hLogo * (logo.width / logo.height))); contiene(c, logo, PAD, yTop, w, hLogo) }
    else { const w = Math.min(maxIzq, Math.max(140, hLogo * (logo.width / logo.height) + 36)); c.fillStyle = '#fff'; rr(c, PAD, yTop, w, hLogo, 30); c.fill(); contiene(c, logo, PAD + 18, yTop + 14, w - 36, hLogo - 28) }
  } else {
    c.fillStyle = st.ink; tracking(c, 2)
    const { out, z } = lineas(c, o.organiza || '', maxIzq, (z) => F(700, z), 54, 28, 3)
    const lh = Math.round(z * 1.15), y0 = yTop + hLogo / 2 + z * 0.35 - ((out.length - 1) * lh) / 2
    c.font = F(700, z); out.forEach((l, i) => c.fillText(l, PAD, y0 + i * lh))
  }
  // Centro: número (debajo de la foto) y foto grande arriba a la derecha
  let tam = foto ? 215 : 250; const dispo = SX - PAD - PAD
  tracking(c, 8); c.font = F(800, tam); while (tam > 90 && c.measureText(String(o.numero)).width > dispo) { tam -= 6; c.font = F(800, tam) }
  // La etiqueta va pegada encima de las cifras, sea cual sea su tamaño.
  const yEt = Math.round(655 - tam * 0.73 - 22)
  tracking(c, 14); c.font = F(600, 40); c.globalAlpha = .85; c.fillText('DÉCIMO Nº', PAD, yEt); c.globalAlpha = 1
  tracking(c, 8); c.font = F(800, tam)
  c.fillText(String(o.numero), PAD, 655)
  if (foto) { const fx = SX - PAD - FW; c.fillStyle = '#fff'; rr(c, fx - 10, FY - 10, FW + 20, FH + 20, 50); c.fill(); c.save(); rr(c, fx, FY, FW, FH, 42); c.clip(); cubre(c, foto, fx, FY, FW, FH); c.restore() }
  // Pie: lema y patrocinadores
  tracking(c, 0); c.fillStyle = st.ink; c.font = F(500, 58)
  const hayPat = (o.patrocinadores || []).some((p, i) => pats[i])
  c.fillStyle = st.ink; tracking(c, 0); ajustado(c, o.lema || '', PAD, hayPat ? 768 : 830, SX - PAD * 2, (z) => F(500, z), 46, 28, 2)
  const ps = (o.patrocinadores || []).map((p, i) => ({ p, im: pats[i] })).filter((a) => a.im)
  if (ps.length) {
    c.font = F(600, 38); tracking(c, 8); c.globalAlpha = .85; c.fillText('CON', PAD, 872); c.globalAlpha = 1
    let px = PAD + 130; for (const { im } of ps) { const w = Math.min(230, Math.max(110, 92 * (im.width / im.height))); if (px + w > SX - PAD) break; if (tinte) contiene(c, im, px, 815, w, 82); else { c.fillStyle = '#fff'; rr(c, px, 810, w, 92, 22); c.fill(); contiene(c, im, px + 14, 820, w - 28, 72) }; px += w + 22 }
  }
  // Talón: precio, fecha del sorteo, estado y premio / fecha de revelación
  c.fillStyle = st.ink; c.textAlign = 'center'; const cx = SX + (DECIMO_W - SX) / 2, cw = DECIMO_W - SX - 70
  const linea = (y) => { c.save(); c.strokeStyle = o.estilo === 'win' ? 'rgba(42,30,0,.3)' : 'rgba(255,255,255,.3)'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - cw / 2, y); c.lineTo(cx + cw / 2, y); c.stroke(); c.restore() }
  if (o.precio) {
    tracking(c, 8); c.font = F(600, 38); c.globalAlpha = .9; c.fillText('PRECIO', cx, 175); c.globalAlpha = 1
    tracking(c, 0); ajustado(c, o.precio, cx, 262, cw, (z) => F(800, z), 78, 30, 1, 'center'); linea(312)
  }
  tracking(c, 8); c.font = F(600, 38); c.globalAlpha = .9; c.fillText('SORTEO', cx, 385); c.globalAlpha = 1
  tracking(c, 0); ajustado(c, o.sorteo || '', cx, 462, cw, (z) => F(800, z), 62, 24, 1, 'center')
  tracking(c, 6); ajustado(c, String(o.estado || '').toUpperCase(), cx, 535, cw, (z) => F(600, z), 38, 22, 1, 'center')
  if (o.premio) { tracking(c, 0); ajustado(c, o.premio, cx, 645, cw, (z) => F(800, z), 66, 24, 1, 'center') }
  else if (o.revelacion) {
    c.fillStyle = o.estilo === 'win' ? 'rgba(42,30,0,.14)' : 'rgba(255,255,255,.22)'; rr(c, cx - cw / 2, 570, cw, 135, 36); c.fill()
    c.fillStyle = st.ink; tracking(c, 0); c.font = F(700, 36); c.fillText('Premios el', cx, 625); c.font = F(800, 44); c.fillText(o.revelacion, cx, 677)
  }
  // Código de barras con el código del sorteo (siempre sobre fondo blanco para que se pueda leer)
  if (o.codigo) {
    c.fillStyle = '#fff'; rr(c, cx - cw / 2, 745, cw, 150, 24); c.fill()
    barras(c, String(o.codigo), cx - cw / 2 + 16, 760, cw - 32, 82, '#111')
    c.fillStyle = '#111'; tracking(c, 5); ajustado(c, String(o.codigo), cx, 878, cw - 30, (z) => F(600, z), 32, 18, 1, 'center')
  }
  c.textAlign = 'left'; tracking(c, 0)
  return cv
}
// Devuelve una URL de objeto (blob), no una cadena base64 enorme: ocupa menos memoria. Las miniaturas salen en WebP.
export const decimoUrl = async (o) => {
  const cv = await renderDecimo(o), mini = Number(o.escala) > 0 && Number(o.escala) < 1
  const b = await new Promise((r) => cv.toBlob(r, mini ? 'image/webp' : 'image/png', 0.82))
  return URL.createObjectURL(b || (await new Promise((r) => cv.toBlob(r, 'image/png'))))
}
export async function descargarDecimo(o, nombre) {
  const cv = await renderDecimo(o)
  const b = await new Promise((r) => cv.toBlob(r, 'image/png'))
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${nombre || 'decimo'}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
