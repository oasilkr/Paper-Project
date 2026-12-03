# Polymorph — Documento 06: matriz de presentación (APROBADO como especificación funcional de presentación)

Fecha: 2026-10-12 · Base: Documento 05 v0.8, contrato §7.1, datos `draft-0.8`, 91 casos.
Estado: **aprobado como especificación funcional de presentación** (registro en §9). No sustituye a §7.6, que permanece sin cambios. No hay interfaz implementada y su implementación **no está autorizada**. Los datos `draft-0.8` **no están aprobados para producción**. El servicio, los datos, el Documento 05 y los 91 casos no se modifican.

## 0. Cambios respecto a la versión anterior

**Decisiones de producto aplicadas:**

| # | Decisión | Aplicación |
|---|---|---|
| 1 | E7 | «La longitud es compatible con {marcas}.», en lugar de «Entrada completa» |
| 2 | Avisos | Conflictos relevantes visibles. Solapes en un control «Avisos de prefijo (n)». **No se descarta ningún aviso aplicable**, tampoco una red con `match` y `partial` a la vez |
| 3 | Orden | Entrada, Marca, Luhn, Avisos |
| 4 | K4 | Se oculta: E4 ya comunica que faltan dígitos |
| 5 | GPN | «otra red (GPN)» en el texto visible |
| 6 | Provisional | Se añade una causa breve («respaldada por fuentes secundarias», «con evidencia de alcance limitado») sin repetir conflictos ni solapes, que ya están en Avisos |
| 7 | `identified` | Sin texto. Cualquier texto futuro requiere aprobación explícita |
| 8 | Pruebas | Se compara el texto exacto en pruebas específicas de presentación (§6) |

**Correcciones obligatorias:**

- **E7** solo se aplica si existe al menos una candidata `match` y **todas** las candidatas coincidentes pasan la longitud.
- **E8** (sin candidatas coincidentes) se evalúa **antes** que los segmentos de longitud, para que una condición vacía no la desplace.
- **Resultados mixtos:** los segmentos de longitud no son excluyentes. Se informan todos (§3). K2 sigue el mismo criterio (K2 mixto).
- **Fixture sintético específico** `card-presentation-mixed-length.synthetic.json` con 16 casos (PM01–PM16).

**Segunda ronda (puntos resueltos y ajustes):**

| Punto | Resolución |
|---|---|
| P1 | Varias frases dentro de una sola línea de Entrada |
| P2 | «El número coincide con todas.» para tres o más marcas |
| P3 | Causas breves de provisionalidad. El alcance literal se conserva cuando la razón lo contiene (`scope-limited:<alcance>`) |
| P4 | Una línea por identificador de conflicto, sin duplicados |
| P5 | Se omite «Cumple la política.» en E7 |
| P6 | Lista de casos de §5.3 aprobada para expectativas de presentación, sin modificar los 91 casos originales |
| Ajuste 1 | Prioridad determinista para las causas de M4 (§1, regla 8), independiente del orden de `brand.reasons`. PR01 y PR10 alineados con los motivos reales del servicio. Prueba sintética de invariancia al orden (§5.4) |
| Ajuste 2 | §3 corregido: los escenarios «todas incompletas» incluyen Visa, Mastercard, Amex, Discover y Diners, no solo 10–12 dígitos |

## 1. Modelo de líneas y prioridad

Cuatro líneas, en este orden: **Entrada**, **Marca**, **Luhn**, **Avisos**.

**Regla 1.** **Errores exclusivos.** E1, E2 y E3 se muestran solos y suprimen las demás líneas.

**Regla 2.** **E4** (menos de 10 dígitos) se muestra con Marca (si hay) y Avisos. **No hay línea de Luhn** (K4 oculto).

**Regla 3.** **Entrada completa por política (10 a 19 dígitos):**

- **3.a** Si **no hay candidatas `match`** → E8.
- **3.b** Si no, se clasifican las candidatas `match` por su longitud (`byCandidate`) en incompletas (I), incompatibles (F) y compatibles (P).
- **3.c** Si I y F están vacías → **E7**.
- **3.d** Si no → «Cumple la política.» seguido de los segmentos que existan, **todos y en este orden**: **E5** (I), **E6** (F), **E9** (P). Ningún segmento oculta a otro.

