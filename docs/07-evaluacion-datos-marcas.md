# Polymorph — Documento 07: evaluación de los datos de marcas (`draft-0.8`)

Fecha: 2026-10-12 · Base: Documento 05 v0.8, `card-brands.draft-0.8.json`, Documento 06 (aprobado).
Estado: **evaluación documental**. No modifica los datos, el servicio, el Documento 05, el Documento 06, los 91 casos ni los fixtures. No crea `draft-0.9`. No autoriza la interfaz. No aprueba `draft-0.8` para producción.

## 0. Resumen

1. **Uso provisional actual.** Los datos `draft-0.8` son aptos para ofrecer resultados provisionales honestos, **con tres reservas** (R1–R3, §2.1): las longitudes carecen de respaldo primario público, la etiqueta «otra red (GPN)» es ambigua y el estado `ambiguous` de C2 contradice la atribución que hacen las fuentes públicas.
2. **Certeza.** Ningún rango es `verified-primary` (0 de 16). Con las fuentes públicas localizadas, **8 entradas son candidatas a revisión** (Mastercard 3, American Express 2, Diners Club 3, de las cuales `diners-30` solo en parte). Las otras **8** (Visa 1, Discover 4, UnionPay 3) no tienen evidencia primaria pública para el rango.
3. **Conflictos.** C1 puede reinterpretarse como diferencia entre marca visible y red de procesamiento. Para C2 la evidencia pública atribuye el rango a UnionPay. C4 se cierra solo a nivel de prefijo. C5 sigue abierto. Para C6 no hay respaldo público de RuPay en el prefijo 81.
4. **Avisos de solape.** **3 de 8** tienen respaldo en documentos oficiales públicos (Dankort 4571, RuPay 65, Troy 65). **5 de 8** descansan solo en filas de Wikipedia sin cita (RuPay 60, RuPay 81 ×2, GPN ×2). La lista del prefijo 65 está además incompleta.
5. **Lo que exige acceso autorizado.** Rangos y longitudes de Visa, tabla de IIN de Discover, extensión completa del bloque 62 de UnionPay, datos de BIN de RuPay, tabla de BIN de Mastercard y registro ISO de IIN. Ninguno se pudo obtener sin cuenta, condiciones, calificación o licencia.
6. **Recomendación final (§9).** Mantener el comportamiento provisional actual y planificar una futura versión de los datos **acotada** a lo verificable públicamente. No perseguir `identified` hasta decidir el texto D7 y el umbral de evidencia.

## 1. Alcance, método y límites

- **Autorización.** El 2026-10-12 el responsable de producto autorizó esta fase: evaluar solo las seis marcas de `draft-0.8` (Visa, Mastercard, American Express, Discover, UnionPay y Diners Club); búsqueda web de solo lectura en fuentes oficiales y públicas; sin cuentas, sin aceptar condiciones, sin fuentes confidenciales, sin licencias. Basta con resultados provisionales honestos; `identified` se evalúa aparte, sin darlo por aprobado.
- **Método.** Páginas HTML leídas con `curl` y extracción de texto. PDF públicos leídos **en memoria** con `pdftotext`, sin guardar archivos. Páginas que bloquean clientes que no son un navegador, leídas con el navegador integrado. Para cada afirmación se anotan fuente, fecha o edición y alcance.
- **Los resúmenes del buscador no se usaron como evidencia.** Solo cuenta lo comprobado abriendo la fuente. Varias afirmaciones de esos resúmenes no se reprodujeron al abrirla (Anexo A).
- **Un resultado negativo no prueba ausencia.** «No se encontró» significa que no apareció en el texto extraído con los patrones usados. Las tablas e imágenes de un PDF pueden no extraerse.
- **Copias archivadas.** Algunas fuentes oficiales solo se leyeron en una copia del Internet Archive. Se indica en cada caso; la edición vigente no se pudo comprobar.
- **Fecha de consulta.** Todas las consultas son del 2026-10-12.

## 2. Criterios de aptitud

### 2.1 Uso provisional actual

| # | Criterio | Resultado |
|---|---|---|
| U1 | El servicio no devuelve `identified` con estos datos | **Cumple.** 0 de 16 entradas `verified-primary`; un barrido de 31.110 entradas no produjo `identified` (Doc 05 §7.4) |
| U2 | Toda marca asignada se presenta como provisional o con su incertidumbre, nunca como confirmada | **Cumple.** Doc 06 M4: «No está confirmada» |
| U3 | Cada resultado conserva certeza y procedencia | **Cumple.** Contrato §7.1 |
| U4 | Conflictos y solapes se muestran como advertencias, sin afirmar colisión confirmada | **Cumple.** Doc 06 reglas 5 y 6, A1–A6 |
| U5 | La certeza declarada no supera la evidencia | **Cumple.** Varias entradas están *infra*declaradas respecto de la evidencia hallada (§4), lo que es conservador |
| U6 | El texto de longitud no afirma más de lo que respalda la evidencia | **Cumple con reservas (R1).** Ver §4.2 |
| U7 | Ningún dato depende de material confidencial no autorizado | **Cumple.** Todas las evidencias de esta fase son E01–E26, con URL (Anexo B) |
| U8 | El estado `DRAFT` es visible | **Cumple.** `$estado`: no aprobado para producción |

**Reservas.**

