// Contratos y autorizaciones generados con los datos reales de cada alta. PLANTILLAS: la entidad debe sustituir
// los textos de las cláusulas por los aprobados por su asesoría jurídica (el resto —datos, huella, aceptación— ya está).
// Se usa en: contratación de cuentas/tarjetas/productos y préstamos, órdenes de pago programadas, compra de diseños,
// alta NFC, y en las altas de gestión de entidad (empresas, titulares, pasarela, claves, webhooks, programas, reglas…).
import { eur, fmtDate, facts, pick } from './shape'

const SKIP = ['id', 'codigo', 'code', 'nombre', 'name', 'titulo', 'descripcion', 'description', 'activo', 'active']

/** Tipo de producto del catálogo: tarjeta, cuenta o préstamo. Todo va en la misma lista de productos bancarios. */
export const isCardProduct = (p) => /tarjeta|card|d[eé]bito|cr[eé]dito|prepago|\btar-/i.test([p?.tipo, p?.type, p?.categoria, p?.nombre, p?.name, p?.codigo, p?.code].filter(Boolean).join(' '))
export const isAccountProduct = (p) => !isCardProduct(p) && /cuenta|account|ahorro|corriente|junior|joven|dep[oó]sito|\bcta-/i.test([p?.tipo, p?.type, p?.categoria, p?.nombre, p?.name, p?.codigo, p?.code].filter(Boolean).join(' '))
export const productKind = (p) => p?.loan ? 'prestamo' : isCardProduct(p) ? 'tarjeta' : p?.std || isAccountProduct(p) ? 'cuenta' : 'otro'
export const KIND_NAME = { cuenta: 'Cuenta', tarjeta: 'Tarjeta', prestamo: 'Préstamo', otro: 'Producto' }

const partes = (entidad, client, today) => ['1. Partes', `De una parte, ${entidad}, en adelante «la Entidad». De otra, ${client}, en adelante «el Cliente», identificado/a mediante su PlacetaID. Fecha: ${today}.`]
const obligaciones = ['Obligaciones del Cliente', 'El Cliente declara que los datos facilitados son veraces, se compromete a mantenerlos actualizados, a custodiar sus credenciales y a comunicar de inmediato cualquier uso no autorizado.']
const aceptacion = ['Aceptación', 'El Cliente declara haber leído y comprendido este documento y lo acepta mediante la escritura de su nombre completo. La huella digital (SHA-256) y la fecha de aceptación quedan registradas junto a la operación y en la copia que se guarda en Documentos.']
const num = (list) => list.map(([h, t], i) => [`${i + 1}. ${h.replace(/^\d+\.\s*/, '')}`, t])

