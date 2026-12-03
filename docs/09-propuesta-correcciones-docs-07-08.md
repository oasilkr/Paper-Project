# Polymorph — Documento 09: propuesta de correcciones a los documentos 07 y 08

Estado: **propuesta pendiente de aprobación. Ninguna corrección se ha aplicado** a los documentos 07 y 08.

Copia literal del último informe entregado en la sesión de trabajo (, UTC). Las referencias a «esta respuesta» o «este informe» se refieren a aquella entrega. La corrección 32a quedó sin su texto «Antes» en el informe; es la línea 225 del Documento 08.

---

No he editado archivos, no he creado borradores, no he cambiado decisiones, no he ejecutado pruebas ni compilaciones y no he creado `docs/datos/card-brands.draft-0.9.json`.

**Cómo verifiqué los textos**
- **«Antes».** Lo leí directamente de los archivos actuales. Comprobé, además, que cada «Antes» de una sola línea aparece literalmente en su archivo: coinciden todos.
- **«Después».** Lo extraje del registro de la sesión, de las entregas donde lo propuse, sin reescribirlo de memoria.
- **Variantes B de 12 y 30a y versión completa de 33.** Las generé de forma mecánica, aplicando los fragmentos ya propuestos.

**Límite de citas.** Las líneas 225 y 226 de Documento 08 contienen sendas citas literales de E11, un documento de terceros. Solo puedo reproducir una cita literal de terceros por respuesta. Aquí reproduzco la de la **línea 226**, para cerrar la 32b. Por eso la **32a** queda **incompleta en este informe**: su texto está recuperado y verificado, pero no lo repito aquí. Puedo presentarlo en una respuesta aparte.

---

## Puntos 1 a 3: resultados

### 1. Correcciones 37a y 37b
- **Ubicación:** Documento 07, §3 «Fuentes utilizadas en esta fase», filas E20 (línea 89) y E21 (línea 90).
- **Celda que cambia:** solo la 4.ª, «Lectura». Las otras cinco son idénticas antes y después.
- **Registro de lecturas** (horas UTC):

| Fuente | Hora | Herramienta | Contenido relevante en la salida |
|---|---|---|---|
| E21 | 2026-10-12 20:11:54 | WebFetch (sin estado HTTP registrado) | Longitud de 13 a 19 dígitos; 62 u 81; 16 dígitos; holograma |
| E20 | 2026-10-12 20:23:33 | WebFetch (sin estado HTTP registrado) | Logotipo asociado a números que empiezan por 62 u 81 |
| E20 y E21 | 2026-10-13 00:10:43 | Extracción con búsqueda de patrones, HTTP 200 | E20: el mismo pasaje. E21: las mismas cuatro afirmaciones |
| E20 | 2026-10-16 02:36:09 | Extracción de texto | El mismo pasaje |

- **Coincidencia:** las fechas y descripciones de 37a y 37b coinciden con el registro.

### 2. Corrección 39
- La cita literal actual de la línea 446 figura en la matriz.
- La definición real de `official-scope-limited` está en Documento 05, §3, punto 6 «Certeza» (línea 96).
- El razonamiento sobre V1 aparece en Documento 08, línea 104 (notas de §3.3), y en la nota de justificación de la línea 442.
- La propuesta revisada separa tres cosas: la definición, ese razonamiento y la cuestión pendiente. No interpreta qué quiso decir el autor con «§3.6».

### 3. Corrección 32b: desbloqueada
- He recuperado la línea 226 literal.
- **Respaldo en E11:** la lectura registrada de la copia archivada de 2023 (2026-10-13, 00:06:33 UTC, con `pdftotext -layout`) muestra en una misma columna «BC Global Card account» y, dos líneas más abajo, «numbers start with 65.».
- **Inferencia:** que esas dos líneas formen una sola frase se deduce de su posición en la columna.

---

## Matriz de aprobación

**Efecto común**, salvo que se indique otra cosa en una corrección: solo cambia texto de Documento 07 o de Documento 08. No cambian datos, pruebas, casos ni expectativas. Ninguna corrección añade, quita ni cambia una etiqueta de decisión: las que ya están en una fila se conservan literalmente.

### 1 · Doc 07 §0, elemento 4 (línea 11) · Factual · Depende de 12 y 27a · Decisión D1, D2 · **Completa**
Antes:
```
4. **Avisos de solape.** **3 de 8** tienen respaldo en documentos oficiales públicos (Dankort 4571, RuPay 65, Troy 65). **5 de 8** descansan solo en filas de Wikipedia sin cita (RuPay 60, RuPay 81 ×2, GPN ×2). La lista del prefijo 65 está además incompleta.
```
Después:
```
4. **Avisos de solape.** **3 de 8** tienen respaldo público: un documento oficial público identifica expresamente el prefijo (Dankort 4571, en un documento de Nets; RuPay 65 y Troy 65, en un documento de Discover). Ese recuento no verifica la vigencia, el alcance ni la asignación de los rangos (§6). **5 de 8** no tienen respaldo público. En RuPay 60 y en los dos avisos GPN solo aparece la fuente S1, sin cita. En los dos avisos de RuPay 81, la mejor evidencia es un IIN concreto (817509, E27, que empieza por 81), que no demuestra la asignación general del prefijo 81 ni el bloque 810000–817199. La lista del prefijo 65 está además incompleta.
```
Evidencia: Doc 07 §6 (filas 1–8); E27, leída el 2026-10-16 a las 02:36:20 UTC.

### 2 · Doc 07 §5.5 (línea 176) · Factual · Depende de 27a · Decisión D1, D2, D4 · **Completa**
Antes:
```
- **Evidencia a favor de RuPay.** Solo la fila de S1 (RuPay 81 y 82), sin cita. E11 indica que el número de tarjeta RuPay Global de 16 dígitos empieza por 65. El pasaje consultado no menciona el prefijo 81 y, por tanto, no permite confirmar ni descartar su asignación a RuPay. No se localizó documento público de NPCI o RuPay con rangos 81 o 82, y la página de RuPay en Wikipedia no los contiene.
```
Después:
```
- **Evidencia sobre RuPay 81.** (a) La fila de la fuente S1 que lista RuPay con los prefijos 60, 65, 81, 82 y 508 no tiene marcadores de referencia en el HTML de S1 descargado de nuevo el 2026-10-19 (UTC), en una revisión posterior (E23). (b) E27, circular publicada en el sitio de Canara Bank sobre el programa de seguro RuPay para tarjetas PMJDY del ejercicio 2025-26, presenta 607392, 608031 y 817509 como IIN emitidos por RuPay y define el IIN como los seis primeros dígitos del número de tarjeta. 817509 empieza por 81. Un IIN concreto no demuestra la asignación general del prefijo 81 a RuPay. 817509 es mayor que 817199 y no pertenece al bloque 810000–817199. E27 no se atribuye a NPCI. (c) E11 (Discover) documenta solo el prefijo 65 para RuPay y no menciona el prefijo 81. (d) No se localizó documento público de NPCI con rangos 81 o 82. En el HTML del artículo «RuPay» de Wikipedia, descargado el 2026-10-19 (UTC) en la misma revisión posterior, aparecen marcadores de referencia para 60, 65, 81 y 82, y el número 508 solo aparece dentro de un identificador interno. No se abrieron los artículos enlazados ni se comprobó la página renderizada.
```
Evidencia: HTML de S1 (2026-10-19, 03:12:47 y 03:13:14 UTC); artículo «RuPay» (2026-10-19, 03:05–03:14 UTC); texto extraído de E27.

### 3 · Doc 07 §6, fila 2 (línea 185) · Editorial · Depende de 12 · Decisión D1 · **Completa** (opcional)
Antes:
```
| 2 | `discover-6011` | RuPay | 60 | S1, sin cita | No encontrada | **Sin respaldo público** |
```
Después:
```
| 2 | `discover-6011` | RuPay | 60 | S1, sin cita | En las fuentes consultadas no se encontró documento público que identifique el prefijo 60 | **Sin respaldo público** (categoría e). No prueba que la asignación no exista |
```
Evidencia: Doc 07 §1 («Un resultado negativo no prueba ausencia»).

