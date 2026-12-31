# Changelog
Formato Keep a Changelog; versionado semantico.

## Fecha de nacimiento obligatoria
- Al entrar se envía a Placeta One el comprobante de PlacetaID, que trae la fecha de nacimiento, para que la guarde.
- Si no consta, no se abre la sesión y se pide registrarla en PlacetaID. Las sesiones ya abiertas sin fecha tampoco se renuevan: vuelven a pasar por PlacetaID.

## Mis hijos: cuentas Junior para tutores
- Nueva sección «Mis hijos» (solo aparece si eres tutor o tutora): saldo, estado y membresía de cada cuenta Junior, con bloqueo de la cuenta, activar o desactivar la tarjeta y límites por operación, al día y al mes.
- Pestaña «Impuestos»: los paga Capitalia y no se repercuten; si alguno se cobrara a la cuenta del menor se marca en rojo. Cuando lo paga Capitalia se descarga un justificante en PDF con el logo de Placeta Junior.

## Décimos: el color ya no cambia con el premio
- El décimo conserva siempre el color del sorteo. Si hay premio solo cambia el texto del talón (estado y premio); sin premio, «Sin premio». Se acabó el dorado/gris.

## Menú lateral agrupado y arranque más rápido
- El menú lateral pasa de 15 entradas a 4 a la vista (Inicio, Movimientos, Transferencias, Tarjetas) más dos grupos plegables, «Mi dinero» (bonos, planes, loterías, nóminas, vida laboral) y «Gestión» (productos, documentos, por tu cargo, pasarela, NFC, organigrama, presupuestos, entidad). Ayuda, avisos y seguridad quedan abajo. Un grupo se abre solo si contiene la sección activa y se recuerda lo que plegó cada persona. En la barra compacta de iconos se ven todas. En móvil, «Más» usa los mismos grupos.
- Al abrir la app se muestra el esqueleto de la propia app (barra lateral, cabecera y barra inferior) en vez de una pantalla de carga aparte, así nada salta cuando llegan los datos.
- Retoque visual: menú lateral más limpio (línea que separa Ayuda/Avisos/Seguridad, sonido como icono junto al usuario) y barra inferior del móvil pegada abajo, con el icono activo en una píldora morada. En móvil se quita el botón de actualizar (se tira para refrescar). Las acciones rápidas ya no parten «Documentos».
- Dentro de la APK, al abrir sin enlace se vuelve a la última sección que usaste.

## Becas: reembolsos, audiencia previa y recurso
- Nueva sección «Becas» con los reembolsos de PostBecas que te reclaman, la audiencia previa de diez días y el botón para recurrir en treinta días (el recurso suspende el cobro de la deuda). Se oculta en cuentas Junior, de empresa e institucionales.

## Tarjeta virtual «Frente · oscura» y NFC virtual (Placeta Tap en el móvil)
- Todas las tarjetas (virtuales y Placeta Tap) usan el diseño de la maqueta «Frente · oscura», sin frase: logo del banco, símbolo PZ de pago sin contacto, indicador Plan 2027 y logo del Grupo. El fondo es el diseño que lleve la tarjeta; sin diseño, el patrón de rosetas. Misma tarjeta en la web y en la pantalla móvil. Imágenes en `public/tarjeta/`.
- **Pagar con NFC** en cada tarjeta activa (app Android): el móvil emula una etiqueta NFC Forum Tipo 4 (HCE, AID `D2760000850101`) con un registro NDEF `application/vnd.laplaceta.pay` que lleva un token de un solo uso de 60 s, más un AAR de la app. El token se consume cuando el lector termina de leer.
- **Cobrar con NFC**: la APK incorpora un lector nativo (`nfcRead`, evento `pz-nfc-tag`) que lee etiquetas Placeta Tap y tarjetas virtuales. Si lee un token, lo canjea en el nuevo `POST /api/nfc/canjear` (con sesión; devuelve solo la referencia de la tarjeta) y sigue el flujo de cobro. `/api/nfc/verify` y `/canjear` comparten `lib/nfctoken.js`.
- App Android 26.27.4 (código 262704). Hay que publicar una APK nueva para que el NFC virtual funcione; la web sola no puede emular tarjetas.
- Limitación: los tokens usados se recuerdan en memoria de cada instancia del servidor. No se ha podido probar el NFC en un móvil real.

## Datos exactos de la cotización anterior
- Al marcar que ya cotizó en un sistema anterior puedes indicar si se desconoce (norma actual), lo que pagaron exactamente trabajador y empresa, o el porcentaje del sueldo (total a mitades o cada parte), y si se pagaron impuestos y qué porcentaje.

## Periodos que ya cotizaron en un sistema anterior
- Al registrar un periodo anterior o una nómina retrasada, las empresas pueden marcar que ya cotizó en un sistema anterior: cuenta como cotizado, sin abonar nada.

