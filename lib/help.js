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
    summary: 'Abrir una cuenta nueva: elige el producto, ponle nombre, acepta el contrato y firma.',
    steps: [
      { t: 'Entra en «Productos»', d: 'Abre el menú (abajo, «Más») y entra en «Productos». Ahí pulsa el botón morado «Contratar un producto».', img: '/ayuda/cuenta-1.jpg' },
      { t: 'Elige «Cuenta personal estándar»', d: 'Sale una lista. Toca la que pone «Cuenta personal estándar» (la del recuadro amarillo). Se abre al momento.', img: '/ayuda/cuenta-2.jpg' },
      { t: 'Ponle un nombre', d: 'Escribe cómo quieres llamar a tu cuenta, por ejemplo «Mis ahorros». Pulsa «Ver contrato».', img: '/ayuda/cuenta-3.jpg' },
      { t: 'Lee y acepta', d: 'Se muestra el contrato. Léelo y marca la casilla para aceptarlo.' },
      { t: 'Firma con el círculo', d: 'Toca el círculo con la huella y espera a que se llene. Tu cuenta nueva aparece en Inicio.' },
    ],
    tips: ['Puedes volver a ver el contrato cuando quieras en Documentos → Contratos y autorizaciones.', 'Las cuentas personales se abren al momento. Los demás productos esperan a que la entidad los apruebe.'],
    cta: [{ label: 'Contratar una cuenta', run: 'alta-cuenta' }],
    related: ['solicitar-prestamo', 'firmar-operacion', 'terminos'],
  },
  {
    slug: 'bonos-bienvenida-fidelidad', cat: 'solicitar', icon: 'gift', title: 'Bonos de bienvenida y de fidelidad',
    summary: 'Cómo pedir un bono en tu banco y qué cuentas valen: los de bienvenida son para cuentas nuevas y los de fidelidad para las de siempre.',
    steps: [
      { t: 'Abre «Bonos»', d: 'En el menú entra en «Bonos». Verás los que puedes pedir ahora. Toca el que te interese (recuadro amarillo).', img: '/ayuda/bonos-1.jpg' },
      { t: 'Elige dónde cobrarlo', d: 'Se abre una ventana con los detalles. En «Cobrar en» elige tu cuenta. Ojo: solo salen las cuentas que valen para ese bono (mira el cuadro de abajo).', img: '/ayuda/bonos-2.jpg' },
      { t: 'Pulsa «Solicitar bono»', d: 'Si el bono es automático, el dinero llega al momento. Si necesita aprobación, queda «En revisión» y te avisamos cuando lo resuelvan.', img: '/ayuda/bonos-3.jpg' },
    ],
    tips: [
      'Bono de bienvenida: solo vale para cuentas abiertas desde el día en que se publicó el bono. Si tu cuenta es anterior, no puedes cobrarlo en ella.',
      'Bono de fidelidad: es un premio para quien ya tenía cuenta. Solo vale para cuentas abiertas antes del día en que se publicó el bono.',
      'Cada bono se pide una sola vez por persona. Del de bienvenida solo puedes cobrar uno en todo La Placeta.',
      'Si no te sale ningún bono, mira el texto gris que hay debajo del nombre: te dice por qué.',
    ],
    cta: [{ label: 'Ir a Bonos', view: 'bonos' }],
    related: ['solicitar-bono', 'contratar-cuenta'],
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
      { t: 'Paga', d: 'Pulsa «Pagar» y elige si pagas todo o una parte; se cobra de la cuenta asociada a la deuda. Firma con el círculo. Si se corta la conexión, vuelve a pulsar: no se cobra dos veces.' },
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
      { t: 'Entra en «Tarjetas»', d: 'En la barra de abajo pulsa «Tarjetas». Arriba verás el botón morado «Contratar una tarjeta».', img: '/ayuda/tarjetas-1.jpg' },
      { t: 'Elige la tarjeta', d: 'Verás las tarjetas que tu entidad vende, cada una con sus condiciones. Toca la que quieras.' },
      { t: 'Elige la cuenta', d: 'Indica de qué cuenta se va a pagar con la tarjeta.' },
      { t: 'Acepta y firma', d: 'Lee el contrato, acéptalo y firma con el círculo. La entidad la tiene que aprobar.' },
      { t: 'Cuando llegue, personalízala', d: 'Cuando salga en «Mis tarjetas» puedes suspenderla, ponerle un diseño o pagar con NFC.' },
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
    summary: 'Tu móvil hace de tarjeta: lo acercas al móvil de quien cobra y se paga, como con una tarjeta Placeta Tap.',
    steps: [
      { t: 'Abre la app y ve a Tarjetas', d: 'La tarjeta debe estar activa. Si la suspendiste, reactívala.' },
      { t: 'Toca «Pagar con NFC»', d: 'Se activa durante 60 segundos. Tienes que tener el móvil desbloqueado y esta pantalla abierta.' },
      { t: 'Acerca tu móvil al de quien cobra', d: 'Junta las partes de atrás de los dos móviles, sin moverlos, hasta que vibre o suene.' },
      { t: 'Confirma que se ha enviado', d: 'Verás «Enviado al terminal». Quien cobra firma el cobro en su móvil y tú recibes un aviso con el cargo.' },
      { t: 'Si no pasa nada', d: 'Comprueba que el NFC está activado en los ajustes del móvil y que no han pasado los 60 segundos. Si ha caducado, vuelve a tocar «Activar de nuevo».' },
    ],
    tips: ['Cada activación vale para un solo pago.', 'Si pierdes el móvil, suspende la tarjeta desde otro dispositivo en Tarjetas.', 'Funciona en móviles Android con NFC y la app de La Placeta actualizada.'],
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
      { t: 'Lee el resumen', d: 'Antes de firmar sale una pantalla con todo lo que vas a hacer: importe, cuenta y concepto.', img: '/ayuda/enviar-3.jpg' },
      { t: 'Toca el círculo', d: 'Es el círculo con la huella (recuadro amarillo). Se va llenando durante un segundo.', img: '/ayuda/enviar-4.jpg' },
      { t: '¿Te has arrepentido?', d: 'Si vuelves a tocar mientras se llena, se cancela y no se envía nada.' },
      { t: 'Mira el resultado', d: 'Verás una pantalla que dice si está procesando, aceptado, rechazado o pendiente.' },
    ],
    tips: ['Si se corta la conexión, puedes reintentar: el banco reconoce la operación y no la duplica.', 'Puedes silenciar los sonidos desde el menú.'],
    related: ['enviar-dinero', 'codigos-de-error'],
  },
  {
    slug: 'enviar-dinero', cat: 'operar', icon: 'send', title: 'Enviar dinero y programar pagos',
    summary: 'Mandar dinero a otra persona en cuatro pasos: pulsa Transferir, escribe a quién, pon el importe y firma.',
    steps: [
      { t: 'Pulsa «Transferir»', d: 'Estás en la pantalla de Inicio. Busca el botón redondo que pone «Transferir» (el recuadro amarillo de la foto) y púlsalo.', img: '/ayuda/enviar-1.jpg' },
      { t: 'Escribe a quién se lo envías', d: 'En «Para» escribe el número de cuenta de la otra persona (empieza por PZ-). Si ya le has enviado dinero antes, pulsa su nombre en los círculos de abajo y se rellena solo.', img: '/ayuda/enviar-2.jpg' },
      { t: 'Pon cuánto y para qué', d: 'Arriba, en grande, escribe el importe. Si quieres, abajo escribe un «Concepto» (por ejemplo «Para la cena»). Después pulsa «Revisar».', img: '/ayuda/enviar-3.jpg' },
      { t: 'Comprueba y firma', d: 'Mira que el importe y la cuenta son correctos. Si todo está bien, toca el círculo con la huella y espera un segundo. ¡Enviado!', img: '/ayuda/enviar-4.jpg' },
    ],
    tips: ['¿Quieres que se envíe otro día? Arriba, en lugar de «Ahora», pulsa «Programar» y elige la fecha.', 'Si se corta internet justo al enviar, no pasa nada: vuelve a pulsar y el banco no cobra dos veces.', 'Antes de enviar, el banco comprueba que la cuenta de destino existe. Si te avisa de que no, revisa el número.'],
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
  {
    slug: 'aplicar-diseno', cat: 'tarjetas', icon: 'brush', title: 'Aplicar o quitar un diseño de tarjeta',
    summary: 'El diseño comprado se pone en una tarjeta de la misma cuenta.',
    steps: [
      { t: 'Entra en «Tarjetas»', d: 'Pulsa «Tarjetas» en la barra de abajo y busca la tarjeta que quieres cambiar.', img: '/ayuda/tarjetas-1.jpg' },
      { t: 'Pulsa «Diseño»', d: 'Es el botón blanco que hay justo debajo de la tarjeta (recuadro amarillo).', img: '/ayuda/tarjetas-3.jpg' },
      { t: 'Elige y aplica', d: 'Toca el diseño que más te guste. La tarjeta cambia al momento. Con «Quitar diseño» vuelve al de siempre.' },
    ],
    related: ['comprar-diseno', 'condiciones-tarjeta'],
  },
  {
    slug: 'perdi-mi-tarjeta', cat: 'tarjetas', icon: 'lock', title: 'He perdido mi tarjeta',
    summary: 'Si pierdes una tarjeta, suspéndela en dos toques. Si aparece, la reactivas.',
    steps: [
      { t: 'Entra en «Tarjetas»', d: 'En la barra de abajo pulsa «Tarjetas». Verás tus tarjetas una debajo de otra.', img: '/ayuda/tarjetas-1.jpg' },
      { t: 'Pulsa «Suspender»', d: 'Busca el botón rosa «Suspender» justo debajo de tu tarjeta (recuadro amarillo). La tarjeta deja de funcionar en ese mismo instante.', img: '/ayuda/tarjetas-2.jpg' },
      { t: 'Si la encuentras', d: 'Pulsa «Reactivar» en la misma tarjeta y vuelve a funcionar. Si no aparece, pide una nueva a tu entidad.' },
    ],
    related: ['seguridad', 'contratar-tarjeta'],
  },
  {
    slug: 'proteger-cuenta', cat: 'operar', icon: 'shield', title: 'Proteger tu cuenta',
    summary: 'Sesiones, dispositivos compartidos y avisos.',
    steps: [
      { t: 'Mira quién ha entrado', d: 'Entra en «Seguridad». En «Tu acceso» ves con qué sesión estás ahora.', img: '/ayuda/seguridad-1.jpg' },
      { t: 'Cierra sesiones raras', d: 'Más abajo, en «Sesiones abiertas», cierra todas las que no reconozcas.' },
      { t: 'Descarga tus datos si quieres', d: 'El botón «Descargar mis datos» te da una copia de lo que el banco guarda de ti.', img: '/ayuda/seguridad-2.jpg' },
      { t: 'Oculta los saldos si hay gente cerca', d: 'Arriba, el icono del ojo tapa tus saldos. Vuelve a pulsarlo para verlos.' },
      { t: 'Sal siempre en ordenadores ajenos', d: 'Cuando termines en un ordenador que no es tuyo, pulsa «Salir».' },
    ],
    related: ['seguridad', 'firmar-operacion'],
  },
  {
    slug: 'joven-y-becas', cat: 'empresas', icon: 'users', title: 'Placeta Joven y PostBecas (entidad)',
    summary: 'Gestiona cuentas Joven y fondos de becas desde la cuenta institucional.',
    steps: [
      { t: 'Entra en Entidad', d: 'Con la cuenta institucional activa.' },
      { t: 'Elige el área', d: '«Placeta Joven» o «PostBecas».' },
      { t: 'Consulta', d: 'Las listas se cargan solas y cada fila tiene sus acciones.' },
      { t: 'Firma', d: 'Las operaciones con dinero piden lectura y firma antes de enviarse.' },
    ],
    related: ['organigrama-presupuestos'],
  },
  { slug: 'codigos-de-error', cat: 'operar', icon: 'alert', title: 'Códigos de error', summary: 'Qué significa cada código PZ-… y qué hacer.', special: 'errors', steps: [], related: ['firmar-operacion', 'enviar-dinero'] },
]

