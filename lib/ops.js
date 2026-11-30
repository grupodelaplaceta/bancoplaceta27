// Operaciones de ENTIDAD (cuentas institucionales, nóminas, organigrama…). SOLO servidor decide y valida.
// El navegador solo ve el catálogo (GET /api/ops) y envía { op, valores }. Nunca rutas ni campos libres:
// cada operación declara sus campos; cualquier otro campo se descarta. Los campos `auto` no los rellena el
// navegador: el CIP sale de ENTIDAD_CIP y `dip_actor` sale de la sesión del operador (la separación de
// funciones la aplica el banco con ese DIP, no con lo que envíe el navegador).
// QUIÉN: solo el titular o cotitular de la cuenta activa (lib/titular.js). QUÉ: cada operación declara en `k` para qué
// tipos de cuenta existe (por defecto solo 'institucional'). Los campos `own` de una cuenta que no es institucional
// no los elige el navegador: el servidor pone la propia cuenta activa.
import { isSegment, isIban, normIban, cleanText, toNumber } from './validate'

const q = (k, l, t = 'text', o = {}) => ({ k, l, t, in: 'query', ...o })
const b = (k, l, t = 'text', o = {}) => ({ k, l, t, in: 'body', ...o })
const p = (k, l, o = {}) => ({ k, l, t: 'text', in: 'path', req: true, ...o })
const CIP_Q = { k: 'cip', in: 'query', auto: 'cip' }
const CIP_B = { k: 'cip', in: 'body', auto: 'cip' }
const ACTOR = { k: 'dip_actor', in: 'body', auto: 'actor' }
const DIP_B = (o = {}) => b('dip', 'DIP de la persona', 'text', { req: true, ...o })
const IBAN = (k, l, o = {}) => b(k, l, 'iban', { req: true, ...o })
const NUM = (k, l, o = {}) => b(k, l, 'num', { req: true, ...o })
const SEL = (k, l, opts, o = {}) => b(k, l, 'sel', { opts, req: true, ...o })
const OPT = (o = {}) => ({ req: false, ...o })
const CIP_ENT = b('cip', 'CIP de la entidad (vacío = la tuya)', 'text', { max: 40, defcip: true })
const EXTRA = { k: 'extra', l: 'Campos adicionales (JSON, opcional)', t: 'json', in: 'body' }