### 4 · Doc 07 §6, fila 3 (línea 186) · Factual · Depende de 12 · Decisión D1 · **Completa**
Antes:
```
| 3 | `discover-65` | RuPay | 65 | S1, sin cita | E11: RuPay Global empieza por 65 | **Respaldado** (2019) |
```
Después:
```
| 3 | `discover-65` | RuPay | 65 | S1, sin cita | E11 (documento de Discover; pie «©2019»; copia archivada el 2023-10-21; vigencia no verificada): el número RuPay Global de 16 dígitos empieza por 65 | **Respaldado** (respaldo público de un tercero, categoría b), solo para el prefijo 65 |
```
Evidencia: fila E11 de Doc 07 (línea 80): pie ©2019, PDF creado en 2019 y modificado en 2022, captura del 2023-10-21.

### 5 · Doc 07 §6, fila 7 (línea 190) · Factual · Depende de 12 y 27a · Decisión D1, D2 · **Completa**
Antes:
```
| 7 | `unionpay-81` | RuPay | 81 | S1, sin cita | No encontrada. E11 dice 65 | **Sin respaldo público** |
```
Después:
```
| 7 | `unionpay-81` | RuPay | 81 | S1, sin cita | En las fuentes consultadas no se encontró documento público que identifique el prefijo 81 para RuPay. E27 menciona el IIN 817509, que empieza por 81 (categoría d). E11 documenta solo el prefijo 65 | **Sin respaldo público del prefijo 81.** E27 no demuestra la asignación general del prefijo |
```
Evidencia: E27; E11.

### 6 · Doc 07 §6, fila 8 (línea 191) · Factual · Depende de 12 y 27a · Decisión D1, D2 · **Completa**
Antes:
```
| 8 | `unionpay-810000-817199` | RuPay | 81 | Heredado del prefijo 81 | Ídem | **Sin respaldo público.** El Doc 05 §3 ya dice que no prueba colisión del bloque |
```
Después:
```
| 8 | `unionpay-810000-817199` | RuPay | 81 | Heredado del prefijo 81 | Igual que la fila 7. El IIN 817509 de E27 es mayor que 817199 y queda fuera de este bloque | **Sin respaldo público del bloque** (categoría e). El Doc 05 §3 dice que el resultado de solape «no debe interpretarse como prueba de que RuPay tenga asignado el bloque completo 810000–817199» |
```
Evidencia: Doc 05, línea 86 (frase literal); 817509 es mayor que 817199.

### 7 · Doc 08 §6.2, fila 2 (línea 209) · Editorial · Sin dependencias · Decisión D1 · **Completa** (opcional)
Antes:
```
| 2 | `discover-6011-rupay-60` | `discover-6011` | RuPay | 60 | Ninguno. S1 sin cita | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar; no se retira | — |
```
Después:
```
| 2 | `discover-6011-rupay-60` | `discover-6011` | RuPay | 60 | Sin respaldo público. Solo S1, sin cita | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar; no se retira | — |
```
Evidencia: Doc 07 §6, fila 2. Conserva la etiqueta PD-04-A.

### 8 · Doc 08 §6.2, fila 7 (línea 214) · Factual · Depende de 27a · Decisión D1, D2 · **Completa**
Antes:
```
| 7 | `unionpay-81-rupay` | `unionpay-81` | RuPay | 81 | Ninguno. E11 indica que el número RuPay de 16 dígitos empieza por 65; el pasaje consultado no menciona el prefijo 81 y no permite confirmar ni descartar su asignación a RuPay | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar; no se retira | — |
```
Después:
```
| 7 | `unionpay-81-rupay` | `unionpay-81` | RuPay | 81 | Sin respaldo público del prefijo 81. E27 menciona el IIN 817509, que empieza por 81, pero un IIN concreto no demuestra la asignación general del prefijo. E11 documenta solo el prefijo 65 | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar; no se retira | — |
```
Evidencia: E27; E11. Conserva la etiqueta PD-04-A.

### 9 · Doc 08 §6.2, fila 8 (línea 215) · Factual · Depende de 27a · Decisión D2 · **Completa**
Antes:
```
| 8 | `unionpay-81-block-rupay` | `unionpay-810000-817199` | RuPay | 81 | Ninguno. Mismo caso que el 7 | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar; no se retira | — |
```
Después:
```
| 8 | `unionpay-81-block-rupay` | `unionpay-810000-817199` | RuPay | 81 | Sin respaldo público del bloque. El IIN 817509 de E27 queda fuera de 810000–817199 | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar; no se retira | — |
```
Evidencia: 817509 es mayor que 817199. Conserva la etiqueta PD-04-A.

### 10 · Doc 08 §6.5, «Solape RuPay 60» (línea 261) · Editorial · Sin dependencias · Decisión D1 · **Completa** (opcional)
Antes:
```
| Solape RuPay 60 | Ninguno localizado. [SELECCIONADA TEMPORALMENTE: PD-04-A] Se conserva | Solo por decisión formal sobre PD-04 | No se propone |
```
Después:
```
| Solape RuPay 60 | Ninguno: sin respaldo público. [SELECCIONADA TEMPORALMENTE: PD-04-A] Se conserva | Solo por decisión formal sobre PD-04 | No se propone |
```
Evidencia: Doc 07 §6, fila 2. Conserva la etiqueta PD-04-A.

### 11 · Doc 08 §6.5, «Solape RuPay 81» (línea 262) · Factual · Depende de 27a · Decisión D1, D2 · **Completa**
Antes:
```
| Solape RuPay 81 | Ninguno localizado. [SELECCIONADA TEMPORALMENTE: PD-04-A] Se conserva | Solo por decisión formal sobre PD-04 | No se propone |
```
Después:
```
| Solape RuPay 81 | Ninguno para el prefijo; el IIN 817509 de E27 no cuenta como respaldo del prefijo. [SELECCIONADA TEMPORALMENTE: PD-04-A] Se conserva | Solo por decisión formal sobre PD-04 | No se propone |
```
Evidencia: E27. Conserva la etiqueta PD-04-A.

### 12 · Doc 07 §6, párrafo nuevo · Política · Depende de 33 (remisión a la fila E16) · Decisión D1, D1-c, D5 · **Completa** (dos variantes)

Antes (líneas 180–182):
- Línea 180: `## 6. Los ocho avisos de solape`
- Línea 181: (vacía)
- Línea 182: `| # | Entrada | Red | Prefijo | Respaldo en los datos | Evidencia pública nueva | Estado |`

Después:
- Líneas 180 y 181: sin cambio.
- **Línea 182, nueva:** el párrafo de la variante elegida, en una sola línea.
- **Línea 183, nueva:** (vacía).
- Línea 184 (antes 182): sin cambio.