**Regla 4.** **Marca, Luhn:** una fila por estado, mutuamente excluyentes.

**Regla 5.** **Avisos:** conflictos visibles (por identificador). Solapes en «Avisos de prefijo (n)», con n = número de pares distintos (red, estado). No se descarta ninguno.

**Regla 6.** Los avisos **nunca sustituyen** a Entrada ni a Marca. Van debajo, con jerarquía secundaria.

**Regla 7.** **Solo lectura respecto del contrato.** La presentación consume el resultado del servicio y construye los mensajes visibles, pero no altera ni sustituye el objeto de resultado. En K2 y K2m puede contextualizar el mensaje visible de Luhn según la longitud por marca; `checks.luhn.status` permanece en `fail`.

**Regla 8.** **Causa de M4 con prioridad determinista.** La causa breve se elige del **conjunto** de `brand.reasons`, nunca por su posición. Prioridad: **(1)** `scope-limited:<alcance>`, con el alcance literal (si hay varios, el menor por orden alfabético); **(2)** `not-verified-primary:official-scope-limited`; **(3)** `not-verified-primary:secondary`; **(4)** sin causa. Los conflictos (`pending-conflict`) y los solapes (`overlap-…`) **no son causas**: se muestran en Avisos y no se repiten en M4. Con el servicio actual cada resultado `provisional` emite una sola razón de causa; la prioridad protege frente a combinaciones futuras.

`{marcas}` se escribe «A», «A y B» o «A, B y C», con el nombre visible de la marca (campo `nombre` de los datos). El servicio devuelve identificadores, no nombres.

## 2. Matriz de mensajes

Cada fila: **Combinación** del contrato · **Texto exacto** · **Condición** · **Casos de los 91 que la activan** · **PR que la comprueba** (con expectativa de clase hoy).

### 2.1 Entrada

| ID | Combinación del contrato | Texto exacto | Condición | Casos (n) | PR |
|---|---|---|---|---|---|
| E1 | `structurally-invalid`, `forbidden-character` | «Carácter no permitido en la posición {N}. Use solo dígitos, espacios o guiones.» (N = índice + 1) | Exclusivo | 4 | PR08 |
| E2 | `structurally-invalid`, `too-long` | «Hay más de 19 dígitos.» | Exclusivo | 1 | — |
| E3 | `empty` | «Introduzca el número de la tarjeta.» | Exclusivo | 2 | PR09 |
| E4 | `incomplete` (menos de 10 dígitos) | «Faltan dígitos para cumplir la política (mínimo 10).» | Sin línea de Luhn | 46 | PR06, PR11 |
| E5 | `complete` y alguna candidata con longitud `incomplete` | «Faltan dígitos para la longitud de {marcas}.» (segmento, tras «Cumple la política.») | Segmento no exclusivo | 7 | PR01, PR12 |
| E6 | `complete` y alguna candidata con longitud `fail` | «La longitud no coincide con la de {marcas}.» (segmento) | Segmento no exclusivo | 3 | PR10 |
| E7 | `complete`, al menos una candidata `match` y **todas** `pass` | «La longitud es compatible con {marcas}.» | Sin I ni F | 24 | PR02, PR03, PR04 |
| E8 | `complete` y **ninguna** candidata `match` | «Cumple la política. Sin marca determinada: no se comprueba la longitud por marca.» | Se evalúa antes de los segmentos | 4 | PR07 |
| E9 | `complete`, hay candidata `pass` y además I o F | «La longitud es compatible con {marcas}.» (segmento final) | Solo en resultados mixtos | 0 | PM03, PM04, PM07, PM08 (sintético) |

### 2.2 Marca