export const OPS = {
  // ---- Organigrama ----
  org_ver:       { g: 'Organigrama', l: 'Ver organigrama', m: 'GET', p: 'bk/organigrama', f: [CIP_Q] },
  org_unidad:    { g: 'Organigrama', l: 'Crear unidad / departamento', m: 'POST', p: 'bk/organigrama', confirm: true,
    f: [CIP_B, ACTOR, { k: 'accion', in: 'body', auto: 'const', v: 'unidad' }, b('nombre', 'Nombre de la unidad', 'text', { req: true, max: 120 }), b('superior', 'Unidad superior (id, vacío = raíz)', 'text'), EXTRA] },
  org_puesto:    { g: 'Organigrama', l: 'Crear puesto en una unidad', m: 'POST', p: 'bk/organigrama', confirm: true,
    f: [CIP_B, ACTOR, { k: 'accion', in: 'body', auto: 'const', v: 'puesto' }, b('unidad', 'Unidad (id)', 'text', { req: true }), b('nombre', 'Nombre del puesto', 'text', { req: true, max: 120 }), EXTRA] },
  org_nombrar:   { g: 'Organigrama', l: 'Nombrar a una persona en un puesto', m: 'POST', p: 'bk/organigrama', confirm: true,
    f: [CIP_B, ACTOR, { k: 'accion', in: 'body', auto: 'const', v: 'nombrar' }, b('puesto', 'Puesto (id)', 'text', { req: true }), DIP_B(), b('desde', 'Desde (AAAA-MM-DD)', 'date'), EXTRA] },
  org_cesar:     { g: 'Organigrama', l: 'Cesar un nombramiento', m: 'POST', p: 'bk/organigrama', confirm: true,
    f: [CIP_B, ACTOR, { k: 'accion', in: 'body', auto: 'const', v: 'cesar' }, b('puesto', 'Puesto (id)', 'text', { req: true }), DIP_B(), b('motivo', 'Motivo', 'text', { max: 200 }), EXTRA] },
  org_permiso:   { g: 'Organigrama', l: 'Configurar un permiso de un puesto', m: 'POST', p: 'bk/organigrama', confirm: true,
    f: [CIP_B, ACTOR, { k: 'accion', in: 'body', auto: 'const', v: 'permiso' }, b('puesto', 'Puesto (id)', 'text', { req: true }), b('permiso', 'Permiso', 'text', { req: true, max: 60 }), SEL('concedido', 'Concedido', ['si', 'no'], { bool: true }), EXTRA] },
  org_cerrar:    { g: 'Organigrama', l: 'Cerrar una unidad', m: 'POST', p: 'bk/organigrama', confirm: true,
    f: [CIP_B, ACTOR, { k: 'accion', in: 'body', auto: 'const', v: 'cerrar_unidad' }, b('unidad', 'Unidad (id)', 'text', { req: true }), b('motivo', 'Motivo', 'text', { max: 200 }), EXTRA] },
  // ---- Presupuestos ----
  pres_ver:      { g: 'Presupuestos', l: 'Informe de presupuesto de una unidad', m: 'GET', p: 'bk/presupuestos', f: [CIP_Q, q('unidad', 'Unidad (id, vacío = general)', 'text'), q('ejercicio', 'Ejercicio (AAAA)', 'num')] },
  pres_fijar:    { g: 'Presupuestos', l: 'Fijar presupuesto anual', m: 'PUT', p: 'bk/presupuestos', confirm: true,
    f: [CIP_B, ACTOR, b('unidad', 'Unidad (id, vacío = general)', 'text'), NUM('ejercicio', 'Ejercicio (AAAA)'), NUM('importe', 'Importe anual (Pz)')] },
  pres_reasignar:{ g: 'Presupuestos', l: 'Reasignar presupuesto entre unidades', m: 'POST', p: 'bk/presupuestos/reasignaciones', confirm: true,
    f: [CIP_B, ACTOR, b('desde', 'Unidad origen (id)', 'text', { req: true }), b('hasta', 'Unidad destino (id)', 'text', { req: true }), NUM('ejercicio', 'Ejercicio (AAAA)'), NUM('importe', 'Importe (Pz)'), b('motivo', 'Motivo', 'text', { max: 200 })] },
  // ---- Gastos ----
  gasto_proponer:{ g: 'Gastos', l: 'Proponer gasto', m: 'POST', p: 'bk/gastos', idem: true, confirm: true,
    f: [CIP_B, ACTOR, b('unidad', 'Unidad (id)', 'text', { req: true }), NUM('ejercicio', 'Ejercicio (AAAA)'), NUM('importe', 'Importe (Pz)'), b('concepto', 'Concepto', 'text', { req: true, max: 140 }), IBAN('beneficiario_iban', 'IBAN beneficiario')] },
  gasto_accion:  { g: 'Gastos', l: 'Aprobar, rechazar o pagar gasto', m: 'POST', p: 'bk/gastos/{id}/accion', confirm: true,
    f: [p('id', 'Id del gasto'), ACTOR, SEL('accion', 'Acción', ['aprobar', 'rechazar', 'pagar'])] },
  // ---- Tareas y retribuciones ----
  tarea_registrar:{ g: 'Tareas', l: 'Registrar tarea con complemento', m: 'POST', p: 'bk/tareas', confirm: true,
    f: [CIP_B, DIP_B(), b('unidad', 'Unidad (id)', 'text', { req: true }), b('concepto', 'Concepto', 'text', { req: true, max: 140 }), NUM('importe', 'Importe (Pz)'), b('referencia_externa', 'Referencia externa (única)', 'text', { req: true, max: 80 })] },
  tarea_accion:  { g: 'Tareas', l: 'Validar, pagar o rechazar tarea', m: 'POST', p: 'bk/tareas/{id}/accion', confirm: true,
    f: [p('id', 'Id de la tarea'), ACTOR, SEL('accion', 'Acción', ['validar', 'pagar', 'rechazar'])] },
  retrib_fijar:  { g: 'Retribuciones', l: 'Fijar retribución', m: 'POST', p: 'bk/retribuciones', confirm: true,
    f: [CIP_B, DIP_B(), ACTOR, b('concepto', 'Concepto', 'text', { req: true, max: 140 }), NUM('importe', 'Importe (Pz)'), b('desde', 'Desde (AAAA-MM-DD)', 'date', { req: true }), b('motivo', 'Motivo', 'text', { max: 200 })] },
  expediente:    { g: 'Retribuciones', l: 'Expediente de una persona', m: 'GET', p: 'bk/expedientes', f: [CIP_Q, q('dip', 'DIP de la persona', 'text', { req: true })] },
  // ---- Personas y vínculos ----
  personas:      { g: 'Personas', l: 'Buscar cuentas por DIP', m: 'GET', p: 'bk/personas', f: [q('dip', 'DIP', 'text', { req: true })] },
  vincular:      { g: 'Personas', l: 'Vincular persona a cuenta', m: 'POST', p: 'bk/link-account', confirm: true,
    f: [DIP_B(), IBAN('iban', 'IBAN de la cuenta de la entidad'), SEL('rol', 'Rol', ['holder', 'coholder', 'authorized'])] },
  // ---- Nóminas y planes ----
  nominas_ver:   { g: 'Nóminas', l: 'Contratos de nómina', k: ['institucional'], m: 'GET', p: 'bk/nominas', f: [] },
  nomina_pagar:  { g: 'Nóminas', l: 'Generar y pagar nómina de un periodo', m: 'POST', p: 'bk/nominas/periodos', confirm: true, typed: 'PAGAR',
    f: [CIP_B, b('periodo', 'Periodo (AAAA-MM)', 'period', { req: true }), ACTOR] },
  planes_ver:    { g: 'Nóminas', l: 'Planes a plazos de la entidad', k: ['institucional'], m: 'GET', p: 'bk/planes', f: [] },
  // ---- Tarjetas (cobros de la entidad) ----
  cargo_crear:   { g: 'Tarjetas', l: 'Autorizar cargo en tarjeta', k: ['institucional', 'empresa'], m: 'POST', p: 'bk/tarjetas/cargos', idem: true, confirm: true,
    f: [b('card_ref', 'Referencia de tarjeta', 'text', { req: true, nfc: true }), NUM('importe', 'Importe (Pz)'), IBAN('iban_comercio', 'IBAN del comercio', { own: true })] },
  cargo_liquidar:{ g: 'Tarjetas', l: 'Liquidar cargo autorizado', k: ['institucional', 'empresa'], m: 'POST', p: 'bk/tarjetas/cargos/{id}/liquidar', idem: true, confirm: true, f: [p('id', 'Id del cargo')] },
  cargo_liberar: { g: 'Tarjetas', l: 'Liberar cargo autorizado', k: ['institucional', 'empresa'], m: 'POST', p: 'bk/tarjetas/cargos/{id}/liberar', confirm: true, f: [p('id', 'Id del cargo')] },
  // ---- Cuentas (API de cuentas de la entidad) ----
  cuenta_ver:    { g: 'Cuentas', l: 'Ficha de una cuenta', m: 'GET', p: 'accounts/{iban}', f: [p('iban', 'IBAN')] },
  cuenta_crear:  { g: 'Cuentas', l: 'Crear cuenta', m: 'POST', p: 'accounts', idem: true, confirm: true,
    f: [b('name', 'Nombre de la cuenta', 'text', { req: true, max: 60 }), b('owner', 'Titular (id)', 'text', { req: true }), b('product_id', 'Producto (id)', 'text', { req: true })] },
  cuenta_movs:   { g: 'Cuentas', l: 'Movimientos de una cuenta', m: 'GET', p: 'accounts/{iban}/transactions', f: [p('iban', 'IBAN')] },
  cuenta_recibos:{ g: 'Cuentas', l: 'Recibos de una cuenta', m: 'GET', p: 'accounts/{iban}/receipts', f: [p('iban', 'IBAN')] },
  cuenta_tarj:   { g: 'Cuentas', l: 'Tarjetas de una cuenta', m: 'GET', p: 'accounts/{iban}/cards', f: [p('iban', 'IBAN')] },
  membresia_ver: { g: 'Cuentas', l: 'Membresía (cuenta Junior)', k: ['institucional', 'junior'], m: 'GET', p: 'accounts/{iban}/membership', f: [p('iban', 'IBAN', { own: true })] },
  membresia_ren: { g: 'Cuentas', l: 'Renovar membresía', k: ['institucional', 'junior'], m: 'POST', p: 'accounts/{iban}/membership/renew', confirm: true,
    f: [p('iban', 'IBAN', { own: true }), b('user_id', 'Usuario (id)', 'text', { req: true })] },
  transferir:    { g: 'Transferencias', l: 'Transferir entre cuentas de la entidad', m: 'POST', p: 'transfers', idem: true, confirm: true,
    f: [IBAN('from_iban', 'IBAN origen'), IBAN('to_iban', 'IBAN destino'), NUM('amount', 'Importe (Pz)'), b('memo', 'Concepto', 'text', { max: 140 }), b('user_id', 'Usuario (id, opcional)', 'text')] },
  transferencia_ver: { g: 'Transferencias', l: 'Estado de una transferencia', m: 'GET', p: 'transfers/{ref}', f: [p('ref', 'Referencia')] },
  disenos_ver:   { g: 'Catálogo', l: 'Catálogo de diseños', m: 'GET', p: 'designs', f: [] },
  productos_ver: { g: 'Catálogo', l: 'Productos de la entidad', m: 'GET', p: 'products', f: [] },
  // ---- Versión nueva del banco: identidad, pasarela y pagos ----
  branding_ver:  { g: 'Pasarela', l: 'Ver identidad de la entidad en la ventana de pago', m: 'GET', p: 'bk/branding', f: [] },
  branding_fijar: { g: 'Pasarela', l: 'Fijar nombre, logo, color y pie de la entidad', m: 'PUT', p: 'bk/branding', confirm: true,
    f: [b('nombre_visible', 'Nombre que ve el cliente', 'text', { max: 80 }), b('logo_url', 'Logo (URL https)', 'text', { max: 300 }), b('color_principal', 'Color de marca (#RRGGBB)', 'color', { max: 7 }), b('texto_pie', 'Texto de pie', 'text', { max: 500 }), EXTRA] },
  comercio_branding: { g: 'Pasarela', l: 'Fijar nombre, logo y color de mi comercio', m: 'PUT', p: 'bk/comercio/branding', k: ['institucional', 'empresa'],
    f: [IBAN('iban_comercio', 'Cuenta del comercio', OPT({ own: true })), b('nombre_comercial', 'Nombre que ve el cliente', 'text', { max: 80 }), b('logo_url', 'Logo (URL https)', 'text', { max: 300 }), b('color_principal', 'Color de marca (#RRGGBB)', 'color', { max: 7 }), EXTRA] },
  // ---- Pasarela integrada en una web propia ----
  checkout_crear:{ g: 'Pasarela', l: 'Crear un pago de prueba / desde tu servidor', k: ['institucional', 'empresa'], m: 'POST', p: 'bk/checkouts', idem: true, confirm: true,
    f: [CIP_B, IBAN('iban_destino', 'Cuenta que cobra', { own: true }), b('origen', 'Origen de tu web (https, aprobado)', 'origin', { req: true, max: 200 }), b('client_ref', 'Referencia de tu pedido', 'text', { req: true, max: 40 }), NUM('importe', 'Importe (Pz)'), b('concepto', 'Concepto', 'text', { max: 140 }), b('minutos', 'Caduca en (minutos)', 'num'), b('url_retorno', 'URL de vuelta tras pagar (https)', 'text', { max: 300 }), b('url_cancelacion', 'URL si cancela (https)', 'text', { max: 300 }), EXTRA] },
  checkouts_ver: { g: 'Pasarela', l: 'Pagos recibidos por mi cliente de API', m: 'GET', p: 'bk/checkouts',
    f: [q('estado', 'Estado (opcional)'), q('limite', 'Límite', 'num')] },
  checkout_ver:  { g: 'Pasarela', l: 'Estado de un pago', m: 'GET', p: 'bk/checkouts/{id}', f: [p('id', 'Id del pago')] },
  origenes_ver:  { g: 'Pasarela', l: 'Orígenes de navegador autorizados (tu web)', k: ['institucional', 'empresa'], m: 'GET', p: 'bk/origenes', f: [] },
  origen_pedir:  { g: 'Pasarela', l: 'Solicitar un origen (queda pendiente de aprobación)', k: ['institucional', 'empresa'], m: 'POST', p: 'bk/origenes', confirm: true, f: [b('origen', 'Origen (https://tu-web.com)', 'origin', { req: true, max: 200 }), SEL('entorno', 'Entorno', ['produccion', 'pruebas'])] },
  origen_retirar:{ g: 'Pasarela', l: 'Retirar un origen', m: 'DELETE', p: 'bk/origenes', confirm: true, f: [q('origen', 'Origen (URL exacta)', 'origin', { req: true })] },
  pasarela_ver:  { g: 'Pasarela', l: 'Ver el producto pasarela de la entidad', m: 'GET', p: 'bk/pasarela', f: [] },
  pasarela_fijar: { g: 'Pasarela', l: 'Activar la pasarela y fijar sus parámetros', m: 'PUT', p: 'bk/pasarela', confirm: true,
    f: [SEL('activa', 'Pasarela activa', ['si', 'no'], { bool: true }), NUM('minutos_defecto', 'Caducidad de un pago (minutos)', OPT()), NUM('importe_maximo', 'Importe máximo (Pz)', OPT()), b('destinos', 'Destinos permitidos (separados por comas)', 'list'), EXTRA] },
  restr_ver:     { g: 'Pasarela', l: 'Ver restricciones de pago de la entidad', m: 'GET', p: 'bk/restricciones', f: [] },
  restr_fijar: { g: 'Pasarela', l: 'Bloquear o permitir un medio, tarjeta u operación', m: 'PUT', p: 'bk/restricciones', confirm: true,
    f: [SEL('tipo', 'Qué restringir', ['medio', 'tipo_tarjeta', 'modalidad', 'operacion']), b('valor', 'Valor (p. ej. prepago, nfc, online)', 'text', { req: true, max: 60 }), SEL('bloqueado', 'Bloqueado', ['si', 'no'], { bool: true }), EXTRA] },
  pagos_ver:     { g: 'Pagos', l: 'Pagos pendientes de confirmación', m: 'GET', p: 'bk/pagos', f: [] },
  pagos_canjear: { g: 'Pagos', l: 'Canjear código de pago de un cliente', m: 'POST', p: 'bk/pagos/canjear', confirm: true,
    f: [b('codigo', 'Código de pago', 'text', { req: true, max: 20 }), DIP_B({ l: 'DIP del cliente' }), EXTRA] },
  pagos_resolver: { g: 'Pagos', l: 'Aprobar o rechazar un pago', m: 'POST', p: 'bk/pagos/{id}/resolucion', confirm: true,
    f: [p('id', 'Id del pago'), SEL('decision', 'Decisión', ['aprobar', 'rechazar']), DIP_B({ l: 'DIP del cliente' }), EXTRA] },
  comisiones_ver:{ g: 'Pagos', l: 'Ver política de comisiones interbancarias', m: 'GET', p: 'bk/comisiones', f: [] },
  comisiones_fijar: { g: 'Pagos', l: 'Decidir quién paga la comisión', m: 'PUT', p: 'bk/comisiones', confirm: true,
    f: [b('producto', 'Producto (p. ej. cuenta, tarjeta)', 'text', { req: true, max: 40 }), b('pagador', 'Pagador (p. ej. cliente, comercio, banco)', 'text', { req: true, max: 40 }), EXTRA] },
  // ---- Versión nueva del banco: entidad institucional ----
  entidad_config: { g: 'Entidad', l: 'Activar solicitudes y fijar la doble firma', m: 'PUT', p: 'bk/entidad/configuracion', confirm: true,
    f: [CIP_B, ACTOR, SEL('solicitudes_activas', 'Solicitudes de unidades', ['si', 'no'], { bool: true }), NUM('doble_firma_desde', 'Doble firma a partir de (Pz)', OPT()), EXTRA] },
  presup_mensual: { g: 'Presupuestos', l: 'Fijar presupuesto de un mes', m: 'POST', p: 'bk/presupuestos/mensual', confirm: true,
    f: [CIP_B, ACTOR, b('unidad', 'Unidad (id)', 'text', { req: true }), NUM('ejercicio', 'Ejercicio (AAAA)'), NUM('mes', 'Mes (1-12)'), NUM('importe', 'Importe del mes (Pz)'), EXTRA] },
  presup_plan: { g: 'Presupuestos', l: 'Crear plan plurianual', m: 'POST', p: 'bk/presupuestos/planes', confirm: true,
    f: [CIP_B, ACTOR, b('nombre', 'Nombre del plan', 'text', { req: true, max: 120 }), b('unidad', 'Unidad (id)', 'text', { req: true }), NUM('inicio', 'Ejercicio inicial (AAAA)'), NUM('fin', 'Ejercicio final (AAAA)'), NUM('total', 'Importe total (Pz)'), EXTRA] },
  fondo_crear:   { g: 'Presupuestos', l: 'Crear fondo restringido a una finalidad', m: 'POST', p: 'bk/fondos', confirm: true, f: [CIP_B, ACTOR, b('nombre', 'Nombre', 'text', { req: true, max: 120 }), b('finalidad', 'Finalidad', 'text', { req: true, max: 200 }), b('unidad', 'Unidad (id)', 'text'), NUM('importe', 'Importe (Pz)'), EXTRA] },
  recurrente_auto: { g: 'Recurrentes', l: 'Autorizar pago recurrente de una unidad', m: 'POST', p: 'bk/recurrentes', confirm: true,
    f: [CIP_B, ACTOR, b('unidad', 'Unidad (id)', 'text', { req: true }), b('concepto', 'Concepto', 'text', { req: true, max: 140 }), NUM('importe', 'Importe (Pz)'), IBAN('iban', 'IBAN beneficiario'), NUM('meses', 'Número de meses'), b('desde', 'Desde (AAAA-MM-DD)', 'date', { req: true }), EXTRA] },
  recurrente_gen: { g: 'Recurrentes', l: 'Generar propuestas de gasto de un periodo', m: 'POST', p: 'bk/recurrentes/generar', confirm: true,
    f: [CIP_B, ACTOR, b('periodo', 'Periodo (AAAA-MM)', 'period', { req: true })] },
  convocatoria_abrir: { g: 'Entidad', l: 'Abrir convocatoria interna de financiación', m: 'POST', p: 'bk/convocatorias', confirm: true,
    f: [CIP_B, ACTOR, b('nombre', 'Nombre', 'text', { req: true, max: 140 }), NUM('importe', 'Importe total (Pz)'), b('desde', 'Abre (AAAA-MM-DD)', 'date', { req: true }), b('hasta', 'Cierra (AAAA-MM-DD)', 'date', { req: true }), EXTRA] },
  solicitud_crear: { g: 'Solicitudes', l: 'Crear solicitud de una unidad', m: 'POST', p: 'bk/solicitudes', confirm: true,
    f: [CIP_B, ACTOR, SEL('tipo', 'Tipo', ['prorroga', 'ampliacion', 'reserva_extra', 'financiacion', 'otra']), b('unidad', 'Unidad (id)', 'text', { req: true }), NUM('importe', 'Importe (Pz)'), b('justificacion', 'Justificación', 'text', { req: true, max: 500 }), EXTRA] },
  solicitud_resolver: { g: 'Solicitudes', l: 'Resolver solicitud', m: 'POST', p: 'bk/solicitudes/{id}/resolver', confirm: true, k: ['institucional'],
    f: [p('id', 'Id de la solicitud'), CIP_B, ACTOR, SEL('decision', 'Decisión', ['concedida', 'denegada']), b('resolucion', 'Resolución', 'text', { max: 500 }), EXTRA] },
  cuentas_entidad:{ g: 'Cuentas', l: 'Cuentas de la entidad con saldo disponible', m: 'GET', p: 'bk/cuentas', f: [] },
  // ---- Versión nueva del banco: webhooks ----
  webhooks_ver:  { g: 'Webhooks', l: 'Listar webhooks de la entidad', m: 'GET', p: 'bk/webhooks', f: [] },
  webhook_alta: { g: 'Webhooks', l: 'Dar de alta un webhook (el secreto se muestra una vez)', m: 'POST', p: 'bk/webhooks', confirm: true,
    f: [b('url', 'URL https de destino', 'text', { req: true, max: 300 }), b('eventos', 'Eventos (separados por comas)', 'list', { req: true }), EXTRA] },
  webhook_baja:  { g: 'Webhooks', l: 'Dar de baja un webhook', m: 'DELETE', p: 'bk/webhooks/{id}', confirm: true, f: [p('id', 'Id del webhook')] },
  webhook_rotar: { g: 'Webhooks', l: 'Rotar el secreto de un webhook', m: 'POST', p: 'bk/webhooks/{id}/rotar', confirm: true, f: [p('id', 'Id del webhook')] },
  // ---- Tarjetas: NFC ----
  nfc_ver:       { g: 'Tarjetas', l: 'Ver identificador / enlace NFC de una tarjeta', k: ['institucional', 'empresa'], m: 'GET', p: 'bk/tarjetas/{ref}/nfc', f: [p('ref', 'Referencia de tarjeta')] },
  nfc_fijar: { g: 'Tarjetas', l: 'Registrar o cambiar el NFC de una tarjeta', m: 'PUT', p: 'bk/tarjetas/{ref}/nfc', k: ['institucional', 'empresa'], confirm: true,
    f: [p('ref', 'Referencia de tarjeta'), b('nfc_id', 'Identificador NFC', 'text', { max: 80, nfc: true }), b('enlace', 'Enlace NFC (https)', 'text', { max: 300 }), EXTRA] },
  // ---- Subvenciones y bonos ----
  prog_ver:      { g: 'Subvenciones y bonos', l: 'Programas de subvención o bono', m: 'GET', p: 'bk/programas', f: [] },
  prog_crear: { g: 'Subvenciones y bonos', l: 'Crear programa de subvención o bono', m: 'POST', p: 'bk/programas', confirm: true,
    f: [ACTOR, b('nombre', 'Nombre', 'text', { req: true, max: 120 }), SEL('tipo', 'Tipo', ['subvencion', 'bono']), NUM('presupuesto', 'Presupuesto (Pz)'), IBAN('cuenta_fondos', 'Cuenta de fondos'), EXTRA] },
  conc_ver:      { g: 'Subvenciones y bonos', l: 'Concesiones de un programa', m: 'GET', p: 'bk/programas/{id}/concesiones', f: [p('id', 'Id del programa')] },
  conc_crear: { g: 'Subvenciones y bonos', l: 'Conceder un importe a un beneficiario', m: 'POST', p: 'bk/programas/{id}/concesiones', confirm: true,
    f: [p('id', 'Id del programa'), ACTOR, b('beneficiario', 'Beneficiario (DIP o IBAN)', 'text', { req: true, max: 60 }), NUM('concedido', 'Importe concedido (Pz)'), EXTRA] },
  just_ver:      { g: 'Subvenciones y bonos', l: 'Justificaciones de gasto', m: 'GET', p: 'bk/justificaciones', f: [q('concesion', 'Concesión (id, opcional)', 'text')] },
  just_crear: { g: 'Subvenciones y bonos', l: 'Justificar un gasto ya hecho', m: 'POST', p: 'bk/justificaciones', idem: true, confirm: true,
    f: [b('concesion', 'Concesión (id)', 'text', { req: true }), b('transaccion', 'Transacción (id)', 'text', { req: true }), b('factura', 'Número de factura', 'text', { req: true, max: 80 }), NUM('importe', 'Importe (Pz)'), EXTRA] },
  just_pagar:    { g: 'Subvenciones y bonos', l: 'Aprobar y pagar una justificación', m: 'POST', p: 'bk/justificaciones/{id}/pagar', idem: true, confirm: true, f: [p('id', 'Id de la justificación'), ACTOR] },
  just_rechazar: { g: 'Subvenciones y bonos', l: 'Rechazar una justificación pendiente', m: 'POST', p: 'bk/justificaciones/{id}/rechazar', confirm: true, f: [p('id', 'Id de la justificación'), ACTOR, b('motivo', 'Motivo', 'text', { max: 300 })] },
  // ---- Reglas de uso (RBU y subvenciones) ----
  pol_ver:       { g: 'Reglas de uso', l: 'Reglas de uso activas (RBU y programas)', m: 'GET', p: 'bk/politicas', f: [] },
  pol_crear: { g: 'Reglas de uso', l: 'Crear regla de uso', m: 'POST', p: 'bk/politicas', confirm: true,
    f: [ACTOR, b('ambito', 'Ámbito (rbu o programa)', 'text', { req: true, max: 60 }), b('programa', 'Programa (id, si aplica)', 'text'), b('tipos', 'Tipos de cuenta permitidos (comas)', 'list'), b('comercios', 'Comercios permitidos (comas)', 'list'), b('categorias', 'Categorías permitidas (comas)', 'list'), EXTRA] },
  pol_desactivar:{ g: 'Reglas de uso', l: 'Desactivar una regla de uso', m: 'POST', p: 'bk/politicas/{id}/desactivar', confirm: true, f: [p('id', 'Id de la regla')] },
  categorias_ver:{ g: 'Reglas de uso', l: 'Categorías de comercio de Placeta', m: 'GET', p: 'bk/categorias', f: [] },
  comercios_ver: { g: 'Reglas de uso', l: 'Directorio de comercios con su categoría', m: 'GET', p: 'bk/comercios', f: [] },
  destinos_ver:  { g: 'Reglas de uso', l: 'Tipos de cuenta de destino de la plataforma', m: 'GET', p: 'bk/tipos-destino', f: [] },
  // ---- Tasas ----
  tasas_ver:     { g: 'Tasas', l: 'Tasas de la entidad sobre pasarelas y comercios', m: 'GET', p: 'bk/tasas', f: [] },
  tasa_crear: { g: 'Tasas', l: 'Crear tasa sobre pagos', m: 'POST', p: 'bk/tasas', confirm: true,
    f: [SEL('tipo', 'Tipo', ['porcentaje', 'fijo']), NUM('valor', 'Valor'), NUM('minimo', 'Mínimo (Pz)', OPT()), NUM('maximo', 'Máximo (Pz)', OPT()), b('medio', 'Medio (opcional)', 'text', { max: 40 }), b('pagador', 'Pagador', 'text', { req: true, max: 40 }), b('beneficiario', 'Beneficiario', 'text', { req: true, max: 60 }), EXTRA] },
  tasa_desactivar:{ g: 'Tasas', l: 'Desactivar una tasa', m: 'POST', p: 'bk/tasas/{id}/desactivar', confirm: true, f: [p('id', 'Id de la tasa')] },
  // ---- Interbancario y disputas ----
  interb_ver:    { g: 'Interbancario', l: 'Operaciones interbancarias (pagadas y cobradas)', m: 'GET', p: 'bk/interbancarias', f: [q('desde', 'Desde (AAAA-MM-DD)', 'date'), q('hasta', 'Hasta (AAAA-MM-DD)', 'date')] },
  interb_pos:    { g: 'Interbancario', l: 'Posición neta frente a cada banco', m: 'GET', p: 'bk/interbancarias/posicion', f: [q('desde', 'Desde (AAAA-MM-DD)', 'date'), q('hasta', 'Hasta (AAAA-MM-DD)', 'date')] },
  disputas_ver: { g: 'Interbancario', l: 'Reclamaciones de deudas', m: 'GET', p: 'bk/disputas',
    f: [q('rol', 'Rol (acreedor o deudor)')] },
  disputa_resolver: { g: 'Interbancario', l: 'Resolver una reclamación (banco acreedor)', m: 'POST', p: 'bk/disputas/{id}/resolver', confirm: true,
    f: [p('id', 'Id de la reclamación'), SEL('decision', 'Decisión', ['devolucion', 'rechazada']), NUM('monto', 'Importe a devolver (Pz)', OPT()), { k: 'operador', in: 'body', auto: 'actor' }, EXTRA] },
  // ---- Empresas ----
  empresas_ver:  { g: 'Empresas', l: 'Empresas de la entidad', m: 'GET', p: 'bk/empresas', f: [] },
  empresa_alta: { g: 'Empresas', l: 'Dar de alta una empresa con su titular inicial', m: 'POST', p: 'bk/empresas', idem: true, confirm: true,
    f: [b('nombre', 'Nombre de la empresa', 'text', { req: true, max: 120 }), b('identificador_fiscal', 'Identificador fiscal', 'text', { max: 30 }), DIP_B({ k: 'titular_dip', l: 'DIP del titular inicial' }), b('cuentas', 'IBAN de sus cuentas (comas)', 'list'), EXTRA] },
  empresa_ver:   { g: 'Empresas', l: 'Ficha de una empresa (titulares, cuentas, pasarela)', m: 'GET', p: 'bk/empresas/{id}', f: [p('id', 'Id de la empresa')] },
  empresa_ficha: { g: 'Empresas', l: 'Ficha completa (entidad, organigrama, presupuesto, nóminas)', m: 'GET', p: 'bk/empresas/{id}/ficha', f: [p('id', 'Id de la empresa')] },
  empresa_contrato:{ g: 'Empresas', l: 'Contrato vigente de la empresa', m: 'GET', p: 'bk/empresas/{id}/contrato', f: [p('id', 'Id de la empresa')] },
  empresa_entidad: { g: 'Empresas', l: 'Vincular la entidad institucional (CIP)', m: 'POST', p: 'bk/empresas/{id}/entidad', confirm: true,
    f: [p('id', 'Id de la empresa'), ACTOR, CIP_ENT] },
  empresa_estado: { g: 'Empresas', l: 'Activar, suspender o dar de baja', m: 'POST', p: 'bk/empresas/{id}/estado', confirm: true,
    f: [p('id', 'Id de la empresa'), ACTOR, SEL('estado', 'Estado', ['activa', 'suspendida', 'baja']), b('motivo', 'Motivo', 'text', { req: true, max: 300 })] },
  empresa_pasarela: { g: 'Empresas', l: 'Dar de alta la pasarela de la empresa', m: 'POST', p: 'bk/empresas/{id}/pasarela', confirm: true,
    f: [p('id', 'Id de la empresa'), ACTOR, b('nombre_cliente', 'Nombre del cliente de API', 'text', { req: true, max: 80 }), b('scopes', 'Permisos (comas)', 'list', { req: true }), EXTRA] },
  empresa_rotar: { g: 'Empresas', l: 'Rotar la clave de la pasarela', m: 'POST', p: 'bk/empresas/{id}/pasarela/rotar', confirm: true,
    f: [p('id', 'Id de la empresa'), ACTOR] },
  empresa_titular: { g: 'Empresas', l: 'Dar de alta titular, autorizado o lector', m: 'POST', p: 'bk/empresas/{id}/titulares', confirm: true,
    f: [p('id', 'Id de la empresa'), ACTOR, DIP_B(), SEL('rol', 'Rol', ['titular', 'autorizado', 'lector']), b('motivo', 'Motivo', 'text', { max: 300 })] },
  empresa_cese: { g: 'Empresas', l: 'Dar de baja a un titular', m: 'POST', p: 'bk/empresas/{id}/titulares/cese', confirm: true,
    f: [p('id', 'Id de la empresa'), ACTOR, DIP_B(), b('motivo', 'Motivo', 'text', { req: true, max: 300 })] },
  // ---- Claves de API de la entidad ----
  clientes_ver:  { g: 'Claves de API', l: 'Claves de API de la entidad (sin claves)', m: 'GET', p: 'bk/clientes', f: [] },
  cliente_crear: { g: 'Claves de API', l: 'Crear una clave de API (se muestra una vez)', m: 'POST', p: 'bk/clientes', confirm: true,
    f: [b('nombre', 'Nombre', 'text', { req: true, max: 80 }), b('permisos', 'Permisos (comas)', 'list', { req: true }), NUM('limite', 'Límite de peticiones por minuto', OPT()), EXTRA] },
  cliente_rotar: { g: 'Claves de API', l: 'Rotar una clave de API (la anterior deja de valer)', m: 'POST', p: 'bk/clientes/{id}/rotar', confirm: true, f: [p('id', 'Id de la clave')] },
  cliente_baja:  { g: 'Claves de API', l: 'Desactivar una clave de API', m: 'POST', p: 'bk/clientes/{id}/desactivar', confirm: true, f: [p('id', 'Id de la clave')] },
  webhook_reintentar:{ g: 'Webhooks', l: 'Reintentar una entrega fallida', m: 'POST', p: 'bk/webhooks/entregas/{id}/reintentar', f: [p('id', 'Id de la entrega')] },
  webhook_entregas: { g: 'Webhooks', l: 'Últimas entregas de eventos', m: 'GET', p: 'bk/webhooks/entregas',
    f: [q('estado', 'Estado (opcional)'), q('limite', 'Límite (máx. 200)', 'num')] },
  // ---- Empresas: cuentas, datos y entidad (contrato API) ----
  empresa_cuenta: { g: 'Empresas', l: 'Añadir una cuenta a la empresa', m: 'POST', p: 'bk/empresas/{id}/cuentas', confirm: true,
    f: [p('id', 'Id de la empresa'), ACTOR, IBAN('iban', 'IBAN de la cuenta')] },
  empresa_datos: { g: 'Empresas', l: 'Corregir nombre e identificador de la empresa', m: 'PUT', p: 'bk/empresas/{id}/datos', confirm: true,
    f: [p('id', 'Id de la empresa'), ACTOR, b('nombre', 'Nombre', 'text', { max: 120 }), b('identificador_fiscal', 'Identificador (CIP)', 'text', { max: 40 }), EXTRA] },
  empresa_asegurar: { g: 'Empresas', l: 'Crear o reutilizar la entidad institucional', m: 'POST', p: 'bk/empresas/{id}/asegurar-entidad', confirm: true,
    f: [p('id', 'Id de la empresa')] },
  empresa_entidad_crear: { g: 'Empresas', l: 'Crear la entidad institucional sobre una cuenta', m: 'POST', p: 'bk/empresas/{id}/entidad/crear', confirm: true,
    f: [p('id', 'Id de la empresa'), ACTOR, IBAN('iban', 'IBAN de una cuenta de la empresa'), b('nombre', 'Nombre de la entidad', 'text', { req: true, max: 120 }), EXTRA] },
  // ---- Complementos de actividad y nómina por empresa ----
  complementos_ver:{ g: 'Complementos y recibos', l: 'Catálogo de complementos de una empresa', k: ['institucional'], m: 'GET', p: 'bk/empresas/{id}/complementos', f: [p('id', 'Id de la empresa')] },
  complemento_crear: { g: 'Complementos y recibos', l: 'Crear un complemento de actividad', m: 'POST', p: 'bk/empresas/{id}/complementos', confirm: true, k: ['institucional'],
    f: [p('id', 'Id de la empresa'), ACTOR, b('codigo', 'Código', 'text', { req: true, max: 40 }), b('nombre', 'Nombre', 'text', { req: true, max: 120 }), SEL('tipo', 'Tipo', ['fijo', 'variable']), NUM('importe_base', 'Importe base (Pz)'), EXTRA] },
  complemento_asignar: { g: 'Complementos y recibos', l: 'Asignar un complemento a un contrato', m: 'POST', p: 'bk/empresas/{id}/complementos/asignaciones', confirm: true, k: ['institucional'],
    f: [p('id', 'Id de la empresa'), ACTOR, b('retribucion', 'Retribución o contrato (id)', 'text', { req: true }), b('complemento', 'Complemento (id)', 'text', { req: true }), NUM('importe', 'Importe propio (Pz)', OPT()), b('desde', 'Desde (AAAA-MM-DD)', 'date', { req: true }), b('motivo', 'Motivo', 'text', { max: 300 }), EXTRA] },
  complemento_retirar: { g: 'Complementos y recibos', l: 'Retirar un complemento de un contrato', m: 'POST', p: 'bk/empresas/{id}/complementos/asignaciones/{asig}/retirar', confirm: true, k: ['institucional'],
    f: [p('id', 'Id de la empresa'), p('asig', 'Id de la asignación'), ACTOR, b('hasta', 'Vigente hasta (AAAA-MM-DD)', 'date', { req: true })] },
  nomina_conceptos:{ g: 'Complementos y recibos', l: 'Conceptos de nómina de un periodo', k: ['institucional'], m: 'GET', p: 'bk/empresas/{id}/nomina/conceptos', f: [p('id', 'Id de la empresa'), q('periodo', 'Periodo (AAAA-MM)', 'period', { req: true })] },
  nomina_recibos:{ g: 'Complementos y recibos', l: 'Recibos pagados de un periodo (salario y complementos)', k: ['institucional'], m: 'GET', p: 'bk/empresas/{id}/nomina/recibos', f: [p('id', 'Id de la empresa'), q('periodo', 'Periodo (AAAA-MM)', 'period', { req: true }), q('dip', 'DIP de la persona (vacío = todos)', 'text')] },
  // ---- Convocatorias de empresa y subvenciones ----
  conv_lista:    { g: 'Subvenciones y bonos', l: 'Convocatorias de una empresa', m: 'GET', p: 'bk/empresas/{id}/convocatorias', f: [p('id', 'Id de la empresa')] },
  conv_abrir: { g: 'Subvenciones y bonos', l: 'Abrir una convocatoria', m: 'POST', p: 'bk/empresas/{id}/convocatorias', confirm: true,
    f: [p('id', 'Id de la empresa'), ACTOR, b('nombre', 'Nombre', 'text', { req: true, max: 120 }), SEL('tipo', 'Tipo', ['subvencion', 'bono']), NUM('importe', 'Importe total (Pz)'), b('desde', 'Desde (AAAA-MM-DD)', 'date'), b('hasta', 'Hasta (AAAA-MM-DD)', 'date'), b('caduca', 'Caducidad', 'date'), b('dirigida_a', 'Dirigida a', 'text', { max: 200 }), IBAN('cuenta_fondos', 'Cuenta de fondos', OPT()), EXTRA] },
  conv_conceder: { g: 'Subvenciones y bonos', l: 'Conceder dentro de una convocatoria', m: 'POST', p: 'bk/empresas/{id}/convocatorias/{conv}/concesiones', confirm: true, idem: true,
    f: [p('id', 'Id de la empresa'), p('conv', 'Id de la convocatoria'), ACTOR, b('beneficiary', 'Beneficiario (IBAN o DIP)', 'text', { req: true, max: 60 }), NUM('amount', 'Importe (Pz)'), b('caduca', 'Caducidad', 'date'), EXTRA] },
  conv_cerrar:   { g: 'Subvenciones y bonos', l: 'Cerrar una convocatoria', m: 'POST', p: 'bk/empresas/{id}/convocatorias/{conv}/cerrar', confirm: true, f: [p('id', 'Id de la empresa'), p('conv', 'Id de la convocatoria'), ACTOR] },
  conv_reautorizar: { g: 'Subvenciones y bonos', l: 'Decidir si lo recuperado se vuelve a autorizar', m: 'POST', p: 'bk/convocatorias/{id}/reautorizacion', confirm: true,
    f: [p('id', 'Id de la convocatoria'), ACTOR, SEL('reautoriza_recuperados', 'Volver a autorizar lo recuperado', ['si', 'no'], { bool: true })] },
  subv_crear: { g: 'Subvenciones y bonos', l: 'Crear una subvención o bono', m: 'POST', p: 'bk/subvenciones', confirm: true, idem: true,
    f: [ACTOR, b('program', 'Programa (id)', 'text', { req: true }), b('beneficiary', 'Beneficiario (IBAN o DIP)', 'text', { req: true, max: 60 }), NUM('amount', 'Importe (Pz)'), b('convocatoria', 'Convocatoria (id)', 'text'), b('caduca', 'Caducidad', 'date'), EXTRA] },
  subv_informe:  { g: 'Subvenciones y bonos', l: 'Informe de justificación de una subvención', m: 'GET', p: 'bk/subvenciones/{id}/informe', f: [p('id', 'Id de la subvención')] },
  subv_revertir: { g: 'Subvenciones y bonos', l: 'Revertir un abono o toda la subvención', m: 'POST', p: 'bk/subvenciones/{id}/revertir', idem: true, confirm: true, typed: 'REVERTIR',
    f: [p('id', 'Id de la subvención'), ACTOR, b('motivo', 'Motivo', 'text', { req: true, max: 300, min: 10 }), b('justificacion', 'Justificación', 'text', { max: 500 })] },
  // ---- Joven, avisos, Justicia, PostBecas, selector y ventana de pago ----
  joven_cuenta_dip: { g: 'Placeta Joven', l: 'Cuenta Joven de una persona', m: 'GET', p: 'bk/joven/cuentas',
    f: [q('dip', 'DIP de la persona', 'text', { req: true })] },
  joven_abrir: { g: 'Placeta Joven', l: 'Abrir cuenta Joven', m: 'POST', p: 'bk/joven/cuentas', confirm: true,
    f: [DIP_B(), b('fecha_nacimiento', 'Fecha de nacimiento', 'date', { req: true })] },
  joven_ver: { g: 'Placeta Joven', l: 'Consultar cuenta Joven', m: 'GET', p: 'bk/joven/cuentas/{iban}',
    f: [p('iban', 'IBAN')] },
  joven_movs: { g: 'Placeta Joven', l: 'Movimientos de una cuenta Joven', m: 'GET', p: 'bk/joven/cuentas/{iban}/movimientos',
    f: [p('iban', 'IBAN'), q('desde', 'Desde', 'date'), q('hasta', 'Hasta', 'date'), q('limite', 'Límite (máx. 200)', 'num')] },
  joven_congelar: { g: 'Placeta Joven', l: 'Congelar o descongelar cuenta Joven', m: 'POST', p: 'bk/joven/cuentas/{iban}/congelar', confirm: true,
    f: [p('iban', 'IBAN'), SEL('congelada', 'Congelada', ['si', 'no'], { bool: true }), b('motivo', 'Motivo (mín. 10 al congelar)', 'text', { max: 300 })] },
  joven_pago: { g: 'Placeta Joven', l: 'Comprar en comercio Joven', m: 'POST', p: 'bk/joven/pagos', idem: true, confirm: true,
    f: [DIP_B(), IBAN('comercio_iban', 'IBAN del comercio'), NUM('importe', 'Importe (Pz)'), b('concepto', 'Concepto', 'text', { req: true, max: 140 })] },
  joven_recarga: { g: 'Placeta Joven', l: 'Recargar cuenta Joven', m: 'POST', p: 'bk/joven/recargas', idem: true, confirm: true,
    f: [IBAN('origen_iban', 'IBAN de origen'), DIP_B(), NUM('importe', 'Importe (Pz)'), b('concepto', 'Concepto', 'text', { max: 140 })] },
  joven_comercios: { g: 'Placeta Joven', l: 'Comercios Joven', m: 'GET', p: 'bk/joven/comercios',
    f: [] },
  joven_promover: { g: 'Placeta Joven', l: 'Pasar cuenta Junior a Joven', m: 'POST', p: 'bk/joven/promociones', confirm: true,
    f: [DIP_B()] },
  avisos_ver: { g: 'Avisos a clientes', l: 'Avisos pendientes de clientes', m: 'GET', p: 'bk/avisos',
    f: [] },
  aviso_acuse: { g: 'Avisos a clientes', l: 'Acusar recibo de un aviso', m: 'POST', p: 'bk/avisos/{id}/acuse', confirm: true,
    f: [p('id', 'Id del aviso')] },
  just_sanciones: { g: 'Justicia', l: 'Sanciones de una persona', m: 'GET', p: 'justicia/sanciones', dom: true,
    f: [q('dip', 'DIP de la persona', 'text', { req: true })] },
  just_sancion: { g: 'Justicia', l: 'Detalle de una sanción', m: 'GET', p: 'justicia/sanciones/{id}', dom: true,
    f: [p('id', 'Id de la sanción')] },
  just_deudas: { g: 'Justicia', l: 'Deudas de una persona', m: 'GET', p: 'justicia/deudas', dom: true,
    f: [q('dip', 'DIP de la persona', 'text', { req: true })] },
  just_denuncia: { g: 'Justicia', l: 'Registrar denuncia', m: 'POST', p: 'justicia/denuncias', confirm: true, dom: true,
    f: [b('sancion', 'Sanción (id)', 'text', { req: true }), DIP_B(), b('texto', 'Texto de la denuncia', 'text', { req: true, max: 2000, min: 10 })] },
  beca_ver: { g: 'PostBecas', l: 'Fondos PostBecas', m: 'GET', p: 'bk/postbecas',
    f: [q('cip', 'CIP (opcional)'), q('curso', 'Curso (opcional)')] },
  beca_crear: { g: 'PostBecas', l: 'Crear fondo y reservar dotación', m: 'POST', p: 'bk/postbecas', idem: true, confirm: true,
    f: [b('cip', 'CIP de la entidad (vacío = la tuya)', 'text', { max: 40, defcip: true }), ACTOR, b('nombre', 'Nombre', 'text', { req: true, max: 120 }), b('curso', 'Curso', 'text', { req: true, max: 40 }), NUM('minimo', 'Mínimo (Pz)'), NUM('maximo', 'Máximo (Pz)'), NUM('dotacion', 'Dotación (Pz)'), b('caduca', 'Caducidad', 'date'), b('pago', 'Forma de pago', 'text', { max: 40 }), b('fecha_pago', 'Fecha de pago', 'date'), EXTRA] },
  beca_fondo: { g: 'PostBecas', l: 'Consultar un fondo', m: 'GET', p: 'bk/postbecas/{id}',
    f: [p('id', 'Id del fondo')] },
  beca_ampliar: { g: 'PostBecas', l: 'Ampliar dotación', m: 'POST', p: 'bk/postbecas/{id}/ampliar', idem: true, confirm: true,
    f: [p('id', 'Id del fondo'), ACTOR, NUM('importe', 'Importe (Pz)')] },
  beca_cerrar: { g: 'PostBecas', l: 'Cerrar un fondo', m: 'POST', p: 'bk/postbecas/{id}/cerrar', confirm: true,
    f: [p('id', 'Id del fondo'), ACTOR] },
  beca_caducidad: { g: 'PostBecas', l: 'Fijar o quitar caducidad', m: 'POST', p: 'bk/postbecas/{id}/caducidad', confirm: true,
    f: [p('id', 'Id del fondo'), ACTOR, b('caduca', 'Caducidad (vacío = quitar)', 'date')] },
  beca_pago: { g: 'PostBecas', l: 'Fijar forma de pago', m: 'POST', p: 'bk/postbecas/{id}/pago', confirm: true,
    f: [p('id', 'Id del fondo'), ACTOR, b('pago', 'Forma de pago', 'text', { req: true, max: 40 }), EXTRA] },
  beca_benefs: { g: 'PostBecas', l: 'Beneficiarios de un fondo', m: 'GET', p: 'bk/postbecas/{id}/beneficiarios',
    f: [p('id', 'Id del fondo'), q('limite', 'Límite', 'num'), q('desde', 'Desde')] },
  beca_inscribir: { g: 'PostBecas', l: 'Inscribir beneficiario', m: 'POST', p: 'bk/postbecas/{id}/beneficiarios', confirm: true,
    f: [p('id', 'Id del fondo'), ACTOR, DIP_B(), IBAN('iban', 'IBAN'), NUM('importe', 'Importe (Pz)'), b('referencia', 'Referencia', 'text', { max: 80 })] },
  beca_benef: { g: 'PostBecas', l: 'Consultar beneficiario y emisiones', m: 'GET', p: 'bk/postbecas/{id}/beneficiarios/{ben}',
    f: [p('id', 'Id del fondo'), p('ben', 'Id del beneficiario')] },
  beca_modificar: { g: 'PostBecas', l: 'Modificar importe de un beneficiario', m: 'PATCH', p: 'bk/postbecas/{id}/beneficiarios/{ben}', confirm: true,
    f: [p('id', 'Id del fondo'), p('ben', 'Id del beneficiario'), ACTOR, NUM('importe', 'Nuevo importe (Pz)'), b('motivo', 'Motivo', 'text', { req: true, max: 300 })] },
  beca_baja: { g: 'PostBecas', l: 'Dar de baja un beneficiario', m: 'DELETE', p: 'bk/postbecas/{id}/beneficiarios/{ben}', confirm: true,
    f: [p('id', 'Id del fondo'), p('ben', 'Id del beneficiario'), ACTOR] },
  beca_emitir: { g: 'PostBecas', l: 'Emitir o programar PostBeca', m: 'POST', p: 'bk/postbecas/{id}/beneficiarios/{ben}/emitir', idem: true, confirm: true,
    f: [p('id', 'Id del fondo'), p('ben', 'Id del beneficiario'), ACTOR, NUM('importe', 'Importe (Pz)', OPT()), b('fecha', 'Fecha (para programar)', 'date'), b('modulo', 'Módulo', 'text', { max: 80 }), EXTRA] },
  beca_cancelar_prog: { g: 'PostBecas', l: 'Cancelar emisión programada', m: 'DELETE', p: 'bk/postbecas/{id}/beneficiarios/{ben}/programadas/{prog}', confirm: true,
    f: [p('id', 'Id del fondo'), p('ben', 'Id del beneficiario'), p('prog', 'Id de la programación'), ACTOR] },
  beca_abandono: { g: 'PostBecas', l: 'Devolver la beca por abandono', m: 'POST', p: 'bk/postbecas/{id}/beneficiarios/{ben}/abandono', idem: true, confirm: true, typed: 'DEVOLVER',
    f: [p('id', 'Id del fondo'), p('ben', 'Id del beneficiario'), ACTOR, b('detalle', 'Detalle', 'text', { req: true, max: 500, min: 10 })] },
  beca_finalizar: { g: 'PostBecas', l: 'Liquidación final', m: 'POST', p: 'bk/postbecas/{id}/beneficiarios/{ben}/finalizar', idem: true, confirm: true,
    f: [p('id', 'Id del fondo'), p('ben', 'Id del beneficiario'), ACTOR, NUM('importe', 'Importe final (Pz, opcional)', OPT())] },
  selector_crear: { g: 'Selector de cuenta', l: 'Pedir a un cliente que elija una cuenta', m: 'POST', p: 'bk/selector', confirm: true, k: ['institucional'],
    f: [b('placetaid_token', 'Token de PlacetaID del cliente', 'text', { req: true, max: 2000 }), b('origen', 'Origen aprobado (https)', 'origin', { req: true, max: 200 }), b('finalidad', 'Finalidad', 'text', { req: true, max: 200 }), b('tipos', 'Tipos de cuenta (comas)', 'list'), DIP_B()] },
  selector_ver: { g: 'Selector de cuenta', l: 'Recoger la cuenta elegida', m: 'GET', p: 'bk/selector/{id}',
    f: [p('id', 'Id de la solicitud'), { k: 'x-dip', l: 'DIP del cliente', t: 'text', in: 'header', req: true }] },
  ventana_ver: { g: 'Ventana de pago', l: 'Estado público de un pago (por su token)', m: 'GET', p: '../checkout/{token}', public: true,
    f: [p('token', 'Token de la ventana de pago')] },
  ventana_cancelar: { g: 'Ventana de pago', l: 'Cancelar un pago pendiente (por su token)', m: 'POST', p: '../checkout/{token}/cancelar', public: true, confirm: true,
    f: [p('token', 'Token de la ventana de pago')] },
}