Variante D1-c-A:
```
Criterio de recuento. Este documento distingue dos niveles. **Respaldo público:** un documento oficial y público identifica expresamente el prefijo o rango del aviso; puede ser de la propia red o entidad emisora (categoría a) o de un tercero, como otra red, un procesador, un banco central u otro operador (categoría b). **Respaldo primario verificado:** la fuente es, además, de la propia red o entidad emisora y cumple los criterios V1 a V4 del Documento 08 §2. No cuentan como respaldo público: (c) una fuente no oficial o secundaria, como un correo personal, una enciclopedia o una noticia clasificada como secundaria, o un documento que no identifique expresamente el prefijo o rango, cualquiera que sea su emisor; (d) un IIN concreto, que no demuestra la asignación general del prefijo que lo contiene ni la de un bloque; (e) la ausencia de evidencia localizada, incluida la fuente S1 sin cita. La exclusión depende de la naturaleza del documento, no del tipo de emisor. Con este criterio, las filas 1, 3 y 4 tienen respaldo público (3 de 8) y las filas 2, 5, 6, 7 y 8 no (5 de 8). El recuento solo indica qué avisos tienen un documento oficial público que identifica su prefijo. No verifica la vigencia, el alcance ni la asignación de los rangos, y no se ha verificado respaldo primario para ninguna fila. Las filas 3 y 4 se apoyan en E11, documento de Discover cuya copia archivada es de 2023 y cuya vigencia no está verificada. La fila 1 se apoya en E16, documento publicado por Nets el 2013-11-15, y cuenta como respaldo público en cualquier caso. Para la fecha de E16 no se ha localizado una declaración contemporánea expresa de que Nets operara el esquema Dankort (ver la fila E16 de §3), así que no está verificado si E16 es de la propia entidad (categoría a) o de un tercero (categoría b).
```
Variante D1-c-B:
```
Criterio de recuento. Este documento distingue dos niveles. **Respaldo público:** un documento oficial y público identifica expresamente el prefijo o rango del aviso; puede ser de la propia red o entidad emisora (categoría a) o de un tercero, como otra red, un banco central u otro operador (categoría b). **Respaldo primario verificado:** la fuente es, además, de la propia red o entidad emisora y cumple los criterios V1 a V4 del Documento 08 §2. No cuentan como respaldo público: (c) una fuente no oficial o secundaria, como un correo personal, una enciclopedia o una noticia clasificada como secundaria, o un documento que no identifique expresamente el prefijo o rango, cualquiera que sea su emisor, y el documento de un procesador, aunque sea oficial; (d) un IIN concreto, que no demuestra la asignación general del prefijo que lo contiene ni la de un bloque; (e) la ausencia de evidencia localizada, incluida la fuente S1 sin cita. Los documentos de procesadores se excluyen por el tipo de emisor. Con este criterio, las filas 1, 3 y 4 tienen respaldo público (3 de 8) y las filas 2, 5, 6, 7 y 8 no (5 de 8). El recuento solo indica qué avisos tienen un documento oficial público que identifica su prefijo. No verifica la vigencia, el alcance ni la asignación de los rangos, y no se ha verificado respaldo primario para ninguna fila. Las filas 3 y 4 se apoyan en E11, documento de Discover cuya copia archivada es de 2023 y cuya vigencia no está verificada. La fila 1 se apoya en E16, documento publicado por Nets el 2013-11-15, y cuenta como respaldo público en cualquier caso. Para la fecha de E16 no se ha localizado una declaración contemporánea expresa de que Nets operara el esquema Dankort (ver la fila E16 de §3), así que no está verificado si E16 es de la propia entidad (categoría a) o de un tercero (categoría b).
```
Evidencia: Doc 05, líneas 56, 63 y 107 (cómo trata Documento 05 a los procesadores). Efecto: define un criterio probatorio de Documento 07; no cambia certezas ni datos.

### 13 · Doc 07 §5.3 (línea 162) · Factual · Sin dependencias · Sin decisión · **Completa**
Antes:
```
- **Evidencia.** E11 (2019, copia archivada): todos los números de Diners empiezan por 30, 36, 38 o 39. Respalda el prefijo «30» a nivel de dos dígitos, sin delimitar subrangos.
```
Después:
```
- **Evidencia.** E11 (documento de Discover; pie «©2019»; copia archivada el 2023-10-21; vigencia no verificada): todos los números de Diners empiezan por 30, 36, 38 o 39. Respalda el prefijo «30» a nivel de dos dígitos, sin delimitar subrangos.
```
Evidencia: fila E11 de Doc 07 (línea 80).

### 14 · Doc 07 §6, fila 4 (línea 187) · Factual · Depende de 12 · Decisión D1 · **Completa**
Antes:
```
| 4 | `discover-65` | Troy | 65 | S1 | E11: Troy empieza por 65. E24: patrón de BKM con 65 | **Respaldado** (2019) |
```
Después:
```
| 4 | `discover-65` | Troy | 65 | S1 | E11 (documento de Discover; pie «©2019»; copia archivada el 2023-10-21; vigencia no verificada): Troy empieza por 65. E24 (correo no institucional) no cuenta | **Respaldado** (respaldo público de un tercero, categoría b), solo para el prefijo 65 |
```
Evidencia: fila E11 (línea 80) y fila E24 (línea 93) de Doc 07.

### 15 · Doc 07 §6, fila 5 (línea 188) · Editorial · Depende de 12 · Decisión D1 · **Completa** (opcional)
Antes:
```
| 5 | `discover-622126-622925` | GPN | 60–63 | S1, sin cita | No encontrada. GPN es el esquema de Indonesia. Bank Indonesia no lista prefijos en lo localizado | **Sin respaldo público** |
```
Después:
```
| 5 | `discover-622126-622925` | GPN | 60–63 | S1, sin cita | En las fuentes consultadas no se encontró documento público que identifique estos prefijos. GPN es el esquema de Indonesia; en lo localizado, Bank Indonesia no lista prefijos | **Sin respaldo público** (categoría e). No prueba que la asignación no exista |
```
Evidencia: la propia fila. No decide nada sobre GPN.

### 16 · Doc 07 §6, fila 6 (línea 189) · Editorial · Depende de 15 · Decisión D1 · **Completa** (opcional, solo junto con 15)
Antes:
```
| 6 | `unionpay-62` | GPN | 60–63 | S1, sin cita | Ídem | **Sin respaldo público** |
```
Después:
```
| 6 | `unionpay-62` | GPN | 60–63 | S1, sin cita | Igual que la fila 5 | **Sin respaldo público** (categoría e). No prueba que la asignación no exista |
```

### 17 · Doc 07 §7, riesgo 3 (línea 206) · Factual · Depende de 27a · Decisión D2 · **Completa**
Antes:
```
| 3 | **Antigüedad.** E14 (2007), E15 (2008), E09 (2009), E08 (2011/2016), E16 (2013), E17–E18 (2013/2015), E11 (2019/2022), E01 (2017), E02 (2022) | La vigencia (I3) es una decisión pendiente |
```
Después:
```
| 3 | **Antigüedad.** E14 (2007), E15 (2008), E09 (2009), E08 (2011/2016), E16 (2013), E17–E18 (2013/2015), E11 (pie «©2019»; PDF creado en 2019 y modificado en 2022, según sus metadatos; copia archivada el 2023-10-21; vigencia no verificada), E01 (2017), E02 (2022), E27 (ejercicio 2025-26) | La vigencia (I3) es una decisión pendiente |
```
Evidencia: fila E11 (línea 80); E27.

### 18 · Doc 07 §4.2, Discover (línea 133) · Factual · Sin dependencias · Sin decisión · **Completa**
Antes:
```
| Discover | 16, 17, 18, 19 | E11: los números de Discover tienen 16 dígitos | **17–19 sin respaldo público.** S1 cita el aviso de Discover |
```
Después:
```
| Discover | 16, 17, 18, 19 | E11: los números de Discover tienen 16 dígitos | **17–19 sin respaldo público.** S1 cita una versión archivada de 2017 de un documento de cumplimiento de Discover, que no se abrió (§7, riesgo 1) |
```
Evidencia: Doc 07 §7, riesgo 1 («No se abrió esa versión»).

### 19 · Doc 07 §4.2, Diners Club (línea 135) · **NO APLICAR**
Antes, y Después idéntico porque se conserva el texto actual:
```
| Diners Club | 14–19 | E15: 14 dígitos (36) fuera de EE. UU. y Canadá; E14: 16 dígitos (55) | **15 y 17–19 sin respaldo público** |
```