| ID | Combinación | Texto exacto | Casos (n) | PR |
|---|---|---|---|---|
| M1 | `unknown` | «Marca no reconocida en el alcance actual. No significa que el número sea inválido.» | 14 | PR07, PR11 |
| M2 | `indeterminate`, `prefix-incomplete` | «Marca aún no determinada. Siga introduciendo dígitos.» + «Posibles: {marcas}.» si hay candidatas parciales | 4 | — |
| M3 | `indeterminate`, `other-brand-may-match` | «Marca aún no determinada. Por ahora coincide con {A}, pero {B} sigue siendo posible.» (plural: «siguen siendo posibles») | 3 | — |
| M4 | `provisional` | «Marca provisional: {A}{causa}. No está confirmada.» Causa: «, respaldada por fuentes secundarias» (`not-verified-primary:secondary`); «, con evidencia de alcance limitado» (`…:official-scope-limited`); «, con alcance limitado ({alcance})» (`scope-limited`). **No repite conflictos ni solapes.** Si hay varias causas, rige la prioridad de la regla 8 de §1 | 59 | PR01, PR02, PR04, PR05, PR12 |
| M5 | `ambiguous` | «Varias marcas posibles: {marcas}. El número coincide con ambas.» (dos) / «…con todas.» (tres o más) | 4 | PR06 |
| M6 | `identified` | **Sin texto.** Requiere aprobación explícita | 0 | — |
| M7 | `not-evaluated` | Sin línea | 7 | — |

| Estado | Palabra clave | Dice | No dice |
|---|---|---|---|
| `unknown` | «no reconocida» | Ninguna regla conocida coincide ni puede coincidir | Que el número sea inválido |
| `indeterminate` | «aún no determinada» | Faltan dígitos o hay otra marca posible | Que haya una candidata firme |
| `provisional` | «provisional» | Hay una candidata con respaldo no verificado por completo | Que esté confirmada |
| `ambiguous` | «varias marcas posibles» | El número ya coincide con dos o más marcas | Que se pueda elegir una |

### 2.3 Luhn

| ID | Combinación | Texto exacto | Casos (n) | PR |
|---|---|---|---|---|
| K1 | `pass` | «Dígito de control correcto. No confirma que la tarjeta exista ni que pueda utilizarse.» | 29 | PR02, PR07 |
| K2 | `fail`, hay candidatas I y **ninguna** P, ninguna F | «No concluyente: faltan dígitos para la longitud de {marcas}.» | 5 | PR01 |
| K2m | `fail`, hay I y F, ninguna P | «No concluyente: faltan dígitos para la longitud de {I}. Para {F}, la longitud ya no coincide.» | 0 | PM06 (sintético) |
| K3 | `fail` en cualquier otro caso (hay P, o no hay I) | «No supera la comprobación de Luhn.» | 4 | PR03, PR10 |
| K4 | `not-run`, `input-incomplete` | **Sin línea** (E4 ya lo comunica) | 46 | — |
| K5 | `not-run`, `input-empty` o `input-invalid` | Sin línea | 7 | — |

El contrato conserva `fail` en K2, K2m y K3. Solo cambia el texto.

### 2.4 Avisos

Conflictos visibles. Solapes dentro de «Avisos de prefijo (n)». Ninguno afirma una colisión confirmada.

| ID | Combinación | Texto exacto | Casos (n) | PR |
|---|---|---|---|---|
| A1 | Candidata con conflicto `C1` | «Aviso: el prefijo 55 figura también para Diners Club en una fuente secundaria. Está pendiente de verificar.» | 3 | — |
| A2 | Conflicto `C2` | «Aviso: este intervalo figura para Discover y para UnionPay en fuentes públicas. Está pendiente de verificar.» | 4 | — |
| A3 | Conflicto `C4` | «Aviso: el subrango 300–305 de Diners Club no está verificado.» | 2 | — |
| A4 | Conflicto `C6` | «Aviso: el prefijo 81 figura también para RuPay en una fuente secundaria. La atribución de rangos está pendiente.» | 6 | — |
| A5 | `overlaps[].estado: match` | «Aviso: este prefijo también aparece en fuentes para {red}. Es una advertencia de prefijo, no una colisión confirmada.» | 31 | — |
| A6 | `overlaps[].estado: partial` | «Aviso: con más dígitos, el número podría coincidir con un prefijo de {red}. Es una advertencia, no una colisión confirmada.» | 2 | — |

`{red}`: RuPay, Troy, Dankort y **otra red (GPN)**. C5 y C3 (retirado) no tienen aviso: el contrato no los expone por resultado.

