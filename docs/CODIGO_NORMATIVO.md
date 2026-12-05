# Código Normativo Interno del Banco de La Placeta
## Grupo de La Placeta

**Proyecto articulado, versión 0.1, de 2 de diciembre de 2026. Pendiente de aprobación por la Junta. No está en vigor.**

### Advertencia sobre el origen de cada precepto

Este Código regula la banca web y móvil del Banco de La Placeta (`banco.laplaceta.org` y su aplicación Android), que funciona sobre la API v1 de Placeta One. Cada artículo lleva una letra que indica de dónde sale y cómo se aplica:

- **(S)** La regla ya la cumple la aplicación, según el código revisado en el repositorio `bancoplaceta27` a 2 de diciembre de 2026 (Android 26.27.3).
- **(N)** Regla nueva que propone este proyecto. Obliga a las personas y órganos desde su aprobación; la aplicación no la vigila.
- **(C)** Regla nueva que exige cambiar el programa. Hasta que se programe, quien corresponda la cumple manualmente.
- Cuando la letra combina varias, por ejemplo **(S, N)**, el artículo contiene apartados de esas clases.

Las cifras marcadas como propuesta y las soluciones a supuestos que hoy no regula la aplicación requieren decisión de la Junta. Los textos de las cláusulas de contratos y los textos legales de la aplicación son plantillas pendientes de revisión jurídica.

---

## Índice

- TÍTULO PRELIMINAR · De las normas y su aplicación
- LIBRO I · Del acceso y la sesión
- LIBRO II · De las personas, las cuentas y los permisos
- LIBRO III · De las operaciones y su seguridad
- LIBRO IV · De los productos y servicios de la banca
- LIBRO V · De las loterías en el banco
- LIBRO VI · De los datos, los documentos y la privacidad
- LIBRO VII · De la aplicación, la marca y la comunicación
- DISPOSICIONES

---

# TÍTULO PRELIMINAR · De las normas y su aplicación

### Artículo 1. Objeto (N)
Este Código regula qué puede hacer cada persona desde la banca del Banco de La Placeta, cómo se protege su acceso y qué deberes tiene el Banco al ofrecerla.

### Artículo 2. Relación con el Código Normativo Interno de Placeta One (S, N)
1. La banca no decide: muestra y ejecuta lo que decide Placeta One. Las cuentas, los saldos, los límites, los permisos, los impuestos y las reglas de cada producto son las del Código Normativo Interno de Placeta One. (S)
2. Si este Código y el de Placeta One discrepan, prevalece el de Placeta One. (N)
3. La banca nunca concede lo que Placeta One niega ni oculta un rechazo de Placeta One: muestra su mensaje. (S)

### Artículo 3. Definiciones (N)
- **Persona usuaria:** quien accede a la banca con su PlacetaID.
- **DIP:** documento de identidad de La Placeta con que Placeta One reconoce a la persona.
- **Titular, cotitular, autorizado y lector:** el rol que Placeta One da a una persona en una cuenta.
- **Entidad:** organización con cuenta institucional; **empresa**, la cuenta de empresa de una entidad.
- **Por cargo:** funciones que corresponden a un nombramiento vigente en un puesto del organigrama.
- **Pz:** Placeta, moneda ficticia de La Placeta; no es dinero real ni se canjea por euros.

### Artículo 4. Principios (N)
La persona es la única que decide sobre su dinero; ninguna operación se ejecuta sin su confirmación; el Banco informa con claridad antes y después; y los datos se tratan con la mínima exposición.

### Artículo 5. Hora (S)
La hora oficial es la de España peninsular. Las fechas y plazos que muestra la banca, incluidos los de las loterías y las nóminas, son los de Placeta One en esa hora.

---

# LIBRO I · Del acceso y la sesión

### Artículo 6. Acceso con PlacetaID (S)
1. Se entra únicamente con PlacetaID, en `id27.laplaceta.org`. El acceso vuelve siempre a `banco.laplaceta.org`.
2. En la aplicación Android, el inicio de sesión y los pasos de PlacetaID y de sus proveedores se abren dentro de la propia aplicación. Solo se sale a otra aplicación al pulsar un enlace a un sitio ajeno, o un enlace de correo o teléfono.