- **R1.** El texto de Entrada dice «La longitud es compatible con {marca}» sin matiz de certeza. Para Visa, Discover (17–19), Diners (15–19) y Mastercard (16) no hay respaldo primario público de la longitud.
- **R2.** «otra red (GPN)» (texto aprobado en Doc 06) es ambiguo: según la fuente secundaria E23, la sigla GPN enlaza con *Gerbang Pembayaran Nasional*, esquema de Indonesia, y la fila no aporta más contexto. Cinco avisos carecen de respaldo público (§6).
- **R3.** C2 produce `ambiguous` entre Discover y UnionPay para 622126–622925, mientras que las fuentes públicas atribuyen ese rango a UnionPay (§5.2).

**Conclusión:** apto para el uso provisional descrito, con R1–R3 pendientes de decisión del responsable.

### 2.2 Condiciones futuras para `identified` (propuestas, sin aprobar)

El Doc 05 §7.4 ya exige cinco condiciones. Para que alguna entrada pueda aportarlas se proponen estas condiciones sobre la evidencia:

| # | Condición | Notas |
|---|---|---|
| I1 | Cada entrada coincidente es `verified-primary`: la **propia red** publica el rango, no un procesador, un adquirente ni un tercero | Hoy ninguna lo cumple |
| I2 | Alcance global: la fuente no limita el rango a un mercado o producto | Decisión de producto: ¿bastan varios documentos regionales coherentes de la misma red? |
| I3 | Vigencia: edición o fecha comprobable y revisada dentro de un plazo que fija el responsable | Hoy hay fuentes de 2007 a 2022 |
| I4 | Longitudes de la marca con evidencia primaria antes de afirmarlas sin matiz | Eje independiente del de rango |
| I5 | Conflictos aplicables resueltos con evidencia, o reclasificados por decisión documentada | C1, C2, C4, C5, C6 |
| I6 | Solapes aplicables resueltos o aceptados (condición 5 del Doc 05) | Un solape aplicable impide `identified` |
| I7 | Texto aprobado para `identified` (D7) | Hoy no existe |
| I8 | Control de cambios: nueva versión de datos, casos nuevos o actualizados, repetición de la suite y aprobación expresa; sin material confidencial no autorizado; licencias y condiciones de uso resueltas | Obligatorio |

Estas condiciones **no están aprobadas**. Si I2 se interpretara con criterio laxo, el efecto práctico sería que algunas entradas (por ejemplo las de Mastercard sin conflicto) podrían llegar a `identified` sin texto aprobado (I7). Por eso I2 e I7 deben decidirse antes de tocar los datos.

## 3. Fuentes utilizadas en esta fase

«Archivada» significa que se leyó una copia del Internet Archive de un documento oficial. «Leída» significa abierta y extraído su texto el 2026-10-12.

