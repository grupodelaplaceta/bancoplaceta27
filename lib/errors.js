// Errores con código: el usuario ve un mensaje claro y un código (PZ-xxx) que puede copiar y dar a soporte.
// Los códigos se publican en la página de Ayuda → «Códigos de error».
export const ERROR_CODES = [
  { code: 'PZ-NET', status: 0, title: 'Sin conexión', hint: 'Comprueba tu red y vuelve a intentarlo. Si estabas enviando dinero, reintenta con el mismo botón: el banco no lo duplica.' },
  { code: 'PZ-400', status: 400, title: 'Datos no válidos', hint: 'Revisa los campos marcados: algún dato falta o no tiene el formato esperado.' },
  { code: 'PZ-401', status: 401, title: 'Sesión caducada', hint: 'Por seguridad la sesión dura pocos minutos. Vuelve a entrar con PlacetaID.' },
  { code: 'PZ-403', status: 403, title: 'Sin permiso', hint: 'Tu usuario o tu cuenta no puede hacer esto. Solo el titular o cotitular gestiona la cuenta.' },
  { code: 'PZ-404', status: 404, title: 'No encontrado', hint: 'Lo que buscas no existe o ya no está disponible.' },
  { code: 'PZ-408', status: 408, title: 'Tiempo agotado', hint: 'El banco tardó demasiado en responder. Reintenta en unos segundos.' },
  { code: 'PZ-409', status: 409, title: 'Operación en conflicto', hint: 'Esta operación ya se hizo o choca con otra en curso. Actualiza y comprueba tus movimientos.' },
  { code: 'PZ-422-FONDOS', status: 422, title: 'Saldo insuficiente', hint: 'La cuenta no tiene saldo disponible para esta operación. Prueba con un importe menor u otra cuenta.' },
  { code: 'PZ-422-LIMITE', status: 422, title: 'Límite superado', hint: 'Has superado un límite (diario, por operación o de la tarjeta). Prueba con menos importe o espera a mañana.' },
  { code: 'PZ-422-DESTINO', status: 422, title: 'Cuenta de destino no válida', hint: 'Revisa el IBAN de destino: no existe, no admite ingresos o es la misma cuenta.' },
  { code: 'PZ-422', status: 422, title: 'Operación rechazada', hint: 'El banco ha rechazado la operación por sus reglas. El mensaje indica el motivo.' },
  { code: 'PZ-429', status: 429, title: 'Demasiadas peticiones', hint: 'Espera unos segundos antes de volver a intentarlo.' },
  { code: 'PZ-502', status: 502, title: 'Banco no disponible', hint: 'No se ha podido contactar con el banco. Inténtalo de nuevo en un momento.' },
  { code: 'PZ-5XX', status: 500, title: 'Error del servicio', hint: 'Fallo temporal. Si se repite, copia el código y contacta con soporte.' },
]
const by = (c) => ERROR_CODES.find((x) => x.code === c)

/** Devuelve { code, title, hint, message } para cualquier error de la app. */
export function errInfo(e) {
  if (!e || e.status === undefined) return null
  const s = Number(e.status), msg = String(e.message || '')
  let c = null
  if (s === 0) c = by('PZ-NET')
  else if (s === 422) c = /saldo|fondos|insuficiente/i.test(msg) ? by('PZ-422-FONDOS') : /l[ií]mite/i.test(msg) ? by('PZ-422-LIMITE') : /iban|destino|cuenta de destino|misma cuenta/i.test(msg) ? by('PZ-422-DESTINO') : by('PZ-422')
  else if (s >= 500 && s !== 502) c = by('PZ-5XX')
  else c = ERROR_CODES.find((x) => x.status === s) || by('PZ-400')
  return { code: c.code, title: c.title, hint: c.hint, message: msg, bank: e.code || '' }
}