### 20 · Doc 08 §6.2, fila 3 (línea 210) · Factual · Sin dependencias · Sin decisión · **Completa**
Antes:
```
| 3 | `discover-65-rupay` | `discover-65` | RuPay | 65 | E11 (Discover, 2019): tarjetas RuPay Global con número que empieza por 65 | **Conservar** | `aceptacion` |
```
Después:
```
| 3 | `discover-65-rupay` | `discover-65` | RuPay | 65 | E11 (documento de Discover; pie «©2019»; copia archivada el 2023-10-21; vigencia no verificada): número RuPay Global de 16 dígitos que empieza por 65 | **Conservar** | `aceptacion` |
```
Evidencia: fila E11 de Doc 07 (línea 80).

### 21 · Doc 08 §6.2, fila 5 (línea 212) · Editorial · Sin dependencias · Decisión D1 · **Completa** (opcional)
Antes:
```
| 5 | `discover-622-gpn` | `discover-622126-622925` | GPN | 60–63 | Ninguno. S1 sin cita | [PENDIENTE GPN] Retirar. Con la alternativa A seleccionada la entrada de Discover se conserva, y este solape seguirá presente hasta decidir GPN | — |
```
Después:
```
| 5 | `discover-622-gpn` | `discover-622126-622925` | GPN | 60–63 | Sin respaldo público. Solo S1, sin cita | [PENDIENTE GPN] Retirar. Con la alternativa A seleccionada la entrada de Discover se conserva, y este solape seguirá presente hasta decidir GPN | — |
```
Conserva la etiqueta `[PENDIENTE GPN]`.

### 22 · Doc 08 §6.2, fila 6 (línea 213) · Editorial · Sin dependencias · Decisión D1 · **Completa** (opcional)
Antes:
```
| 6 | `unionpay-62-gpn` | `unionpay-62` | GPN | 60–63 | Ninguno. S1 sin cita | [PENDIENTE GPN] Retirar | — |
```
Después:
```
| 6 | `unionpay-62-gpn` | `unionpay-62` | GPN | 60–63 | Sin respaldo público. Solo S1, sin cita | [PENDIENTE GPN] Retirar | — |
```
Conserva la etiqueta `[PENDIENTE GPN]`.

### 23 · Doc 08 §6.3 (línea 223) · Factual · Sin dependencias · Sin decisión · **Completa**
Antes:
```
Ambos figuran en E11 (Discover, 2019, copia archivada de 2023):
```
Después:
```
Ambos figuran en E11 (documento de Discover; pie «©2019»; copia archivada el 2023-10-21; vigencia no verificada):
```
Evidencia: fila E11 de Doc 07 (línea 80).

### 24 · Doc 08 §6.5, «Solapes GPN» (línea 260) · Editorial · Sin dependencias · Decisión D1 · **Completa** (opcional)
Antes:
```
| Solapes GPN | Ninguno localizado | [PENDIENTE GPN] Solo por decisión formal sobre GPN | No se propone |
```
Después:
```
| Solapes GPN | Ninguno: sin respaldo público | [PENDIENTE GPN] Solo por decisión formal sobre GPN | No se propone |
```
Conserva la etiqueta `[PENDIENTE GPN]`.

### 25 · Doc 08 §11.8 (línea 571) · Factual · Sin dependencias · Sin decisión · **Completa**
Antes:
```
**Estado de la evidencia.** E11 solo se conoce por copias archivadas de 2019 (modificación de 2022) y de 2023. No hay copia vigente en el espacio de trabajo. **La incorporación sigue pendiente hasta tener una copia vigente de E11.**
```
Después:
```
**Estado de la evidencia.** E11 solo se conoce por una copia archivada el 2023-10-21. El documento tiene pie «©2019» y metadatos de creación de 2019 y de modificación de 2022; su vigencia no está verificada. No hay copia vigente en el espacio de trabajo. **La incorporación sigue pendiente hasta tener una copia vigente de E11.**
```
Evidencia: una sola copia archivada; fila E11 de Doc 07 (línea 80).

### 26a · Doc 07 §5.5, «Interpretación» (línea 177) · Factual · Depende de 12 y 27a · Decisión D1, D2 · **Completa**
Antes:
```
- **Interpretación.** La atribución de 81 a UnionPay tiene dos fuentes oficiales de alcance limitado y una de procesador. La atribución a RuPay no tiene respaldo público localizado. Ausencia de evidencia pública no es evidencia de ausencia: NPCI puede tener esos datos restringidos.
```
Después:
```
- **Interpretación.** La atribución de 81 a UnionPay tiene dos fuentes oficiales de alcance limitado y una de procesador. La atribución de 81 a RuPay no tiene respaldo público: la única evidencia bancaria localizada es un IIN concreto (817509, E27, que empieza por 81), que no demuestra la asignación general del prefijo ni el bloque 810000–817199. Ausencia de evidencia pública no es evidencia de ausencia: NPCI puede tener esos datos restringidos.
```

### 26b · Doc 07 §5.5, «Conclusión» (línea 178) · Factual · Depende de 27a · Decisión D2 · **Completa**
Antes:
```
- **Conclusión.** No hay colisión demostrada (ya lo dice el Doc 05). El aviso se conserva por prudencia, pero conviene documentarlo como respaldado solo por una fila secundaria sin cita.
```
Después:
```
- **Conclusión.** No hay colisión demostrada (ya lo dice el Doc 05). El aviso se conserva por prudencia. Conviene documentarlo como sostenido solo por una fila secundaria sin cita y por un IIN concreto de una circular bancaria (E27), que no prueban la asignación del prefijo 81 a RuPay.
```
No cambia C6, que sigue `[EN ESPERA]`, ni PD-04-A.

### 27a · Doc 07 §3, fila nueva tras la línea 95 · Factual · Sin dependencias · Decisión D2 · **Completa** (conviene decidirla primero)
Antes: no existe ninguna fila E27. La tabla termina en la línea 95:
```
| E26 | [ANSI, programa de registro de IIN](https://www.ansi.org/about/roles/registration-program/iin) | Oficial (autoridad de registro de ISO/IEC 7812) | Leída en el navegador | El registro oficial de IIN lo produce CUSIP Global Services. La copia se obtiene contactando con la autoridad, y deben cumplirse calificaciones previas. Las copias de la norma ISO/IEC 7812 están disponibles en la tienda de ANSI | Acceso restringido |
```
Después (línea nueva 96):
```
| E27 | [Canara Bank, circular sobre el programa de seguro RuPay para tarjetas PMJDY, ejercicio 2025-26](https://www.canarabank.bank.in/documents/d/guest/rupay-insurance-for-pmjdy-cards-fy-2025-26) | Circular bancaria, PDF, publicada en el sitio de Canara Bank | Leída el 2026-10-16 (UTC), en una revisión posterior: descarga y extracción de texto | Presenta 607392, 608031 y 817509 como IIN emitidos por RuPay para las tarjetas PMJDY con seguro, y define el IIN como los seis primeros dígitos del número. 817509 empieza por 81 | No se atribuye a NPCI ni a RuPay. Un IIN concreto no demuestra la asignación general del prefijo 81 a RuPay. 817509 es mayor que 817199, así que no pertenece al bloque 810000–817199. Vigencia no verificada |
```
Evidencia: lectura registrada de la circular, el 2026-10-16 a las 02:36:20 UTC.

### 27b · Doc 07 §2.1, U7 (línea 36) · Editorial · Sin dependencias · Sin decisión · **Completa**
Antes:
```
| U7 | Ningún dato depende de material confidencial no autorizado | **Cumple.** Todas las evidencias de esta fase son E01–E26, con URL (Anexo B) |
```
Después:
```
| U7 | Ningún dato depende de material confidencial no autorizado | **Cumple.** Todas las evidencias citadas en la versión revisada de este documento figuran en la tabla de §3, cada una con su URL (Anexo B) |
```