| ID | Fuente | Tipo, fecha o edición | Lectura | Qué respalda | Límites |
|---|---|---|---|---|---|
| E01 | [Mastercard Rules, edición 21-12-2017](https://web.archive.org/web/20180514224309/https://www.mastercard.us/content/dam/mccom/global/documents/mastercard-rules.pdf) | Oficial de la red, público, 309 págs. | Archivada | §3.18: Mastercard asigna BIN de los bloques 222100–272099 y 510000–559999. Define «Mastercard Account» con esos bloques | Edición de 2017. Copia de tercero |
| E02 | [Mastercard Rules, edición 7-06-2022](https://web.archive.org/web/20260107074848/https://www.mastercard.us/content/dam/mccom/global/documents/mastercard-rules.pdf) | Oficial de la red, público. Captura del 2026-01-07 | Archivada | Mismos bloques (§3.18) | No declara la longitud de una cuenta Mastercard general: solo 16 dígitos para cuentas virtuales y 13–19 para Maestro. La URL viva del documento responde 403 a `curl` (comprobado), por lo que no se pudo leer la edición vigente |
| E03 | [Mastercard, «BIN Data»](https://www.mastercard.com/mea/en/business/support/simplified-bin-account-range-table.html) | Oficial de la red, página | Leída | La tabla completa se entrega por API o archivo a clientes aprobados, con inicio de sesión o cuenta y aceptación de condiciones. Mastercard desaconseja soluciones de BIN no autorizadas | Límite de acceso, no de contenido |
| E04 | [Visa Core Rules and Visa Product and Service Rules, 18-04-2026](https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf) | Oficial de la red, público | Leída (2,7 M de caracteres) | No contiene la regla «empieza por 4», ni el bloque 400000–499999, ni longitudes de PAN, ni ISO 7812. Define BIN de forma genérica | Resultado negativo (§1) |
| E05 | [Visa Merchant Data Standards Manual, abril 2026](https://usa.visa.com/dam/VCOM/download/merchants/visa-merchant-data-standards-manual.pdf) | Oficial de la red, público | Leída (424 mil caracteres) | Sin declaración de primer dígito, rango ni longitud | Resultado negativo |
| E06 | [Visa, reglas y políticas](https://www.visa.com/en-us/support/visa-rules) | Oficial de la red, página | Leída | La versión pública de las reglas omite información propietaria y competitiva | Explica por qué E04 no contiene rangos |
| E07 | [American Express, Getting Started Guide (Reino Unido)](https://www.americanexpress.com/content/dam/amex/uk/staticassets/merchant/pdf/support-and-services/American_Express_Getting_Started_Guide.pdf) | Oficial de la red. PDF creado 2017-01-20, modificado 2018-01-17, 8 págs. | Leída | Los números de cuenta empiezan por 34 o 37 y tienen 15 dígitos, en formación 4-6-5 | Alcance Reino Unido |
| E08 | [American Express, guía de comprobación de la tarjeta (Hong Kong)](https://www.americanexpress.com/content/dam/amex/hk/en/staticassets/merchant/pdf/support-and-services/useful-information-and-downloads/GuidetoCheckingCardFaces.pdf) | Oficial de la red. PDF creado 2011, modificado 2016-03-09, 1 pág. | Leída | Los números de cuenta empiezan por 37 o 34; 15 dígitos grabados | Alcance Hong Kong. Documento antiguo |
| E09 | [American Express, FAQ de registro de cargo (Singapur)](https://www.americanexpress.com/content/dam/amex/sg/staticassets/merchant/pdf/useful-information/FAQs-RecordofCharge&SOCsubmission.pdf) | Oficial de la red. PDF de 2009, 1 pág. | Leída | Ejemplo de número de 15 dígitos que empieza por 37 | Solo un ejemplo. Documento de 2009 |
| E10 | [American Express, Merchant Reference Guide EE. UU., octubre 2019](https://www.americanexpress.com/content/dam/amex/us/merchant/merchant-channel/US_RefGuide_October_2019-Final.pdf) | Oficial de la red, 55 págs. | Leída | **No** declara prefijos ni longitud del número (solo que el CID tiene cuatro dígitos) | Resultado negativo |
| E11 | [Discover Global Network, «International Card Identification Features»](https://web.archive.org/web/20231021210245/https://www.discoverglobalnetwork.com/content/dam/discover/en_us/dgn/docs/international-card-identification-features.pdf) | Oficial de la red. IOP# 33845, © 2019. PDF creado 2019-05-10, modificado 2022-06-17, 2 págs. Sin marcas de confidencialidad (0 coincidencias) | Archivada (captura del 2023-10-21) | Todos los números de Diners Club empiezan por 30, 36, 38 o 39. Los de Discover empiezan por 6 y tienen 16 dígitos. Los números de Troy, RuPay, Elo y BC Global empiezan por 65 | La URL original ya redirige a una página de fraude. Tarjeta descrita por su aspecto físico, no es una tabla de rangos |
| E12 | [Discover Network, «BIN Ranges»](https://www.discoverglobalnetwork.com/resources/payments-providers/bin-ranges/) | Oficial de la red, página | Leída (solo texto) | Ofrece descarga de datos de rangos y recursos de habilitación. Enlaza a un PDF (Anexo B) | **El PDF enlazado no se abrió.** No se hacen inferencias sobre su contenido ni sobre sus condiciones de uso |
| E13 | [Discover Network, «Our Unique Payments Network»](https://www.discoverglobalnetwork.com/about-us/our-unique-network/) | Oficial de la red, página. La URL anterior (`/our-network/global-cardholders/`) redirige a esta | Leída | Discover Network procesa transacciones JCB y UnionPay en ciertos territorios, incluido EE. UU. Más de 30 alianzas | Es una declaración de alianza, no de rangos |
| E14 | [Diners Club EE. UU., gestión del fraude (2007)](https://web.archive.org/web/20071229064548/http://www.dinersclubus.com/dce_content/us/merchants) | Oficial de la red. Copia del 2007-12-29 | Archivada | Números de 16 dígitos que empiezan por 55 | Fuente de 2007. Es la que cita Wikipedia para el 55 |
| E15 | [Mastercard, alianza con Diners Club (2008)](https://web.archive.org/web/20081204135437/http://www.mastercard.com/in/merchant/en/solutions_resources/dinersclub.html) | Oficial de la red. Copia del 2008-12-04 | Archivada | Las tarjetas Diners de EE. UU. y Canadá llevan la marca Mastercard, número de 16 dígitos que empieza por 5, y se procesan como Mastercard. Fuera de esos países, número de 14 dígitos que empieza por 36 | Fuente de 2008. Estado actual no verificado |
| E16 | [Nets, Technical Reference Guide, Book 1, v3.3.4](https://www.nets.eu/dk-da/kundeservice/Verifikation%20af%20betalingsl%C3%B8sninger/Documents/ct-trg-otrs-en.pdf) | Oficial del operador de Dankort, 1054 págs., 2013-11-15 | Leída | La tarjeta Visa/Dankort se reconoce por el BIN que empieza por 4571. Dankort doméstica: 4571 y 5019 | Documento de 2013, de requisitos de terminal en Dinamarca |
| E17 | [Banco Popular de China, sucursal de Changsha, «¿Qué es la tarjeta estándar UnionPay?»](http://changsha.pbc.gov.cn/changsha/130060/130066/2172097/index.html) | Oficial del banco central. Publicada 2015-12-31 | Leída | El rango de BIN de las tarjetas estándar emitidas por los miembros de UnionPay es 622126–622925, prefijo «62». UnionPay pidió a ISO 800 BIN de prefijo 6 en 2002 | Página divulgativa regional. En chino |
| E18 | [Banco Popular de China, sucursal de Xining, mismo título](https://xining.pbc.gov.cn/xining/118296/2929364/118304/2728091/index.html) | Oficial del banco central. Publicada 2013-12-30 | Leída | Mismo contenido que E17 | Misma limitación |
| E19 | [Banco Popular de China, norma «Número de tarjeta y código del emisor»](http://camlmac.pbc.gov.cn/eportal/fileDir/rhwg/20001801f101.htm) | Oficial del banco central. Fecha no indicada en la página | Leída | Longitud de 13 a 19 dígitos; BIN de 6 dígitos con primer dígito 9 | Se aplica a tarjetas en RMB emitidas y usadas en China. **No** es la serie 62 ni una regla de UnionPay International |
| E20 | [UnionPay International, identidad de marca](https://www.unionpayintl.com/en/mediaCenter/brandCenter/brandEmbodiment/) (UP-BRAND) | Oficial de la red | Releída hoy | Tarjetas bancarias con el logotipo UnionPay: número que empieza por 62 u 81 | Alcance de tarjetas con logotipo |
| E21 | [JCB, guía de comercios para UnionPay](https://www.jcb.co.jp/merchant/services/payment/unionpay.html) (JCB-MER) | Oficial de un procesador. En japonés | Releída hoy | Tarjetas UnionPay generales de 13 a 19 dígitos. Tarjetas de crédito de 16 dígitos con 62 u 81 y holograma | Alcance de lo que JCB procesa |
| E22 | [UnionPay International, consejos de uso](https://m.unionpayintl.com/en/serviceCenter/cardUsingInstructions/816.shtml) | Oficial de la red | Leída | Se indica que el número empieza por 62 | Página de consejos de uso |
| E23 | [Wikipedia, Payment card number](https://en.wikipedia.org/wiki/Payment_card_number) (S1) | Secundaria | Releída hoy | Ver §7. La fila de Visa no tiene cita. Las de RuPay y GPN tampoco. Las longitudes de Discover, Diners y UnionPay citan una fuente de Discover (§7, riesgo 1). «GPN» enlaza con *Gerbang Pembayaran Nasional* | Editable y volátil |
| E24 | [Correo público de BKM a la lista W3C, 2019-11-18](https://lists.w3.org/Archives/Public/public-payments-wg/2019Nov/0036.html) | Correo de un empleado del operador de Troy | Leído | Patrón de Troy: prefijos 9792, 65, 36 y 2205; 16 dígitos habituales | No es un documento institucional |
| E25 | [Datatrans, «China UnionPay has new BIN range» (copia de 2021-01-16)](https://web.archive.org/web/20210116201438/https://www.datatrans.ch/en/know-how/news/detail/china-unionpay-has-new-bin-range/) (S5) | Procesador | Archivada | UnionPay usa desde 2019-01-01 el bloque 810000–817199 | La URL viva de los datos ya no lleva al artículo (§7) |
| E26 | [ANSI, programa de registro de IIN](https://www.ansi.org/about/roles/registration-program/iin) | Oficial (autoridad de registro de ISO/IEC 7812) | Leída en el navegador | El registro oficial de IIN lo produce CUSIP Global Services. La copia se obtiene contactando con la autoridad, y deben cumplirse calificaciones previas. Las copias de la norma ISO/IEC 7812 están disponibles en la tienda de ANSI | Acceso restringido |

Fuentes de los datos que se conservan sin cambios: A1, ISO-STD, ISO-NOTA, UP-OFF, S2, S3, S4, DIS-T, JCB-OFF y MC-ACC. Ningún material confidencial se utilizó como evidencia (Anexo B).

## 4. Inventario por rango

Leyenda de la columna de evidencia: **pública** (documento oficial accesible sin cuenta ni condiciones), **archivada** (solo la copia del Archivo de Internet), **restringida** (existe pero exige cuenta, condiciones, calificación o licencia), **no encontrada**.

### 4.1 Rangos

| Entrada | Certeza actual (fuente) | Evidencia primaria que falta | Hallazgo y disponibilidad pública | ¿Candidata? |
|---|---|---|---|---|
| `visa-4` | secondary (S1) | Bloque de Visa y longitudes publicados por Visa | **No encontrada** en las reglas públicas ni en el manual de datos (E04, E05). La versión pública omite información propietaria (E06). La fila de S1 no tiene cita | No |
| `mc-51-54` | secondary (S1) | Bloque de Mastercard publicado por la red | **Archivada** (E01, E02): el bloque 510000–559999 incluye 51–54 | Sí |
| `mc-55` | secondary (S1), C1 | Ídem; resolución de C1 | **Archivada** (E01, E02): 510000–559999 incluye 55. Ver §5.1 | Sí, tras C1 |
| `mc-2221-2720` | secondary (S1, S4) | Ídem | **Archivada** (E01, E02): 222100–272099 equivale exactamente a los prefijos 2221–2720 | Sí |
| `amex-34` | official-scope-limited (A1, Reino Unido) | Declaración sin límite de mercado | **Pública** en Reino Unido (E07) y Hong Kong (E08); ejemplo en Singapur (E09, solo el 37). La guía de EE. UU. no lo declara (E10) | Sí |
| `amex-37` | official-scope-limited (A1) | Ídem | **Pública**: Reino Unido, Hong Kong (E07, E08) y ejemplo de Singapur (E09) | Sí |
| `discover-6011` | secondary (S1) | Tabla de IIN de Discover | **Restringida.** Lo público solo dice que el número empieza por 6 y tiene 16 dígitos (E11). La tabla de rangos no es pública (Anexo B) | No |
| `discover-644-649` | secondary (S1) | Ídem | Ídem | No |
| `discover-65` | secondary (S1) | Ídem | **Restringida.** Además, E11 muestra que Troy, RuPay, Elo y BC Global (en la red Discover) también empiezan por 65. La atribución de 65 a Discover no está documentada públicamente | No |
| `discover-622126-622925` | secondary (S1), C2 | Tabla de IIN de Discover | **Restringida** para Discover. **Pública** para UnionPay: E17 y E18 atribuyen el rango a UnionPay. Ver §5.2 | No |
| `unionpay-62` | official-scope-limited (UP-BRAND, JCB-MER, S1) | Extensión completa del bloque 62 | **Pública y de alcance limitado** (E20, E21, E22). Las páginas del banco central describen solo 622126–622925 (E17, E18). Ninguna fuente pública localizada delimita todo el bloque 62 | No |
| `unionpay-81` | official-scope-limited (UP-BRAND, JCB-MER), C6 | Extensión del 81 y asignación | **Pública y de alcance limitado** (E20, E21). Ver §5.5 | No |
| `unionpay-810000-817199` | secondary (S5), C6 | Declaración de UnionPay del bloque | **Archivada** de un procesador (E25). No se encontró declaración de UnionPay. La URL viva de S5 está rota | No |
| `diners-30` | secondary (S1), C4 | Extensión dentro de 30 | **Archivada** a nivel de prefijo (E11: «30»). No delimita subrangos. Ver §5.3 | Parcial |
| `diners-36` | secondary (S1) | Declaración de la red | **Archivada** (E11: «36»; E15 confirma 14 dígitos fuera de EE. UU. y Canadá) | Sí |
| `diners-38-39` | secondary (S1) | Declaración de la red | **Archivada** (E11: «38» y «39») | Sí |

**Resumen:** 8 entradas candidatas (Mastercard 3, Amex 2, Diners 3, de las cuales `diners-30` solo en parte) y 8 sin evidencia primaria pública del rango. «Candidata» significa que existe evidencia que **permitiría proponer** una revisión de la certeza, no que la certeza deba cambiar: depende de I1–I3.

### 4.2 Longitudes

| Marca | En los datos | Evidencia pública hallada | Observación |
|---|---|---|---|
| Visa | 13, 16, 19 | **Ninguna oficial** (E04, E05). La fila de S1 no tiene cita | Sin respaldo |
| Mastercard | 16 | E15: 16 dígitos en las tarjetas Diners de EE. UU. y Canadá, que se procesan como Mastercard. E02: 16 solo para cuentas virtuales | Respaldo indirecto |
| American Express | 15 | E07, E08, E09: 15 dígitos | Respaldado (oficial, alcances regionales) |
| Discover | 16, 17, 18, 19 | E11: los números de Discover tienen 16 dígitos | **17–19 sin respaldo público.** S1 cita el aviso de Discover |
| UnionPay | 13–19 | E21: 13–19 en lo que procesa JCB; 16 en las tarjetas de crédito 62/81 con holograma. E19: 13–19 en la norma china doméstica | Respaldo de alcance limitado (C5) |
| Diners Club | 14–19 | E15: 14 dígitos (36) fuera de EE. UU. y Canadá; E14: 16 dígitos (55) | **15 y 17–19 sin respaldo público** |

Si un usuario introduce, por ejemplo, 18 dígitos que coinciden con Discover, el texto actual dice que la longitud es compatible, apoyándose en un dato sin respaldo primario público (R1).

## 5. Conflictos

C3 está retirado y no se analiza.

### 5.1 C1 — prefijo 55 (Mastercard frente a Diners Club EE. UU. y Canadá)

- **Datos.** `mc-55` lleva C1. La entrada de Diners no existe en el archivo. Efecto: Mastercard siempre `provisional`.
- **Evidencia.** E01 y E02 asignan a Mastercard el bloque 510000–559999, que incluye el 55. E14 (2007) dice que las cuentas Diners Club EE. UU. tienen 16 dígitos y empiezan por 55. E15 (2008) dice que las tarjetas Diners emitidas en EE. UU. y Canadá llevan marca Mastercard, 16 dígitos con inicio 5, y se procesan como Mastercard.
- **Interpretación.** Lo documentado no describe dos redes con asignaciones independientes del mismo prefijo, sino tarjetas Diners emitidas dentro del bloque de Mastercard y procesadas por Mastercard. La diferencia es entre **marca visible** y **red de procesamiento**.
- **Incertidumbres.** E14 y E15 son de 2007 y 2008. No se verificó la situación actual de esas tarjetas.
- **Qué se cierra públicamente:** que el 55 pertenece al bloque de Mastercard (E01, E02). **Qué no:** si hoy circulan tarjetas Diners con 55 y cómo debe llamarse la marca, que es una decisión de producto.

### 5.2 C2 — rango 622126–622925 (Discover frente a UnionPay)

- **Datos.** `discover-622126-622925` lleva C2. Efecto: `ambiguous` entre Discover y UnionPay; no se resuelve por especificidad.
- **Evidencia.** E17 y E18 (banco central de China, 2015 y 2013) dicen que el rango de las tarjetas estándar UnionPay es 622126–622925 y que UnionPay solicitó a ISO 800 BIN de prefijo 6 en 2002. El rango contiene exactamente 800 BIN (622925 − 622126 + 1). S1 coloca la fila «622126–622925 (China UnionPay co-branded)» dentro del bloque de Discover. E13 solo declara que Discover procesa transacciones UnionPay en ciertos territorios.
- **Interpretación.** La evidencia pública atribuye el rango a UnionPay como emisor de BIN. La relación con Discover es de aceptación y enrutamiento por alianza. No se localizó documento público que asigne esos BIN a Discover como marca propia.
- **Incertidumbres.** Las páginas del banco central tienen más de diez años y son divulgativas. «Co-branded» en S1 puede significar tarjetas UnionPay con marca Discover; no se verificó. Los rangos de Discover no son públicos (Anexo B).
- **Conclusión.** Hay evidencia pública suficiente para **proponer** que una futura versión atribuya el rango a UnionPay y trate a Discover como socio de aceptación. Eso cambiaría el resultado de esas entradas de `ambiguous` a `provisional` de UnionPay y afectaría a casos existentes. Requiere decisión de producto y control de cambios.

### 5.3 C4 — subrango 300–305 de Diners Club

- **Datos.** `diners-30` cubre todo el prefijo 30 (3000–3099). La descripción de C4 habla de 300–305.
- **Evidencia.** E11 (2019, copia archivada): todos los números de Diners empiezan por 30, 36, 38 o 39. Respalda el prefijo «30» a nivel de dos dígitos, sin delimitar subrangos.
- **Incertidumbres.** No hay fuente pública que diga qué parte de 30xx pertenece a Diners ni que ninguna otra red use rangos dentro de 30. La entrada es más ancha que los «300–305» de la descripción.
- **Conclusión.** Cerrado a nivel de prefijo; abierto en la extensión. La extensión exige la tabla de rangos (restringida) o el registro ISO (E26, no público). Conviene reformular C4 como «extensión no verificada dentro del prefijo 30» y aclarar cuál de las dos afirmaciones (30 o 300–305) representa la entrada.

### 5.4 C5 — longitudes de UnionPay (13–19 frente a 16–19)

- **Datos.** El archivo usa 13–19 (JCB-MER). S1 indica 16–19.
- **Evidencia.** E21: UnionPay general de 13 a 19 dígitos en lo que procesa JCB; 16 para las tarjetas de crédito 62/81 con holograma. E19: 13–19 en la norma china doméstica (primer dígito 9), que no es la serie 62. S1 (16–19) cita el aviso de Discover, no utilizable. No se encontró declaración de longitud de UnionPay International.
- **Conclusión.** Las fuentes públicas respaldan 13–19 con alcance limitado y no hay fuente pública para 16–19 distinta de S1. No se puede resolver con acceso público. Mantener 13–19 con C5 abierto, o matizar el texto de longitud (R1).

### 5.5 C6 — atribución del prefijo 81 (UnionPay frente a RuPay)

- **Datos.** `unionpay-81` y `unionpay-810000-817199` llevan C6. Comportamiento aprobado: UnionPay `provisional` con aviso de RuPay.
- **Evidencia a favor de UnionPay.** E20 y E21 (alcance limitado) citan el prefijo 81. E25 (procesador, copia de 2021) dice que UnionPay usa desde 2019 el bloque 810000–817199.
- **Evidencia a favor de RuPay.** Solo la fila de S1 (RuPay 81 y 82), sin cita. E11 indica que el número de tarjeta RuPay Global de 16 dígitos empieza por 65. El pasaje consultado no menciona el prefijo 81 y, por tanto, no permite confirmar ni descartar su asignación a RuPay. No se localizó documento público de NPCI o RuPay con rangos 81 o 82, y la página de RuPay en Wikipedia no los contiene.
- **Interpretación.** La atribución de 81 a UnionPay tiene dos fuentes oficiales de alcance limitado y una de procesador. La atribución a RuPay no tiene respaldo público localizado. Ausencia de evidencia pública no es evidencia de ausencia: NPCI puede tener esos datos restringidos.
- **Conclusión.** No hay colisión demostrada (ya lo dice el Doc 05). El aviso se conserva por prudencia, pero conviene documentarlo como respaldado solo por una fila secundaria sin cita.

## 6. Los ocho avisos de solape

| # | Entrada | Red | Prefijo | Respaldo en los datos | Evidencia pública nueva | Estado |
|---|---|---|---|---|---|---|
| 1 | `visa-4` | Dankort | 4571 | S1 (cita la guía de Nets) | E16: Visa/Dankort se reconoce por el BIN que empieza por 4571 (2013) | **Respaldado.** Es una tarjeta Visa cobrandeada con Dankort, no una colisión |
| 2 | `discover-6011` | RuPay | 60 | S1, sin cita | No encontrada | **Sin respaldo público** |
| 3 | `discover-65` | RuPay | 65 | S1, sin cita | E11: RuPay Global empieza por 65 | **Respaldado** (2019) |
| 4 | `discover-65` | Troy | 65 | S1 | E11: Troy empieza por 65. E24: patrón de BKM con 65 | **Respaldado** (2019) |
| 5 | `discover-622126-622925` | GPN | 60–63 | S1, sin cita | No encontrada. GPN es el esquema de Indonesia. Bank Indonesia no lista prefijos en lo localizado | **Sin respaldo público** |
| 6 | `unionpay-62` | GPN | 60–63 | S1, sin cita | Ídem | **Sin respaldo público** |
| 7 | `unionpay-81` | RuPay | 81 | S1, sin cita | No encontrada. E11 dice 65 | **Sin respaldo público** |
| 8 | `unionpay-810000-817199` | RuPay | 81 | Heredado del prefijo 81 | Ídem | **Sin respaldo público.** El Doc 05 §3 ya dice que no prueba colisión del bloque |

**Lo que falta en la lista.**

- E11 muestra que **Elo** y **BC Global** también empiezan por 65, y no figuran en los avisos. La lista del prefijo 65 es **incompleta**.
- E24 incluye en el patrón de Troy los prefijos 36 y 2205 además de 9792 y 65. La data solo recoge el 65.

Los textos A5 y A6 dicen «en fuentes para {red}», lo que es verdadero pero no es exhaustivo. Cualquier cambio de esos textos requiere control de cambios (Doc 06 §9).

## 7. Riesgos, incertidumbres, contradicciones y límites de las fuentes

| # | Riesgo o límite | Consecuencia |
|---|---|---|
| 1 | **Circularidad de S1.** Para las longitudes de Discover, Diners y UnionPay, S1 cita (referencia [10]) una versión archivada de 2017 de un documento de cumplimiento de Discover. **No se abrió esa versión**, así que no se sabe qué contiene | Esas longitudes tienen trazabilidad indirecta a un documento de Discover cuyo contenido no se ha podido comprobar. Wikipedia es pública, pero su origen no es claramente público |
| 2 | **Volatilidad de S1 (E23).** Es secundaria y editable. Visa, RuPay y GPN no tienen cita | No debe ser la única base de una certeza |
| 3 | **Antigüedad.** E14 (2007), E15 (2008), E09 (2009), E08 (2011/2016), E16 (2013), E17–E18 (2013/2015), E11 (2019/2022), E01 (2017), E02 (2022) | La vigencia (I3) es una decisión pendiente |
| 4 | **Alcance limitado.** Documentos regionales (E07, E08, E09), de procesador (E21, E25) o de una norma doméstica (E19) | No sirven por sí solos para `verified-primary` global (I2) |
| 5 | **Copias de tercero.** E01, E02, E11, E14, E15 y E25 se leyeron en el Archivo de Internet | No se pudo comprobar la edición vigente en la red; mastercard.us, ISO, ANSI y la ABA rechazan clientes que no son un navegador |
| 6 | **Extracción de PDF.** `pdftotext` puede omitir tablas e imágenes | Los resultados negativos (E04, E05, E10) son «no encontrado», no «no existe» |
| 7 | **«GPN» ambiguo.** Según la fuente secundaria E23, la sigla enlaza con *Gerbang Pembayaran Nasional* (Indonesia). La fila de S1 no especifica más | Riesgo de confusión en el texto «otra red (GPN)» |
| 8 | **Enlaces rotos o movidos.** La URL viva de S5 redirige a la portada de Datatrans. La de DIS-T redirige a «check-your-card-reader». La de E11 redirige a una página de fraude | Las fuentes citadas por URL pueden dejar de ser comprobables |
| 9 | **Posible restricción de uso de una fuente de Discover.** La página pública E12 enlaza a un PDF que no se abrió; no se hacen inferencias sobre su contenido ni sobre sus condiciones de uso | Cualquier uso de documentos de Discover distintos de los listados en §3 requiere decisión del responsable (Anexo B) |
| 10 | **Marca frente a red.** C1 muestra que una tarjeta puede llevar una marca visible distinta de la red de procesamiento | El producto debe decidir qué significa «marca» |
| 11 | **Longitudes no matizadas.** El texto «compatible» se apoya en longitudes sin respaldo para Visa, Discover y Diners | R1 |

## 8. Recomendaciones priorizadas

**A. Verificables públicamente** (no exigen cuenta, condiciones ni licencia).

| Prioridad | Acción | Condicionantes |
|---|---|---|
| 1 | Fijar el umbral de `verified-primary` (I1–I3): qué se entiende por «global» y qué antigüedad se acepta | Decisión de producto. Precede a cualquier cambio de certeza |
| 2 | Decidir cómo tratar las longitudes sin respaldo (R1): conservar, matizar el texto o restringirlas a las respaldadas | Cambiar textos requiere control de cambios |
| 3 | Mastercard (3 entradas): evaluar subir la certeza con E01 y E02 | Hace falta la edición vigente. Obtenerla desde mastercard.us exige permiso de descarga |
| 4 | American Express (2 entradas): evaluar con E07–E09. Buscar una declaración global o de EE. UU. | Hoy solo hay documentos de tres mercados y de 2009 a 2018 |
| 5 | Diners Club (`36`, `38–39` y el prefijo `30`): evaluar con E11 y obtener una copia vigente | La URL original ya no sirve el PDF |
| 6 | Decidir C1 (marca visible frente a red) | Decisión de producto |
| 7 | Decidir C2: atribuir 622126–622925 a UnionPay o mantener `ambiguous` | Cambia resultados y casos. Control de cambios |
| 8 | Avisos de solape: conservar los 3 respaldados; decidir qué hacer con los 5 sin respaldo; revisar la etiqueta «GPN»; considerar Elo y BC Global | Cambiar textos requiere control de cambios |
| 9 | Mantenimiento de fuentes: actualizar S5 (copia archivada) y DIS-T (URL nueva); añadir fecha o edición de cada fuente | Va en una futura versión de datos |

**B. Exigen acceso autorizado** (no se pudieron obtener sin cuenta, condiciones, calificación o licencia).

| Qué | Cómo se obtendría | Límite |
|---|---|---|
| Rangos y longitudes de Visa | Canales de Visa para clientes | E04 y E06: la versión pública los omite |
| Tabla de IIN de Discover | Canales de Discover autorizados para el responsable | Sin fuente pública utilizable |
| Extensión completa del bloque 62 de UnionPay y longitudes | UnionPay International | No se encontró documento público |
| Datos de BIN de RuPay (60, 65, 81, 82, 508) | NPCI | No se localizó documento público |
| Tabla de BIN de Mastercard | BIN Lookup API o archivo SBART (E03) | Cuenta y aceptación de condiciones |
| Registro ISO de IIN | CUSIP Global Services (E26) | Calificaciones previas |
| Prefijos de GPN (Indonesia) | Bank Indonesia, ASPI o las entidades de conmutación | No se localizó lista pública |
| Edición vigente de la guía de Nets | Nets o Teller | No se buscó |

## 9. Recomendación final

**Mantener el comportamiento provisional actual** y **planificar una futura versión de los datos (`draft-0.9`) acotada** a lo verificable públicamente:

1. El comportamiento provisional ya cumple los criterios U1–U8, con R1–R3 pendientes de decisión.
2. Una versión posterior podría, si el responsable lo decide: actualizar las fuentes (E01 a E26 donde proceda), revisar la certeza de Mastercard, American Express y Diners Club, decidir C1 y C2, depurar los avisos de solape y matizar las longitudes.
3. **No perseguir `identified`** hasta decidir I1–I3 y el texto D7. Con un umbral laxo, entradas como las de Mastercard podrían pasar a `identified` sin texto aprobado.
4. Los datos de Visa, Discover y UnionPay solo pueden mejorar con acceso autorizado (§8-B). Mientras tanto, siguen siendo `secondary` o `official-scope-limited`.

Ninguna de estas acciones se ha realizado. Cualquier cambio de datos, de textos del Documento 06 o de casos requiere control de cambios y autorización expresa. La interfaz sigue sin autorización.

## 10. Estado de las decisiones

- **Evaluación:** completada en esta versión.
- **Eliminación de las dos copias de D1:** completada. Ambas constan como eliminadas, y su ausencia está verificada, según lo registrado en el Anexo B.1.
- **Pendiente (responsable de producto):** umbral de `verified-primary` (I1–I3); tratamiento de longitudes (R1); C1 y C2; avisos sin respaldo y etiqueta «GPN» (R2); decisión sobre si conservar o eliminar el directorio contenedor vacío descrito en el Anexo B. Esta decisión es de limpieza y no condiciona que la eliminación de las dos copias se considere completada.
- **No autorizado:** interfaz; `draft-0.9`; uso de material confidencial no autorizado; aprobación de `draft-0.8` para producción.

## Anexo A. Afirmaciones del buscador no verificadas y consultas sin resultado

Estas afirmaciones aparecieron en resúmenes del buscador y **no se usaron**:

- Que el documento «international-card-identification-features» de Discover estuviera en su URL original con los prefijos de Diners. La URL original no sirve el PDF. Se leyó solo la copia archivada (E11).
- Un aviso de Discover de septiembre de 2008 alojado por un tercero, con rangos 622126–622925, 644000–649999 y 650000–659999. No se abrió ni se usa.
- Un contrato de servicios de comerciante de un banco, alojado por una tesorería estatal, con «Visa empieza por 4 y 16 dígitos». No se abrió; es un contrato de adquirente, no una fuente de Visa.
- Un aviso de un procesador (SpeedLine) y una presentación de PCI SSC sobre el bloque 81 de UnionPay. No se abrieron.
- Páginas de Bank Indonesia sobre GPN (PBI 19/8/PBI/2017 y otras). Las búsquedas no devolvieron prefijos de BIN.
- Un artículo de Finextra sobre Troy y Discover, que cita S1. No se abrió.

Consultas sin hallazgo utilizable: reglas públicas de Visa (E04, E05); guía de EE. UU. de American Express (E10); NPCI y RuPay (sin rangos 81 o 82); Bank Indonesia (sin prefijos); UnionPay International (sin longitud).

URL que respondieron 403 a clientes que no son un navegador: ISO (ISO-STD, ISO-NOTA), la web de Mastercard EE. UU. (listas de verificación de 2016 y guía SBART), ANSI y la ABA. No se eludió ningún bloqueo.

## Anexo B. Incidentes durante la investigación

**B.1 — Material confidencial encontrado.**

- Durante la investigación se abrió un documento de una URL pública de Discover que contenía material marcado como confidencial y propietario.
- **No se utilizó como evidencia.** No se cita, no se reproduce y ninguna conclusión de este documento se apoya en él. La investigación se sustenta en E01–E26, cada una con su URL.
- **Eliminación de copias (2026-10-13).** El sistema había generado dos copias automáticas de ese documento en la carpeta de resultados de la sesión, fuera del proyecto. Se eliminaron tras identificar sus rutas completas, y se verificó que ya no existen. El directorio contenedor de una de ellas quedó vacío y no se eliminó; pendiente de decisión del responsable.
- La página pública E12 enlaza a un PDF que **no se abrió**. No se hacen inferencias sobre su contenido ni sobre sus condiciones de uso.

**B.2 — Diálogo de descarga.** Al navegar a un PDF de American Express (E10) con el navegador integrado, la aplicación mostró al usuario un cuadro «Guardar». No se completó ninguna descarga por mi parte. Se leyó el mismo PDF en memoria con `curl` y `pdftotext`.

**B.3 — Archivos temporales.** Dos archivos temporales de sondeo se crearon y se eliminaron en `/tmp` durante la investigación. No queda ninguno.
