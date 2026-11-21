# Changelog
Formato Keep a Changelog; versionado semantico.

## [Sin publicar]
### Anadido
- **Deudas y reclamaciones** (API `/me/deudas`, `/me/deudas/{id}/pagar`, `/me/deudas/{id}/disputa`, `/me/disputas`): pago total o parcial con `Idempotency-Key` de 8 a 80 caracteres y reclamación de deudas pagadas dentro de los 60 días. Permiso de sesión nuevo `me:disputas`.
- **Saldo RBU** de la tarjeta prepago (`/me/rbu/saldo`) y **exportar mis datos** (`/me/exportar`, Seguridad → Mis datos).
- **Contratos y autorizaciones** firmados (leer hasta el final, aceptar, escribir el nombre) en: altas de productos, órdenes de pago programadas, compra de diseños, alta NFC, reclamaciones, descarga de datos y todas las altas de gestión de empresas, claves/avisos, subvenciones y organigrama/presupuestos (`lib/contract.js`, `app/components/Consent.js`). Copia en Documentos → Contratos y autorizaciones.
- 20 operaciones de entidad que faltaban respecto a la documentación de la API: cuentas, datos y CIP de empresa, complementos de actividad, conceptos y recibos de nómina, convocatorias de empresa (abrir, conceder, cerrar, reautorizar) y subvenciones (crear, informe, revertir).
- Detección de la app móvil (`lib/appenv.js`, ver `docs/APP_MOVIL.md`).
### Cambiado
- **Productos bancarios en una sola lista**: cuentas, tarjetas, préstamos y otros productos se contratan desde la misma lista (con filtros) y se ven juntos en la nueva vista «Productos» (antes «Solicitar»), con las tarjetas dentro de cada cuenta.
- **NFC solo en la app móvil**: el navegador ya no muestra cobro NFC, alta NFC, lectura NFC ni sus guías de ayuda; la APK puede aportar un puente nativo `window.PlacetaApp.readNfc()`.
- Responsive: barra lateral compacta en tablet, hojas inferiores en móvil, controles táctiles de 44 px, rejillas fluidas y respeto de las zonas seguras (capa final de `globals.css`).
- Las solicitudes de producto incluyen el tipo (cuenta/tarjeta/producto) y la huella del contrato en `motivo`.
- Centro de ayuda (app y `/ayuda`), vista Solicitar, textos legales modelo (`/legal/*`) y codigos de error `PZ-*`.
- Cobrar con NFC para cuentas de empresa e institucionales.
- Firma de operaciones con circulo animado y sonidos; estados de pago animados.
- Portada de movil tipo app y portada de PC con acceso a Banca online.
- Organigrama y presupuestos editables desde menus de accion.
### Cambiado
- Documentos (extractos, recibos, contratos y detalles) con el logo del Banco del Grupo de La Placeta, cabecera con fecha de emisión y aviso sobre los Placetas al pie; también al imprimir. Textos en `lib/docs.js`.
- Portada de móvil: botón de entrar dentro de la tarjeta principal y fijo abajo, con carrusel de promociones y lista de noticias (textos de ejemplo editables en `lib/news.js`).
- Las tarjetas se contratan como productos del catálogo (Tarjetas → «Contratar una tarjeta» o Solicitar): tarjeta → cuenta → contrato → solicitud.
- Móvil: cabecera en dos filas con la cuenta a todo el ancho, aviso de instalación solo en Inicio, cabecera no fija y botones a ancho completo.
- `/api/ops` responde 200 `{none:true}` cuando la cuenta no tiene gestión (antes 403 en consola).
- Solo modo claro (se elimina el tema oscuro y su botón); interruptor de sonidos en el menú.
- En móvil la app no muestra pie de página (en PC se mantiene).
- Alta de NFC de tarjetas desde Tarjetas (cuentas de empresa e institucionales).
- Paleta plana, botones tipo pastilla y tipografias modernas.
### Seguridad
- Cerrar sesion solo por POST y con comprobacion de origen.
- Aviso en servidor si `SESSION_SECRET` tiene menos de 32 caracteres.