### 27c · Doc 07 §9 (línea 250) · Editorial · Sin dependencias · Sin decisión · **Completa**
Antes:
```
2. Una versión posterior podría, si el responsable lo decide: actualizar las fuentes (E01 a E26 donde proceda), revisar la certeza de Mastercard, American Express y Diners Club, decidir C1 y C2, depurar los avisos de solape y matizar las longitudes.
```
Después:
```
2. Una versión posterior podría, si el responsable lo decide: actualizar las fuentes de la tabla de §3 donde proceda, revisar la certeza de Mastercard, American Express y Diners Club, decidir C1 y C2, depurar los avisos de solape y matizar las longitudes.
```

### 27d · Doc 07 Anexo B.1 (línea 283) · Editorial · Sin dependencias · Sin decisión · **Completa**
Antes:
```
- **No se utilizó como evidencia.** No se cita, no se reproduce y ninguna conclusión de este documento se apoya en él. La investigación se sustenta en E01–E26, cada una con su URL.
```
Después:
```
- **No se utilizó como evidencia.** No se cita, no se reproduce y ninguna conclusión de este documento se apoya en él. Las conclusiones de la versión revisada se sustentan en las fuentes de la tabla de §3, cada una con su URL.
```

### 28a · Doc 07 §1 (línea 22) · Factual · Sin dependencias · Decisión D4 · **Completa**
Antes:
```
- **Fecha de consulta.** Todas las consultas son del 2026-10-12.
```
Después:
```
- **Fecha de consulta.** Las horas del registro de la sesión están en UTC. **Ventana de investigación de esta fase:** desde la autorización (2026-10-12, 23:56:41) hasta la primera escritura del documento (2026-10-13, 00:17:42); según el registro, la primera lectura de contenido en esa ventana es de las 23:58:02 y la última, de las 00:13:20. **Después de la primera escritura:** hubo dos comprobaciones de URL sin extracción de contenido, el estado HTTP de la URL viva de E02 (00:18:08) y el destino final de la URL de E11 (00:19:33), y ediciones del texto; el inventario actual de fuentes corresponde a la versión revisada y no necesariamente a la primera. **Lecturas anteriores:** algunas fuentes ya se habían leído en fases previas; la fila de la fuente lo indica cuando el registro permite vincularlas. **Fecha del encabezado:** el registro no permite determinar en qué zona horaria se expresa «2026-10-12». **Fechas individuales:** solo se indican cuando el registro permite vincular una fuente con su consulta. **Revisiones posteriores:** se fechan en la fila de cada fuente o donde se citan.
```
Evidencia: horas del registro. Las comprobaciones de las 00:18:08 y 00:19:33 usaron `curl -o /dev/null`, sin extracción de contenido.

### 28b · Doc 07 §3, fila E23 (línea 92); solo cambia la 4.ª celda · Factual · Depende de 28a · Decisión D4 · **Completa**
Antes:
```
| E23 | [Wikipedia, Payment card number](https://en.wikipedia.org/wiki/Payment_card_number) (S1) | Secundaria | Releída hoy | Ver §7. La fila de Visa no tiene cita. Las de RuPay y GPN tampoco. Las longitudes de Discover, Diners y UnionPay citan una fuente de Discover (§7, riesgo 1). «GPN» enlaza con *Gerbang Pembayaran Nasional* | Editable y volátil |
```
Después:
```
| E23 | [Wikipedia, Payment card number](https://en.wikipedia.org/wiki/Payment_card_number) (S1) | Secundaria | Leída antes de esta fase (registro: WebFetch, 2026-10-12, 19:34:20 UTC) y releída en la ventana de investigación (registro: WebFetch a las 00:01:59 y extracción de texto entre las 00:08:48 y las 00:09:18 del 2026-10-13, UTC). Revisiones posteriores: extracción de texto el 2026-10-16 a las 02:10:19 y comprobación de los marcadores de referencia el 2026-10-19 a las 03:12:47 y a las 03:13:14 (UTC). No está verificado de qué lectura procede cada afirmación de esta fila | Ver §7. La fila de Visa no tiene cita. Las de RuPay y GPN tampoco. Las longitudes de Discover, Diners y UnionPay citan una fuente de Discover (§7, riesgo 1). «GPN» enlaza con *Gerbang Pembayaran Nasional* | Editable y volátil |
```
Evidencia: lecturas de S1 en el registro.

### 29 · Doc 08 §6.2, párrafo (línea 217) · Editorial (coherencia) · Sin dependencias · Sin decisión · **Completa**
Antes:
```
Solapes **propuestos para retirar**: 5 y 6 (dependen de la decisión sobre GPN, separada de PD-02). El 5 además depende de PD-02-B, porque su entrada solo desaparece con esa alternativa. Los solapes 2, 7 y 8 (RuPay) **se conservan temporalmente** por la selección PD-04-A. **Ninguna de estas retiradas está aprobada.**
```
Después:
```
Solapes **propuestos para retirar**: 5 y 6 (dependen de la decisión sobre GPN, separada de PD-02). Si además se adoptara PD-02-B, la entrada `discover-622126-622925` desaparecería y con ella el solape 5. Los solapes 2, 7 y 8 (RuPay) **se conservan temporalmente** por la selección PD-04-A. **Ninguna de estas retiradas está aprobada.**
```
Evidencia: Doc 08 §6.4 (línea 247), §1 fila 5, §9.2 punto 15 y la fila 5 (línea 212). No cambia PD-02-A ni GPN.

### 30a · Doc 08 §6.5, párrafo nuevo · Política · Sin dependencias · Decisión D3, D1-c · **Completa** (dos variantes)

Antes (líneas 253–255):
- Línea 253: `### 6.5 Criterios para mantener, retirar o ampliar cada aviso`
- Línea 254: (vacía)
- Línea 255: `| Aviso | Criterio para mantener | Criterio para retirar | Criterio para ampliar |`

Después:
- Líneas 253 y 254: sin cambio.
- **Línea 255, nueva:** el párrafo de la variante elegida.
- **Línea 256, nueva:** (vacía).
- Línea 257 (antes 255): sin cambio.

Variante D1-c-A:
```
**Criterio de evidencia para mantener un aviso.** Un aviso de solape puede mantenerse si un documento oficial y público identifica expresamente su prefijo o rango. El documento puede ser de la propia red o entidad emisora o de un tercero, como otra red, un procesador, un banco central u otro operador. Un documento de un tercero demuestra que ese tercero publica el prefijo para la marca indicada. No demuestra que la propia red lo haya asignado, ni su alcance completo, ni su vigencia actual, y no cumple V1 (§2). Por tanto, no cambia la certeza de ningún solape ni habilita `identified`. No bastan un IIN concreto, una fuente no oficial o secundaria, ni un documento que no identifique expresamente el prefijo o rango. Este criterio no sustituye la condición de §6.3 para Elo y BC Global ni las decisiones sobre PD-04 y GPN. Los criterios de retirada y de ampliación de la tabla no cambian. Queda pendiente de decisión cómo se aplica el criterio de retirada «Sin documento oficial vigente» cuando el documento que sostiene el aviso es oficial y público, pero su vigencia no se ha verificado.
```
Variante D1-c-B:
```
**Criterio de evidencia para mantener un aviso.** Un aviso de solape puede mantenerse si un documento oficial y público identifica expresamente su prefijo o rango. El documento puede ser de la propia red o entidad emisora o de un tercero, como otra red, un banco central u otro operador. Un documento de un tercero demuestra que ese tercero publica el prefijo para la marca indicada. No demuestra que la propia red lo haya asignado, ni su alcance completo, ni su vigencia actual, y no cumple V1 (§2). Por tanto, no cambia la certeza de ningún solape ni habilita `identified`. No bastan un IIN concreto, una fuente no oficial o secundaria, ni un documento que no identifique expresamente el prefijo o rango, ni el documento de un procesador. Este criterio no sustituye la condición de §6.3 para Elo y BC Global ni las decisiones sobre PD-04 y GPN. Los criterios de retirada y de ampliación de la tabla no cambian. Queda pendiente de decisión cómo se aplica el criterio de retirada «Sin documento oficial vigente» cuando el documento que sostiene el aviso es oficial y público, pero su vigencia no se ha verificado.
```
Si se aprueba también la 30d, el párrafo se aplica **sin su última frase**: termina en «…Los criterios de retirada y de ampliación de la tabla no cambian.».

