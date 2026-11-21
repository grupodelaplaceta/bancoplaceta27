// Contenido del centro de ayuda y de los textos legales. Es texto estático: se usa tanto dentro de la app como en las páginas públicas.
// `cta` son acciones dentro de la app: { label, view?, run?, tab? } (run: 'alta-cuenta' | 'alta-prestamo' | 'transfer').

export const CATEGORIES = [
  { id: 'solicitar', title: 'Solicitar y contratar', icon: 'spark', desc: 'Cuentas, préstamos, bonos y ayudas' },
  { id: 'tarjetas', title: 'Tarjetas y pagos', icon: 'card', desc: 'NFC, diseños y cobros' },
  { id: 'operar', title: 'Operar con seguridad', icon: 'fingerprint', desc: 'Firmar, enviar y errores' },
  { id: 'empresas', title: 'Empresas y entidades', icon: 'building', desc: 'Pasarela, organigrama y presupuestos' },
  { id: 'app', title: 'La app', icon: 'phone', desc: 'Instalar y personalizar' },
]

export const ARTICLES = [
  {
    slug: 'contratar-cuenta', cat: 'solicitar', icon: 'plus', title: 'Contratar una cuenta, una tarjeta u otro producto',
    summary: 'Cuentas, tarjetas y demás productos están en una sola lista: elige, lee el contrato y fírmalo.',
    steps: [
      { t: 'Empieza desde Productos', d: 'En el menú entra en «Productos» y pulsa «Contratar un producto». También puedes pulsar «Contratar» en Inicio.' },
      { t: 'Elige el producto', d: 'Cuentas, tarjetas y préstamos salen en la misma lista; usa los filtros para ver solo un tipo. Toca el que quieras.' },
      { t: 'Revisa tus datos', d: 'Para una cuenta, ponle nombre; para una tarjeta, elige la cuenta a la que se asocia. No pedimos documentos que el banco ya tenga.' },
      { t: 'Lee y acepta el contrato', d: 'Se muestra el contrato completo con los términos y condiciones. Marca la casilla para aceptarlo.' },
      { t: 'Firma con el círculo', d: 'Toca el círculo y espera a que se llene. La cuenta aparece al momento en tu Inicio.' },
    ],
    tips: ['Puedes volver a ver o imprimir el contrato en Documentos → Contratos y autorizaciones.', 'La cuenta personal estándar se abre al momento; el resto de productos quedan pendientes hasta que la entidad los apruebe.'],
    cta: [{ label: 'Contratar una cuenta', run: 'alta-cuenta' }],
    related: ['solicitar-prestamo', 'firmar-operacion', 'terminos'],
  },
  {
    slug: 'solicitar-prestamo', cat: 'solicitar', icon: 'cash', title: 'Solicitar un préstamo',
    summary: 'Indica importe y cuotas, acepta el contrato y sigue el estado.',
    steps: [
      { t: 'Entra en Productos', d: 'Pulsa «Contratar un producto» y elige «Préstamo personal».' },
      { t: 'Indica importe y cuotas', d: 'El importe en Pz y las cuotas (de 1 a 360). Añade el motivo si lo necesitas.' },
      { t: 'Acepta el contrato y firma', d: 'Lee las condiciones, acepta y firma con el círculo.' },
      { t: 'Sigue tu solicitud', d: 'En Planes y ayudas → Solicitudes verás si está pendiente, concedida o denegada.' },
    ],
    tips: ['La entidad resuelve las solicitudes; recibirás un aviso cuando haya novedades.'],
    cta: [{ label: 'Solicitar un préstamo', run: 'alta-prestamo' }, { label: 'Ver mis solicitudes', view: 'plans', tab: 'req' }],
    related: ['contratar-cuenta', 'firmar-operacion'],
  },
  {
    slug: 'solicitar-bono', cat: 'solicitar', icon: 'gift', title: 'Solicitar y reclamar un bono (RBU)',
    summary: 'Reclama tus bonos disponibles con un toque.',
    steps: [
      { t: 'Abre Planes y ayudas', d: 'En el menú entra en «Planes y ayudas» y pulsa la pestaña «RBU».' },
      { t: 'Mira tus bonos', d: 'Cada bono muestra su importe, su estado y su caducidad.' },
      { t: 'Reclámalo', d: 'Pulsa «Reclamar» en el bono disponible. El importe se ingresa en tu cuenta.' },
      { t: 'Comprueba el ingreso', d: 'Aparecerá en Movimientos y recibirás un aviso.' },
    ],
    tips: ['Reclamar dos veces no duplica el ingreso: cada bono se cobra una sola vez.', 'Si un bono no aparece, tu entidad aún no te lo ha concedido.'],
    cta: [{ label: 'Ir a mis bonos', view: 'plans', tab: 'rbu' }],
    related: ['solicitar-subvencion'],
  },
  {
    slug: 'deudas', cat: 'operar', icon: 'cash', title: 'Pagar una deuda o reclamar',
    summary: 'Paga total o parcialmente y, si hay un problema, abre una reclamación a tiempo.',
    steps: [
      { t: 'Abre tus deudas', d: 'En Planes y ayudas entra en la pestaña «Deudas». Verás lo pendiente y el estado de cada una.' },
      { t: 'Paga', d: 'Pulsa «Pagar», elige la cuenta y si pagas todo o una parte. Firma con el círculo. Si se corta la conexión, vuelve a pulsar: no se cobra dos veces.' },
      { t: 'Reclama si algo falla', d: 'Sobre una deuda ya pagada puedes pulsar «Reclamar» durante 60 días desde su vencimiento. Cuenta qué ha pasado, lee la declaración y fírmala.' },
      { t: 'Sigue la reclamación', d: 'Abajo, en «Mis reclamaciones», verás el estado. La resuelve el banco acreedor.' },
    ],
    tips: ['Una reclamación infundada puede ser rechazada.', 'Tu sesión necesita el permiso de mover dinero para pagar y el de reclamar para abrir reclamaciones.'],
    cta: [{ label: 'Ir a mis deudas', view: 'plans', tab: 'debts' }],
    related: ['firmar-operacion', 'codigos-de-error'],
  },
  {
    slug: 'contratos', cat: 'operar', icon: 'doc', title: 'Contratos y autorizaciones',
    summary: 'Cada alta importante pide leer, aceptar y firmar un documento. Aquí guardas la copia.',
    steps: [
      { t: 'Cuándo se pide', d: 'Al contratar un producto, programar un pago, comprar un diseño, dar de alta un NFC, descargar tus datos, reclamar una deuda y en las altas de gestión de empresas y entidades.' },
      { t: 'Cómo se acepta', d: 'Baja hasta el final del texto, marca la casilla y escribe tu nombre completo. Después se envía la operación.' },
      { t: 'Qué queda registrado', d: 'La huella SHA-256 del texto y la fecha de aceptación. En las solicitudes viajan con la petición; siempre queda una copia en Documentos.' },
      { t: 'Recuperarlo', d: 'En Documentos → Contratos y autorizaciones puedes volver a verlo e imprimirlo o guardarlo como PDF.' },
    ],
    tips: ['La copia se guarda en este navegador o app. Si cambias de dispositivo, pídela a tu entidad.'],
    cta: [{ label: 'Ver mis contratos', view: 'documents' }],
    related: ['firmar-operacion', 'terminos'],
  },
  {
    slug: 'solicitar-subvencion', cat: 'solicitar', icon: 'building', title: 'Pedir una subvención o ayuda',
    summary: 'Cómo presentar una solicitud y qué ocurre después.',
    steps: [
      { t: 'Mira las convocatorias', d: 'Tu entidad publica las convocatorias abiertas. Las verás en Planes y ayudas.' },
      { t: 'Presenta la solicitud', d: 'Si tu cuenta es de empresa o de entidad, entra en «Solicitar» → «Subvenciones y ayudas» y rellena la solicitud. Si es una cuenta personal, usa «Solicitudes» en Planes y ayudas o contacta con tu entidad.' },
      { t: 'Firma', d: 'Firma la solicitud con el círculo. Queda registrada con fecha y hora.' },
      { t: 'Justifica el gasto', d: 'Si te la conceden, la entidad puede pedirte justificar el gasto. Se hace desde la misma sección.' },
    ],
    tips: ['Una solicitud firmada no se puede editar: si te equivocas, presenta otra y avisa a tu entidad.'],
    cta: [{ label: 'Abrir Solicitar', view: 'services' }],
    related: ['solicitar-bono', 'organigrama-presupuestos'],
  },
  {
    slug: 'contratar-tarjeta', cat: 'tarjetas', icon: 'card', title: 'Contratar una tarjeta',
    summary: 'Las tarjetas son productos de tu entidad: elige una y asóciala a una cuenta.',
    steps: [
      { t: 'Abre Tarjetas', d: 'Pulsa «Contratar una tarjeta» (o entra en Solicitar → «Contratar una tarjeta»).' },
      { t: 'Elige la tarjeta', d: 'Verás las tarjetas que tu entidad tiene a la venta, con sus condiciones.' },
      { t: 'Elige la cuenta', d: 'Indica a qué cuenta se asocia la tarjeta.' },
      { t: 'Acepta y firma', d: 'Lee el contrato, acepta y firma. La solicitud queda pendiente hasta que la entidad la apruebe.' },
      { t: 'Actívala y personalízala', d: 'Cuando aparezca en Mis tarjetas puedes suspenderla, ponerle un diseño y pagar por NFC.' },
    ],
    tips: ['Si no ves ninguna tarjeta, tu entidad aún no tiene tarjetas a la venta.'],
    cta: [{ label: 'Contratar una tarjeta', run: 'alta-tarjeta' }],
    related: ['comprar-diseno', 'pagar-nfc'],
  },
  {
    slug: 'comprar-diseno', cat: 'tarjetas', icon: 'brush', title: 'Comprar un diseño de tarjeta',
    summary: 'Elige un diseño en la tienda y ponlo en tu tarjeta.',
    steps: [
      { t: 'Abre la tienda', d: 'En Tarjetas, pestaña «Tienda de diseños».' },
      { t: 'Elige un diseño', d: 'Verás su nombre, rareza, precio y stock. Los agotados no se pueden comprar.' },
      { t: 'Compra', d: 'Pulsa «Comprar» y firma. El importe sale de la cuenta que elijas.' },
      { t: 'Aplícalo', d: 'En «Mis tarjetas» pulsa «Diseño» en la tarjeta y elige el que acabas de comprar. Puedes quitarlo cuando quieras.' },
    ],
    tips: ['Los diseños comprados son tuyos: puedes cambiarlos entre tus tarjetas.'],
    cta: [{ label: 'Ir a la tienda de diseños', view: 'cards', tab: 'shop' }],
    related: ['pagar-nfc'],
  },
  {
    slug: 'pagar-nfc', appOnly: true, cat: 'tarjetas', icon: 'nfc', title: 'Pagar con tarjeta por NFC',
    summary: 'Función de la app móvil: acerca la tarjeta al terminal del comercio para pagar sin contacto.',
    steps: [
      { t: 'Comprueba que tu tarjeta está activa', d: 'En Tarjetas, la tarjeta debe aparecer como activa. Si la suspendiste, reactívala.' },
      { t: 'Acércala al terminal', d: 'Acerca la tarjeta a la zona de sin contacto del terminal del comercio, sin moverla.' },
      { t: 'Espera la confirmación', d: 'El comercio ve «Pago aceptado» y tú recibes un aviso con el cargo.' },
      { t: 'Si se rechaza', d: 'El terminal muestra el motivo (saldo, límite…). Mira «Códigos de error» para saber qué hacer.' },
    ],
    tips: ['Si pierdes la tarjeta, suspéndela al instante desde Tarjetas.', 'Tu entidad puede limitar el pago por NFC por tipo de tarjeta.'],
    cta: [{ label: 'Ver mis tarjetas', view: 'cards' }],
    related: ['cobrar-nfc', 'codigos-de-error'],
  },
  {
    slug: 'cobrar-nfc', appOnly: true, cat: 'tarjetas', icon: 'tap', title: 'Cobrar con NFC (para comercios)',
    summary: 'Solo en la app móvil: usa tu móvil como terminal (importe, tarjeta, firma y cobro).',
    steps: [
      { t: 'Da de alta la tarjeta', d: 'En Tarjetas pulsa «Dar de alta NFC de una tarjeta» (o «NFC» en la propia tarjeta), indica su referencia y acerca la tarjeta para leer su identificador.' },
      { t: 'Abre «Cobrar con NFC»', d: 'Está en el menú de las cuentas de empresa y de entidad. Solo aparece en la app móvil oficial de La Placeta (no en el navegador).' },
      { t: 'Escribe el importe', d: 'Usa el teclado de la pantalla y, si quieres, un concepto.' },
      { t: 'Acerca la tarjeta', d: 'Pulsa «Cobrar» y acerca la tarjeta a la parte trasera del móvil. Si tu dispositivo no puede leer la tarjeta, escribe su referencia.' },
      { t: 'Firma el cobro', d: 'Toca el círculo. El cobro se autoriza y, si lo dejaste activado, se liquida al momento.' },
      { t: 'Revisa el resultado', d: 'Verás «Cobro aceptado» o el motivo del rechazo con su código.' },
    ],
    tips: ['Si autorizas sin liquidar, puedes liquidar o liberar el cargo después.', 'El NFC solo funciona en la app móvil oficial; en el navegador del ordenador o del móvil no está disponible.'],
    cta: [{ label: 'Abrir Cobrar con NFC', view: 'nfc' }],
    related: ['pagar-nfc', 'pasarela-web'],
  },
  {
    slug: 'firmar-operacion', cat: 'operar', icon: 'fingerprint', title: 'Cómo se firma una operación',
    summary: 'Todas las operaciones importantes se firman tocando un círculo.',
    steps: [
      { t: 'Revisa los datos', d: 'Antes de firmar ves un resumen con todo lo que vas a hacer.' },
      { t: 'Toca el círculo', d: 'El aro se llena durante un segundo y vibra o suena si tu dispositivo lo permite.' },
      { t: 'Cancela si te arrepientes', d: 'Si vuelves a tocar mientras se llena, la firma se cancela y no se envía nada.' },
      { t: 'Espera el resultado', d: 'Verás una pantalla animada: procesando, aceptado, rechazado o pendiente.' },
    ],
    tips: ['Si se corta la conexión, puedes reintentar: el banco reconoce la operación y no la duplica.', 'Puedes silenciar los sonidos desde el menú.'],
    related: ['enviar-dinero', 'codigos-de-error'],
  },
  {
    slug: 'enviar-dinero', cat: 'operar', icon: 'send', title: 'Enviar dinero y programar pagos',
    summary: 'Transferencias inmediatas o programadas, con comprobación del destino.',
    steps: [
      { t: 'Pulsa Transferir', d: 'Desde Inicio o desde Transferencias.' },
      { t: 'Elige origen y destino', d: 'Escribe el IBAN o elige un destinatario guardado. Comprobamos que la cuenta existe antes de enviar.' },
      { t: 'Importe y concepto', d: 'Escribe el importe. Para programarlo elige «Programar» y la fecha; puedes repetirlo cada N días.' },
      { t: 'Firma', d: 'Toca el círculo para enviar.' },
    ],
    cta: [{ label: 'Nueva transferencia', run: 'transfer' }],
    related: ['firmar-operacion', 'codigos-de-error'],
  },
  {
    slug: 'pasarela-web', cat: 'empresas', icon: 'bag', title: 'Cobrar en tu propia web',
    summary: 'Integra la pasarela con tu logo, tu color y tu marca.',
    steps: [
      { t: 'Pon tu marca', d: 'En Pasarela de pago → Marca: nombre, logo, color y texto legal. Verás la vista previa al instante.' },
      { t: 'Autoriza tu dominio', d: 'En Dominios, solicita el dominio de tu web. Queda pendiente hasta que la entidad lo apruebe.' },
      { t: 'Copia el código', d: 'En Código tienes ejemplos en Node, PHP, cURL y HTML listos para pegar.' },
      { t: 'Haz un pago de prueba', d: 'En Pagos crea un pago de prueba y ábrelo para ver tu ventana de pago.' },
    ],
    cta: [{ label: 'Abrir Pasarela de pago', view: 'gateway' }],
    related: ['cobrar-nfc'],
  },
  {
    slug: 'organigrama-presupuestos', cat: 'empresas', icon: 'pie', title: 'Organigrama y presupuestos',
    summary: 'Modifica unidades, puestos y el dinero asignado a cada una.',
    steps: [
      { t: 'Organiza la entidad', d: 'En Organigrama crea unidades y puestos, nombra personas y asigna permisos con el menú «⋯».' },
      { t: 'Asigna presupuesto', d: 'En Presupuestos fija el importe anual, repártelo en 12 meses o fija un mes concreto.' },
      { t: 'Mueve dinero entre unidades', d: 'Usa «Más» → «Mover presupuesto a otra unidad».' },
      { t: 'Firma los cambios', d: 'Cada cambio se firma con el círculo y queda registrado.' },
    ],
    tips: ['Solo el titular o cotitular de la cuenta puede modificar el organigrama y los presupuestos.'],
    cta: [{ label: 'Abrir Organigrama', view: 'org' }, { label: 'Abrir Presupuestos', view: 'budgets' }],
    related: ['solicitar-subvencion'],
  },
  {
    slug: 'instalar-app', cat: 'app', icon: 'download', title: 'Instalar La Placeta como app',
    summary: 'Ábrela a pantalla completa desde tu móvil.',
    steps: [
      { t: 'Abre la web en tu móvil', d: 'En Safari (iPhone) o Chrome (Android).' },
      { t: 'Añádela a la pantalla de inicio', d: 'iPhone: Compartir → «Añadir a pantalla de inicio». Android: menú ⋮ → «Instalar aplicación».' },
      { t: 'Ábrela como una app', d: 'Se abre a pantalla completa, sin barra del navegador, con barra de pestañas abajo.' },
    ],
    related: ['firmar-operacion'],
  },
  { slug: 'codigos-de-error', cat: 'operar', icon: 'alert', title: 'Códigos de error', summary: 'Qué significa cada código PZ-… y qué hacer.', special: 'errors', steps: [], related: ['firmar-operacion', 'enviar-dinero'] },
]

