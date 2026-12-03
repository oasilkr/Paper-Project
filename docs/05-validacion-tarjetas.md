# Polymorph — Documento 05: validación de tarjetas

Revisión: **v0.8** · Datos: **draft-0.8** · Casos: **draft-0.8** · Fecha: 2026-10-12
Estado: **implementación del servicio realizada (`src/card-validation`) y pruebas ejecutadas** contra el código compilado. Línea base de desarrollo y pruebas. **No aprobada para producción.** Los datos siguen en DRAFT-0.8 y **no validan universalmente los rangos**. La interfaz y los textos de §7.6 **no están implementados ni aprobados**.
Los 91 casos funcionales se **ejecutaron contra el servicio compilado** (`dist/`). 12 comprobaciones de presentación (la parte de presentación de PR01–PR12) **se omitieron deliberadamente**, porque la interfaz no está autorizada. También se ejecutaron pruebas unitarias, sintéticas, de privacidad (X01 y X02) y de integración **sobre el módulo compilado**. **No se hicieron integraciones con redes ni con procesadores de pago.** Además, las expectativas se contrastaron con un **modelo de escritorio** (`tools/desk-model/`), que es un apoyo de verificación y **no es el servicio** (§10.4, §10.8 y §10.9).
Relacionado con [04-decision-positioning-y-gold-cc.md](04-decision-positioning-y-gold-cc.md).

Archivos:

- Datos (DRAFT-0.8): [datos/card-brands.draft-0.8.json](datos/card-brands.draft-0.8.json)
- Casos (DRAFT-0.8): [datos/card-validation-cases.draft-0.8.json](datos/card-validation-cases.draft-0.8.json)
- Historial superado: [datos/historial/](datos/historial/) (draft-0.3 a 0.7)

---

## 0. Qué cambia en v0.8

La revisión cambia datos (las etiquetas de conflicto), por lo que pasa a `draft-0.8`. Los cambios documentales y de expectativas van en la misma revisión.

| Petición | Cambio en v0.8 |
|---|---|
| C3 depende de D1 | **Retirado.** Ninguna etiqueta, certeza ni resultado depende ya de D1. Las entradas de Discover y UnionPay ya no llevan C3. Ver §5. |
| Conflicto público con evidencia autorizada | **C6 añadido** como incertidumbre de atribución del prefijo de dos dígitos 81. S1 lo lista para RuPay; UP-BRAND y JCB-MER documentan tarjetas UnionPay que pueden empezar por 81. **Comportamiento aprobado** como política del producto: candidata UnionPay `provisional` con advertencia RuPay, nunca `identified`, nunca `ambiguous` por la red fuera de alcance. **La atribución de rangos sigue pendiente.** |
| C2 | Se aplica solo a la entrada de Discover `622126–622925`. El resultado ambiguo lo refleja. |
| Caducidad en PD06 | Eliminada de `fuente` en los casos. También se ha eliminado de las copias del historial. No se conserva caducidad ni CVV en ningún archivo del proyecto. |
| POL01 | La nota ahora dice «en el sistema anterior descrito por la nota de 2016» y no «en la versión actual». |
| Comparador de candidatas | Aclarado (§10.6). Si el caso declara `brand.candidatas`, compara exactamente los pares (marca, rol). Si no la declara, no compara candidatas. |
| Expectativas | Actualizadas para los 21 casos afectados por la retirada de C3 y la adición de C6. Revisadas una por una frente a las reglas de §7.4. |
| Estado | Datos y casos en draft-0.8. Sin cambios de rangos ni de certezas. **No se aprueban los rangos para producción.** |
| Ajustes documentales previos a la implementación | Solo en este documento: (1) cinco condiciones explícitas para `identified` en §7.4; (2) X01 y X02 separados entre comprobaciones del modelo y pruebas pendientes del servicio (§9 y §10.4); (3) Luhn se ejecuta por política de Polymorph sobre toda entrada estructuralmente completa, sin afirmar que todas las redes lo apliquen (§7.5); (4) C2 solo en la entrada de Discover (§5). Datos y casos sin cambios. |
| Orden de reglas de marca y fixture de `identified` | Aprobado. Para una única marca coincidente: (a) candidata parcial de otra marca → `indeterminate`; (b) si no, se evalúan las cinco condiciones; (c) si se cumplen todas → `identified`; (d) si no → `provisional` con razones. Ninguna regla clasifica como `provisional` antes de evaluar `identified`. El solape parcial se evalúa dentro de la condición 5. Modelo de escritorio alineado y fixture sintético SI01–SI12 separado de los 91 casos (§7.4 y §10.7). Semántica de advertencias de solape aclarada: independientes del estado; `overlap-out-of-scope` (coincidencia) frente a `overlap-partial-out-of-scope` (posible coincidencia parcial). Datos y expectativas de los 91 casos sin cambios. |

## 0.1 Verificación de las fuentes de ISO

- **ISO-STD** (ficha de ISO/IEC 7812-1:2017): leída en el navegador integrado. Muestra *Published (Edition 5, 2017)* y *"This publication was last reviewed and confirmed in 2022. Therefore this version remains current."* Muestra también que la edición 2015 figura como retirada. **La ficha no indica longitudes de PAN.**
- **ISO-NOTA** (nota de 21-11-2016): leída en el navegador integrado. Describe dos cosas distintas:
  - **Sistema anterior:** IIN fijo de 6 dígitos; PAN de 8 a 19 dígitos.
  - **Cambio previsto:** emisores con IIN de 8 dígitos deberán emitir PAN de un mínimo de 10 dígitos, con máximo de 19. La nota anuncia la publicación prevista para 2017.
- **Lo que no se ha verificado:** el texto completo de ISO/IEC 7812-1:2017, que es de pago. La longitud de 10 a 19 dígitos proviene de la nota, no de la norma.

## 1. Procedencia y licencia