/** Cláusulas por tipo de autorización (sin la de «Partes», que se antepone siempre). */
const CLAUSES = {
  orden: (c) => [
    ['Objeto', 'El Cliente autoriza a la Entidad a ejecutar la orden de pago descrita en el cuadro de datos, cargando el importe en la cuenta de origen en la fecha indicada y, si es periódica, en cada repetición.'],
    ['Cancelación', 'El Cliente puede cancelar la orden en cualquier momento desde Transferencias → Programadas. La cancelación surte efecto para los cargos aún no ejecutados.'],
    ['Fondos', 'Si en la fecha de ejecución la cuenta no tiene saldo disponible, la orden no se ejecutará y el banco informará del rechazo. La Entidad no está obligada a conceder descubiertos.'],
    ['Verificación del destino', 'El Cliente es responsable de que el IBAN de destino sea el correcto. La Entidad ejecuta la orden según el IBAN indicado.'],
    obligaciones, aceptacion,
  ],
  diseno: () => [
    ['Objeto', 'El Cliente adquiere una licencia de uso personal e intransferible del diseño de tarjeta descrito, aplicable a las tarjetas de la cuenta indicada.'],
    ['Precio y pago', 'El precio es el del cuadro de datos y se carga una sola vez en la cuenta elegida. La compra no se repite al cambiar el diseño entre tarjetas de la misma cuenta.'],
    ['Derechos', 'El diseño sigue siendo propiedad de su autor. No se permite su reventa ni su uso fuera de las tarjetas de La Placeta.'],
    ['Devolución', 'Salvo error de cobro, los diseños digitales adquiridos no son reembolsables. Si crees que hay un error, abre una reclamación.'],
    obligaciones, aceptacion,
  ],
  nfc: () => [
    ['Objeto', 'El Cliente autoriza vincular el identificador NFC indicado a la tarjeta del cuadro de datos para permitir el cobro sin contacto con ella.'],
    ['Custodia', 'El Cliente custodia la tarjeta y su identificador. Si la pierde, debe suspenderla de inmediato desde Tarjetas.'],
    ['Limitaciones', 'La Entidad puede limitar o prohibir el pago por NFC por tipo de tarjeta u operación, y suspender el identificador ante sospecha de uso indebido.'],
    ['Responsabilidad', 'Los cargos realizados por NFC con la tarjeta vinculada se consideran autorizados por el titular, salvo que se hayan comunicado como no autorizados tras la suspensión.'],
    obligaciones, aceptacion,
  ],
  empresa: () => [
    ['Objeto', 'Autorización para dar de alta o modificar los datos, titulares, cuentas o servicios de una empresa en la Entidad, con los datos del cuadro.'],
    ['Representación', 'El firmante declara actuar como titular o cotitular de la cuenta desde la que opera y tener facultades para esta operación. Su DIP queda registrado como actor de la operación.'],
    ['Titulares y roles', 'Los roles (titular, autorizado, lector) determinan qué puede hacer cada persona. Dar de alta o de baja a un titular es una decisión que obliga a la empresa.'],
    ['Pasarela de pago', 'La activación de la pasarela supone aceptar sus condiciones: uso de claves solo en servidor, verificación de la firma de los avisos y custodia de los secretos.'],
    obligaciones, aceptacion,
  ],
  clave: () => [
    ['Objeto', 'Autorización para crear, rotar o dar de alta una clave de API, un secreto o un aviso (webhook) de la entidad, con los permisos indicados.'],
    ['Custodia del secreto', 'La clave y el secreto se muestran una sola vez. El Cliente los guardará solo en el servidor (variables de entorno o gestor de secretos), nunca en el navegador, en una app ni en un repositorio.'],
    ['Permisos mínimos', 'Se conceden solo los permisos necesarios. Cualquier uso de la clave se atribuye a la entidad; ante una sospecha de filtración debe rotarse de inmediato.'],
    ['Avisos', 'Las URL de aviso deben ser https y el Cliente debe verificar la firma de cada entrega y tratar los eventos de forma idempotente.'],
    obligaciones, aceptacion,
  ],
  subvencion: () => [
    ['Objeto', 'Autorización para crear un programa, convocatoria, concesión o bono con fondos de la entidad, en las condiciones del cuadro de datos.'],
    ['Reserva de fondos', 'Al conceder se reserva el importe indicado. No se puede conceder a cuentas de la propia empresa y los bonos exigen fecha de caducidad.'],
    ['Justificación y reintegro', 'El beneficiario debe justificar el gasto en los plazos fijados. Los importes no justificados o mal aplicados podrán revertirse con motivo expreso.'],
    ['Separación de funciones', 'Quien concede o autoriza una retribución o ayuda no puede ejecutar el pago de esa misma operación.'],
    obligaciones, aceptacion,
  ],
  gestion: () => [
    ['Objeto', 'Autorización para dar de alta o modificar el elemento de gestión descrito en el cuadro de datos (unidad, puesto, regla, tasa, presupuesto, retribución, complemento, nómina u otro).'],
    ['Facultad del firmante', 'El firmante declara ser titular o cotitular de la cuenta activa y actuar dentro de sus facultades. Su DIP queda registrado como actor y la separación de funciones la aplica el banco.'],
    ['Efectos', 'La operación tiene efectos reales. Los cambios que mueven dinero o permisos solo pueden corregirse con una operación posterior y quedan registrados.'],
    obligaciones, aceptacion,
  ],
  datos: () => [
    ['Objeto', 'El Cliente solicita una copia de sus datos personales (acceso y portabilidad) tratados por la Entidad.'],
    ['Custodia', 'El archivo contiene datos personales y financieros. El Cliente es responsable de guardarlo en un lugar seguro y no compartirlo.'],
    aceptacion,
  ],
  disputa: () => [
    ['Objeto', 'El Cliente presenta una reclamación sobre una deuda pagada, dentro del plazo de 60 días desde su vencimiento.'],
    ['Veracidad', 'El Cliente declara que los hechos descritos son ciertos. Una reclamación infundada puede ser rechazada por el banco acreedor.'],
    ['Resolución', 'La reclamación la resuelve el banco acreedor. Hasta entonces, el estado se consulta en Planes y ayudas → Reclamaciones.'],
    aceptacion,
  ],
}

const TITLES = { orden: 'Autorización de orden de pago', diseno: 'Condiciones de compra de diseño', nfc: 'Autorización de alta NFC', empresa: 'Autorización de alta de empresa o titulares', clave: 'Autorización de claves de API y avisos', subvencion: 'Autorización de subvención o bono', gestion: 'Autorización de alta de gestión', datos: 'Solicitud de copia de datos', disputa: 'Declaración de reclamación' }