## 3. Resultados mixtos de longitud

Criterio: **ninguna situación de longitud oculta a otra.** La línea de Entrada concatena los segmentos E5, E6 y E9 que existan. La línea de Luhn aplica K2 o K2m según haya o no candidatas incompatibles.

| Candidatas coincidentes | Línea de Entrada | Luhn si falla |
|---|---|---|
| Todas compatibles | E7 | K3 |
| Compatible + incompleta | «Cumple la política. Faltan dígitos para la longitud de {I}. La longitud es compatible con {P}.» | K3 (hay una compatible) |
| Incompleta + incompatible | «Cumple la política. Faltan dígitos para la longitud de {I}. La longitud no coincide con la de {F}.» | **K2m** |
| Compatible + incompleta + incompatible | Los tres segmentos, en orden I, F, P | K3 |
| Todas incompatibles | «Cumple la política. La longitud no coincide con la de {F}.» | K3 |
| Todas incompletas | «Cumple la política. Faltan dígitos para la longitud de {I}.» | **K2** |

**Qué puede ocurrir con los datos del borrador `draft-0.8`, para entradas de 10 a 19 dígitos**, según las longitudes de cada marca:

| Marca | Longitudes | Incompleta (I) | Incompatible (F) | Compatible (P) |
|---|---|---|---|---|
| Visa | 13, 16, 19 | 10, 11, 12, 14, 15, 17, 18 | — | 13, 16, 19 |
| Mastercard | 16 | 10 a 15 | 17 a 19 | 16 |
| American Express | 15 | 10 a 14 | 16 a 19 | 15 |
| Discover | 16 a 19 | 10 a 15 | — | 16 a 19 |
| UnionPay | 13 a 19 | 10, 11, 12 | — | 13 a 19 |
| Diners Club | 14 a 19 | 10 a 13 | — | 14 a 19 |

- **«Todas incompletas»** no se limita a 10–12 dígitos. Ocurre con una sola candidata en cualquiera de las marcas de la tabla (por ejemplo Visa con 14 o 15 dígitos, o American Express con 10 a 14). Con dos candidatas ocurre en el prefijo 622126–622925 (Discover y UnionPay) con 10 a 12 dígitos.
- **«Compatible + incompleta»** solo ocurre con dos candidatas: Discover (incompleta) y UnionPay (compatible) con 13 a 15 dígitos y prefijo 622126–622925.
- **«Todas compatibles»** con dos candidatas: ese mismo prefijo con 16 a 19 dígitos.
- **«Todas incompatibles»** y **«incompleta + incompatible»** no pueden darse con dos candidatas de los datos actuales. Con una sola candidata, «incompatible» ocurre en Mastercard (17 a 19) y American Express (16 a 19). Los demás mixtos solo aparecen en el fixture sintético.

## 4. Comprobación de los requisitos

| Requisito | Cómo se cumple |
|---|---|
| Un fallo real de Luhn nunca se cambia en el contrato | Regla 7 de §1. K2, K2m y K3 solo cambian el texto |
| Un Luhn correcto no se presenta como validez o existencia | K1 lo dice expresamente. No hay ninguna frase de «válida» ni «confirmada» en la matriz |
| `unknown`, `indeterminate`, `provisional`, `ambiguous` no se confunden | Palabras clave distintas (§2.2) |
| No se muestra una longitud como correcta mientras alguna candidata esté incompleta | E7 exige que todas pasen. En un resultado mixto aparece E5 junto a E9 |
| Los avisos no ocultan el estado principal ni sugieren colisión confirmada | Regla 6 de §1. Los textos dicen «figura», «podría» y «advertencia» |

## 5. Expectativas de presentación propuestas

### 5.1 Fixture sintético nuevo

Archivo: [datos/sinteticos/card-presentation-mixed-length.synthetic.json](datos/sinteticos/card-presentation-mixed-length.synthetic.json). **16 casos (PM01–PM16)**: 8 escenarios de longitud, cada uno con Luhn correcto y fallido.

