// Simulador local de la API v1 de Placeta One (solo los endpoints de usuario /me/* y /sessions).
//   node scripts/mock-api.mjs            (escucha en :4010)
//   npm run dev:mock                     (la app apuntando al simulador)
// Comprueba la firma HMAC con el formato por defecto de lib/sign.js (clave plk_demo, secreto demo_secret).
import http from 'node:http'
import crypto from 'node:crypto'

const KEY = 'plk_demo', SECRET = 'demo_secret', DIP = '12345678Z'
const now = Date.now(), day = 864e5
const iso = (t) => new Date(t).toISOString()
const accounts = {
  'PZ-0001-0001': { iban: 'PZ-0001-0001', nombre: 'Cuenta corriente', tipo: 'personal', rol: 'holder', saldo: 1250.4, reservado: 20, limite_diario: 3000, descubierto: false },
  'PZ-0001-0002': { iban: 'PZ-0001-0002', nombre: 'Cuenta Junior', tipo: 'personal', rol: 'holder', saldo: 85, reservado: 0, limite_diario: 100, descubierto: false },
  'PZ-0001-0004': { iban: 'PZ-0001-0004', nombre: 'Mi Empresa SL', tipo: 'empresa', cip: 'CIP-EMP-0004', rol: 'holder', saldo: 9000, reservado: 0, limite_diario: 20000, descubierto: false },  'PZ-0001-0005': { iban: 'PZ-0001-0005', nombre: 'Ayuntamiento de La Placeta', tipo: 'institucional', rol: 'holder', saldo: 250000, reservado: 0, limite_diario: 1000000, descubierto: false },
  'PZ-0001-0006': { iban: 'PZ-0001-0006', nombre: 'Asociación Vecinal', tipo: 'institucional', rol: 'coholder', saldo: 4200, reservado: 0, limite_diario: 5000, descubierto: false },
  'PZ-0001-0007': { iban: 'PZ-0001-0007', nombre: 'Fundación Cultural', tipo: 'institucional', rol: 'authorized', saldo: 1800, reservado: 0, limite_diario: 2000, descubierto: false },
}
const others = { 'PZ-0002-0100': 'Tienda Demo', 'PZ-0001-0009': 'María García' }
const tx = { 'PZ-0001-0001': [], 'PZ-0001-0002': [], 'PZ-0001-0004': [], 'PZ-0001-0005': [], 'PZ-0001-0006': [], 'PZ-0001-0007': [] }
const memos = ['Nómina', 'Mercadillo', 'Paga semanal', 'Pizza del viernes', 'Entradas cine', 'Regalo cumple', 'Devolución', 'Material colegio']
for (let i = 0; i < 120; i++) {
  const out = i % 3 !== 0, amt = Math.round((Math.random() * 90 + 3) * 100) / 100
  tx['PZ-0001-0001'].push({ id: 't' + String(i).padStart(4, '0'), concepto: memos[i % memos.length], importe: amt, direccion: out ? 'salida' : 'entrada', fecha: iso(now - i * 0.7 * day - Math.random() * day / 3), estado: 'completed', referencia: 'TR-' + (1000 + i) })
}
tx['PZ-0001-0002'].push({ id: 'j1', concepto: 'Paga semanal', importe: 10, direccion: 'entrada', fecha: iso(now - 2 * day), estado: 'completed' })
const cards = { 'PZ-0001-0001': [{ ref: 'TRJ-0001-000123', tipo: 'digital', ultimos4: '4821', estado: 'active', caduca: '2029-11-30', limite: null }, { ref: 'TRJ-0001-000124', tipo: 'física', ultimos4: '1190', estado: 'suspended', caduca: '2029-11-30', limite: null }], 'PZ-0001-0002': [], 'PZ-0001-0004': [], 'PZ-0001-0005': [], 'PZ-0001-0006': [], 'PZ-0001-0007': [] }
const receipts = { 'PZ-0001-0001': [{ ref: 'REC-2026-0042', numero: 'REC-2026-0042', fecha: iso(now - 3 * day), importe: 12.5, concepto: 'Cuota de servicio', estado: 'issued' }], 'PZ-0001-0002': [], 'PZ-0001-0004': [], 'PZ-0001-0005': [], 'PZ-0001-0006': [], 'PZ-0001-0007': [] }
const designs = [
  { codigo: 'DIS-00001', nombre: 'Aurora', nivel: 'premium', rareza: 'epica', precio: 12.5, licencia: 2, descripcion: 'Diseño con aurora boreal animada', imagen_url: process.env.MOCK_DESIGN_URL || null, stock_disponible: 48 },
  { codigo: 'DIS-00002', nombre: 'Minimal', nivel: 'basico', rareza: 'comun', precio: 2, licencia: 1, descripcion: 'Líneas limpias', imagen_url: null, stock_disponible: 0 },
]
const bought = []
const benef = [{ id: 'b1', alias: 'Casa de mamá', iban: 'PZ-0001-0009' }]
const scheduled = []
const notifs = [
  { id: 9001, titulo: 'Ingreso recibido', importe: 120, fecha: iso(now - day), leida: false },
  { id: 9002, titulo: 'Cargo en tarjeta', importe: 18.9, fecha: iso(now - 2 * day), leida: false },
  { id: 9003, titulo: 'Recibo emitido', importe: 12.5, fecha: iso(now - 5 * day), leida: true },
]
const rbu = [{ id: 'rbu1', concepto: 'RBU octubre', importe: 100, estado: 'available', fecha: iso(now - 3 * day) }]
const plans = [{ id: 'a1d4', tipo: 'installment', principal: 1200, cuotas: 12, estado: 'active', proximo: '2026-11-05', cuotas_pendientes: 9 }]
const requests = []
const contratos = []
const deudas = [
  { id: 'd1', concepto: 'Cuota de comunidad', pendiente: 40, importe: 40, estado: 'pendiente', vencimiento: iso(now + 5 * day), acreedor: 'La Placeta' },
  { id: 'd2', concepto: 'Recibo de agua', pendiente: 0, importe: 18, estado: 'pagada', vencimiento: iso(now - 10 * day), acreedor: 'Aguas' },
]
const disputas = []
const sessions = new Map()   // token → { dip, exp, perms }
const idem = new Map()
let seq = 7
const checkouts = {}
const origins = [{ origin: 'https://app.tubanco.es', estado: 'aprobado', entorno: 'produccion' }, { origin: 'https://pendiente.example', estado: 'pendiente', entorno: 'pruebas' }]
const products = [{ codigo: 'TAR-DEB', nombre: 'Tarjeta de débito', descripcion: 'Paga en comercios y por NFC.', cuota_mensual: 0, tipo: 'tarjeta' }, { codigo: 'TAR-PRE', nombre: 'Tarjeta prepago', descripcion: 'Recargable, sin riesgo.', cuota_mensual: 1, tipo: 'tarjeta' }, { codigo: 'CTA-AHO', nombre: 'Cuenta Ahorro Plus', descripcion: 'Remunera tu ahorro.', cuota_mensual: 0, interes: 2.5, saldo_minimo: 100 }, { codigo: 'CTA-EMP', nombre: 'Cuenta Empresa', descripcion: 'Para negocios, con pasarela de cobro.', cuota_mensual: 5 }]
const hits = []
let cargoSeq = 0; const cargos = {}; let gastoSeq = 100
const ORG = { cip: 'CIP-00000001', unidades: [
  { id: 'U1', nombre: 'Ayuntamiento', puestos: [{ id: 'P1', nombre: 'Alcalde/sa', nombramientos: [{ dip: '12345678Z', nombre: 'Ana Pérez', desde: '2026-01-01' }] }],
    hijos: [
      { id: 'U2', nombre: 'Hacienda', puestos: [{ id: 'P2', nombre: 'Tesorero/a', nombramientos: [{ dip: '87654321X', nombre: 'Luis Gómez' }] }], hijos: [] },
      { id: 'U3', nombre: 'Cultura', puestos: [{ id: 'P3', nombre: 'Concejal/a', nombramientos: [] }], hijos: [{ id: 'U4', nombre: 'Biblioteca', puestos: [], hijos: [] }] },
    ] }] }

