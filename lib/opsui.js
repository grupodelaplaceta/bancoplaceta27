// Presentación de las operaciones (solo ids, ningún dato del banco): qué botones salen en cada fila de una lista.
export const ROW_ACTIONS = {
  beca_ver: ['beca_fondo', 'beca_benefs', 'beca_inscribir', 'beca_ampliar', 'beca_caducidad', 'beca_pago', 'beca_cerrar'],
  avisos_ver: ['aviso_acuse'],
  just_sanciones: ['just_sancion'],
  prog_ver: ['conc_ver', 'conc_crear', 'subv_informe', 'subv_revertir'],
  conv_lista: ['conv_conceder', 'conv_cerrar', 'conv_reautorizar'],
  complementos_ver: ['complemento_asignar'],
  just_ver: ['just_pagar', 'just_rechazar'],
  pol_ver: ['pol_desactivar'],
  tasas_ver: ['tasa_desactivar'],
  clientes_ver: ['cliente_rotar', 'cliente_baja'],
  empresas_ver: ['empresa_cuenta', 'empresa_datos', 'empresa_asegurar', 'empresa_entidad_crear', 'empresa_ver', 'empresa_ficha', 'empresa_contrato', 'empresa_estado', 'empresa_titular', 'empresa_cese', 'empresa_entidad', 'empresa_pasarela', 'empresa_rotar'],
  webhooks_ver: ['webhook_rotar', 'webhook_baja'],
  webhook_entregas: ['webhook_reintentar'],
  disputas_ver: ['disputa_resolver'],
  pagos_ver: ['pagos_resolver'],
  checkouts_ver: ['checkout_ver'],
  gasto_lista: ['gasto_accion'],
}
/** Clave que identifica una fila para las operaciones con {id}. */
export const rowId = (r) => r?.id ?? r?.codigo ?? r?.ref ?? r?.uuid ?? ''
/** Etiquetas cortas de los botones de fila. */
export const SHORT = {
  beca_fondo: 'Ver', beca_benefs: 'Beneficiarios', beca_inscribir: 'Inscribir', beca_ampliar: 'Ampliar', beca_caducidad: 'Caducidad', beca_pago: 'Forma de pago', beca_cerrar: 'Cerrar', aviso_acuse: 'Acuse', just_sancion: 'Detalle',
  empresa_cuenta: 'Añadir cuenta', empresa_datos: 'Corregir datos', empresa_asegurar: 'Asegurar CIP', empresa_entidad_crear: 'Crear CIP',
  conv_conceder: 'Conceder', conv_cerrar: 'Cerrar', conv_reautorizar: 'Reautorizar', subv_informe: 'Informe', subv_revertir: 'Revertir', complemento_asignar: 'Asignar',
  conc_ver: 'Concesiones', conc_crear: 'Conceder', just_pagar: 'Pagar', just_rechazar: 'Rechazar', pol_desactivar: 'Desactivar', tasa_desactivar: 'Desactivar',
  cliente_rotar: 'Rotar clave', cliente_baja: 'Desactivar', empresa_ver: 'Ficha', empresa_ficha: 'Ficha completa', empresa_contrato: 'Contrato', empresa_estado: 'Estado',
  empresa_titular: 'Alta titular', empresa_cese: 'Baja titular', empresa_entidad: 'Vincular CIP', empresa_pasarela: 'Alta pasarela', empresa_rotar: 'Rotar pasarela',
  webhook_rotar: 'Rotar secreto', webhook_baja: 'Dar de baja', webhook_reintentar: 'Reintentar', disputa_resolver: 'Resolver', pagos_resolver: 'Aprobar / rechazar', checkout_ver: 'Estado', gasto_accion: 'Aprobar / rechazar / pagar',
}

/** Operaciones que solo existen en la app móvil (NFC): en el navegador no se muestran. */
export const NFC_OPS = ['nfc_ver', 'nfc_fijar', 'cargo_crear', 'cargo_liquidar', 'cargo_liberar']