const NOTE = 'Texto modelo. Revísalo con tu asesor legal y adáptalo a tu entidad antes de publicarlo.'
export const LEGAL = [
  {
    slug: 'terminos', title: 'Términos y condiciones', summary: 'Las reglas de uso de la banca online.', note: NOTE,
    sections: [
      { h: '1. Quiénes somos', p: 'Banca La Placeta es la aplicación web y móvil con la que accedes a tus cuentas, tarjetas y servicios, operada sobre Placeta One. Al usarla aceptas estos términos.' },
      { h: '2. Acceso', p: 'Entras con tu PlacetaID. No guardamos tu contraseña. Eres responsable de custodiar tu acceso y de cerrar la sesión en dispositivos compartidos.' },
      { h: '3. Operaciones y firma', p: 'Las operaciones importantes se confirman con una firma en pantalla. Una operación firmada es una orden tuya. Si se corta la conexión puedes reintentarla: la plataforma reconoce la misma operación y no la duplica.' },
      { h: '4. Disponibilidad', p: 'Hacemos lo posible por mantener el servicio disponible, pero puede haber interrupciones por mantenimiento o causas ajenas. Te avisaremos cuando sea posible.' },
      { h: '5. Uso adecuado', p: 'No puedes usar el servicio para actividades ilegales, para eludir límites ni para dañar la plataforma o a otros usuarios.' },
      { h: '6. Cambios', p: 'Podemos actualizar estos términos. Los cambios importantes se comunicarán con antelación razonable.' },
    ],
  },
  {
    slug: 'privacidad', title: 'Política de privacidad', summary: 'Qué datos tratamos y para qué.', note: NOTE,
    sections: [
      { h: 'Datos que tratamos', p: 'Datos de identificación que nos facilita PlacetaID, tus cuentas, movimientos, solicitudes y operaciones, y datos técnicos mínimos de la sesión.' },
      { h: 'Para qué los usamos', p: 'Para prestarte el servicio, ejecutar tus operaciones, protegerte frente al fraude y cumplir las obligaciones legales de la entidad.' },
      { h: 'Qué guardamos en tu dispositivo', p: 'Preferencias (tema, modo discreto, sonido) y una cookie de sesión cifrada. No usamos cookies de publicidad.' },
      { h: 'Tus derechos', p: 'Puedes pedir acceso, rectificación, supresión, oposición y portabilidad escribiendo a tu entidad.' },
    ],
  },
  {
    slug: 'aviso-legal', title: 'Aviso legal', summary: 'Titularidad y condiciones generales del sitio.', note: NOTE,
    sections: [
      { h: 'Titular', p: 'Indica aquí la razón social, domicilio, CIF y datos de contacto de la entidad titular.' },
      { h: 'Propiedad intelectual', p: 'Los contenidos, marcas y diseños pertenecen a sus titulares. No se permite su reproducción sin autorización.' },
      { h: 'Responsabilidad', p: 'La información tiene carácter informativo. La entidad no responde de usos indebidos por parte del usuario.' },
    ],
  },
  {
    slug: 'condiciones-cuenta', title: 'Condiciones de las cuentas', summary: 'Cómo funcionan las cuentas, límites y comisiones.', note: NOTE,
    sections: [
      { h: 'Titulares y roles', p: 'Cada cuenta tiene titulares y, si procede, cotitulares, autorizados y lectores. Solo el titular y el cotitular pueden gestionarla.' },
      { h: 'Límites', p: 'Las cuentas pueden tener límites diarios y por operación fijados por la entidad. Verás el límite de cada cuenta en su detalle.' },
      { h: 'Comisiones', p: 'Las comisiones aplicables se muestran en las condiciones de cada producto antes de contratarlo.' },
      { h: 'Cancelación', p: 'Puedes pedir la baja de una cuenta a tu entidad. Deberá estar sin saldo ni operaciones pendientes.' },
    ],
  },
  {
    slug: 'condiciones-tarjeta', title: 'Condiciones de las tarjetas', summary: 'Uso, NFC, diseños y custodia.', note: NOTE,
    sections: [
      { h: 'Uso y custodia', p: 'La tarjeta es personal e intransferible. Debes custodiarla y suspenderla de inmediato si la pierdes.' },
      { h: 'Pago por NFC', p: 'Con una tarjeta activa puedes pagar sin contacto acercándola al terminal. La entidad puede limitar o prohibir este medio por tipo de tarjeta.' },
      { h: 'Cargos', p: 'Los comercios autorizan y liquidan cargos sobre tu tarjeta. Un cargo autorizado puede liberarse si finalmente no se liquida.' },
      { h: 'Diseños', p: 'Los diseños son cosméticos, no cambian las condiciones de la tarjeta y pueden aplicarse o retirarse cuando quieras.' },
    ],
  },
  {
    slug: 'cookies', title: 'Cookies y almacenamiento', summary: 'Qué guardamos en tu navegador.', note: NOTE,
    sections: [
      { h: 'Estrictamente necesarias', p: 'Una cookie de sesión cifrada para mantenerte identificado durante unos minutos.' },
      { h: 'Preferencias', p: 'Almacenamiento local para recordar tema, modo discreto, sonido y la cuenta activa. Puedes borrarlo desde tu navegador.' },
    ],
  },
]

export const findArticle = (slug) => ARTICLES.find((a) => a.slug === slug)
export const findLegal = (slug) => LEGAL.find((l) => l.slug === slug)
export const searchHelp = (q, isApp = true) => {
  const s = String(q || '').trim().toLowerCase(); const base = ARTICLES.filter((a) => isApp || !a.appOnly); if (!s) return base
  return base.filter((a) => (a.title + ' ' + a.summary + ' ' + a.steps.map((x) => x.t + ' ' + x.d).join(' ')).toLowerCase().includes(s))
}