/** Autorización/contrato que hay que leer y firmar antes de cada alta (ver lib/contract.js, tipos de CLAUSES). */
const AUTH = {
  empresa: ['empresa_alta', 'empresa_cuenta', 'empresa_datos', 'empresa_asegurar', 'empresa_entidad', 'empresa_entidad_crear', 'empresa_titular', 'empresa_cese', 'empresa_pasarela', 'empresa_estado'],
  clave: ['cliente_crear', 'cliente_rotar', 'cliente_baja', 'webhook_alta', 'webhook_rotar', 'webhook_baja', 'empresa_rotar', 'origen_pedir'],
  subvencion: ['beca_crear', 'beca_ampliar', 'beca_cerrar', 'beca_caducidad', 'beca_pago', 'beca_inscribir', 'beca_modificar', 'beca_baja', 'beca_emitir', 'beca_cancelar_prog', 'beca_abandono', 'beca_finalizar', 'prog_crear', 'conc_crear', 'conv_abrir', 'conv_conceder', 'conv_cerrar', 'conv_reautorizar', 'subv_crear', 'subv_revertir', 'just_pagar', 'pol_crear'],
  nfc: ['nfc_fijar'],
  gestion: ['joven_abrir', 'joven_congelar', 'joven_promover', 'just_denuncia', 'selector_crear', 'org_unidad', 'org_puesto', 'org_nombrar', 'org_cesar', 'org_permiso', 'org_cerrar', 'pres_fijar', 'pres_reasignar', 'presup_plan', 'fondo_crear', 'retrib_fijar', 'tarea_registrar', 'complemento_crear', 'complemento_asignar', 'complemento_retirar', 'tasa_crear', 'cuenta_crear', 'vincular', 'nomina_pagar', 'gasto_proponer', 'restr_fijar'],
}
for (const [kind, ids] of Object.entries(AUTH)) for (const id of ids) if (OPS[id]) OPS[id].auth = kind