### Artículo 7. Identificación por DIP (S, N)
1. El DIP se lee del perfil de PlacetaID. Si no viene, la aplicación lo pide una sola vez y lo ata a la identidad de PlacetaID. (S)
2. Un DIP escrito a mano no demuestra que sea de quien lo escribe: se comprueba que el titular enmascarado de alguna de sus cuentas encaje con el nombre de PlacetaID y se limita a cinco intentos cada diez minutos. (S)
3. Nadie usa un DIP ajeno ni intenta entrar en cuentas de otra persona. (N)
4. Cuando PlacetaID verifique el DIP, la comprobación manual dejará de ser necesaria. (C)

### Artículo 8. Duración de la sesión (S)
1. La sesión del banco dura siete días, contados desde que la persona entra con PlacetaID. Renovar no los alarga. (S)
2. Dentro de ese plazo el token de Placeta One dura minutos, entre cinco y sesenta, treinta por defecto, y se renueva solo en el servidor, con el DIP ya verificado, y revoca el anterior. Si no puede renovarse, se pide entrar de nuevo. (S)
3. La persona puede ver sus sesiones abiertas y cerrar las demás desde Seguridad, y cerrar la actual al salir. (S)
4. En un dispositivo compartido o ajeno se cierra la sesión al terminar. (N)

### Artículo 9. Custodia de la sesión (S)
La sesión vive en una cookie cifrada y no legible desde el navegador. La clave de la entidad y el secreto de firma solo se usan en el servidor y solo para abrir sesiones. El navegador nunca ve el token de Placeta One.

---

# LIBRO II · De las personas, las cuentas y los permisos

### Artículo 10. Qué cuentas ve la persona (S)
Es Placeta One quien dice qué cuentas son de la persona; la banca no vincula IBAN a mano. Se pueden abrir hasta tres cuentas personales propias. Las cuentas de menores, las empresas, las institucionales y las de ahorro muestran las secciones propias de su tipo.

### Artículo 11. Roles en una cuenta (S)
1. Solo el titular y el cotitular de la cuenta activa gestionan la entidad desde la banca. Los autorizados y lectores no ven esas funciones. (S)
2. No hay listas de administradores: al cambiar de cuenta cambian las funciones. El servidor lo vuelve a comprobar en cada operación, con el DIP de la sesión y nunca con el del navegador. (S)
3. Un cambio de titularidad se refleja en menos de un minuto. (S)

### Artículo 12. Tipos de cuenta y secciones (S)
1. El tipo de cuenta lo da Placeta One, nunca el nombre de la cuenta. (S)
2. Una cuenta institucional ve la sección Entidad con todas las funciones de la entidad. Una empresa ve gestión de empresa, organigrama, presupuestos y pasarela. Una cuenta Junior ve su membresía. Las cuentas personales y de ahorro no tienen gestión. (S)
3. Las operaciones que afectan a otras personas clientes del Banco son solo de la cuenta institucional. (S)

### Artículo 13. Funciones por cargo (S, N)
1. Quien tiene un nombramiento vigente en un puesto con permisos ve en la sección «Por tu cargo» las cuentas de su organismo. Es consulta; no da titularidad. Al cesar el nombramiento deja de verlas. (S)
2. Según los permisos del puesto, puede proponer, aprobar, rechazar y pagar gastos, pagar nóminas, y gestionar presupuestos, sueldos, organigrama y plantilla de empresa. Cada acción se comprueba en Placeta One en la unidad afectada o en una superior. (S)
3. Quien autorizó una retribución no ejecuta a mano el pago de esa nómina. Quien es apoderado de la empresa puede asignarse su propio salario, porque todas las personas tienen derecho a cobrar. (S)
4. Nadie se nombra a sí mismo ni cambia los permisos de un puesto que ocupa; solo se concede lo que uno tiene. (S)
5. Las personas con cargo informan al Banco de cualquier error de permisos que observen. (N)

### Artículo 14. Alta de personas trabajadoras (S)
1. La empresa da de alta a la persona trabajadora por su DIP; si la cuenta tiene varios titulares, el DIP es obligatorio.
2. El día de pago propuesto es el cinco de cada mes.

---

# LIBRO III · De las operaciones y su seguridad

### Artículo 15. Lista cerrada de operaciones (S)
La banca solo permite las operaciones de una lista cerrada. Lo que no está en la lista se rechaza. Los cuerpos de las peticiones se depuran campo a campo, las rutas se validan y cualquier campo no previsto se descarta.

### Artículo 16. Idempotencia (S)
1. Toda operación que mueve dinero, contrata o compra lleva una clave de idempotencia generada por el navegador y reenviada tal cual: reintentar nunca duplica un pago, una compra o un bono.
2. Tras un rechazo definitivo se genera una clave nueva.
3. Sin conexión, el reintento usa la misma clave.