- Son **sintéticos y ficticios**. Entradas de 13 dígitos que no son tarjetas ni números publicados. Marcas ficticias con certeza `secondary`, alcance `global`, sin conflictos ni solapes.
- No forman parte de los 91 casos ni modifican sus expectativas.
- Prueban la composición de Entrada y de Luhn. No prueban conflictos ni solapes.

| Escenario | Resultado de longitud | Casos |
|---|---|---|
| A | todas compatibles | PM01, PM02 |
| B | compatible + incompleta | PM03, PM04 |
| C | incompleta + incompatible | PM05, PM06 |
| D | compatible + incompleta + incompatible | PM07, PM08 |
| E | todas incompatibles | PM09, PM10 |
| F | todas incompletas | PM11, PM12 |
| G | sin candidatas coincidentes | PM13, PM14 |
| H | una sola candidata compatible | PM15, PM16 |

Cada caso declara el texto exacto de Entrada, Marca y Luhn.

### 5.2 PR01–PR12 con texto exacto propuesto

Hoy PR01–PR12 comparan clases. Con la matriz aprobada compararían estos textos. **Son propuestas.** El archivo de los 91 casos no se modifica. Cada caso muestra los motivos reales del servicio de los que sale la causa de M4. PR01 y PR10 emiten `not-verified-primary:official-scope-limited`, de donde sale «con evidencia de alcance limitado».

- **PR01** `378282246310`
  - Motivos del servicio: `["not-verified-primary:official-scope-limited"]`
  - Entrada: «Cumple la política. Faltan dígitos para la longitud de American Express.»
  - Marca: «Marca provisional: American Express, con evidencia de alcance limitado. No está confirmada.»
  - Luhn: «No concluyente: faltan dígitos para la longitud de American Express.»
- **PR02** `4242424242424242`
  - Motivos del servicio: `["not-verified-primary:secondary"]`
  - Entrada: «La longitud es compatible con Visa.»
  - Marca: «Marca provisional: Visa, respaldada por fuentes secundarias. No está confirmada.»
  - Luhn: «Dígito de control correcto. No confirma que la tarjeta exista ni que pueda utilizarse.»
- **PR03** `4242424242424241`
  - Motivos del servicio: `["not-verified-primary:secondary"]`
  - Entrada: «La longitud es compatible con Visa.»
  - Marca: «Marca provisional: Visa, respaldada por fuentes secundarias. No está confirmada.»
  - Luhn: «No supera la comprobación de Luhn.»
- **PR04** `6559510000246645`
  - Motivos del servicio: `["not-verified-primary:secondary", "overlap-out-of-scope:rupay:secondary", "overlap-out-of-scope:troy:secondary"]`
  - Entrada: «La longitud es compatible con Discover.»
  - Marca: «Marca provisional: Discover, respaldada por fuentes secundarias. No está confirmada.»
  - Luhn: «Dígito de control correcto. No confirma que la tarjeta exista ni que pueda utilizarse.»
  - Control «Avisos de prefijo (2)»: «Aviso: este prefijo también aparece en fuentes para RuPay. Es una advertencia de prefijo, no una colisión confirmada.» | «Aviso: este prefijo también aparece en fuentes para Troy. Es una advertencia de prefijo, no una colisión confirmada.»
- **PR05** `5555555555554444`
  - Motivos del servicio: `["not-verified-primary:secondary", "pending-conflict:C1"]`
  - Entrada: «La longitud es compatible con Mastercard.»
  - Marca: «Marca provisional: Mastercard, respaldada por fuentes secundarias. No está confirmada.»
  - Luhn: «Dígito de control correcto. No confirma que la tarjeta exista ni que pueda utilizarse.»
  - Aviso: «Aviso: el prefijo 55 figura también para Diners Club en una fuente secundaria. Está pendiente de verificar.»
- **PR06** `622126`
  - Motivos del servicio: `["overlapping-match"]`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Varias marcas posibles: Discover y UnionPay. El número coincide con ambas.»
  - Luhn: sin línea
  - Aviso: «Aviso: este intervalo figura para Discover y para UnionPay en fuentes públicas. Está pendiente de verificar.»
  - Control «Avisos de prefijo (1)»: «Aviso: este prefijo también aparece en fuentes para otra red (GPN). Es una advertencia de prefijo, no una colisión confirmada.»