/** Autorización genérica (no es un producto): { kind, rows: [[etiqueta, valor]], title? }. */
export function buildAuth({ kind, bank, client, rows = [], title, subject }) {
  const today = fmtDate(new Date(), { day: 'numeric', month: 'long', year: 'numeric' })
  const entidad = bank?.nombre ? `${bank.nombre}${bank.codigo ? ' (entidad ' + bank.codigo + ')' : ''}` : 'la entidad'
  const t = (title || TITLES[kind] || 'Autorización') + (subject ? ': ' + subject : '')
  const clauses = [partes(entidad, client, today), ...num((CLAUSES[kind] || CLAUSES.gestion)({ client }))]
  const text = [t, ...rows.map(([k, v]) => `${k}: ${v}`), ...clauses.map(([h, x]) => `${h}\n${x}`)].join('\n')
  return { title: t, rows, clauses, text, date: today, kind }
}

export function buildContract({ kind, bank, client, product, data, cuenta }) {
  if (CLAUSES[kind]) return buildAuth({ kind, bank, client, rows: data?.rows || [], subject: data?.subject })
  const today = fmtDate(new Date(), { day: 'numeric', month: 'long', year: 'numeric' })
  const entidad = bank?.nombre ? `${bank.nombre}${bank.codigo ? ' (entidad ' + bank.codigo + ')' : ''}` : 'la entidad'
  const pk = kind === 'producto' ? productKind(product) : kind
  const pname = product ? pick(product, ['nombre', 'name', 'titulo'], 'Producto') : pk === 'prestamo' ? 'Préstamo personal' : 'Cuenta personal estándar'
  const title = pk === 'prestamo' ? 'Solicitud y contrato de préstamo' : pk === 'tarjeta' ? 'Contrato de tarjeta: ' + pname : pk === 'otro' ? 'Contrato de producto: ' + pname : 'Contrato de apertura: ' + pname
  const rows = [['Producto', pname], ['Tipo', KIND_NAME[pk] || 'Producto']]
  if (product?.codigo || product?.code) rows.push(['Código', product.codigo || product.code])
  if (pk === 'tarjeta') rows.push(['Cuenta asociada', cuenta || '-'])
  if (pk === 'cuenta') rows.push(['Nombre de la cuenta', data.nombre])
  if (pk === 'prestamo') rows.push(['Importe solicitado', eur(data.importe)], ['Número de cuotas', String(data.cuotas)], ['Finalidad', data.motivo || 'No indicada'])
  if (product) rows.push(...facts(product, SKIP, 'PZ').map(([k, v]) => [k, v]))
  const desc = product ? pick(product, ['descripcion', 'description'], '') : ''

  const CL = [
    partes(entidad, client, today),
    ['2. Objeto', pk === 'prestamo'
      ? 'El Cliente solicita a la Entidad un préstamo con las condiciones indicadas en el cuadro de datos. La concesión queda sujeta al análisis y a la aprobación de la Entidad; hasta entonces la solicitud permanece pendiente y no genera obligación de concesión.'
      : `El presente contrato regula la apertura y el uso del producto «${pname}».${desc ? ' ' + desc : ''} ${product ? 'El producto se activa al aceptar este contrato, salvo que requiera comprobaciones de la Entidad, en cuyo caso queda pendiente.' : ''}`.trim()],
    ['3. Condiciones del producto', 'Las condiciones económicas y características del producto son las del cuadro de datos de este documento, vigentes en la fecha de aceptación. Cualquier modificación posterior se comunicará al Cliente con antelación.'],
    ...(pk === 'tarjeta' ? [['4. Uso de la tarjeta', 'La tarjeta queda asociada a la cuenta indicada y se carga contra su saldo disponible. El Cliente puede suspenderla o reactivarla desde Tarjetas, y debe suspenderla de inmediato si la pierde. El pago por NFC solo está disponible en la app móvil y puede ser limitado por la Entidad.']] : pk === 'cuenta' ? [['4. Uso de la cuenta', 'La cuenta se abre a nombre del Cliente. Puede haber un máximo de cuentas personales por entidad y la Entidad puede suspenderla ante un uso indebido.']] : [['4. Obligaciones del Cliente', obligaciones[1]]]),
    ...(pk === 'tarjeta' || pk === 'cuenta' ? [['5. Obligaciones del Cliente', obligaciones[1]]] : []),
    [(pk === 'tarjeta' || pk === 'cuenta' ? '6' : '5') + '. Duración y baja', 'El contrato tiene duración indefinida, salvo que el producto establezca otra cosa. El Cliente puede solicitar la baja en cualquier momento, sin perjuicio de las obligaciones pendientes.'],
    [(pk === 'tarjeta' || pk === 'cuenta' ? '7' : '6') + '. Aceptación', aceptacion[1]],
  ]
  const text = [title, ...rows.map(([k, v]) => `${k}: ${v}`), ...CL.map(([h, t]) => `${h}\n${t}`)].join('\n')
  return { title, rows, clauses: CL, text, date: today, kind: pk }
}

export async function sha256(text) {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
  } catch { let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) | 0; return ('00000000' + (h >>> 0).toString(16)).repeat(8) }
}
export const fold = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