const send = (res, status, body, h = {}) => { res.writeHead(status, { 'content-type': 'application/json', ...h }); res.end(JSON.stringify(body)) }
const E = (res, s, m) => send(res, s, { error: { message: m } })
const view = (a) => ({ iban: a.iban, nombre: a.nombre, tipo: a.tipo, rol: a.rol, cip: a.cip || null, cip_origen: a.cip ? (a.tipo === 'empresa' ? 'empresa' : 'cuenta') : null, saldo: a.saldo, disponible: Math.round((a.saldo - a.reservado) * 100) / 100 })
const round = (n) => Math.round(n * 100) / 100

http.createServer(async (req, res) => {
  let m
  const u = new URL(req.url, 'http://x'), p = u.pathname.replace(/^\/api\/v1\//, '').replace(/\/$/, '')
  const rawBuf = await new Promise((r) => { const c = []; req.on('data', (x) => c.push(x)); req.on('end', () => r(Buffer.concat(c))) })
  const raw = rawBuf.toString('utf8')
  const t0 = Date.now(); while (hits.length && hits[0] < t0 - 60000) hits.shift(); hits.push(t0)
  if (hits.length > 2000) return send(res, 429, { error: { message: 'Límite de peticiones por minuto superado' } }, { 'retry-after': '3' })

  // --- Servidor: clave + firma HMAC (formato del SDK oficial: ts.cuerpo, ms, nonce) ---
  const seenNonces = (globalThis.__nonces ??= new Set())
  const signedOk = () => {
    if (req.headers['x-api-key'] !== KEY) return E(res, 401, 'Clave de API ausente o inválida'), false
    const ts = req.headers['x-timestamp'], sig = req.headers['x-signature'], nonce = req.headers['x-nonce']
    if (!ts || Math.abs(Date.now() - Number(ts)) > 300000) return E(res, 401, 'Marca de tiempo fuera de ventana'), false
    const want = crypto.createHmac('sha256', SECRET).update(`${ts}.`).update(rawBuf).digest('hex')
    if (!nonce || !/^[A-Za-z0-9_-]{16,64}$/.test(nonce)) return E(res, 400, 'Nonce no válido'), false
    if (seenNonces.has(nonce)) return E(res, 409, 'Petición repetida'), false
    seenNonces.add(nonce)
    return (sig === want) || (E(res, 401, 'Firma no válida'), false)
  }
  // Datos de ejemplo para probar las pantallas de organigrama, presupuestos y subida de logo.
  if (req.method === 'GET' && p === 'bk/organigrama') { if (!signedOk()) return; return send(res, 200, ORG) }
  if (req.method === 'GET' && p === 'bk/presupuestos') { if (!signedOk()) return; const un = u.searchParams.get('unidad'); return send(res, 200, { unidad: un, ejercicio: Number(u.searchParams.get('ejercicio')) || 2026, presupuesto: 120000, comprometido: 30000, pagado: 45000, disponible: 45000, meses: Array.from({ length: 12 }, (_, i) => ({ mes: i + 1, presupuesto: 10000, pagado: i < 4 ? 11250 : 0 })) }) }
  if (req.method === 'POST' && /^bk\/(branding|comercio)\/logo$/.test(p)) { if (!signedOk()) return; return send(res, 201, { ok: true, bytes: rawBuf.length, tipo: req.headers['content-type'].split(';')[0], tiene_logo: /"imagen":"data:image\//.test(raw) }) }
  if (req.method === 'POST' && p === 'bk/gastos') { if (!signedOk()) return; let b = {}; try { b = JSON.parse(raw) } catch {} return send(res, 201, { id: 'G-' + (++gastoSeq), estado: 'propuesto', ...b }) }
  if (req.method === 'POST' && p === 'bk/tarjetas/cargos') { if (!signedOk()) return; let b = {}; try { b = JSON.parse(raw) } catch {} if (/NOFONDOS/i.test(b.card_ref || '')) return send(res, 422, { error: 'Saldo insuficiente en la tarjeta' }); const id = 'CG-' + (++cargoSeq); cargos[id] = { id, estado: 'autorizado', ...b }; return send(res, 201, { id, estado: 'autorizado', importe: b.importe, cuerpo: b }) }
  { const m = /^bk\/tarjetas\/cargos\/([\w-]+)\/(liquidar|liberar)$/.exec(p); if (req.method === 'POST' && m) { if (!signedOk()) return; const c = cargos[m[1]]; if (!c) return send(res, 404, { error: 'Cargo no encontrado' }); c.estado = m[2] === 'liquidar' ? 'liquidado' : 'liberado'; return send(res, 200, c) } }
  // Rutas de entidad (bk/*) aún sin simular: exigen clave y firma y devuelven lo que llegó (para probar la app).
  if ((p.startsWith('bk/') && !p.startsWith('bk/checkouts') && p !== 'bk/origenes') || /^(accounts|transfers|designs|justicia)(\/|$)/.test(p)) {
    if (!signedOk()) return
    let cuerpo = null; try { cuerpo = raw ? JSON.parse(raw) : null } catch {}
    return send(res, 200, { simulado: true, metodo: req.method, ruta: p, query: Object.fromEntries(u.searchParams), cuerpo })
  }
  if (req.method === 'GET' && p === 'products') { if (!signedOk()) return; return send(res, 200, { productos: products }) }
  if (p === 'bk/origenes') {
    if (!signedOk()) return
    if (req.method === 'GET') return send(res, 200, { origenes: origins })
    if (req.method === 'POST') { const b = JSON.parse(raw || '{}'); origins.push({ origin: b.origen, estado: 'pendiente', entorno: b.entorno }); return send(res, 201, { origen: b.origen, estado: 'pendiente' }) }
    if (req.method === 'DELETE') { const o = u.searchParams.get('origen'); const i = origins.findIndex((x) => x.origin === o); if (i >= 0) origins.splice(i, 1); return send(res, 200, { retirado: i >= 0 }) }
  }
  if (req.method === 'POST' && p === 'bk/checkouts') {
    if (!signedOk()) return
    const b = JSON.parse(raw || '{}')
    if (!origins.some((x) => x.origin === b.origen && x.estado === 'aprobado')) return E(res, 422, 'Origen no autorizado')
    if (!(b.importe > 0)) return E(res, 422, 'Importe fuera de rango')
    const id = crypto.randomUUID(); checkouts[id] = { id, client_ref: b.client_ref, estado: 'pendiente', importe: b.importe, concepto: b.concepto, creado: iso(Date.now()), intentos: 0 }
    return send(res, 201, { eco: b, id, expira: iso(Date.now() + (b.minutos || 15) * 60000), url: 'https://placetaone.vercel.app/pagar/' + crypto.randomBytes(32).toString('hex') })
  }
  if (req.method === 'GET' && p === 'bk/checkouts') { if (!signedOk()) return; return send(res, 200, { pagos: Object.values(checkouts) }) }
  if (req.method === 'GET' && (m = p.match(/^bk\/checkouts\/([^/]+)$/))) { if (!signedOk()) return; return checkouts[m[1]] ? send(res, 200, checkouts[m[1]]) : E(res, 404, 'No encontrado') }
  // --- Servidor: crear sesión ---
  if (req.method === 'POST' && p === 'sessions') {
    if (!signedOk()) return
    const b = JSON.parse(raw || '{}')
    if (b.dip !== DIP) return E(res, 404, 'No hay ninguna cuenta para ese DIP')
    const mins = Math.min(60, Number(b.minutos) || 15), token = 'pus_' + crypto.randomBytes(16).toString('hex')
    const exp = Date.now() + mins * 60000
    sessions.set(token, { dip: b.dip, exp, perms: b.permisos || ['me:read'] })
    return send(res, 201, { token, expira: iso(exp), permisos: b.permisos, nacimiento_registrado: process.env.SIN_NACIMIENTO !== '1' })
  }

  // --- Usuario: Bearer pus_… ---
  const token = (req.headers.authorization || '').replace(/^Bearer /, '')
  const S = sessions.get(token)
  if (!S || S.exp < Date.now()) return E(res, 401, 'Sesión no válida o caducada')
  const need = (perm) => S.perms.includes(perm) || (E(res, 403, 'Permiso insuficiente: ' + perm), false)

  let body = {}
  if (req.method === 'POST') { try { body = raw ? JSON.parse(raw) : {} } catch { return E(res, 400, 'JSON no válido') } }
  const ik = req.headers['idempotency-key']
  const done = (s, b) => { if (ik) idem.set(req.method + p + ik, [s, b]); send(res, s, b) }
  if (req.method === 'POST' && ik && idem.has(req.method + p + ik)) return send(res, ...idem.get(req.method + p + ik), { 'idempotent-replay': 'true' })
  await new Promise((r) => setTimeout(r, 60))

  if (p === 'me' && req.method === 'GET') return send(res, 200, { banco: { codigo: '0001', nombre: 'Banco Demo' }, permisos: S.perms })
  if (p === 'me/sessions' && req.method === 'GET') return send(res, 200, { sesiones: [...sessions.entries()].filter(([, v]) => v.dip === S.dip && v.exp > Date.now()).map(([k, v], i) => ({ id: k.slice(-6), creada: iso(v.exp - 3e5), expira: iso(v.exp), actual: k === token })) })
  if (p === 'me/sessions' && req.method === 'DELETE') { if (!need('me:seguridad')) return; let n = 0; for (const k of [...sessions.keys()]) if (k !== token) { sessions.delete(k); n++ } return send(res, 200, { cerradas: n }) }
  if (p === 'sessions' && req.method === 'DELETE') { sessions.delete(token); return send(res, 200, { revocada: true }) }

  if (p === 'me/cargo/gestion' && req.method === 'GET') return send(res, 200, { ejercicio: 2026, entidades: [{ id: '00000000-0000-4000-8000-000000000002', nombre: 'Administración Demo', iban: 'PZ-0001-0005', presupuesto_general: 10000, puede_presupuesto_general: true, plantilla: true, sueldos: [{ dip: '44444444A', concepto: 'Sueldo', importe: 800, desde: '2026-12-01' }], unidades: [{ id: 'u1', nombre: 'Cultura', padre: null, presupuesto: 3000, gastado: 120, puede: { presupuestar: true, reasignar: true, retribuir: true, organigrama: true, cerrar: false }, puestos: [{ id: 'p1', nombre: 'Dirección', permisos: [{ accion: 'aprobar', limite: 500 }], personas: [{ nombramiento: 'n1', dip: '44444444A' }] }] }] }] })
  if (p === 'me/cargo/gastos' && req.method === 'GET') return send(res, 200, { unidades: [{ unidad: '00000000-0000-4000-8000-000000000001', nombre: 'Cultura', entidad: 'Administración Demo' }], gastos: [{ id: 'g1', entidad: 'Administración Demo', unidad: 'Cultura', importe: 120, concepto: 'Material de sala', estado: 'aprobado', beneficiario: 'PZ-0002-0100', puede_pagar: true }] })
  if (p === 'me/cargo/nominas' && req.method === 'GET') return send(res, 200, { periodo: '2026-12', nominas: [{ entidad: '00000000-0000-4000-8000-000000000002', nombre: 'Administración Demo', periodo: '2026-12', pagos: 2, total: 1600, impedimento: null }] })
  if (p.startsWith('me/cargo/') && req.method === 'POST') return send(res, 200, { estado: 'pagado' })
  if (p === 'me/cargo' && req.method === 'GET') return send(res, 200, { cuentas: [{ iban: 'PZ-0001-0900', nombre: 'Cuenta de Cultura', tipo: 'business', entidad: 'Administración Demo', unidad: 'Cultura', cargo: 'Dirección · Cultura', saldo: 5200, disponible: 5200 }] })
  if (p === 'me/cargo/PZ-0001-0900/movimientos') return send(res, 200, { movimientos: [{ id: 1, fecha: '2026-11-20T10:00:00Z', sentido: 'credit', importe: 5200, tipo: 'transfer', memo: 'Dotación' }], siguiente: 1 })
  if (p === 'me/accounts' && req.method === 'GET') return send(res, 200, { cuentas: Object.values(accounts).map(view) })
  if (p === 'me/accounts' && req.method === 'POST') {
    if (!need('me:contratar')) return
    if (Object.values(accounts).filter((a) => a.tipo === 'personal').length >= 4) return done(422, { error: { message: 'Máximo 3 cuentas por entidad' } })
    const iban = 'PZ-0001-' + String(++seq).padStart(4, '0')
    accounts[iban] = { iban, nombre: body.nombre, tipo: 'personal', rol: 'holder', saldo: 0, reservado: 0, limite_diario: 1000, descubierto: false }; tx[iban] = []; cards[iban] = []; receipts[iban] = []
    return done(201, { cuenta: iban })
  }
  if ((m = p.match(/^me\/accounts\/([^/]+)(?:\/(\w+))?$/)) && req.method === 'GET') {
    const a = accounts[m[1]]; if (!a) return E(res, 404, 'No encontrado')
    if (!m[2]) return send(res, 200, { ...view(a), reservado: a.reservado, limite_diario: a.limite_diario, descubierto: a.descubierto })
    if (m[2] === 'transactions') {
      const lim = Math.min(100, Number(u.searchParams.get('limite')) || 50), before = u.searchParams.get('antes')
      const all = tx[a.iban], start = before ? all.findIndex((t) => t.id === before) + 1 : 0
      const page = all.slice(start, start + lim)
      return send(res, 200, { movimientos: page, siguiente: start + lim < all.length ? page[page.length - 1].id : null })
    }
    if (m[2] === 'statement') {
      const d = u.searchParams.get('desde'), h = u.searchParams.get('hasta')
      if (!d || !h) return E(res, 400, 'Faltan desde/hasta')
      const rows = tx[a.iban].filter((t) => t.fecha.slice(0, 10) >= d && t.fecha.slice(0, 10) <= h)
      const net = rows.reduce((s, t) => s + (t.direccion === 'salida' ? -t.importe : t.importe), 0)
      return send(res, 200, { saldo_inicial: round(a.saldo - net), movimientos: rows, saldo_final: a.saldo })
    }
    if (m[2] === 'receipts') return send(res, 200, { recibos: receipts[a.iban] })
    if (m[2] === 'cards') return send(res, 200, { tarjetas: cards[a.iban].map(({ diseno, ...c }) => c) })
  }
  if ((m = p.match(/^me\/receipts\/([^/]+)\/certificate$/))) return send(res, 200, { norma: 'IVA', base: 10.33, importe: 2.17, hash: crypto.createHash('sha1').update(m[1]).digest('hex') })
  if (p === 'me/lookup') { const i = (u.searchParams.get('iban') || '').toUpperCase(); return send(res, 200, accounts[i] ? { existe: true, entidad: '0001', titular: 'Cl***' } : others[i] ? { existe: true, entidad: i.split('-')[1], titular: others[i].slice(0, 2) + '***' } : { existe: false }) }

  if (p === 'me/transfers' && req.method === 'POST') {
    if (!need('me:transfer')) return
    const f = accounts[body.desde_iban]; if (!f) return done(404, { error: { message: 'Cuenta de origen no encontrada' } })
    const toA = accounts[body.hacia_iban]; if (!toA && !others[body.hacia_iban]) return done(404, { error: { message: 'Cuenta de destino no encontrada' } })
    if (!(body.importe > 0)) return done(422, { error: { message: 'Importe no válido' } })
    if (f.saldo - f.reservado < body.importe) return done(422, { error: { message: 'Saldo insuficiente' } })
    f.saldo = round(f.saldo - body.importe); if (toA) toA.saldo = round(toA.saldo + body.importe)
    const id = crypto.randomUUID(), fecha = iso(Date.now())
    tx[f.iban].unshift({ id, concepto: body.concepto || 'Transferencia', importe: body.importe, direccion: 'salida', fecha, estado: 'completed', referencia: id.slice(0, 8), desde_iban: f.iban, hacia_iban: body.hacia_iban })
    if (toA) tx[toA.iban].unshift({ id: id + 'i', concepto: body.concepto || 'Transferencia', importe: body.importe, direccion: 'entrada', fecha, estado: 'completed', desde_iban: f.iban, hacia_iban: toA.iban })
    notifs.unshift({ id: 9100 + notifs.length, titulo: 'Cargo en tu cuenta', importe: body.importe, fecha, leida: false })
    return done(201, { transaccion: id })
  }
  if (p === 'me/transfers/scheduled' && req.method === 'GET') return send(res, 200, { programadas: scheduled })
  if (p === 'me/transfers/scheduled' && req.method === 'POST') {
    if (!need('me:transfer')) return
    if (!accounts[body.desde_iban]) return done(404, { error: { message: 'Cuenta de origen no encontrada' } })
    const id = crypto.randomUUID(); scheduled.push({ id, ...body }); return done(201, { programada: id })
  }
  if ((m = p.match(/^me\/transfers\/scheduled\/([^/]+)$/)) && req.method === 'DELETE') { if (!need('me:transfer')) return; const i = scheduled.findIndex((x) => x.id === m[1]); if (i < 0) return E(res, 404, 'No encontrado'); scheduled.splice(i, 1); return send(res, 200, { cancelada: true }) }

  if (p === 'me/beneficiaries' && req.method === 'GET') return send(res, 200, { beneficiarios: benef })
  if (p === 'me/beneficiaries' && req.method === 'POST') { if (!need('me:transfer')) return; const id = 'b' + (benef.length + 1); benef.push({ id, ...body }); return done(201, { beneficiario: id }) }
  if ((m = p.match(/^me\/beneficiaries\/([^/]+)$/)) && req.method === 'DELETE') { if (!need('me:transfer')) return; const i = benef.findIndex((x) => x.id === m[1]); if (i < 0) return E(res, 404, 'No encontrado'); benef.splice(i, 1); return send(res, 200, { borrado: true }) }

  if ((m = p.match(/^me\/cards\/([^/]+)$/)) && req.method === 'POST') {
    if (!need('me:seguridad')) return
    const c = Object.values(cards).flat().find((x) => x.ref === m[1]); if (!c) return E(res, 404, 'No encontrado')
    c.estado = body.estado; return send(res, 200, { estado: c.estado })
  }
  if ((m = p.match(/^me\/cards\/([^/]+)\/diseno$/)) && req.method === 'POST') {
    if (!need('me:seguridad')) return
    const entry = Object.entries(cards).find(([, l]) => l.some((x) => x.ref === m[1])); if (!entry) return E(res, 404, 'No encontrado')
    const c = entry[1].find((x) => x.ref === m[1])
    if (body.codigo && !bought.some((b) => b.codigo === body.codigo && b.cuenta_iban === entry[0])) return E(res, 422, 'No has comprado este diseño para la cuenta de esta tarjeta')
    c.diseno = body.codigo; return send(res, 200, { diseno: body.codigo })
  }

  if (p === 'me/notifications' && req.method === 'GET') { const only = u.searchParams.get('solo_nuevas') === '1'; return send(res, 200, { notificaciones: notifs.filter((n) => !only || !n.leida) }) }
  if (p === 'me/notifications/read' && req.method === 'POST') { let n = 0; for (const x of notifs) if (body.ids?.includes(x.id) && !x.leida) { x.leida = true; n++ } return send(res, 200, { marcadas: n }) }
  if (p === 'me/previsiones') return send(res, 200, { previsiones: [{ id: 'p1', concepto: 'Alquiler', importe: 200, direccion: 'salida', fecha: iso(now + 5 * day) }, { id: 'p2', concepto: 'Nómina', importe: 1800, direccion: 'entrada', fecha: iso(now + 12 * day) }] })
  if (p === 'me/rbu' && req.method === 'GET') return send(res, 200, { bonos: rbu })
  if ((m = p.match(/^me\/rbu\/([^/]+)\/claim$/)) && req.method === 'POST') {
    if (!need('me:transfer')) return
    const b = rbu.find((x) => x.id === m[1]); if (!b || b.estado !== 'available') return done(422, { error: { message: 'Bono no disponible' } })
    b.estado = 'reclamado'; accounts['PZ-0001-0001'].saldo = round(accounts['PZ-0001-0001'].saldo + b.importe); return done(201, { transaccion: crypto.randomUUID() })
  }
  if (p === 'me/rbu/saldo' && req.method === 'GET') return send(res, 200, { saldo: 100, asignaciones: [{ id: 'as1', concepto: 'RBU octubre', saldo: 100, caduca: iso(now + 80 * day) }] })
  if (p === 'me/deudas' && req.method === 'GET') return send(res, 200, { deudas })
  if ((m = p.match(/^me\/deudas\/([^/]+)\/pagar$/)) && req.method === 'POST') {
    if (!need('me:transfer')) return
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(ik || '')) return E(res, 400, 'Idempotency-Key de 8 a 80 caracteres')
    const d = deudas.find((x) => x.id === m[1]); if (!d || d.estado === 'pagada') return done(422, { error: { message: 'Deuda no pagable' } })
    const acc = accounts[d.cuenta || 'PZ-0001-0001']; if (!acc) return done(404, { error: { message: 'Cuenta no encontrada' } })
    const imp = body.importe ?? d.pendiente; if (imp > d.pendiente) return done(422, { error: { message: 'Importe superior a lo pendiente' } }); if (imp > acc.saldo) return done(422, { error: { message: 'Saldo insuficiente' } })
    acc.saldo = round(acc.saldo - imp); d.pendiente = round(d.pendiente - imp); if (d.pendiente <= 0) d.estado = 'pagada'
    return done(201, { transaccion: crypto.randomUUID(), pendiente: d.pendiente })
  }
  if ((m = p.match(/^me\/deudas\/([^/]+)\/disputa$/)) && req.method === 'POST') {
    if (!need('me:disputas')) return
    const d = deudas.find((x) => x.id === m[1]); if (!d || d.estado !== 'pagada') return E(res, 422, 'Solo se reclaman deudas pagadas')
    if (!body.motivo || body.motivo.length < 10) return E(res, 400, 'Motivo demasiado corto')
    disputas.push({ id: 'dp' + disputas.length, concepto: d.concepto, motivo: body.motivo, estado: 'abierta', creada: iso(Date.now()) }); return send(res, 201, { disputa: disputas.at(-1).id })
  }
  if (p === 'me/disputas' && req.method === 'GET') return send(res, 200, { disputas })
  if (p === 'me/exportar' && req.method === 'GET') return send(res, 200, { dip: S.dip, cuentas: Object.keys(accounts), solicitudes: requests.length, generado: iso(Date.now()) })
  if (p === 'me/nominas') { if (!need(req.method === 'GET' ? 'me:read' : 'me:transfer')) return; return req.method === 'GET' ? send(res, 200, { empresas: [], contratos: [], mis_nominas: [], smi: 160, retenciones_desde: '2027-01-01' }) : done(422, { error: { message: 'No disponible en la simulación' } }) }
  if (p === 'me/bonos') {
    if (!need(req.method === 'GET' ? 'me:read' : 'me:transfer')) return
    if (req.method === 'GET') return send(res, 200, { bonos: [{ id: '00000000-0000-4000-8000-000000000001', entidad: 'Administración (simulada)', nombre: 'Bono de bienvenida', descripcion: 'Para nuevos clientes.', importe: 50, desde: '2026-01-01', hasta: '2099-12-31', aprobacion: 'automatica', estado: 'publicado', impedimento: null, solicitud: null }] })
    return done(422, { error: { message: 'No disponible en la simulación' } })
  }
  if (p === 'me/loterias') {
    if (!need(req.method === 'GET' ? 'me:read' : 'me:transfer')) return
    if (req.method === 'GET') return send(res, 200, { edad_verificada: true, loterias: [{ id: '00000000-0000-4000-8000-000000000002', codigo: 'LOT-2027-001', nombre: 'Lotería de prueba', descripcion: 'Simulada.', organiza: 'Administración (simulada)', precio: 10, desde: '2026-01-01', hasta: '2099-12-31', sorteo: '2099-12-31', estado: 'venta', disponibles: 900, compromiso: 'abc', semilla: null, impedimento: null, mis_boletos: [], premios: [{ nombre: 'Premio mayor', ganadores: 1, premio_bruto: 1000, islg: 210, premio_neto: 790 }] }] })
    return done(422, { error: { message: 'No disponible en la simulación' } })
  }
  if (p === 'me/plans') return send(res, 200, { planes: plans })
  if (p === 'me/contracts' && req.method === 'GET') { if (!need('me:read')) return; return send(res, 200, { contratos }) }
  if (p === 'me/contracts' && req.method === 'POST') { if (!need('me:contratar')) return; const id = crypto.randomUUID(); contratos.push({ id, ...body, recibido: iso(Date.now()) }); return done(201, { contrato: id }) }
  if (p === 'me/requests' && req.method === 'GET') { if (!need('me:contratar')) return; return send(res, 200, { solicitudes: requests }) }
  if (p === 'me/requests' && req.method === 'POST') { if (!need('me:contratar')) return; const id = crypto.randomUUID(); requests.push({ id, ...body, estado: 'pendiente', creado: iso(Date.now()) }); return done(201, { solicitud: id }) }

  if (p === 'me/designs' && req.method === 'GET') return send(res, 200, { disenos: designs.map((d) => ({ ...d, ya_adquirido: bought.some((b) => b.codigo === d.codigo) })) })
  if (p === 'me/designs/comprados') return send(res, 200, { disenos: bought.map((b) => ({ ...b, tarjetas_con_diseno: (cards[b.cuenta_iban] || []).filter((c) => c.diseno === b.codigo).length })) })
  if ((m = p.match(/^me\/designs\/([^/]+)\/buy$/)) && req.method === 'POST') {
    if (!need('me:transfer')) return
    const d = designs.find((x) => x.codigo === m[1]), a = accounts[body.iban]
    if (!d || !a) return done(404, { error: { message: 'No encontrado' } })
    if (!d.stock_disponible) return done(422, { error: { message: 'Sin stock' } })
    if (a.saldo - a.reservado < d.precio) return done(422, { error: { message: 'Saldo insuficiente' } })
    a.saldo = round(a.saldo - d.precio); d.stock_disponible--
    const id = crypto.randomUUID(); bought.push({ ...d, comprado: iso(Date.now()), cuenta_iban: a.iban, transaccion: id, tarjetas_con_diseno: 0 })
    return done(201, { transaccion: id })
  }
  E(res, 404, 'No encontrado')
}).listen(4010, () => console.log('Mock API en http://localhost:4010/api/v1  (clave plk_demo, secreto demo_secret, DIP 12345678Z)'))