### Artículo 17. Confirmación y firma (S, N)
1. Las acciones que mueven dinero o cambian permisos piden confirmación. La nómina exige escribir PAGAR. (S)
2. Cada alta importante muestra un texto con los datos reales, que hay que leer hasta el final, aceptar y firmar escribiendo el nombre completo. Sirven para órdenes, diseños, NFC, empresa, claves, subvenciones, gestión, datos y disputas. (S)
3. El Banco no inicia por sí mismo operaciones a nombre de la persona. (N)

### Artículo 18. Contratos archivados (S)
La huella SHA-256 del contrato viaja con la solicitud y el contrato firmado se archiva en la banca, donde no se modifica ni se borra. No es una firma electrónica: el nombre y la fecha de firma los declara la aplicación.

### Artículo 19. Límite de peticiones (S)
Cada persona puede hacer hasta trescientas lecturas y sesenta escrituras por minuto. Superarlo da un aviso con el tiempo de espera, que la aplicación respeta.

### Artículo 20. Protección contra ataques (S)
La aplicación aplica una política de contenido con un código distinto en cada petición, sin guiones incrustados, rechaza peticiones de otros sitios y subdominios, no admite ser incrustada en otras webs y no guarda en caché las respuestas de la API.

### Artículo 21. Errores (S)
Cada error muestra un mensaje claro y un código PZ que la persona puede copiar y dar a soporte. Los errores de Placeta One se muestran con su mensaje, sin ocultarlos.

---

# LIBRO IV · De los productos y servicios de la banca

### Artículo 22. Inicio y movimientos (S)
La banca muestra saldo total, saldo disponible, reservado y límite, movimientos con paginación, extractos mensuales de los últimos doce meses con impresión y CSV, previsiones y avisos de ingresos y cargos.

### Artículo 23. Transferencias (S)
1. Se comprueba el IBAN antes de enviar, se pueden guardar destinatarios, programar transferencias únicas o periódicas y cancelarlas.
2. Los límites, tasas y contrapartes permitidas los fija Placeta One.

### Artículo 24. Tarjetas y diseños (S)
1. La persona suspende y reactiva sus tarjetas y aplica diseños. Los diseños se compran en la tienda y los comprados quedan en «Mis diseños».
2. El pago y el cobro por NFC solo existen dentro de la aplicación Android. Un navegador no lee ni emula una tarjeta EMV.

### Artículo 25. Planes, deudas, RBU y bonos (S)
Se consultan planes y suscripciones, se paga total o parcialmente una deuda y se puede reclamar; se reclaman bonos de renta básica y se consultan sus saldos; se solicitan bonos publicados y se ve su estado. Las reglas son las de Placeta One.

### Artículo 26. Contratar (S)
1. Se contrata desde un único sitio: elegir producto, datos, contrato leído y aceptado, y envío.
2. La cuenta personal estándar se abre al instante; los demás productos y los préstamos quedan como solicitud pendiente hasta que el Banco los resuelve. Se pueden abrir hasta tres cuentas personales propias.

### Artículo 27. Pasarela de pago (S, N)
1. Las empresas e instituciones configuran su marca, sus dominios autorizados, claves y avisos, y reciben código de integración sin claves reales. (S)
2. Quien integra la pasarela es responsable de proteger sus claves. (N)

---

# LIBRO V · De las loterías en el banco

### Artículo 28. Qué ofrece el banco (S)
El Banco comercializa las loterías que Placeta One autoriza para él y nunca cambia su precio ni condiciones. Muestra el catálogo, el detalle de cada sorteo y «Mis décimos», con filtros y paginación y los décimos como imagen que se puede descargar.

### Artículo 29. Quién puede comprar (S, N)
1. Se compra con una cuenta personal propia. (S)
2. Los clientes del Banco son mayores de dieciséis por defecto; con una edad conocida se exigen dieciocho años, y quien tiene menos de dieciocho no compra. (S)
3. Toda comunicación del Banco sobre una lotería indica «Solo mayores de 18 años» y que los Pz son una moneda ficticia. (N)

### Artículo 30. La compra (S)
1. Se compran de uno a diez décimos cada vez en una sola operación, con una única clave de idempotencia. Para elegir número se compra un décimo cada vez.
2. La persona ve el precio, el desglose y el número antes de confirmar.
3. Tras comprar, los décimos aparecen en «Mis décimos».