## Pagas extra, contrato de trabajo y periodos anteriores
- Empresas: activar o quitar las pagas extra de un trabajador (14 pagos: verano y Navidad, con la nómina de junio y la de diciembre), ver su contrato de trabajo, registrar una nómina retrasada y un periodo anterior fuera del sistema.
- Personas: «Ver contrato» en Vida laboral y las pagas extra marcadas en «Mis nóminas».

## Cotización voluntaria de periodos sin cotizar
- En «Vida laboral» aparecen los periodos que no cotizaron (nóminas retrasadas o trabajo fuera de Placeta One). Puedes marcar los que quieras y abonar tú la cotización desde una cuenta personal; pasan a contar como cotizados. Es voluntario.

## Las fechas de vencimiento ya no inventan una hora
- Un vencimiento llega como fecha sin hora («2026-12-19»). Se leía como medianoche UTC y en el detalle salía «1:00». Ahora una fecha sin hora se muestra solo como día.

## Vida laboral y bono de desempleo
- Nueva sección «Vida laboral» (cuentas personales): contratos que has tenido por tu DIP, lo cotizado y el bono de desempleo, que se pide con un botón y se cobra en cuotas mensuales hasta agotar lo cotizado.
- Al dar de baja a un trabajador, la empresa indica cómo termina el contrato (despido, fin de contrato, voluntaria, mutuo acuerdo u otra). Despido y fin de contrato dan derecho al bono.

## Placeta Tap: vincular tarjetas físicas y cobrar con NFC
- Tarjetas → «Placeta Tap»: ves tus tarjetas físicas con su diseño, las vinculas con el código de activación (leyendo el chip por NFC), las bloqueas o las desvinculas para usarlas con otra cuenta. Si una tarjeta se desactiva (la cuenta ya no vale, la suscripción Placeta Joven no está activa…) sigue vinculada y se muestra el motivo.
- Transferencias → «Cobrar con Tap»: escribes el importe, la persona acerca su tarjeta y se cobra. Personal sin comisión ni IVA; comercial con IVA (las cuentas de empresa cobran como comercial).
- Todas las tarjetas virtuales llevan ahora el logo y el icono PZ, como la física, con el diseño que tengas comprado.

## Nombre, SEO, barra superior, tarjetas y ayuda
- El nombre pasa a ser «Banco del Grupo de La Placeta» (corto: «Banco de La Placeta») en la web, la app, el manifiesto, los textos legales y la ficha de Google Play.
- SEO: metadatos por página (título con plantilla, descripción, canónica, Open Graph y Twitter), imagen para compartir, `robots.txt`, `sitemap.xml` y datos estructurados (organización, sitio, aplicación web, migas y guías paso a paso).
- Barra superior con el logotipo real, saludo y título; en móvil, símbolo del logo. Portada, ayuda y textos legales comparten cabecera, pie y barra inferior fija.
- Acciones rápidas y tarjetas de cuenta con la roseta del logo (estilo Plan 2027). Esqueletos de carga y cargador de marca nuevo.
- Dentro de la APK ya no sale «Instala la app»: se reconoce también el WebView de Android y se recuerda entre visitas.
- Ayuda rehecha en lenguaje sencillo, con capturas señaladas (`scripts/capturas-ayuda.py`) y un artículo nuevo sobre bonos de bienvenida y fidelidad.

## Diseños gratuitos sin fecha de 1970
- En «Mis diseños», un diseño gratuito (sin transacción) ya no muestra «Comprado 1 ene 1970»: indica «Diseño gratuito». `toDate` devuelve null con valores vacíos.

## Código Normativo del Banco
- Nuevo `docs/CODIGO_NORMATIVO.md` (v0.1, pendiente de la Junta): acceso y sesión, roles y cargos, operaciones, productos, loterías, datos, app y marca. Complementa el de Placeta One.

## App Android: el inicio de sesión se queda en la app
- Las redirecciones y los pasos de PlacetaID (y de sus proveedores) se abren dentro de la app; `window.open` y `target="_blank"` cargan en la misma ventana. Solo se sale a otra app al pulsar un enlace a un sitio ajeno desde nuestra web, o `mailto:`/`tel:`. Hay que generar y publicar una APK nueva.

## Sesión de 7 días
- La sesión del banco dura 7 días y el token de Placeta se renueva solo en el servidor.

## Alta de trabajador por DIP
- Se puede indicar el DIP del trabajador; si la cuenta tiene varios titulares es obligatorio. Requiere Placeta One 0114.

## Día de pago por defecto
- Al dar de alta a un trabajador el día de pago propuesto es el 5.

## «Por tu cargo» rediseñado
- Resumen con cifras, pestañas (Cuentas, Gastos, Nóminas, Presupuesto, Organigrama, Plantilla), tarjetas de cuenta, barras de presupuesto y estados con etiquetas.

## Gestión por tu cargo
- Presupuestos, sueldos, organigrama y plantilla de empresa según los permisos del puesto. Requiere Placeta One 0112.