- **PR07** `3550998650131033`
  - Motivos del servicio: `["no-known-rule"]`
  - Entrada: «Cumple la política. Sin marca determinada: no se comprueba la longitud por marca.»
  - Marca: «Marca no reconocida en el alcance actual. No significa que el número sea inválido.»
  - Luhn: «Dígito de control correcto. No confirma que la tarjeta exista ni que pueda utilizarse.»
- **PR08** `4242a4242`
  - Motivos del servicio: `[]`
  - Entrada: «Carácter no permitido en la posición 5. Use solo dígitos, espacios o guiones.»
  - Luhn: sin línea
- **PR09** (entrada vacía)
  - Motivos del servicio: `[]`
  - Entrada: «Introduzca el número de la tarjeta.»
  - Luhn: sin línea
- **PR10** `3782822463100050`
  - Motivos del servicio: `["not-verified-primary:official-scope-limited"]`
  - Entrada: «Cumple la política. La longitud no coincide con la de American Express.»
  - Marca: «Marca provisional: American Express, con evidencia de alcance limitado. No está confirmada.»
  - Luhn: «No supera la comprobación de Luhn.»
- **PR11** `9`
  - Motivos del servicio: `["no-known-rule"]`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca no reconocida en el alcance actual. No significa que el número sea inválido.»
  - Luhn: sin línea
- **PR12** `424242424242424`
  - Motivos del servicio: `["not-verified-primary:secondary"]`
  - Entrada: «Cumple la política. Faltan dígitos para la longitud de Visa.»
  - Marca: «Marca provisional: Visa, respaldada por fuentes secundarias. No está confirmada.»
  - Luhn: «Dígito de control correcto. No confirma que la tarjeta exista ni que pueda utilizarse.»

### 5.3 Casos existentes que alojan las filas sin expectativa (lista aprobada)

**E2**
- **POL06** `12345678901234567890`
  - Entrada: «Hay más de 19 dígitos.»
  - Luhn: sin línea

**E3 / K5 / M7**
- **E01** (entrada vacía)
  - Entrada: «Introduzca el número de la tarjeta.»
  - Luhn: sin línea

**K4 oculto**
- **POL00** `378282246`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca provisional: American Express, con evidencia de alcance limitado. No está confirmada.»
  - Luhn: sin línea

**M2**
- **E07** `3`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca aún no determinada. Siga introduciendo dígitos. Posibles: American Express y Diners Club.»
  - Luhn: sin línea

**M2**
- **P04** `64`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca aún no determinada. Siga introduciendo dígitos. Posibles: Discover.»
  - Luhn: sin línea

**M3**
- **P01** `62`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca aún no determinada. Por ahora coincide con UnionPay, pero Discover sigue siendo posible.»
  - Luhn: sin línea
  - Control «Avisos de prefijo (1)»: «Aviso: este prefijo también aparece en fuentes para otra red (GPN). Es una advertencia de prefijo, no una colisión confirmada.»

**A1**
- **F11** `55`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca provisional: Mastercard, respaldada por fuentes secundarias. No está confirmada.»
  - Luhn: sin línea
  - Aviso: «Aviso: el prefijo 55 figura también para Diners Club en una fuente secundaria. Está pendiente de verificar.»

**A2**
- **O01** `622126`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Varias marcas posibles: Discover y UnionPay. El número coincide con ambas.»
  - Luhn: sin línea
  - Aviso: «Aviso: este intervalo figura para Discover y para UnionPay en fuentes públicas. Está pendiente de verificar.»
  - Control «Avisos de prefijo (1)»: «Aviso: este prefijo también aparece en fuentes para otra red (GPN). Es una advertencia de prefijo, no una colisión confirmada.»

**A3**
- **F17** `30`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca provisional: Diners Club, respaldada por fuentes secundarias. No está confirmada.»
  - Luhn: sin línea
  - Aviso: «Aviso: el subrango 300–305 de Diners Club no está verificado.»