/** Tipos de cuenta para los que existe cada operación (por defecto, solo la cuenta institucional = la entidad). */
// Gestión interna que también hace una empresa sobre SU propia organización (la cuenta fija el CIP en el servidor).
export const GRUPOS_EMPRESA = ['Organigrama', 'Presupuestos', 'Gastos', 'Recurrentes', 'Solicitudes', 'Tareas', 'Retribuciones', 'Nóminas']
for (const o of Object.values(OPS)) if (!o.k && GRUPOS_EMPRESA.includes(o.g)) o.k = ['institucional', 'empresa']
export const kindsOf = (o) => o.k || ['institucional']
const enEntidad = (kind) => kind === 'institucional'

/** Lo que ve el navegador para una cuenta de este tipo: sin rutas internas, sin campos automáticos y sin los `own`. */
export const catalogoPublico = (kind) => Object.entries(OPS).filter(([, o]) => kindsOf(o).includes(kind)).map(([id, o]) => ({
  id, g: o.g, l: o.l, m: o.m, idem: !!o.idem, confirm: !!o.confirm, typed: o.typed || null, auth: o.auth || null,
  f: o.f.filter((x) => !x.auto && !(x.own && !enEntidad(kind))).map(({ k, l, t, req, opts, max, min, nfc }) => ({ k, l, t, req: !!req, opts: opts || null, max: max || null, min: min || null, nfc: !!nfc })),
}))