- `gold-cc-input/cc-validator.js` (repo `PolymerElements/gold-cc-input`, archivado) mezcla la cabecera BSD de Polymer con el bloque de *jQuery Credit Card Validator 1.0*, *Copyright 2012-2015 Pawel Decowski*, bajo **licencia MIT**.
- **No se copia ni se traduce línea a línea.**
- La implementación se escribe desde reglas públicas: Luhn y los rangos documentados.

## 2. Fuentes

### 2.1 Consultadas y utilizadas

| ID | Fuente | Tipo y alcance | Uso |
|---|---|---|---|
| ISO-STD | [ISO/IEC 7812-1:2017, ficha de la norma](https://www.iso.org/standard/70484.html) | Oficial de ISO. Ficha, no el texto de la norma. | Estado publicado y vigente (revisado y confirmado en 2022). Sin longitudes de PAN. |
| ISO-NOTA | [ISO, nota sobre el cambio del IIN (21-11-2016)](https://www.iso.org/news/2016/11/Ref2146.html) | Oficial de ISO. Nota previa a la publicación, no el texto de la norma. | **Sistema anterior:** PAN de 8 a 19 dígitos. **Cambio previsto:** PAN mínimo de 10 para emisores con IIN de 8 dígitos. |
| UP-BRAND | [UnionPay International, identidad de marca](https://www.unionpayintl.com/en/mediaCenter/brandCenter/brandEmbodiment/) | Oficial de la red. **Alcance: tarjetas bancarias con el logotipo UnionPay.** | Indica: *"Bankcards with the UnionPay logo (card number starting with 62 or 81)"*. No dice que todos los números de esos prefijos pertenezcan solo a UnionPay. No resuelve los solapes. |
| JCB-MER | [JCB, guía de comercios para UnionPay](https://www.jcb.co.jp/merchant/services/payment/unionpay.html) | Oficial de un procesador. Texto en japonés. **Alcance: tarjetas UnionPay tratadas por JCB.** | Tarjetas UnionPay generales: 13–19 dígitos, PIN obligatorio (C5). Tarjetas de crédito UnionPay de 16 dígitos con 62 o 81 y holograma, sin PIN. |
| UP-OFF | [UnionPay International, noticia de 2016-04-27](https://www.unionpayintl.com/en/mediaCenter/newsCenter/companyNews/3010635.shtml) | Oficial de la red. **Una tarjeta concreta** (ICBC US). | Una tarjeta que empieza por 62. No es una regla general. |
| A1 | [American Express, página de comerciantes (Reino Unido)](https://www.americanexpress.com/uk/merchant/get-started.html) | Oficial. **Alcance: Reino Unido.** | Prefijos 34 y 37; 15 dígitos. No verificado globalmente. |
| S1 | [Wikipedia, Payment card number](https://en.wikipedia.org/wiki/Payment_card_number) | Secundaria | Rangos por red y solapes declarados. Longitudes de UnionPay de 16–19 (C5). |
| S2 | [Wikipedia, Luhn algorithm](https://en.wikipedia.org/wiki/Luhn_algorithm) | Secundaria | Procedimiento de Luhn. |
| S3 | [Stripe, Testing](https://docs.stripe.com/testing) | Documentación de proveedor | Números de prueba publicados. |
| S4 | [PayJunction, Mastercard 2-series](https://blog.payjunction.com/mastercard-2-series) | Secundaria no oficial | Equivalencia 2221–2720 = 222100–272099. |
| S5 | [Datatrans, China UnionPay new BIN range](https://datatrans.ch/en/know-how/news/detail/china-unionpay-has-new-bin-range) | Secundaria (procesador) | Bloque 810000–817199 desde 2019. |
| DIS-T | [Discover, Test your terminal](https://www.discoverglobalnetwork.com/resources/businesses/test-your-terminal/) | Oficial de la red. **Números de prueba individuales; no es una tabla de rangos.** | Números de prueba para terminales. Solo se guardan dígitos. No se guardan caducidades ni CVV. No se infiere ningún rango. |

### 2.2 Consultada y NO utilizada

- **D1**, *Global Payment Network – IIN Range Summary* de Discover (PDF marcado como confidencial). **No se usan ni reproducen sus rangos.** No hay autorización verificada. **Ningún conflicto, certeza ni resultado depende de D1.** Esta nota de auditoría identifica la fuente y explica que no se utiliza.

### 2.3 Fuentes consultadas sin evidencia suficiente

- **JCB-OFF** (página corporativa de JCB): prefijos 354, 355 y 3573 de productos concretos. No indica el rango 3528–3589. JCB sigue excluida.
- **Mastercard**: la tabla de rangos no es pública. Requiere solicitud y aceptación de condiciones. No se incorporan datos.
- **Visa**: no encontré documentación oficial de prefijos. Visa se apoya en S1.
- **ISO/IEC 7812-1:2017 (texto)**: no consultado. Es de pago.
- No encontré un documento de JCB de 2018. Si existe, necesito el enlace.

## 3. Modelo de rangos y certeza (draft-0.8)

1. **Entrada `[from, to]`:** intervalo inclusivo con `len(from) = len(to) = n`.
2. **Coincidencia:** el número tiene al menos `n` dígitos y `d[0..n)` está entre `from` y `to`.
3. **Parcial:** un número con `k < n` dígitos es parcial si `from[0..k) ≤ d ≤ to[0..k)`.
4. **Solapes con redes o productos fuera de alcance:** son **advertencias**. Un solape hace que el resultado sea `provisional` y lo indica. **Un solape nunca produce `identified`.** No produce `indeterminate` por sí mismo, ni `ambiguous` por la sola presencia de una red fuera de alcance.
   - Un solape registrado es una **coincidencia declarada a nivel de prefijo, basada en fuentes**. No demuestra una colisión entre rangos IIN/BIN completos.
   - Por ejemplo, `unionpay-81-rupay` tiene `from: "81"` y `to: "81"`. Representa la advertencia de posible atribución a RuPay a nivel del prefijo de dos dígitos.
   - El resultado `overlap-out-of-scope:rupay:secondary` **no** debe interpretarse como prueba de que RuPay tenga asignado el bloque completo `810000–817199`.
   - Comportamiento aprobado para `81`: candidata UnionPay `provisional`, advertencia de posible atribución a RuPay, nunca `identified` y nunca `ambiguous` por este motivo.
5. **Certeza agregada (aprobada):**
   - Solo se agregan las entradas que **coinciden directamente** con el número.
   - La certeza de la candidata es la **menor** de esas entradas (agregación conservadora).
   - Se conserva la **procedencia**: identificador de la entrada, certeza, alcance y fuentes de cada una.
   - Una coincidencia **parcial** no reduce la certeza de una coincidencia actual.
   - Conflictos y solapes afectan **por separado** al estado de la marca.
6. **Certeza:**
   - `secondary`: fuentes secundarias.
   - `official-scope-limited`: fuente oficial con alcance declarado más estrecho. No exclusiva ni verificada globalmente.
   - `verified-primary`: fuente oficial con alcance global. **Ninguna entrada de draft-0.8 lo tiene.**

## 4. Datos de marcas (draft-0.8)

| Marca | Entradas (id) | Longitudes | Certeza | Conflictos | Advertencias de solape (S1) |
|---|---|---|---|---|---|
| Visa | 4 (`visa-4`) | 13, 16, 19 | secondary | — | Dankort 4571 (en `visa-4`) |
| Mastercard | 51–54 (`mc-51-54`); **55** (`mc-55`); 2221–2720 (`mc-2221-2720`) | 16 | secondary | **C1 en `mc-55`** | — |
| American Express | 34 (`amex-34`); 37 (`amex-37`) | 15 | official-scope-limited (GB) | — | — |
| Discover | 6011 (`discover-6011`); 644–649 (`discover-644-649`); 65 (`discover-65`); 622126–622925 (`discover-622126-622925`) | 16–19 | secondary | **C2** solo en `discover-622126-622925` | RuPay 60 en 6011; RuPay 65 y Troy 65 en 65; GPN 60–63 en 622126–622925 |
| UnionPay | **62** (`unionpay-62`); **81** (`unionpay-81`); 810000–817199 (`unionpay-810000-817199`) | 13–19 (C5) | 62 y 81: official-scope-limited; bloque S5: secondary | **C6** en 81 y en el bloque (atribución pendiente; comportamiento aprobado) | GPN 60–63 en 62; RuPay 81 en 81 y en el bloque |
| Diners Club | 30 (`diners-30`); 36 (`diners-36`); 38–39 (`diners-38-39`) | 14–19 | secondary | **C4 en 30** | — |
| JCB | — | — | — | — | **Excluida** (§6) |

## 5. Conflictos

C3 queda registrado como retirado, por trazabilidad. C6 se añade al final de la lista.

| ID | Descripción | ¿Lo detectan los datos? | Efecto | Estado |
|---|---|---|---|---|
| C1 | Prefijo 55: Mastercard (51–55) y Diners Club US & Canada (55), según S1 | Sí, solo para `55` (`mc-55`). La entrada de Diners no está en el archivo | Mastercard `provisional` con C1. **Nunca `identified`.** No produce `ambiguous`, porque el archivo no contiene la segunda marca | Pendiente. Aprobado como provisional |
| C2 | Rango 622126–622925 (Discover en S1) dentro de UnionPay (62) | Sí | `ambiguous` entre Discover y UnionPay | Pendiente. No se resuelve por especificidad |
| C3 (retirado) | Se registró por una discrepancia con D1, fuente confidencial no autorizada | — | **Retirado.** Ninguna etiqueta depende de él | Cerrado por retirada. Ninguna entrada lo usa |
| C4 | Subrango de Diners 300–305 no verificado | Sí, en `diners-30` | Diners `provisional` con C4 | Pendiente de verificación |
| C5 | Longitudes de UnionPay: JCB-MER indica 13–19 para tarjetas generales; S1 indica 16–19 | Sí (el archivo usa 13–19) | Longitud de 13–15 dígitos de UnionPay: `pass` | **Pendiente.** Se mantiene 13–19 como evidencia **dentro del ámbito de la guía de JCB para comercios**. La discrepancia con S1 **no está resuelta universalmente** |
| C6 | Incertidumbre de atribución del prefijo de dos dígitos 81: S1 lo lista para RuPay (fuera de alcance); UP-BRAND (oficial de UnionPay, alcance de tarjetas con logotipo) y JCB-MER (procesador, alcance de tarjetas UnionPay tratadas por JCB) documentan tarjetas UnionPay que pueden empezar por 81 | Sí, en `unionpay-81` y en el bloque 810000–817199 | Candidata UnionPay `provisional` con advertencia RuPay. **Nunca `identified`**. Nunca `ambiguous` por la red fuera de alcance | **Pendiente de evidencia más precisa.** El comportamiento está aprobado; la atribución de rangos no |

C2 está registrado **solo en la entrada `discover-622126-622925`**. La candidata UnionPay del mismo intervalo no lleva C2 en la salida. El resultado es `ambiguous` entre Discover y UnionPay y **no se resuelve por especificidad**.

C6 **no** es una colisión de IIN confirmada. Las fuentes disponibles no demuestran que S1 (RuPay) y UP-BRAND/JCB-MER (UnionPay) tengan asignados los mismos rangos IIN/BIN completos. Describe una incertidumbre a nivel del prefijo de dos dígitos 81, dentro de los alcances de cada fuente. Para el bloque 810000–817199 no se ha verificado una colisión específica con RuPay; la advertencia del prefijo 81 se conserva por prudencia.

## 6. Alcance, prefijo 65 y redes fuera de alcance

- La lista de redes es **inicial, no universal**.
- **Una red fuera de alcance nunca invalida un número.** Puede aparecer como advertencia de solape.
- **Prefijo 65:** es un prefijo de Discover con advertencias de solape secundario (RuPay y Troy, según S1). Es **provisional**. No se trata como identificación fiable de la marca comercial.
- **Números de prueba de Discover (PD08, PD09):** son números de prueba individuales de BCcard/DinaCard y de participantes de la red. **No son un rango.** No se infiere ningún rango `6559` a partir de ellos, ni se introduce ninguna excepción de PAN completo en el servicio. El resultado es provisional, con advertencias, y **no se presenta como identificación definitiva de Discover.** Los números se conservan como fixtures de prueba: el resultado esperado corresponde a las reglas configuradas.
- **JCB** queda excluida. Un número JCB produce `unknown`, no `invalid`.
- **Caducidad:** no pertenece a esta validación. Corresponde al componente de expiración de Gold, con requisitos y pruebas propios.

## 7. Contrato de resultados (draft-0.8)

Tres ejes independientes. Un número puede estar completo, tener la longitud de una marca incompleta y ser una candidata provisional a la vez.

### 7.1 Tipos

```ts
type BrandId = 'visa' | 'mastercard' | 'amex' | 'discover' | 'unionpay' | 'diners';
type Certainty = 'secondary' | 'official-scope-limited' | 'verified-primary';

type CardValidationResult = {
  dataVersion: string;

  // Eje 1: estado de la entrada según la política estructural de Polymorph.
  input:
    | { status: 'empty' }
    | { status: 'structurally-invalid'; error:
          | { kind: 'forbidden-character'; index: number }   // índice basado en cero, en la cadena original
          | { kind: 'too-long'; max: 19 } }
    | { status: 'incomplete'; digitCount: number }           // menos de 10 dígitos
    | { status: 'complete'; digitCount: number };            // 10 a 19 dígitos

  // Eje 2: comprobaciones. Cada una indica si se ha ejecutado.
  checks: {
    structure: 'pass' | 'fail' | 'not-run';
    lengthPolicy: { status: 'pass' | 'incomplete' | 'fail' | 'not-run' };   // política: 10–19
    lengthByBrand: {                                                       // independiente de la política
      status: 'pass' | 'incomplete' | 'fail' | 'not-run';
      byCandidate?: Partial<Record<BrandId, 'pass' | 'incomplete' | 'fail'>>;
    };
    luhn:
      | { status: 'pass' | 'fail' }                                          // resultado real; nunca se degrada
      | { status: 'not-run'; notRunReason: 'input-empty' | 'input-invalid' | 'input-incomplete' };
  };

  // Eje 3: marca. Conserva las candidatas, su certeza y su procedencia.
  brand: {
    status: 'not-evaluated' | 'unknown' | 'indeterminate' | 'provisional' | 'identified' | 'ambiguous';
    candidates: Array<{
      brand: BrandId;
      role: 'match' | 'partial';
      certainty?: Certainty;                                               // solo en 'match'; mínimo de sus entradas
      provenance?: Array<{ rangeId: string; certeza: Certainty; alcance: string; fuentes: string[] }>;
      conflicts: string[];                                                 // p. ej. ['C1']
      overlaps: Array<{ red: string; certeza: 'secondary'; estado: 'match' | 'partial' }>;  // advertencias de solape: 'match' = coincidencia directa; 'partial' = posible coincidencia parcial (§7.4)
    }>;
    reasons: string[];                                                     // p. ej. 'pending-conflict:C1'
  };
};
```

### 7.2 Política estructural (Polymorph)

- **Mínimo 10 dígitos, máximo 19.** Es la política de Polymorph para la entrada completa.
- Está alineada con la nota de ISO de 2016 para PAN de emisores con IIN de 8 dígitos (§0.1). No está verificada contra el texto de ISO/IEC 7812-1:2017.
- **Restricción de producto:** los números de 8 y 9 dígitos quedan fuera de la entrada completa. Se tratan como `incomplete` y Luhn no se ejecuta. Esto no es una regla universal.
- La política no depende de `card-brands.json`.

### 7.3 Reglas de entrada

1. Caracteres distintos de dígitos, espacio `U+0020` y guion `U+002D` → `structurally-invalid` (`forbidden-character`, con índice).
2. Más de 19 dígitos → `structurally-invalid` (`too-long`).
3. Sin dígitos → `empty`.
4. Menos de 10 dígitos → `incomplete`. Entre 10 y 19 → `complete`.

### 7.4 Reglas de marca

1. `M` = marcas con al menos una entrada que coincida. `P` = marcas con al menos una entrada parcial.
2. Entrada vacía o inválida → `not-evaluated`.
3. `|M| ≥ 2` → `ambiguous`. Cada candidata conserva su certeza, procedencia y conflictos.
4. `|M| = 1` (marca B). Se aplican estos pasos **en este orden**:
   - **a)** Si existe una candidata parcial de otra marca → `indeterminate` (`other-brand-may-match:<marca>`). No se evalúa `identified`.
   - **b)** Si no existe, se evalúan las cinco condiciones de `identified`:
     1. **Una única marca coincidente** (`|M| = 1`). Ya se cumple en este punto.
     2. **Ninguna candidata parcial de otra marca.** Ya se cumple en este punto, por el paso a).
     3. **Todas las entradas coincidentes tienen certeza `verified-primary` y alcance global.**
     4. **Ausencia de conflictos** en las entradas coincidentes.
     5. **Ausencia de solapes aplicables al número:** ni coincidencia ni posibilidad de coincidencia parcial con un solape declarado.
   - **c)** Si se cumplen **todas** las condiciones → `identified`.
   - **d)** Si no se cumplen todas → `provisional`, con las razones que correspondan: certeza no verificada o alcance limitado, conflictos pendientes y advertencias de solape.

**Semántica de las advertencias de solape** (independiente del estado):

- El estado se determina con las reglas de clasificación y con las cinco condiciones de `identified`. Las advertencias no alteran esa determinación, salvo para impedir `identified`.
- Las advertencias de solape se informan **de forma independiente** siempre que el número presente una **coincidencia directa** o una **posibilidad de coincidencia parcial** con un solape declarado. Aparecen en `candidates[].overlaps`, con `estado: match` o `estado: partial`, para cualquier candidata que coincida o pueda coincidir.
- `overlap-out-of-scope:<red>:<certeza>` identifica una **coincidencia del solape**.
- `overlap-partial-out-of-scope:<red>:<certeza>` identifica una **posible coincidencia parcial** con el solape.
- En `brand.reasons`, ambas advertencias aparecen cuando el estado es `provisional`, sin suprimirse por la presencia de otra causa. Por ejemplo, `4` es provisional por certeza `secondary` y además informa la posible coincidencia con Dankort (4571).
- La presencia de estas advertencias **no produce `ambiguous` por sí sola**. Sí **impide `identified`** cuando son aplicables.
5. `|M| = 0` y `|P| ≥ 1` → `indeterminate` (`prefix-incomplete`).
6. `|M| = 0` y `|P| = 0` → `unknown` (`no-known-rule`).

**Orden de evaluación:** el paso a) se resuelve antes que las cinco condiciones. Ninguna regla clasifica como `provisional` antes de evaluar `identified`.

**Con los datos de draft-0.8, `identified` no puede producirse.** Ninguna entrada es `verified-primary` (0 de 16), así que la condición 3 nunca se cumple. Un barrido de 31.110 entradas no produjo ningún `identified`.

**Alineación del modelo de escritorio:** el modelo vigente (`tools/desk-model/spec_modelo_vigente.py`) implementa este orden y aplica la condición 5 a **cualquier solape aplicable de la candidata**, coincidente o parcial, en las entradas que coinciden o pueden coincidir. La versión v10, que solo miraba las entradas coincidentes, se conserva como copia **histórica, inmutable y no normativa** en `tools/desk-model/historico/`. Las comparaciones con el servicio están en §10.9.

### 7.5 Reglas de comprobaciones

- **Longitud por marca:** por candidata `match`. `pass` si el número de dígitos está en sus longitudes; `incomplete` si no está y alguna longitud admitida es mayor; `fail` en otro caso.
- **Luhn:** se ejecuta sobre **toda entrada estructuralmente completa** (10–19 dígitos), **por política de Polymorph**, con independencia de que la marca se reconozca. Queda `not-run` mientras la entrada tiene menos de 10 dígitos.
  - **No se afirma que todas las redes o productos apliquen Luhn.** Es una comprobación de Polymorph sobre la entrada.
  - Un resultado positivo de Luhn no prueba que la tarjeta exista ni que pueda utilizarse.
- **Independencia:** longitud por marca y Luhn se informan por separado. Un fallo de una no oculta el resultado de la otra.
- **Un resultado real de Luhn no se cambia nunca.** `fail` se conserva como `fail`, y `pass` como `pass`. Eso lo hace la presentación, no el contrato.

### 7.6 Presentación en la interfaz (para `gold-cc-input`)

La presentación separa dos conceptos: **«cumple la política estructural»** (eje de entrada, 10 a 19 dígitos) y **«longitud de la marca»** (eje de comprobaciones). Nunca muestra «entrada completa» mientras la longitud de la marca siga incompleta. Los resultados de Luhn y de longitud son independientes. La presentación no modifica el contrato: `fail` sigue siendo `fail`.

| Eje | Resultado del contrato | Presentación |
|---|---|---|
| Entrada | `empty` | "Introduzca el número de la tarjeta" |
| Entrada | `structurally-invalid` (`forbidden-character`) | "Carácter no permitido en la posición N" (N = índice + 1) |
| Entrada | `structurally-invalid` (`too-long`) | "Más de 19 dígitos" |
| Entrada | `incomplete` (menos de 10 dígitos) | "Faltan dígitos para cumplir la política (mínimo 10)" |
| Entrada | `complete` y longitud por marca `incomplete` | **"Cumple la política. Faltan dígitos para la longitud de {marca}"**. No se muestra «entrada completa» |
| Entrada | `complete` y longitud por marca `pass` | "Entrada completa" |
| Entrada | `complete` y marca `unknown` o `not-run` | "Cumple la política. Marca no determinada para la longitud" |
| Longitud | `fail` (incompatible) | "La longitud no coincide con la de {marca}" |
| Luhn | `pass` | "Dígito de control correcto. No confirma que la tarjeta exista ni que pueda utilizarse." |
| Luhn | `fail` con longitud por marca `incomplete` | **"No concluyente: faltan dígitos para la longitud de {marca}"** (el contrato sigue en `fail`) |
| Luhn | `fail` en otro caso | "No supera la comprobación de Luhn" |
| Luhn | `not-run` | "Pendiente de más dígitos" |
| Marca | `provisional` | "Marca provisional: X." Con conflictos, se muestra el texto del conflicto (C1 para Mastercard con `55`; C6 para UnionPay con `81`). **Nunca «identificada» ni «confirmada».** |
| Marca | `indeterminate` | "Marca aún no determinada" |
| Marca | `ambiguous` | "Varias marcas posibles: X, Y" |
| Marca | `unknown` | "Marca no reconocida en el alcance actual. No significa que el número sea inválido." |
| Marca | `identified` | **No ocurre en draft-0.8.** Si llegara a ocurrir, su texto requiere aprobación. |

**Reglas de presentación:**

- No existe un estado de «válida». Un llamador no debe derivar validez de `brand.status`.
- Un Luhn correcto no se presenta como confirmación de que la tarjeta exista o pueda utilizarse.
- `incomplete` no es un veredicto final.
- «Entrada completa» exige que la política se cumpla **y** que la longitud de la marca sea compatible.

## 8. Confidencialidad de D1

- D1 **no se usa** en ninguna versión de los datos. Ni draft-0.8, ni draft-0.7, ni draft-0.6, ni draft-0.5, ni draft-0.4, ni draft-0.3 contienen sus rangos. Ningún conflicto ni resultado depende de ella.
- Eliminados previamente: `no-distribuible/` con `draft-0.2`, y la copia del PDF en el directorio de resultados de herramientas.
- El proyecto no es un repositorio Git, así que no hay historial que revisar.
- Búsqueda realizada: no quedan cadenas de rangos de D1 en `docs/`.

## 9. Privacidad

Los puntos siguientes son **requisitos**. Se verificarán contra el servicio real. Su estado se detalla en §10.4.

- El servicio no almacena, no registra y no envía números completos.
- No realiza solicitudes de red ni escrituras en almacenamiento durante la validación.
- Los errores indican índice y tipo. Nunca incluyen el carácter ni los dígitos.
- Los resultados contienen `digitCount`, nunca el valor.
- La validación es independiente de cualquier procesador de pagos.

## 10. Casos de prueba (draft-0.8)

Archivo: [datos/card-validation-cases.draft-0.8.json](datos/card-validation-cases.draft-0.8.json). **91 casos** en 11 grupos.

### 10.1 Origen de las entradas

| Tipo | Uso |
|---|---|
| `numero-publicado` | Número completo publicado (S3 o DIS-T). Son fixtures de prueba |
| `prefijo-de-prueba` | Prefijo construido para una regla. No es una tarjeta |
| `prefijo-de-numero-publicado` | Prefijo literal de un número publicado. No es una tarjeta completa |
| `derivado-aprobado` | Negativo derivado de un número publicado. Aprobado |
| `sintetico-aprobado` | Valor sintético sin origen en un número publicado. Aprobado |

### 10.2 Casos sintéticos y derivados aprobados

- **POL06**, 20 dígitos sintéticos: límite estructural superior.
- **O05**, `6221260000000000` sintético de 16 dígitos: dos candidatas siguen ambiguas con longitud completa. Marca, longitud y Luhn se evalúan por separado.
- **M01**, `3782822463100050` derivado (dígito `0`): longitud y Luhn fallan. Luhn falla con todos los dígitos excepto `2`.
- **M02**, `3782822463100052` derivado (dígito `2`): Luhn pasa y la longitud falla. Demuestra que un resultado no oculta al otro.
- **U01**, `4242424242424241` derivado: Luhn falla.

### 10.3 Cobertura

- **Entrada:** vacía, caracteres inválidos con índice, separadores permitidos.
- **Política (10–19):** 8 y 9 dígitos (incompletos, sin Luhn), 10 y 11 dígitos (Luhn ejecutado), 12 dígitos, 19 dígitos publicados, 20 dígitos sintéticos.
- **Longitud por marca:** incompleta, compatible e incompatible (M01, M02).
- **Prefijos incompletos:** `3`, `8`, `60`, `62`, `622`, `64`. Se distinguen de los prefijos sin regla (`643`, `35`, `9`).
- **Prefijo 65:** `65`, `6500`, `6559` son provisionales con advertencias. **Ninguno es `indeterminate`.**
- **Advertencias de solape:** `4571` (Dankort), `6011` (RuPay 60), `81` (RuPay 81). La advertencia de RuPay en `81` nunca convierte el resultado en `ambiguous`.
- **Certeza y procedencia:** `622124` (UP-BRAND), `622` (la parcial de Discover no reduce la certeza), `810000` (mínimo de dos entradas, con procedencia de ambas), `817200` (solo la entrada 81).
- **Fronteras:** 809999 a 817200, 2220 a 2721, 50 a 56, 33 a 40.
- **Conflictos:** C1 (`55`, `5555555555554444`), C2 (`622126`, `622925`), C4 (`30`), C6 (`81`, `810000`, `817199`, `817200`).
- **Números de prueba que no deben producir identificación definitiva:** PD08 y PD09.
- **Presentación:** mapeo §7.6. PR01: política cumplida, longitud incompleta, Luhn no concluyente, sin «entrada completa» y con el contrato en `fail`. PR12: política cumplida con longitud Visa incompleta. PR02: entrada completa solo con longitud compatible. PR10: fallo real que no se degrada. PR07 y PR11: marcas desconocidas que no significan inválidas.
- **Privacidad:** X01 y X02. Son requisitos de prueba del servicio real. El modelo solo cubre parcialmente X01 (§10.4).

### 10.4 Estado de la verificación

Hay **dos ejecuciones distintas**. No deben sumarse ni confundirse.

**A. Contraste de los 91 casos con el modelo de escritorio** (`tools/desk-model/`)

- Las expectativas de los 91 casos se contrastaron con el modelo de escritorio, con el comparador estricto de §10.6: 91 de 91 coincidencias. Ese contraste se hizo con la versión v10 del modelo, que era la vigente entonces.
- El modelo vigente (alineado con §7.4) produce respuestas completas idénticas a las del servicio en las 91 entradas (§10.9).
- **Alcance:** validan únicamente la comparación de las expectativas con el modelo. **No son pruebas del servicio.** No validan la exactitud universal de los rangos ni la atribución de los prefijos. Los rangos siguen siendo DRAFT.

**B. Pruebas ejecutadas contra el servicio compilado** (`dist/`, cifras en §10.8)

- **Funcionales:** los 91 casos se ejecutan contra el servicio. 79 casos completos y 12 casos (PR01–PR12) con su parte de contrato ejecutada. La parte de presentación de esos 12 se omite, porque la interfaz no está autorizada.
- **Privacidad:**
  - **X01:** ninguna salida contiene el número introducido (entradas de 10 o más dígitos), comprobado contra el servicio.
  - **X02:** espías sobre red, almacenamiento, consola, procesos y E/S, más análisis estático. Ejecutado en Node.js. No es una prueba en navegador.
- **Integración:** sobre el artefacto compilado, por su API pública y con los datos leídos del archivo real. **No hay integración con redes ni procesadores de pago en esta fase.**

### 10.5 Pendientes no incluidos

- Caso de caducidad: pertenece a Gold.

### 10.6 Comparador: qué compara y qué no

- **Comparación estricta** de todo lo que cada caso declara:
  - `input.status`, y `error` si se declara.
  - `checks.structure`, `checks.lengthPolicy.status`, `checks.lengthByBrand.status` y `byCandidate` (conjunto exacto de marcas), `checks.luhn.status` y `notRunReason`, cuando se declaran.
  - `brand.status`.
  - `brand.reasons` como **conjunto exacto** cuando se declara.
  - `brand.candidatas`: **solo si el caso la declara**, el conjunto de pares (marca, rol) es exacto. Para cada candidata declarada, se comparan solo los detalles que el caso especifica: `certainty`, `conflicts`, `overlaps` (conjunto exacto de red y certeza) y `provenanceIds` (conjunto exacto de identificadores de entrada). Los detalles omitidos no se comparan.
  - `presentacion` como clases exactas, cuando se declara.
- **No se comparan:** `digitCount`; `alcance` y `fuentes` de la procedencia; **las candidatas si el caso no declara `brand.candidatas`**; los detalles de una candidata declarada que el caso no especifica; los subcampos de `checks` que el caso no declara.
- **Validación del propio comparador:** se introdujeron tres errores deliberados en una copia del modelo (agregación de certeza por máximo en vez de mínimo; eliminación de solapes; Luhn desde 12 dígitos). El comparador detectó fallos en 3, 17 y 2 casos, respectivamente. Un comparador que no detecta estos errores no sirve como prueba.
- **Lo que esto significa:** un caso verifica exactamente los campos que declara, de forma exacta. No verifica el resto de la respuesta. Por eso se listan los campos no comparados.

### 10.7 Fixture sintético de la regla `identified`

- Archivo: [datos/sinteticos/card-identified-rule.synthetic.json](datos/sinteticos/card-identified-rule.synthetic.json). **12 casos (SI01–SI12).**
- Son **datos sintéticos y ficticios**, aislados del conjunto aprobado. **No forman parte de los 91 casos ni afectan a sus expectativas.** No son datos de rangos reales.
- **Alcance de la prueba:** estos casos prueban exclusivamente la clasificación de marca y la regla de `identified` en el modelo de escritorio. **No prueban la validación estructural completa.** Las entradas tienen entre uno y dos dígitos, por debajo del mínimo estructural de 10. No ejercitan longitud por marca ni Luhn. No son pruebas del servicio real.
- **Combinaciones de metadatos deliberadamente inconsistentes:** son intencionales, para aislar cada condición de `identified` de forma independiente. **No son combinaciones válidas de metadatos reales.**
  - `official-scope-limited` con alcance `global` en SI06, SI11 y SI12: aísla la condición de certeza `verified-primary`, sin que intervenga el alcance.
  - `verified-primary` con alcance `GB` en SI07: aísla la condición de alcance global, sin que intervenga la certeza.
  - En los datos reales, las entradas `official-scope-limited` llevan un alcance descriptivo, no `global`.
- **Aserciones explícitas de solape:** SI02, SI03, SI11 y SI12 comprueban el campo `candidates[].overlaps[].estado` de la candidata y la red indicadas, además de `brand.status` y `brand.reasons`. SI02: `sint-x`, `partial`. SI03: `sint-x`, `match`. SI11: `sint-y`, `partial`, con la candidata ya provisional por certeza limitada. SI12: `sint-y`, `match`, con la misma condición.
- Cubren: `identified` con una marca verificada, solape parcial frente a solape coincidente, solape que ya no es alcanzable, conflicto, certeza limitada, alcance no global, otra marca parcial antes de `identified`, ambigüedad, y advertencias de solape que se informan aunque la candidata sea provisional por otra causa (SI11 y SI12).
- **Resultado en el modelo de escritorio:** 12 de 12 coincidencias.
- **Comprobación de la propia prueba:**
  - Modelo correcto: 12 de 12 casos, sin fallos.
  - Mutante 1, `estado` invertido (`match` ↔ `partial`) con `brand.reasons` intactas: `brand.status` y `brand.reasons` siguen correctos, pero fallan SI02, SI03, SI11 y SI12 en el estado de solape. Así se demuestra que la aserción mira el campo de salida y no la razón.
  - Mutante 2, campo `estado` eliminado con `brand.reasons` intactas: fallan los mismos cuatro casos.
  - Mutante previo, supresión de la advertencia parcial: fallan SI02 y SI11.
- Este resultado es del modelo de escritorio. **No es una prueba del servicio.**

### 10.8 Resultados de las pruebas del servicio

Ejecutadas con `npm test` (compilación previa con TypeScript 5.9.3, `node --test`):

| Suite | Pruebas | Pasan | Fallan | Omitidas | Qué cubre |
|---|---|---|---|---|---|
| Unitarias | 51 | 51 | 0 | 0 | Luhn, coincidencias, política 9/10/19/20, entrada, validación de datos, certeza y procedencia, advertencias de solape, conflictos, identified, independencia de Luhn y longitud |
| Funcionales (91 casos) | 104 | 92 | 0 | 12 | Los 91 casos contra el servicio. Las 12 omitidas son la parte de presentación de PR01–PR12 |
| Sintéticas (SI01–SI12) | 8 | 8 | 0 | 0 | Fixture de identified, aserciones de estado de solape y mutantes de control |
| Privacidad (X01 y X02) | 7 | 7 | 0 | 0 | X01: ninguna salida contiene el número. X02: espías sin llamadas durante la validación, controles de espía y análisis estático |
| Integración (artefacto compilado) | 5 | 5 | 0 | 0 | API pública compilada, datos leídos del archivo, SHA-256 de la línea base, 91 casos y fixture |

**Controles de las propias pruebas (mutantes sobre `dist/`, restaurados después):**

- Agregación de certeza por máximo en vez de mínimo: fallan 4 pruebas.
- Condición 3 de identified ignorada: fallan 24 pruebas de la regla de prevención.
- Estado de solape invertido o eliminado en el fixture: fallan SI02, SI03, SI11 y SI12, aunque las razones sean correctas.

**Interpretación:** estas pruebas ejecutan el servicio, pero no validan la exactitud universal de los rangos ni la atribución de los prefijos. Los datos siguen en DRAFT.

### 10.9 Comparación del modelo de escritorio con el servicio

- **Qué se compara:** la **respuesta completa** (`input`, `checks`, `brand.status`, `brand.reasons`, `brand.candidates` con `overlaps`, `conflicts` y `provenance`) por igualdad exacta. Normalización única: se omite `dataVersion`, que el modelo no emite, y la clave `certainty` cuando es nula en candidatas parciales.
- **Resultados** (script `tools/desk-model/comparar_con_servicio.py`):

| Conjunto | Entradas | Modelo vigente: respuestas distintas | Modelo histórico v10: respuestas distintas |
|---|---|---|---|
| Datos aprobados: todos los prefijos de 1 a 4 dígitos, 30.000 muestras y 4 entradas atípicas | 41.114 | 0 | 0 |
| Datos aprobados: entradas de los 91 casos | 91 | 0 | 0 |
| Fixture sintético SI01–SI12 | 12 | 0 | 0 |
| Conjunto diferencial temporal (una marca con entrada coincidente y otra parcial con solape aplicable) | 4 | 0 | 2 (`8` y `81`) |

- **Lectura, corregida:**
  - **Datos aprobados:** no hay diferencia entre los tres, porque `identified` no es alcanzable.
  - **Fixture SI01–SI12:** tampoco hay diferencia, pero **no porque `identified` sea inalcanzable** (SI01 y SI04 sí lo producen). Es porque en el fixture cada solape está declarado en la propia entrada que coincide con el número, y el modelo histórico sí miraba esas entradas.
  - **Conjunto diferencial:** la divergencia aparece cuando el solape aplicable está declarado en **otra entrada de la misma marca** (una entrada parcial) y no en la entrada coincidente. El histórico no la veía.
- **SI02 y la entrada `8` del conjunto diferencial no usan la misma configuración.** Los resultados son compatibles:

| | SI02 (fixture sintético) | Entrada `8` del conjunto diferencial |
|---|---|---|
| Marca | `sint-b`, una sola entrada `8` | `dif-a`, dos entradas: `8` y `812` |
| Dónde está el solape | En la entrada coincidente `8`: `sint-x`, de `85` a `85` | En la entrada **parcial** `812`: `dif-x`, de `8` a `8` |
| Estado del solape para `8` | `partial` (puede llegar a `85`) | `match` (`8` coincide con el solape) |
| Servicio | `provisional`, razón `overlap-partial-out-of-scope:sint-x:secondary` | `provisional`, razón `overlap-out-of-scope:dif-x:secondary` |
| Modelo vigente | igual que el servicio | igual que el servicio |
| Modelo histórico v10 | `provisional` (igual) | `identified`, con razones vacías y con el solape ya listado en `candidates[].overlaps`: una contradicción interna que la condición 5 histórica no detectaba |

- **Entrada `81` del conjunto diferencial** (mismos datos que la entrada `8`):
  - **Configuración:** marca `dif-a` con dos entradas, `8` (sin solape) y `812` (con el solape `dif-x`, de `8` a `8`). Con `81`, la entrada `8` coincide y la entrada `812` es **parcial** (`81` puede llegar a `812`).
  - **Solape para `81`:** `dif-x` en estado `match`, declarado en la entrada parcial `812`.
  - **Salida esperada:** `provisional`, razón `overlap-out-of-scope:dif-x:secondary`. Lo producen el servicio y el modelo vigente.
  - **Modelo histórico v10:** `identified`, razones vacías, con el solape ya listado en `candidates[].overlaps`.
  - **Razón de la divergencia:** la misma que para `8`. El solape aplicable está declarado en otra entrada de la misma marca (la parcial `812`), no en la entrada coincidente `8`, y la condición 5 histórica solo miraba las entradas coincidentes. La entrada `812` (tres dígitos) no diverge, porque entonces la entrada `812` coincide directamente y el histórico sí ve su solape.

- **Límite:** esta equivalencia se ha comprobado solo sobre los conjuntos indicados. No es una prueba de equivalencia sobre todas las entradas posibles.

## 11. Pendiente antes de aprobar

1. **C6:** el comportamiento provisional y la advertencia RuPay están aprobados como política del producto. Queda pendiente obtener evidencia más precisa sobre la atribución de rangos. No se declara colisión confirmada.
2. **C5:** confirmar la longitud de UnionPay (13–19 frente a 16–19). Se mantiene 13–19 dentro del ámbito de JCB-MER, sin resolución universal.
3. **C1:** Mastercard provisional para `55` mientras el conflicto esté abierto.
4. **C2 y C4:** resolver con evidencia verificable.
5. **Texto de la interfaz (§7.6):** confirmar las frases antes de implementar la presentación.
6. **Fuentes primarias de rangos:** documentación oficial de Visa, Mastercard y JCB. Para Mastercard, las condiciones de acceso pueden requerir aceptación formal.
7. **Texto completo de ISO/IEC 7812-1:2017:** no es necesario para continuar la revisión del contrato. La política de 10 a 19 se apoya en la nota de 2016, y el documento no atribuye a la norma detalles no comprobados.
8. **Pruebas de integración de red o de procesadores:** fuera de alcance de esta fase. Las pruebas ejecutadas son de módulo compilado (§10.8).
9. **Producción:** los datos de marcas no están aprobados para producción. Esta revisión no autoriza el paquete para producción ni implementar el servicio.