Efecto: cambia el criterio de conservación de Documento 08, no las filas ni la conservación de los avisos.

### 30b · Doc 08 §6.5, «Solape RuPay 65» (línea 258) · Política · Depende de 30a · Decisión D3 · **Completa**
Antes:
```
| Solape RuPay 65 | Documento oficial de la red con el prefijo | Sin documento oficial vigente | Ampliar solo con prefijos documentados por la red |
```
Después (solo cambia la columna «Criterio para mantener»):
```
| Solape RuPay 65 | Documento oficial público, de la red o de un tercero, que identifique expresamente el prefijo 65 | Sin documento oficial vigente | Ampliar solo con prefijos documentados por la red |
```

### 30c · Doc 08 §6.5, «Solape Troy 65» (línea 259) · Política · Depende de 30a · Decisión D3 · **Completa**
Antes:
```
| Solape Troy 65 | Documento oficial o confirmación de la red | Sin documento oficial vigente | Troy 36, 2205 y 9792 (E24) **no se proponen**: E24 no es institucional |
```
Después (solo cambia la columna «Criterio para mantener»):
```
| Solape Troy 65 | Documento oficial público, de la red o de un tercero, que identifique expresamente el prefijo 65. E24 no cuenta | Sin documento oficial vigente | Troy 36, 2205 y 9792 (E24) **no se proponen**: E24 no es institucional |
```

### 30d · Doc 08 §6.5, tras la tabla · Política · Interacción con 30a (supresión de su frase final) · Decisión D3-R · **Completa con R1 o R2; no aplicable con R3**

Antes (líneas 266–268; se desplazan dos líneas si se aplica 30a):
- Línea 266: `| Conflicto C6 | Ver §9, incierto 3 | Ver §9, incierto 3 | No se propone ampliar |`
- Línea 267: (vacía)
- Línea 268: `---`

Después:
- Líneas 266 y 267: sin cambio.
- **Línea 268, nueva:** el párrafo de R1 o de R2.
- **Línea 269, nueva:** (vacía).
- Línea 270 (antes 268): `---`.

R1:
```
**Aplicación del criterio de retirada «Sin documento oficial vigente».** El criterio se cumple cuando consta que el documento que sostiene el aviso se ha retirado, se ha sustituido por otro que ya no identifica el prefijo o rango, o ha dejado de identificarlo. Ni la falta de verificación de la vigencia ni el hecho de que la URL original ya no sirva el documento bastan por sí solos para cumplirlo; mientras no se verifique, la fuente figura con vigencia no verificada. Esta regla no modifica ninguna fila de la tabla.
```
R2:
```
**Aplicación del criterio de retirada «Sin documento oficial vigente».** El criterio se cumple mientras no se haya verificado la vigencia del documento que sostiene el aviso. Cumplirlo no retira el aviso por sí solo: la retirada requiere una decisión formal del responsable y el control de cambios de los datos y de los casos afectados. Esta regla no modifica ninguna fila de la tabla.
```
Evidencia: fila E11 de Doc 07 (línea 80) y §7, riesgo 8 (la URL original redirige a una página de fraude).

### 31 · Doc 08 §6.3 (línea 239) · Factual · Sin dependencias · Sin decisión · **Completa**
Antes:
```
**Corrección (2026-10-14).** La certeza de estos solapes debe ser `secondary`. El validador (`validateBrandsData`, `src/card-validation/data.ts`) solo admite `secondary` en solapes; lo comprobó la variante 4 de §3.5. Aunque la fuente sea oficial de la red, el solape se declara `secondary` para cumplir el contrato actual. Los bloques de la diff de arriba quedan corregidos así. El campo `tipo` no lo valida el validador; la variante 5 muestra que lo acepta. El servicio no lo usa, así que es documentación.
```
Después:
```
**Corrección (2026-10-14).** La certeza de estos solapes debe ser `secondary`. El validador (`validateBrandsData`, `src/card-validation/data.ts`) solo admite `secondary` en solapes; lo comprobó la variante 4 de §3.5. Aunque la fuente sea oficial, es de Discover y no de Elo ni de BC Global. El solape se declara `secondary` para cumplir el contrato actual. Los bloques de la diff de arriba quedan corregidos así. El campo `tipo` no lo valida el validador; la variante 5 muestra que lo acepta. El servicio no lo usa, así que es documentación.
```
Evidencia: E11 es un documento de Discover (Doc 07, línea 80).

### 32a · Doc 08 §6.3 (línea 225) · Editorial · Sin dependencias · Sin decisión · **Incompleta en este informe**
- **Antes:** recuperado y verificado. Empieza por `- **Elo:** «`, termina en `»` y contiene una cita literal de E11.
  - SHA-256 de la línea: `6ecefc92a2a3e706cded075e356bc1dea981104820c3d3a3695248e9a6c8b0b0`.
  - No lo reproduzco aquí por el límite de una cita de terceros por respuesta. Lo presenté literalmente en la entrega «Correcciones afectadas», y puedo repetirlo en una respuesta aparte.
- **Después:**
```
- **Elo:** E11 indica que los números de tarjeta Elo de 16 dígitos empiezan por 65.
```
Evidencia: lectura de E11 del 2026-10-13 a las 00:06:33 UTC, que contiene la frase sobre Elo.

### 32b · Doc 08 §6.3 (línea 226) · Editorial · Sin dependencias · Sin decisión · **Completa** (desbloqueada)
Antes (cita de E11, Discover):
```
- **BC Global:** «BC Global Card account numbers start with 65.»
```
Después:
```
- **BC Global:** E11 indica que los números de cuenta BC Global empiezan por 65.
```
Evidencia: la lectura de E11 del 2026-10-13 a las 00:06:33 UTC muestra el texto en una misma columna, repartido entre las líneas 61 y 63 de la salida. Que forme una sola frase es una inferencia por la maquetación.

### 33 · Doc 07 §3, fila E16 (línea 85); solo cambia la 3.ª celda · Factual · Depende de 38a–38d y de la numeración de 27a · Decisión D5 · **Completa** (con variantes)
Antes:
```
| E16 | [Nets, Technical Reference Guide, Book 1, v3.3.4](https://www.nets.eu/dk-da/kundeservice/Verifikation%20af%20betalingsl%C3%B8sninger/Documents/ct-trg-otrs-en.pdf) | Oficial del operador de Dankort, 1054 págs., 2013-11-15 | Leída | La tarjeta Visa/Dankort se reconoce por el BIN que empieza por 4571. Dankort doméstica: 4571 y 5019 | Documento de 2013, de requisitos de terminal en Dinamarca |
```
Después, si se aprueban 27a y 38a–38d:
```
| E16 | [Nets, Technical Reference Guide, Book 1, v3.3.4](https://www.nets.eu/dk-da/kundeservice/Verifikation%20af%20betalingsl%C3%B8sninger/Documents/ct-trg-otrs-en.pdf) | Documento oficial publicado por Nets, 1054 págs., 2013-11-15. Según E28, Nets operaba el esquema Dankort en 2015. Según E29, en 2018 el esquema Dankort formaba parte de Nets Denmark A/S. Según E30, página oficial de Nets sin fecha de publicación verificable consultada el 2026-10-19, Nets opera Dankort. E31, informe anual de Nets de 2013, menciona un acuerdo Dankort y el procesamiento de transacciones Dankort en la plataforma de Nets, sin declarar expresamente quién opera el esquema. Para la fecha de este documento no se ha localizado una declaración contemporánea expresa de que Nets operara el esquema Dankort. | Leída | La tarjeta Visa/Dankort se reconoce por el BIN que empieza por 4571. Dankort doméstica: 4571 y 5019 | Documento de 2013, de requisitos de terminal en Dinamarca |
```
Después, si no se aprueba ninguna subcorrección de la 38:
```
| E16 | [Nets, Technical Reference Guide, Book 1, v3.3.4](https://www.nets.eu/dk-da/kundeservice/Verifikation%20af%20betalingsl%C3%B8sninger/Documents/ct-trg-otrs-en.pdf) | Documento oficial publicado por Nets, 1054 págs., 2013-11-15. Para la fecha de este documento no se ha localizado una declaración contemporánea expresa de que Nets operara el esquema Dankort. | Leída | La tarjeta Visa/Dankort se reconoce por el BIN que empieza por 4571. Dankort doméstica: 4571 y 5019 | Documento de 2013, de requisitos de terminal en Dinamarca |
```
**Regla para aprobaciones parciales.**
- Se omite la frase de cada subcorrección de la 38 que se rechace.
- Los identificadores siguen la numeración de la 38.