const RESERVADOS = /^(cip|dip_actor|accion|__proto__|constructor|prototype)$/i
const DATE = /^\d{4}-\d{2}-\d{2}$/
const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/

/** Valida y construye { path, query, body } para el banco. Devuelve { error } o { path, query, body }. */
export function construir(opId, valores, { cip, actor, iban, kind }) {
  const o = OPS[opId]
  if (!o || !kindsOf(o).includes(kind)) return { error: 'Operación no disponible para este tipo de cuenta.' }
  const v = valores && typeof valores === 'object' ? valores : {}
  let path = o.p, query = {}, body = {}
  const headers = {}
  let extra = null

  for (const f of o.f) {
    if (f.t === 'json' && f.k === 'extra') { extra = v.extra; continue }
    let val
    if (f.auto === 'cip') { if (!cip) return { error: enEntidad(kind) ? 'Falta configurar ENTIDAD_CIP en el servidor.' : 'Esta empresa no tiene una entidad vinculada. La entidad debe vincularla (Empresas → Vincular la entidad institucional).' }; val = cip }
    else if (f.auto === 'const') val = f.v
    else if (f.own && !enEntidad(kind)) val = iban
    else if (f.auto === 'actor') { if (!actor) return { error: 'Tu DIP de operador no está en la sesión. Vuelve a entrar.' }; val = actor }
    else {
      val = v[f.k]
      if (typeof val === 'string') val = val.trim()
      const vacio = val === undefined || val === null || val === ''
      if (vacio && f.defcip && cip) { body[f.k] = cip; continue }
      if (vacio) { if (f.req) return { error: `Falta: ${f.l}.` }; continue }
      if (f.t === 'num') { const n = toNumber(val); if (!Number.isFinite(n)) return { error: `${f.l} no es un número.` }; val = n }
      else if (f.t === 'iban') { val = normIban(val); if (!isIban(val)) return { error: `${f.l} no es un IBAN válido.` } }
      else if (f.t === 'color') { if (!/^#[0-9a-fA-F]{6}$/.test(val)) return { error: `${f.l} debe ser un color #RRGGBB.` } }
      else if (f.t === 'origin') { let u; try { u = new URL(val) } catch { return { error: `${f.l} no es una URL válida.` } } if (u.protocol !== 'https:' && u.hostname !== 'localhost') return { error: `${f.l} debe ser https.` }; val = u.origin }
      else if (f.t === 'date') { if (!DATE.test(val)) return { error: `${f.l} debe tener formato AAAA-MM-DD.` } }
      else if (f.t === 'period') { if (!PERIOD.test(val)) return { error: `${f.l} debe tener formato AAAA-MM.` } }
      else if (f.t === 'sel') { if (!(f.opts || []).includes(val)) return { error: `${f.l}: valor no válido.` }; if (f.bool) val = val === 'si' }
      else if (f.t === 'list') { val = String(val).split(',').map((x) => cleanText(x, 80)).filter(Boolean).slice(0, 50); if (!val.length) { if (f.req) return { error: `Falta: ${f.l}.` }; continue } }
      else if (f.t === 'text') {
        if (f.defcip && !/^[A-Za-z0-9_-]{3,40}$/.test(val)) return { error: `${f.l} no es válido.` }
        val = cleanText(String(val), f.max || 200); if (!val) { if (f.req) return { error: `Falta: ${f.l}.` }; continue }
        if (f.min && val.length < f.min) return { error: `${f.l}: escribe al menos ${f.min} caracteres.` }
        if (/^(url_|logo_url$|enlace$)/.test(f.k) && !/^https:\/\/[^\s]+$/.test(val)) return { error: `${f.l} debe ser una URL https.` }
      }
    }
    if (f.in === 'path') {
      const s = String(f.k === 'iban' ? normIban(val) : val)
      if (f.k === 'token' ? !/^[A-Za-z0-9_.-]{16,200}$/.test(s) : !isSegment(s)) return { error: `${f.l}: identificador no válido.` }
      path = path.replace('{' + f.k + '}', encodeURIComponent(s))
    } else if (f.in === 'header') { if (!/^[A-Za-z0-9 _.-]{1,60}$/.test(String(val))) return { error: `${f.l}: valor no válido.` }; headers[f.k] = String(val) }
    else if (f.in === 'query') query[f.k] = val
    else body[f.k] = val
  }
  if (extra !== undefined && extra !== null && String(extra).trim() !== '') {
    let e
    try { e = typeof extra === 'string' ? JSON.parse(extra) : extra } catch { return { error: 'Los campos adicionales deben ser JSON válido.' } }
    if (!e || typeof e !== 'object' || Array.isArray(e)) return { error: 'Los campos adicionales deben ser un objeto JSON.' }
    // `extra` nunca puede aportar un campo declarado (aunque vaya vacío: se saltaría su validación) ni uno que decide el servidor.
    const declarados = new Set(o.f.filter((f) => f.k !== 'extra').map((f) => f.k))
    for (const [k, val] of Object.entries(e)) {
      if (declarados.has(k) || RESERVADOS.test(k) || (!enEntidad(kind) && /iban|cip|dip_actor/i.test(k))) return { error: `El campo «${k}» no se puede enviar en los campos adicionales.` }
      if (!(k in body) && !(k in query)) body[k] = val
    }
  }
  return { path, query, headers, body: o.m === 'GET' || (o.m === 'DELETE' && !Object.keys(body).length) ? null : body }
}