### Artículo 31. Premios (S)
Los premios se cobran con el ISLG ya retenido. Cada premio cobrado tiene su justificante de abono. Hasta la fecha de revelación el décimo no muestra si tiene premio.

### Artículo 32. Imágenes de los décimos (S)
La imagen del décimo se genera con el mismo código que usa Placeta One. En las listas se muestra reducida y se carga cuando se necesita; el detalle y la descarga usan la resolución completa de 1600 por 940 píxeles.

---

# LIBRO VI · De los datos, los documentos y la privacidad

### Artículo 33. Datos que guarda el Banco (S, N)
1. La banca no tiene base de datos propia: los datos son los de Placeta One. Solo guarda en el servidor la cookie de sesión cifrada y, en el dispositivo, preferencias y copias de documentos. (S)
2. Las personas pueden descargar sus datos desde Seguridad → Mis datos. (S)
3. Quien trata datos de otras personas por su cargo los usa solo para su función. (N)

### Artículo 34. Documentos (S)
Se generan extractos, recibos fiscales con certificado de cálculo, contratos firmados y justificantes, con el diseño oficial de marca del Grupo de La Placeta y el aviso de que los Pz son moneda ficticia.

### Artículo 35. Modo privacidad (S)
La banca ofrece un modo privacidad que oculta los importes en pantalla.

---

# LIBRO VII · De la aplicación, la marca y la comunicación

### Artículo 36. Aplicaciones (S)
La banca funciona como web en ordenador, como aplicación instalable (PWA) en móvil y como aplicación Android. La aplicación carga la misma web; el acceso se mantiene en la aplicación (artículo 6). Los dominios admitidos son `banco.laplaceta.org` e `id27.laplaceta.org`.

### Artículo 37. Marca (S, N)
1. La banca usa las tipografías Sora y Plus Jakarta Sans, los colores de marca y el logotipo oficial. (S)
2. Las comunicaciones del Banco, incluidas las redes sociales, usan la marca oficial y no suplantan a otra entidad. (N)

### Artículo 38. Leyenda obligatoria (N)
Toda publicidad y comunicación pública del Banco incluirá: «Los Pz son una moneda ficticia: no son dinero real ni se canjean por euros».

### Artículo 39. Ayuda y textos legales (S)
La aplicación incluye ayuda paso a paso, la tabla de códigos de error y los textos legales: términos, privacidad, aviso legal, condiciones de cuentas y tarjetas y cookies. Quedan pendientes el domicilio completo y el número de registro del titular en el aviso legal, y su revisión jurídica.

### Artículo 40. Seguridad y vulnerabilidades (S, N)
1. Las vulnerabilidades se comunican en privado al responsable técnico y de seguridad, sin publicarlas. (S)
2. El Banco acusa recibo en tres días laborables, evalúa en diez y corrige según gravedad. (S)
3. Si el repositorio pasa a ser público, se sustituye el DIP del responsable por un contacto institucional. (N)

---

# DISPOSICIONES

### Disposición adicional primera. Valores ajustables
Las cifras de este Código declaradas ajustables, como la duración de la sesión, el límite de peticiones o el número máximo de cuentas y de décimos por compra, rigen con el valor que consta en la aplicación y en Placeta One. Cambiarlas no exige reformar el Código.

### Disposición adicional segunda. Textos jurídicos
Los textos de contratos y los textos legales son plantillas hasta que los sustituya la revisión jurídica de la entidad. Mientras tanto la persona debe ser informada de que son provisionales.

### Disposición transitoria primera. Preceptos pendientes de programación
1. Los preceptos marcados (C) obligan desde la vigencia. Mientras la aplicación no los aplique, el órgano competente los cumple manualmente y deja constancia.
2. Contienen preceptos pendientes de programación los artículos 7 (verificación del DIP por PlacetaID).

### Disposición derogatoria
Quedan derogadas las instrucciones internas de la banca que se opongan a este Código.

### Disposición final primera. Aprobación y vigencia
Este Código entra en vigor a los quince días del acuerdo de la Junta que lo apruebe.

### Disposición final segunda. Reforma y revisión
Se reforma por acuerdo con texto íntegro de los artículos afectados. La Junta lo revisa cada año y cuando cambie el Código Normativo Interno de Placeta One.

---

## Diligencia de aprobación

Acuerdo de la Junta número: ____________. Fecha: ____________.
Miembros participantes: ____________.
Votos a favor, en contra y abstenciones: ____________.
Firmas: ____________.