## Operar por tu cargo
- Gastos (proponer, aprobar, rechazar, pagar) y pago de nóminas según los permisos del puesto. Requiere Placeta One 0111.

## Cuentas por tu cargo
- Nueva sección «Por tu cargo»: consulta saldo y movimientos de las cuentas del organismo según tu puesto en el organigrama. Requiere Placeta One 0110.

## Bonos
- Sección «Bonos»: ver los publicados, solicitarlos y consultar su estado. Requiere Placeta One 0109.

## [Sin publicar]
### NFC
- Los tokens NFC de un solo uso se marcan como usados en un almacén compartido (`NFC_STORE_URL`, `NFC_STORE_TOKEN`), no en la memoria de cada instancia. Sin almacén en producción el canje se rechaza.

### Añadido
- Loterías: ver las loterías de tu banco, comprar boletos con una cuenta personal tuya (mayores de 18), ver tus números y cobrar premios con el ISLG ya retenido. Ruta `/api/bank/loterias` → `/api/v1/me/loterias`. Justificante de abono de cada premio cobrado. Cada décimo es una imagen de 1600 × 940 px que se puede descargar en PNG.
### Acceso
- PlacetaID pasa a `https://id27.laplaceta.org`.
- El acceso vuelve siempre a `https://banco.laplaceta.org/placetaid`, aunque `APP_URL` conserve el dominio anterior.
- Dominio del banco: `banco.laplaceta.org`. Android 26.27.2 reconoce los dominios nuevos y los anteriores.
### Google Play
- Enlace a la app en la portada (escritorio y móvil), el pie, las preguntas frecuentes y la banca. No se muestra dentro de la app.
### Contactos y movimientos
- Nóminas: las empresas dan de alta trabajadores, cambian sueldos, dan bajas y pagan; cada persona ve las nóminas cobradas. Requiere Placeta One 0107.
- Alta de contactos con comprobación del IBAN, buscador y envío directo. Detalle de movimiento rediseñado, con repetir envío y guardar contacto.
### Interfaz móvil
- Los contratos firmados se archivan en la entidad (`/me/contracts`); en equipos compartidos cada persona ve solo los suyos.
- Rediseñadas las ventanas de transferir (importe destacado y destinatarios rápidos) y de contratar productos.
- Nuevo selector de cuenta con saldo en hoja inferior; avisos y «Tus cuentas» más compactos.
- Acciones rápidas bajo el saldo, transferencias compactas y tienda de diseños en dos columnas con filtros.
- Dentro de la app no se ofrece instalarla.
### Corregido
- Las cuentas y tarjetas contratadas se muestran como dadas de alta cuando la entidad las activa al firmar; el contrato lo indica.
- Acceso: se leen los datos de identidad de `claims` (formato actual de PlacetaID) y se exige `login_correct`.
- Acceso: si PlacetaID no envía identificador propio, se usa el DIP que él mismo entrega. Se registran solo los nombres de campos cuando falta.
### Textos legales
- Redactados según el servicio real: Pz virtual sin valor económico, edad mínima 16, contacto junta@laplaceta.org. Pendientes: domicilio completo, número de registro y revisión jurídica.

## [3.2.0] - 2026-11-30
### Android
- Version de la app: 26.27.1 (codigo 262701), paquete `org.laplaceta.banco`. Sustituye a la app nativa 26.9.1: desaparecen notificaciones push, widget, acceso con huella propio y el NFC Placezum anterior.
- targetSdk 36, versionado en `android/version.properties`, firma y AAB para Google Play, aviso de actualizacion, iconos adaptativos, borde a borde, gesto de atras y selector de archivos.
### Diseno
- Interfaz totalmente plana: eliminados todos los degradados.
### Seguridad
- Corregida una escalada de privilegios: llamar a una cuenta «Ayuntamiento» daba las operaciones de la entidad firmadas con la clave del servidor.
- Empresas sin acceso a nóminas y planes globales ni a resolver solicitudes; NFC limitado a las tarjetas propias; el JSON de campos adicionales ya no salta la validación.
- Verificación del DIP manual activada por defecto; PlacetaID exige identificador estable.
- CSP con nonce, COOP/CORP, `no-store` en la API, rechazo de peticiones desde otros subdominios y límite de intentos de acceso.
- Next.js 15.5.29 y React 19.2.9. Eliminadas las rutas rotas `/api/gateway/*` y `/api/auth/renew`.
- Android: el bloqueo de la app ahora se activa.
### Anadido
- Operaciones alineadas con la especificación de la API v1; Placeta Joven, avisos a clientes, Justicia, PostBecas, selector de cuenta y ventana de pago.
- Fuentes incluidas en el proyecto, logo en toda la app, nuevos textos legales y guías de ayuda, bloque de servicios en la portada.
### Corregido
- Los diseños de tarjeta se ven y se aplican. Importes como «1.000» se leen como mil. Pago y reclamación de deudas con los campos de la API. La subida de logo usa PNG, JPG o WebP (ya no SVG).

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