**A4**
- **P14** `81`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca provisional: UnionPay, con evidencia de alcance limitado. No está confirmada.»
  - Luhn: sin línea
  - Aviso: «Aviso: el prefijo 81 figura también para RuPay en una fuente secundaria. La atribución de rangos está pendiente.»
  - Control «Avisos de prefijo (1)»: «Aviso: este prefijo también aparece en fuentes para RuPay. Es una advertencia de prefijo, no una colisión confirmada.»

**A5**
- **P10** `4571`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca provisional: Visa, respaldada por fuentes secundarias. No está confirmada.»
  - Luhn: sin línea
  - Control «Avisos de prefijo (1)»: «Aviso: este prefijo también aparece en fuentes para Dankort. Es una advertencia de prefijo, no una colisión confirmada.»

**A6**
- **F18** `4`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca provisional: Visa, respaldada por fuentes secundarias. No está confirmada.»
  - Luhn: sin línea
  - Control «Avisos de prefijo (1)»: «Aviso: con más dígitos, el número podría coincidir con un prefijo de Dankort. Es una advertencia, no una colisión confirmada.»

**A5 con otra red (GPN)**
- **P03** `622124`
  - Entrada: «Faltan dígitos para cumplir la política (mínimo 10).»
  - Marca: «Marca provisional: UnionPay, con evidencia de alcance limitado. No está confirmada.»
  - Luhn: sin línea
  - Control «Avisos de prefijo (1)»: «Aviso: este prefijo también aparece en fuentes para otra red (GPN). Es una advertencia de prefijo, no una colisión confirmada.»

**E8 con Luhn**
- **P07** `3550998650131033`
  - Entrada: «Cumple la política. Sin marca determinada: no se comprueba la longitud por marca.»
  - Marca: «Marca no reconocida en el alcance actual. No significa que el número sea inválido.»
  - Luhn: «Dígito de control correcto. No confirma que la tarjeta exista ni que pueda utilizarse.»


### 5.4 Fixture sintético de prioridad de causas

Archivo: [datos/sinteticos/card-presentation-cause-order.synthetic.json](datos/sinteticos/card-presentation-cause-order.synthetic.json). **8 casos (CO01–CO08)** más la alineación de PR01 y PR10.

- Construye resultados a partir del resultado real del servicio para la entrada base `378282246310` (American Express), sustituyendo solo `brand.reasons`. Son combinaciones construidas, no emitidas por el servicio.
- El ejecutor prueba **todas las permutaciones** de cada conjunto de razones (134 en total) y exige el mismo texto y la misma presentación completa.
- No forma parte de los 91 casos.

## 6. Plan de pruebas de presentación (D8)

**Plan de pruebas específicas:** se prevé comparar el texto exacto producido por el renderer con expectativas literales predefinidas e independientes, utilizando el resultado del servicio y los nombres visibles de los datos cuando corresponda. Estas pruebas están propuestas y aún no se han implementado ni ejecutado; su estado actual se detalla en este apartado y en §7.

- Los 16 casos PM01–PM16.
- Los 8 casos CO01–CO08 con todas las permutaciones de `brand.reasons`.
- La alineación de PR01 y PR10 con los motivos reales del servicio.
- PR01–PR12 y los casos de §5.3 con el texto propuesto.
- Control: un resultado de servicio idéntico antes y después de presentar (la presentación no modifica el resultado).
- Controles negativos (comprobados con el modelo de escritorio): si la presentación oculta el segmento incompatible o el incompleto, fallan PM05 a PM08; si aplica K2 con una candidata compatible, fallan PM04 y PM08.

**Expectativas independientes (requisito propuesto):** los textos esperados se fijarán literalmente en los fixtures de pruebas. Las pruebas compararán la salida del renderer con esos valores predefinidos. Ni `presentacion_modelo.py` ni el renderer de producción podrán generar las expectativas contra las que se comparan. El modelo de escritorio servirá como referencia de comportamiento, no como oráculo de los textos esperados.

- **Estado:** este es un requisito propuesto para la implementación. **No está implementado ni ejecutado.** Las pruebas realmente realizadas hasta ahora se describen en §7.
- Este requisito no sustituye a las pruebas enumeradas arriba: PM01–PM16, CO01–CO08, PR01–PR12, los casos de §5.3, los controles negativos y la comprobación de que presentar un resultado no modifica el objeto del servicio.