### 34 · Doc 08 §6.3 (línea 241) · Factual · Sin dependencias · Sin decisión · **Completa**
Antes:
```
**[PENDIENTE E11] Condición de aplicación:** confirmar la correspondencia con una copia vigente de E11. La copia disponible está archivada (2023) y el PDF original tiene fecha de modificación de 2022. Sin esa confirmación, estos dos solapes no se añaden.
```
Después:
```
**[PENDIENTE E11] Condición de aplicación:** confirmar la correspondencia con una copia vigente de E11. La copia disponible está archivada (2023-10-21) y su PDF tiene, según sus metadatos, fecha de modificación de 2022; el PDF de la URL original no se leyó. Sin esa confirmación, estos dos solapes no se añaden.
```
Evidencia: fila E11 de Doc 07 (línea 80; la URL original redirige). Conserva la etiqueta `[PENDIENTE E11]`.

### 35 · Doc 08 §6.5, «Solape Dankort 4571» (línea 257) · Política · Depende de 30a · Decisión D3 · **Completa**
Antes:
```
| Solape Dankort 4571 | Fuente oficial de la red sobre el BIN | Fuente oficial que deje de documentarlo | No se propone ampliar |
```
Después (solo cambia la columna «Criterio para mantener»):
```
| Solape Dankort 4571 | Documento oficial público, de la red o de un tercero, que identifique expresamente el BIN 4571 | Fuente oficial que deje de documentarlo | No se propone ampliar |
```

### 36 · Doc 07 §3, introducción (línea 66) · Factual · Depende de 28a · Decisión D4 · **Completa**
Antes:
```
«Archivada» significa que se leyó una copia del Internet Archive de un documento oficial. «Leída» significa abierta y extraído su texto el 2026-10-12.
```
Después:
```
«Archivada» significa que se leyó una copia del Internet Archive de un documento oficial. «Leída» significa abierta y extraído su texto. Salvo que la fila lo indique, no se asigna una fecha individual a cada lectura; la ventana de investigación de esta fase y la existencia de lecturas anteriores se describen en §1.
```

### 37a · Doc 07 §3, fila E20 (línea 89); solo cambia la 4.ª celda · Factual · Depende de 28a · Decisión D4 · **Completa**
Antes:
```
| E20 | [UnionPay International, identidad de marca](https://www.unionpayintl.com/en/mediaCenter/brandCenter/brandEmbodiment/) (UP-BRAND) | Oficial de la red | Releída hoy | Tarjetas bancarias con el logotipo UnionPay: número que empieza por 62 u 81 | Alcance de tarjetas con logotipo |
```
Después:
```
| E20 | [UnionPay International, identidad de marca](https://www.unionpayintl.com/en/mediaCenter/brandCenter/brandEmbodiment/) (UP-BRAND) | Oficial de la red | Releída: lectura anterior a esta fase (registro: WebFetch, 2026-10-12, 20:23:33 UTC) y extracción de texto en la ventana de investigación (registro: 2026-10-13, 00:10:43 UTC; HTTP 200, con la línea que asocia el logotipo UnionPay a números que empiezan por 62 u 81). Revisión posterior: nueva extracción del mismo pasaje el 2026-10-16 a las 02:36:09 UTC. Las lecturas del 2026-10-12 y del 2026-10-13 contienen el texto que recoge esta fila; no se puede determinar de cuál procede la redacción | Tarjetas bancarias con el logotipo UnionPay: número que empieza por 62 u 81 | Alcance de tarjetas con logotipo |
```
Diferencia exacta: «Releída hoy» pasa al texto nuevo de la celda «Lectura». Evidencia: la tabla del punto 1.

### 37b · Doc 07 §3, fila E21 (línea 90); solo cambia la 4.ª celda · Factual · Depende de 28a · Decisión D4 · **Completa**
Antes:
```
| E21 | [JCB, guía de comercios para UnionPay](https://www.jcb.co.jp/merchant/services/payment/unionpay.html) (JCB-MER) | Oficial de un procesador. En japonés | Releída hoy | Tarjetas UnionPay generales de 13 a 19 dígitos. Tarjetas de crédito de 16 dígitos con 62 u 81 y holograma | Alcance de lo que JCB procesa |
```
Después:
```
| E21 | [JCB, guía de comercios para UnionPay](https://www.jcb.co.jp/merchant/services/payment/unionpay.html) (JCB-MER) | Oficial de un procesador. En japonés | Releída: lectura anterior a esta fase (registro: WebFetch, 2026-10-12, 20:11:54 UTC) y extracción de texto en la ventana de investigación (registro: 2026-10-13, 00:10:43 UTC; HTTP 200, con las líneas sobre la longitud general de 13 a 19 dígitos y sobre las tarjetas de crédito de 16 dígitos con 62 u 81 y holograma). Ambas lecturas contienen el texto que recoge esta fila; no se puede determinar de cuál procede la redacción | Tarjetas UnionPay generales de 13 a 19 dígitos. Tarjetas de crédito de 16 dígitos con 62 u 81 y holograma | Alcance de lo que JCB procesa |
```
Diferencia exacta: «Releída hoy» pasa al texto nuevo de la celda «Lectura». Evidencia: la tabla del punto 1.

### 38a–38d · Doc 07 §3, filas nuevas tras la última fila existente · Factual · Depende de 27a (numeración) · Decisión D5 · **Completas** (38c y 38d, opcionales)

Antes: no existe ninguna fila para estas fuentes. La tabla termina en la línea 95 (fila E26, reproducida en la 27a), o en la fila E27 si se aprueba la 27a.