const NOTE = 'Última actualización: 30 de noviembre de 2026.'
export const LEGAL = [
  {
    slug: 'terminos', title: 'Términos y condiciones', summary: 'Las reglas de uso de la banca online.', note: NOTE,
    sections: [
      { h: '1. Qué es el Banco del Grupo de La Placeta', p: 'Es la aplicación web y móvil de Grupo de La Placeta para gestionar cuentas, tarjetas y servicios en Pz, operada sobre Placeta One. Al usarla aceptas estos términos.' },
      { h: '2. La Pz no es dinero', p: 'La Pz es una moneda virtual sin valor económico real. No es dinero de curso legal ni dinero electrónico, no se puede comprar ni canjear por euros u otras monedas y no genera derecho a reembolso. El Banco del Grupo de La Placeta no es un banco ni una entidad de crédito, no está supervisada por el Banco de España y los saldos no están cubiertos por ningún fondo de garantía de depósitos. Palabras como banco, cuenta, préstamo, tarjeta o pago se refieren únicamente a operaciones en Pz.' },
      { h: '3. Quién puede usarla', p: 'Solo personas de 16 años o más con un acceso PlacetaID válido.' },
      { h: '4. Acceso', p: 'Entras con tu PlacetaID. La aplicación no guarda tu contraseña. Debes custodiar tu acceso y cerrar la sesión en dispositivos compartidos.' },
      { h: '5. Operaciones y firma', p: 'Las operaciones importantes se confirman con una firma en pantalla y se consideran una orden tuya. Si se corta la conexión puedes reintentarlas: la plataforma reconoce la misma operación para no duplicarla.' },
      { h: '6. Uso adecuado', p: 'No puedes usar el servicio para actividades ilegales, intercambiar Pz por dinero o bienes de valor económico al margen de estas condiciones, eludir límites, suplantar a otras personas ni dañar la plataforma. El incumplimiento puede suponer la suspensión del acceso.' },
      { h: '7. Disponibilidad y responsabilidad', p: 'El servicio puede interrumpirse por mantenimiento, fallos o causas ajenas. Nada de estos términos limita los derechos que la ley te reconoce.' },
      { h: '8. Cambios, ley aplicable y contacto', p: 'Los cambios importantes se avisarán con antelación razonable. Se aplica la legislación española, sin perjuicio de los derechos que te correspondan como consumidor. Contacto: junta@laplaceta.org.' },
    ],
  },
  {
    slug: 'privacidad', title: 'Política de privacidad', summary: 'Qué datos tratamos y para qué.', note: NOTE,
    sections: [
      { h: 'Responsable del tratamiento', p: 'Grupo de La Placeta, NIF G27566900, Tarragona (España). Contacto para privacidad: junta@laplaceta.org.' },
      { h: 'Datos que tratamos', p: 'Identificación facilitada por PlacetaID (identificador, nombre y DIP), cuentas, tarjetas, movimientos, solicitudes, operaciones y reclamaciones, el contenido que envíes (por ejemplo, el logo de una pasarela de pago) y datos técnicos de conexión y sesión.' },
      { h: 'Para qué y con qué base', p: 'Prestar el servicio y ejecutar tus operaciones (relación aceptada en los términos), proteger el servicio frente a abusos (interés legítimo) y cumplir obligaciones legales.' },
      { h: 'Con quién se comparten', p: 'Con Placeta One, que ejecuta las operaciones; con PlacetaID, para identificarte; con el proveedor de alojamiento web (Vercel), que puede tratar datos fuera del Espacio Económico Europeo con las garantías previstas en la normativa; y con las autoridades cuando la ley lo exija. No vendemos datos ni los usamos para publicidad.' },
      { h: 'Cuánto tiempo', p: 'Mientras mantengas el acceso y tus productos y, después, durante los plazos legales que correspondan.' },
      { h: 'Qué se guarda en tu dispositivo', p: 'Cookies propias de acceso y sesión, preferencias y copias de las autorizaciones que firmas. El detalle está en Cookies y almacenamiento.' },
      { h: 'Edad mínima', p: 'El servicio está dirigido a personas de 16 años o más. Si detectamos datos de menores de esa edad, se cerrará su acceso y se eliminarán salvo obligación legal.' },
      { h: 'Tus derechos', p: 'Puedes pedir acceso, rectificación, supresión (incluida la baja de tu cuenta), oposición, limitación y portabilidad escribiendo a junta@laplaceta.org. Responderemos en el plazo de un mes, ampliable en los casos previstos por la ley. En Seguridad → Mis datos puedes descargar una copia. También puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).' },
    ],
  },
  {
    slug: 'aviso-legal', title: 'Aviso legal', summary: 'Titularidad y condiciones generales del sitio.', note: NOTE,
    sections: [
      { h: 'Titular', p: 'Grupo de La Placeta. NIF: G27566900. Domicilio: Tarragona, España. Contacto: junta@laplaceta.org.' },
      { h: 'Naturaleza del servicio', p: 'El Banco del Grupo de La Placeta funciona exclusivamente con Pz, una moneda virtual sin valor económico real. No es una entidad de crédito, de pago ni de dinero electrónico y no ofrece servicios financieros regulados.' },
      { h: 'Propiedad intelectual', p: 'Los contenidos, marcas y diseños pertenecen a sus titulares. No se permite su reproducción sin autorización.' },
      { h: 'Responsabilidad', p: 'El usuario responde del uso que haga del servicio. Nada de este aviso limita los derechos que la ley le reconoce.' },
    ],
  },
  {
    slug: 'condiciones-cuenta', title: 'Condiciones de las cuentas', summary: 'Cómo funcionan las cuentas, límites y comisiones.', note: NOTE,
    sections: [
      { h: 'Saldos', p: 'Los saldos están en Pz, sin valor económico real, y no se pueden retirar en dinero.' },
      { h: 'Titulares y roles', p: 'Cada cuenta tiene titulares y, si procede, cotitulares, autorizados y lectores. Solo el titular y el cotitular pueden gestionarla.' },
      { h: 'Límites', p: 'Las cuentas pueden tener límites diarios y por operación. Verás el límite en el detalle de cada cuenta.' },
      { h: 'Comisiones y préstamos', p: 'Las comisiones, cuotas y préstamos se expresan en Pz y sus condiciones se muestran antes de contratar.' },
      { h: 'Cancelación', p: 'Puedes pedir la baja escribiendo a junta@laplaceta.org. La cuenta deberá estar sin operaciones ni deudas pendientes.' },
    ],
  },
  {
    slug: 'condiciones-tarjeta', title: 'Condiciones de las tarjetas', summary: 'Uso, NFC, diseños y custodia.', note: NOTE,
    sections: [
      { h: 'Uso y custodia', p: 'Las tarjetas son personales y solo operan en Pz dentro de La Placeta. Suspende la tuya de inmediato si pierdes el acceso o sospechas un mal uso.' },
      { h: 'Pago por NFC', p: 'En dispositivos y terminales compatibles puedes pagar en Pz acercando el móvil. Usa un protocolo propio de La Placeta: no funciona en datáfonos de Visa, Mastercard u otras redes.' },
      { h: 'Cargos', p: 'Los comercios adheridos autorizan y liquidan cargos en Pz. Un cargo autorizado puede liberarse si no se liquida.' },
      { h: 'Diseños', p: 'Son cosméticos, se adquieren con Pz cuando tengan precio y no cambian las condiciones de la tarjeta.' },
    ],
  },
  {
    slug: 'cookies', title: 'Cookies y almacenamiento', summary: 'Qué guardamos en tu navegador.', note: NOTE,
    sections: [
      { h: 'Cookies estrictamente necesarias', p: 'sess: sesión cifrada, dura como máximo lo que dure tu acceso al banco. pid_state (10 minutos): protege el inicio de sesión. pid_pending (10 minutos): mientras escribes tu DIP. dip (hasta 1 año): recuerda cifrado el DIP que indicaste.' },
      { h: 'Almacenamiento local', p: 'Cuenta activa, modo discreto, sonido, aviso de instalación, diseños aplicados a tus tarjetas y copias de las autorizaciones que firmas. Puedes borrarlo desde tu navegador.' },
      { h: 'Caché de la app instalada', p: 'Solo archivos estáticos (código, fuentes e iconos). Nunca datos de tus cuentas.' },
      { h: 'Terceros', p: 'No usamos cookies de analítica ni de publicidad. Las fuentes se sirven desde la propia web.' },
    ],
  },
  {
    slug: 'reclamaciones', title: 'Reclamaciones y atención al cliente', summary: 'Cómo presentar una queja y en qué plazos.', note: NOTE,
    sections: [
      { h: 'Cómo reclamar', p: 'Escribe a junta@laplaceta.org indicando tu nombre, la operación, la fecha, qué solicitas y el código de error si lo hubo.' },
      { h: 'Deudas', p: 'Las reclamaciones sobre deudas pagadas se abren desde la propia app, en Planes y ayudas → Deudas, dentro de los 60 días.' },
      { h: 'Respuesta', p: 'Intentaremos responder en el plazo de un mes. Esto no limita tu derecho a acudir a los organismos de consumo, de protección de datos o a los tribunales.' },
    ],
  },
  {
    slug: 'seguridad', title: 'Seguridad y fraude', summary: 'Qué hacemos y qué debes hacer tú.', note: NOTE,
    sections: [
      { h: 'Lo que hacemos', p: 'Acceso con PlacetaID, sesiones cortas, cifrado, comprobación de cada operación en el servidor y protección contra pagos duplicados.' },
      { h: 'Lo que te pedimos', p: 'No compartas tu acceso. Nunca te pediremos tu contraseña ni tus códigos por teléfono o mensaje.' },
      { h: 'Si sospechas fraude', p: 'Suspende la tarjeta desde Tarjetas, cierra las demás sesiones en Seguridad y avisa a junta@laplaceta.org cuanto antes.' },
    ],
  },
  {
    slug: 'accesibilidad', title: 'Accesibilidad', summary: 'Compromiso y forma de avisar de barreras.', note: NOTE,
    sections: [
      { h: 'Objetivo', p: 'Queremos cumplir las pautas WCAG 2.2 de nivel AA. Todavía no se ha hecho una auditoría formal.' },
      { h: 'Ayudas disponibles', p: 'Navegación con teclado, respeto de la opción de reducir movimiento, zoom del navegador y modo discreto.' },
      { h: 'Avisa de un problema', p: 'Si algo no puedes usarlo, escribe a junta@laplaceta.org describiendo la pantalla y tu dispositivo.' },
    ],
  },
]

export const findArticle = (slug) => ARTICLES.find((a) => a.slug === slug)
export const findLegal = (slug) => LEGAL.find((l) => l.slug === slug)
export const searchHelp = (q, isApp = true) => {
  const s = String(q || '').trim().toLowerCase(); const base = ARTICLES.filter((a) => isApp || !a.appOnly); if (!s) return base
  return base.filter((a) => (a.title + ' ' + a.summary + ' ' + a.steps.map((x) => x.t + ' ' + x.d).join(' ')).toLowerCase().includes(s))
}