## 7. Verificaciones realizadas

Ejecutor: `tools/desk-model/probar_presentacion.py` (modelo de escritorio de presentación; **no es la interfaz**).

| Prueba | Casos | Fallos |
|---|---|---|
| A. PM01–PM16 (longitud mixta), con el servicio compilado | 16 | 0 |
| B. Causa de M4 invariante al orden de `brand.reasons` | 8 casos, 134 permutaciones | 0 |
| C. PR01 y PR10 alineados con los motivos reales del servicio | 2 | 0 |
| D1. Mutante «gana la última razón» (depende del orden) | — | 132 fallos detectados |
| D2. Mutante «prioridad invertida» | — | 131 fallos detectados |

- Además, en la ronda anterior, los mutantes del modelo de presentación (ocultar el segmento incompatible o el incompleto, K2 con una candidata compatible) hacían fallar PM04 a PM08.
- Los textos de §5.2 y §5.3 los produce el modelo de presentación y se han revisado frente a la matriz. No son una verificación independiente de esos textos.
- No se ha ejecutado ninguna prueba contra una interfaz, porque no existe.

## 8. Estado de las decisiones

- **D1–D8:** aprobadas y aplicadas.
- **P1–P6:** resueltas (ver §0).
- **Revisión de la matriz final:** completada y aprobada (ver §9).
- **Pendiente:** autorización expresa de la implementación de la interfaz. **No autorizada.**

## 9. Registro de aprobación

- **Fecha:** 2026-10-12.
- **Decisión:** el responsable de producto aprueba este documento como especificación funcional de presentación y da por cerrada la fase del renderer y sus pruebas independientes, con los resultados y las limitaciones que se recogen aquí.
- **Versión aprobada:** el contenido de §0–§8 tal como estaba con SHA-256 `3a885d33254fe8ba1fe213c2253220e9fd5b81019d62bf91e4f7b3770b0f5461`. Este registro solo modifica el título, la línea de estado, el último punto de §8 y añade §9. No modifica reglas, textos, tablas ni expectativas.
- **Alcance de la aprobación:** el renderer (`src/card-presentation/`) y sus pruebas (`tests/presentation/`, con las expectativas literales de `docs/datos/card-presentation-expectations.draft-0.8.json` y de los fixtures de `docs/datos/sinteticos/`). No cubre la interfaz.
- **Resultados de la fase (ejecutados el 2026-10-12):** `npm test`: 247 pruebas, 235 superadas, 0 fallidas, **12 omitidas**. Suite de presentación: 72 pruebas, 72 superadas. En el control de mutaciones sobre el renderer se detectaron 31 de 32 mutantes; el restante es equivalente (no cambia el comportamiento).
- **Independencia de las pruebas:** en tiempo de prueba, los tests ejecutan el renderer compilado y comparan su salida con expectativas literales leídas de los fixtures. Ni el renderer ni `presentacion_modelo.py` generan esas expectativas. La procedencia histórica es distinta: los 26 casos PR01–PR12 y de §5.3 se transcribieron de §5.2 y §5.3, cuyos textos produjo originalmente el modelo de escritorio y el responsable aprobó. La coincidencia entre el documento y el fixture (26 de 26 casos) se comprobó con un análisis independiente. Los fixtures PM, CO y PL están escritos a mano.
- **Pruebas omitidas (12):** PR01–PR12 de `tests/functional/cases-91.test.ts`, omitidas con el motivo «presentación no autorizada: fuera de esta fase». Siguen omitidas. No se cuentan como superadas ni como aprobadas.
- **Límites vigentes:**
  - La interfaz no está autorizada para implementación.
  - Los datos `draft-0.8` no están aprobados para producción.
  - El estado `identified` no tiene texto aprobado (D7) y no es alcanzable con `draft-0.8`.
- **Control de cambios:** cualquier cambio futuro en los textos o en las reglas de presentación de este documento requiere control de cambios.
- **Alcance de las frases anteriores:** las frases de §5, §6 y §7 que describen textos o pruebas como «propuestas», «previstas» o «no ejecutadas» corresponden al estado de la propuesta. Este registro las supera en lo relativo al estado; su contenido normativo no cambia.