38a:
```
| E28 | [Nets, Annual Report 2015](https://www.nets.eu/SiteCollectionDocuments/Financial%20information/Nets_annual%20report_2015.pdf) | Oficial de Nets. Informe anual 2015; PDF creado el 2016-03-31, 152 págs. | Leída el 2026-10-19 (UTC), en una revisión posterior: texto extraído a las 03:56:57 y a las 03:57:15 | Págs. 10 y 34: el área de negocio opera y procesa los esquemas nacionales de débito de Dinamarca y Noruega, Dankort y BankAxept | Acredita la relación en 2015, no en la fecha de E16 (2013-11-15). Vigencia actual no verificada |
```
38b:
```
| E29 | [Nets, Code of Conduct: separación del esquema Dankort y de su procesamiento](https://www.nets.eu/about-nets/Documents/Code-of-Conduct-Updated-29-09-2018.pdf) | Oficial de Nets. Fechado el 29-09-2018 en su texto; metadatos del PDF: creación el 2022-03-14; 4 págs. | Leída el 2026-10-19 (UTC), en una revisión posterior: texto extraído a las 03:56:15 y a las 03:56:31 | El esquema de tarjeta Dankort y el negocio de procesamiento Dankort forman parte de la misma entidad jurídica, Nets Denmark A/S | Acredita la relación en la fecha del documento, no en 2013. La fecha del PDF no coincide con la del título. Vigencia actual no verificada |
```
38c:
```
| E30 | [Nets, Domestic Card Schemes](https://www.nets.eu/solutions/pages/domestic-card-scheme-services.aspx) | Página oficial de Nets. Sin fecha de publicación verificable en la página | Leída el 2026-10-19 (UTC), en una revisión posterior: texto extraído a las 03:56:15; la afirmación sobre la operación se comprobó en una segunda extracción a las 04:03:27 | Afirma que Dankort y BankAxept, las tarjetas nacionales de débito de Dinamarca y Noruega, son operadas por Nets | Recoge lo que afirma la página en la fecha de consulta. Sin fecha de publicación verificable. No demuestra la situación de noviembre de 2013. La página muestra un aviso de integración de Nets en el grupo Nexi |
```
38d:
```
| E31 | [Nets, Annual Report 2013](https://www.nets.eu/SiteCollectionDocuments/Financial%20information/Nets-annual-report-2013-UK.pdf) | Oficial de Nets. Informe anual 2013; PDF creado el 2014-03-24, 40 págs. | Leída el 2026-10-19 (UTC), en una revisión posterior: texto extraído a las 03:56:57, 03:57:15 y 03:57:31 | Menciona un acuerdo Dankort de siete años firmado en 2013 con el comercio y la banca daneses, y el procesamiento de transacciones Dankort en la plataforma de Nets | En el texto extraído no hay una declaración expresa de que Nets opere o sea titular del esquema. No acredita por sí solo la relación en 2013 |
```
**Numeración**
- **Con 27a aprobada:** E27 es Canara, y las fuentes de Nets aprobadas reciben E28 en adelante, en orden 38a → 38d y sin huecos. Los identificadores de arriba suponen que se aprueban las cuatro.
- **Con 27a rechazada:** las fuentes de Nets empiezan en E27. En ese caso **no deben aplicarse tal como están 1, 2, 5, 6, 8, 9, 11, 17, 26a ni 26b**, porque citan E27 como la circular de Canara.

### 39 (nueva) · Doc 08 §11.1, línea 446 · Factual · Sin dependencias · Sin decisión (deja abierta una cuestión sobre PD-01) · **Completa**
Antes:
```
**Por qué `secondary` y no `official-scope-limited`.** Según Doc 05 §3.6, `official-scope-limited` requiere una «fuente oficial de la red o de un procesador». Un banco central no es ninguna de las dos cosas. Por tanto la clasificación consistente con la definición vigente es `secondary`.
```
Después:
```
**Por qué `secondary` y no `official-scope-limited`.** Doc 05 define `official-scope-limited` en su §3, punto 6 «Certeza» (línea 96), como «fuente oficial con alcance declarado más estrecho. No exclusiva ni verificada globalmente». Esa definición no menciona la red ni los procesadores. La propuesta de `secondary` procede del razonamiento de este documento, no de esa definición: con el criterio V1 (§2), una página del banco central no es fuente de la red ni del emisor (nota de §3.3), y la nota de justificación anterior clasifica estas fuentes como `secondary` por ese motivo. Queda pendiente decidir si una página oficial de un banco central puede satisfacer la definición de `official-scope-limited` de Doc 05; esta nota no lo resuelve.
```
Evidencia:
- Doc 05, línea 96 (definición literal).
- Documento 05 no tiene ningún apartado 3.6, y la frase atribuida aparece 0 veces.
- Doc 08, líneas 104 y 442 (razonamiento sobre V1).

Efecto: no cambia PD-01 ni su etiqueta `[CONDICIONADA a C2]`. La cuestión que deja abierta no se resuelve aquí.

---

## Decisiones independientes (no selecciono ninguna)

| Alternativa | Consecuencias |
|---|---|
| **D1-c-A**: excluir por la naturaleza del documento | Las 8 filas conservan su categoría y el recuento sigue en 3/8. El documento oficial de un procesador cuenta como (b). Es coherente con Documento 05, líneas 56, 63 y 107 |
| **D1-c-B**: excluir por el tipo de emisor | Nets (E16) y Discover (E11) también procesan pagos, así que las filas 1, 3 y 4 quedan discutibles y el recuento podría bajar. Es más estricta que Documento 05 |
| **D3-R-R1**: la falta de verificación no basta para retirar | RuPay 65 y Troy 65 se conservan. La redirección de la URL de E11 no basta para retirar. No cambian datos ni casos |
| **D3-R-R2**: se exige vigencia verificada | RuPay 65 y Troy 65 cumplen ya el criterio de retirada. Haría falta una decisión formal y cambios de datos y casos, que no he medido. El recuento de Documento 07 no cambia |
| **D3-R-R3**: dejarlo pendiente | No se aplica la 30d y 30a conserva su frase de pendiente |

Ninguna alternativa cambia PD-02-A, PD-04-A, C6 `[EN ESPERA]`, GPN `[PENDIENTE GPN]`, `[PENDIENTE E11]` ni `[CONDICIONADA a C2]`.

**El recuento 3/8 es solo documental.** Indica qué avisos tienen un documento oficial público que identifica su prefijo, según el criterio propuesto. **No demuestra la validez, la vigencia ni la asignación actual de los rangos.** No se ha verificado respaldo primario para ninguna fila.

---

## Resumen de estado

| Estado | Correcciones |
|---|---|
| Completa | 1–11, 12 (A/B), 13–18, 20–25, 26a, 26b, 27a–27d, 28a, 28b, 29, 30a (A/B), 30b, 30c, 30d (R1/R2), 31, 32b, 33, 34–36, 37a, 37b, 38a–38d, 39 |
| Incompleta en este informe | 32a (texto verificado; «Antes» no reproducido por el límite de citas) |
| No aplicable | 19 (NO APLICAR); 30d si se elige R3 |
| Bloqueada | Ninguna |

## Verificación final (2026-10-20 21:45:39 UTC)

| Archivo | SHA-256 |
|---|---|
| `docs/07-evaluacion-datos-marcas.md` | `453bc5e4ce6c97a43630aee1eff8dba24dab4f0fa35e0f61e14b41e803b57f8e` |
| `docs/08-propuesta-control-cambios-draft-0.9.md` | `ace361255ae44167fe7477df96a7303726ce149b35b48fb439a8b71e2c63627e` |

`docs/datos/card-brands.draft-0.9.json` no existe.

**Comprobado**
- Los «Antes» coinciden literalmente con los archivos.
- Los «Después» coinciden con las entregas registradas.
- Las horas de lectura de E20, E21, E23, E27 y E28–E31.
- El contenido relevante de las salidas registradas.
- La definición de Documento 05 (línea 96).
- La estructura de las líneas donde se insertarían párrafos.

**Inferencias**
- Que las líneas 61 y 63 de la extracción de E11 formen una sola frase.
- Que «§3.6» aludiera a «§3, punto 6». No lo uso en ningún texto propuesto.

**Limitaciones**
- No se puede saber de qué lectura procede la redacción de las filas E20, E21 y E23.
- `htmlgrep2.sh` ya no existe; solo consta su salida.
- WebFetch no registra el estado HTTP.
- No se conoce la zona horaria del encabezado de Documento 07.
- La relación entre Nets y Dankort el 2013-11-15 no está acreditada, y el informe anual de Nets de 2014 no se localizó.
- La vigencia de E11 y de E27–E31 no está verificada.
- La página de Wikipedia renderizada no se comprobó.
- El «Antes» de 32a no se reproduce en este informe.

**Decisiones pendientes:** D1, con D1-c; D2, con 27a antes que la 38; D3; D3-R; D4; D5. Además, la aprobación individual de cada corrección, incluida la 39, y la cuestión abierta sobre PD-01.

Espero su aprobación explícita.
