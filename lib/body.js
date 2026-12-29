// Saneadores de cuerpo: al banco solo llegan los campos esperados y ya validados.
// Cada uno devuelve { body } o { error }. `m` son los grupos de la ruta (m[1] = id/ref/código).
import { normIban, isIban, cleanAmount, isDesign, cleanDate, cleanText } from './validate'

const ok = (body) => ({ body })
const no = (error) => ({ error })

// Datos de una cotización anterior: solo campos conocidos y numéricos; el servidor valida los rangos.
function cotDatos(v) {
  const o = v && typeof v === 'object' ? v : {}
  const r = { modo: ['actual', 'importes', 'porcentajes'].includes(o.modo) ? o.modo : 'actual' }
  for (const k of ['trabajador', 'empresa', 'trabajador_pct', 'empresa_pct', 'irp_pct']) {
    const n = Number(o[k])
    if (o[k] !== undefined && o[k] !== '' && Number.isFinite(n) && n >= 0) r[k] = String(n)
  }
  return r
}

export const SANITIZE = {
  openAccount: (b) => { const nombre = cleanText(b.nombre, 60); return nombre ? ok({ nombre }) : no('Ponle un nombre a la cuenta.') },

  transfer: (b) => {
    const desde_iban = normIban(b.desde_iban), hacia_iban = normIban(b.hacia_iban), importe = cleanAmount(b.importe)
    if (!isIban(desde_iban) || !isIban(hacia_iban)) return no('Los IBAN no son válidos.')
    if (desde_iban === hacia_iban) return no('El destino no puede ser la misma cuenta.')
    if (importe === null) return no('El importe no es válido (máximo 2 decimales).')
    const concepto = cleanText(b.concepto, 140)
    return ok({ desde_iban, hacia_iban, importe, ...(concepto && { concepto }) })
  },

  scheduled: (b) => {
    const t = SANITIZE.transfer(b); if (t.error) return t
    const fecha = cleanDate(b.fecha); if (!fecha) return no('La fecha no es válida.')
    if (new Date(fecha) < new Date(Date.now() - 6e4)) return no('La fecha ya ha pasado.')
    const out = { ...t.body, fecha }
    if (b.periodicidad_dias !== undefined && b.periodicidad_dias !== null && b.periodicidad_dias !== '') {
      const p = Number(b.periodicidad_dias)
      if (!Number.isInteger(p) || p < 1 || p > 366) return no('La periodicidad debe ser de 1 a 366 días.')
      out.periodicidad_dias = p
    }
    return ok(out)
  },

  beneficiary: (b) => {
    const iban = normIban(b.iban), alias = cleanText(b.alias, 40)
    if (!isIban(iban)) return no('El IBAN no es válido.')
    return alias ? ok({ alias, iban }) : no('Ponle un nombre al destinatario.')
  },

  cardState: (b) => (b.estado === 'suspended' || b.estado === 'active' ? ok({ estado: b.estado }) : no('Estado de tarjeta no válido.')),

  // Control parental: solo bloqueo, tarjeta y límites (importe con dos decimales; 0 o vacío = sin límite propio).
  menorControl: (b) => {
    const o = {}
    for (const k of ['bloqueada', 'tarjeta_activa']) if (k in b) { if (typeof b[k] !== 'boolean') return no('Ajuste no válido.'); o[k] = b[k] }
    for (const k of ['limite_operacion', 'limite_diario', 'limite_mensual']) if (k in b) {
      if (b[k] === null || b[k] === '' || Number(b[k]) === 0) { o[k] = null; continue }
      const n = cleanAmount(b[k]); if (n === null || n > 1e6) return no('Pon un límite válido (hasta 1.000.000 Pz).'); o[k] = n }
    return Object.keys(o).length ? ok(o) : no('No hay cambios que guardar.')
  },

  cardDesign: (b) => (b.codigo === null || isDesign(b.codigo) ? ok({ codigo: b.codigo }) : no('Diseño no válido.')),

  // Placeta Tap: el servidor decide qué cuentas puede tocar la persona; aquí solo se limpian los campos.
  tapCard: (b) => {
    const accion = b.accion, uid = String(b.uid || '').trim()
    if (!['vincular', 'desvincular', 'bloquear'].includes(accion)) return no('Acción no válida.')
    if (!/^[A-Za-z0-9:_-]{8,64}$/.test(uid)) return no('No se ha leído bien la tarjeta. Acércala de nuevo.')
    const out = { accion, uid }
    if (accion === 'vincular') {
      const iban = normIban(b.iban); if (!isIban(iban)) return no('El IBAN no es válido.')
      out.iban = iban
      const codigo = cleanText(b.codigo, 16); if (!codigo) return no('Escribe el código de activación de la tarjeta.')
      out.codigo = codigo
      if (b.iban_joven) { const j = normIban(b.iban_joven); if (!isIban(j)) return no('El IBAN de la cuenta Placeta Joven no es válido.'); out.iban_joven = j }
    }
    const motivo = cleanText(b.motivo, 200); if (motivo) out.motivo = motivo
    return ok(out)
  },

  tapCobrar: (b) => {
    const iban = normIban(b.iban), importe = cleanAmount(b.importe), uid = String(b.uid || '').trim(), contenido = String(b.contenido || '').trim()
    if (!isIban(iban)) return no('El IBAN no es válido.')
    if (importe === null || Number(importe) <= 0) return no('El importe no es válido (máximo 2 decimales).')
    if (!/^[A-Za-z0-9:_-]{8,64}$/.test(uid)) return no('No se ha leído bien la tarjeta. Acércala de nuevo.')
    // El contenido NDEF es opcional: la tarjeta se identifica por su número de serie (guardado en el banco).
    if (contenido && (contenido.length < 10 || contenido.length > 120)) return no('No se ha leído bien la tarjeta. Acércala de nuevo.')
    const out = { iban, importe, uid }
    if (contenido) out.contenido = contenido
    if (b.modo === 'personal' || b.modo === 'comercial') out.modo = b.modo
    const concepto = cleanText(b.concepto, 140); if (concepto) out.concepto = concepto
    return ok(out)
  },

  becaRecurso: (b) => {
    const reembolso = String(b.reembolso || ''), texto = cleanText(b.texto, 1000)
    if (!/^[0-9a-f-]{36}$/i.test(reembolso)) return no('Elige el reembolso que recurres.')
    return texto.length >= 20 ? ok({ reembolso, texto }) : no('Explica el recurso (mínimo 20 caracteres).')
  },

  cotAbonar: (b) => {
    const iban = normIban(b.iban), ids = Array.isArray(b.ids) ? b.ids.map(String) : []
    if (!isIban(iban)) return no('Elige la cuenta con la que pagas.')
    if (!ids.length || ids.length > 240 || !ids.every((i) => /^[0-9a-f-]{36}$/i.test(i))) return no('Elige al menos un periodo.')
    return ok({ iban, ids })
  },

  none: () => ok({}),

  markRead: (b) => {
    const ids = Array.isArray(b.ids) ? b.ids.filter((x) => Number.isFinite(x) || (typeof x === 'string' && x.length <= 80)).slice(0, 200) : []
    return ids.length ? ok({ ids }) : no('No hay avisos que marcar.')
  },

  // Plantilla y nóminas: solo los campos de cada operación. Los permisos y las reglas los aplica el banco.
  bonus: (b) => {
    const iban = normIban(b.iban)
    if (typeof b.bono !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.bono)) return no('El bono no es válido.')
    return isIban(iban) ? ok({ bono: b.bono, iban }) : no('El IBAN no es válido.')
  },

  loteria: (b) => {
    const iban = normIban(b.iban)
    if (!isIban(iban)) return no('El IBAN no es válido.')
    if (b.accion === 'cobrar') return typeof b.premio === 'string' && /^[0-9a-f-]{36}$/i.test(b.premio) ? ok({ accion: 'cobrar', premio: b.premio, iban }) : no('El premio no es válido.')
    if (typeof b.loteria !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.loteria)) return no('La lotería no es válida.')
    const cantidad = Number(b.cantidad)
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 10) return no('Puedes comprar de 1 a 10 boletos.')
    if (b.numero !== undefined && (!Number.isInteger(Number(b.numero)) || Number(b.numero) < 1)) return no('El número no es válido.')
    return ok({ accion: 'comprar', loteria: b.loteria, iban, cantidad, ...(b.numero !== undefined ? { numero: Number(b.numero) } : {}) })
  },

  cargoGasto: (b) => {
    const iban = normIban(b.beneficiario_iban), importe = cleanAmount(b.importe), concepto = cleanText(b.concepto, 200)
    if (typeof b.unidad !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.unidad)) return no('La unidad no es válida.')
    if (!isIban(iban)) return no('El IBAN no es válido.')
    if (importe === null) return no('El importe no es válido (máximo 2 decimales).')
    if (!concepto || concepto.length < 3) return no('Escribe un concepto.')
    return ok({ unidad: b.unidad, importe, concepto, beneficiario_iban: iban })
  },

  cargoAccion: (b) => {
    if (!['aprobar', 'rechazar', 'pagar'].includes(b.accion)) return no('Acción no válida.')
    const motivo = cleanText(b.motivo, 200)
    return ok({ accion: b.accion, ...(motivo && { motivo }) })
  },

  cargoGestion: (b) => {
    if (typeof b.entidad !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.entidad)) return no('La entidad no es válida.')
    if (!['presupuesto_general', 'presupuesto', 'reasignar', 'unidad', 'puesto', 'nombrar', 'permiso', 'cesar', 'cerrar', 'sueldo'].includes(b.op)) return no('Operación no válida.')
    const datos = {}, d = b.datos && typeof b.datos === 'object' ? b.datos : {}
    for (const k of ['unidad', 'desde', 'hasta', 'puesto', 'nombramiento', 'tipo', 'nombre', 'concepto', 'motivo', 'dip', 'accion']) {
      const v = cleanText(d[k], 200); if (v) datos[k] = v
    }
    for (const k of ['importe', 'limite']) {
      if (d[k] === undefined || d[k] === null || d[k] === '') continue
      const n = Number(String(d[k]).replace(',', '.'))
      if (!Number.isFinite(n) || n < 0 || n > 1e9) return no('El importe no es válido.')
      datos[k] = n
    }
    if (d.titulares !== undefined) { const n = Number(d.titulares); if (!Number.isInteger(n) || n < 1 || n > 50) return no('Las plazas van de 1 a 50.'); datos.titulares = n }
    return ok({ entidad: b.entidad, op: b.op, datos })
  },

  cargoNomina: (b) => {
    const total = cleanAmount(b.total)
    if (typeof b.entidad !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.entidad)) return no('La entidad no es válida.')
    if (typeof b.periodo !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(b.periodo)) return no('El mes no es válido.')
    return total === null ? no('El total no es válido.') : ok({ entidad: b.entidad, periodo: b.periodo, total })
  },

  payroll: (b) => {
    const op = b.op, dia = Number(b.dia), diaOk = Number.isInteger(dia) && dia >= 1 && dia <= 28
    const fecha = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)
    if (op === 'alta') {
      const empresa_iban = normIban(b.empresa_iban), trabajador_iban = normIban(b.trabajador_iban), bruto = cleanAmount(b.bruto), inicio = fecha(b.inicio)
      if (!isIban(empresa_iban) || !isIban(trabajador_iban)) return no('Los IBAN no son válidos.')
      if (bruto === null) return no('El sueldo no es válido (máximo 2 decimales).')
      if (!inicio || !diaOk) return no('Revisa la fecha de inicio y el día de pago (1 a 28).')
      const trabajador_dip = String(b.trabajador_dip ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 20)
      return ok({ op, empresa_iban, trabajador_iban, bruto, inicio, dia, ...(trabajador_dip && { trabajador_dip }) })
    }
    if (op === 'externo') {
      const empresa_iban = normIban(b.empresa_iban), sueldo = cleanAmount(b.sueldo), inicio = fecha(b.inicio), fin = fecha(b.fin)
      const trabajador_dip = String(b.trabajador_dip ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 20)
      if (!isIban(empresa_iban) || !trabajador_dip) return no('Indica la empresa y el DIP del trabajador.')
      if (sueldo === null || !inicio || !fin) return no('Revisa las fechas y el sueldo mensual.')
      const tipo_fin = ['despido', 'fin_contrato', 'voluntaria', 'mutuo_acuerdo', 'otra'].includes(b.tipo_fin) ? b.tipo_fin : 'otra'
      const notas = cleanText(b.notas, 300)
      return ok({ op, empresa_iban, trabajador_dip, sueldo, inicio, fin, tipo_fin, cotizado: b.cotizado === true, cot: cotDatos(b.cot), ...(notas && { notas }) })
    }
    if (!['cambiar', 'baja', 'pagar', 'extras', 'retrasada'].includes(op) || typeof b.contrato !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.contrato)) return no('La operación no es válida.')
    if (op === 'extras') return ok({ op, contrato: b.contrato, activar: b.activar === true })
    if (op === 'retrasada') {
      const bruto = cleanAmount(b.bruto)
      if (bruto === null || !fecha(b.fecha)) return no('Revisa la fecha y el sueldo de la nómina.')
      return ok({ op, contrato: b.contrato, fecha: b.fecha, bruto, extra: b.extra === true, cotizado: b.cotizado === true, cot: cotDatos(b.cot) })
    }
    if (op === 'cambiar') {
      const bruto = cleanAmount(b.bruto)
      if (bruto === null || !diaOk) return no('Revisa el sueldo y el día de pago.')
      return ok({ op, contrato: b.contrato, bruto, dia })
    }
    if (op === 'baja') { const motivo = cleanText(b.motivo, 300); const tipo_baja = ['despido', 'fin_contrato', 'voluntaria', 'mutuo_acuerdo', 'otra'].includes(b.tipo_baja) ? b.tipo_baja : 'otra'; return motivo.length >= 5 ? ok({ op, contrato: b.contrato, motivo, tipo_baja }) : no('Indica el motivo de la baja.') }
    return fecha(b.fecha) ? ok({ op, contrato: b.contrato, fecha: b.fecha }) : no('Falta la fecha de la nómina.')
  },

  // Contrato firmado: el texto se reenvía tal cual (la huella se calcula sobre él); el banco la comprueba.
  contract: (b) => {
    const str = (k, max) => typeof b[k] === 'string' && b[k].length > 0 && b[k].length <= max
    if (!str('tipo', 40) || !str('titulo', 200) || !str('texto', 60000) || !str('huella', 64) || !str('firmante', 200) || !str('firmado', 40)) return no('El contrato no es válido.')
    const { tipo, titulo, texto, huella, firmante, firmado } = b
    const datos = { rows: Array.isArray(b.datos?.rows) ? b.datos.rows : [], clauses: Array.isArray(b.datos?.clauses) ? b.datos.clauses : [] }
    return ok({ tipo, titulo, texto, huella, firmante, firmado, datos })
  },

  request: (b) => {
    if (b.tipo !== 'prestamo' && b.tipo !== 'cuenta') return no('Elige el tipo de solicitud.')
    const out = { tipo: b.tipo }
    if (b.tipo === 'cuenta' && typeof b.product_id === 'string' && /^[0-9a-f-]{36}$/i.test(b.product_id)) out.product_id = b.product_id
    if (b.tipo === 'prestamo') {
      const importe = cleanAmount(b.importe); if (importe === null) return no('El importe no es válido.')
      const cuotas = Number(b.cuotas); if (!Number.isInteger(cuotas) || cuotas < 1 || cuotas > 360) return no('Las cuotas deben ser de 1 a 360.')
      Object.assign(out, { importe, cuotas })
    }
    const motivo = cleanText(b.motivo, 200); if (motivo) out.motivo = motivo
    return ok(out)
  },

  // Deudas (inferido de la documentación: el pago puede ser parcial o total; sin importe = total).
  // Deudas, según la especificación: pagar { importe } y reclamar { monto, motivo }. La cuenta de cargo es la de la deuda.
  debtPay: (b) => { const importe = cleanAmount(b.importe); return importe === null ? no('El importe no es válido (máximo 2 decimales).') : ok({ importe }) },
  debtDispute: (b) => {
    const motivo = cleanText(b.motivo, 500), monto = cleanAmount(b.monto)
    if (monto === null) return no('Indica el importe que reclamas.')
    return motivo.length >= 10 ? ok({ monto, motivo }) : no('Explica el motivo de la reclamación (mínimo 10 caracteres).')
  },

  buyDesign: (b) => { const iban = normIban(b.iban); return isIban(iban) ? ok({ iban }) : no('Elige la cuenta con la que pagar.') },
}
