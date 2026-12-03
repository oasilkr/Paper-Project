import { describe, test } from 'node:test';
import { createCardValidator } from '../../src/card-validation';
import { assertMatchesContract, presentationKeys } from '../support/compare';
import { loadBrands, loadCases } from '../support/load';

/**
 * Pruebas funcionales: los 91 casos aprobados, ejecutados contra el servicio real (src/card-validation).
 * Las expectativas no se modifican. Los casos PR01–PR12 declaran presentación: su parte de contrato
 * se ejecuta, pero la parte de presentación queda omitida porque la interfaz no está autorizada.
 */
const validator = createCardValidator(loadBrands());
const file = loadCases();
const cases = file.casos.filter((c) => c.tipoEntrada !== undefined);

describe('91 casos funcionales (contrato Documento 05 v0.8)', () => {
  test('el conjunto contiene 91 casos con identificadores únicos', () => {
    if (cases.length !== 91) throw new Error(`se esperaban 91 casos y hay ${cases.length}`);
    if (new Set(cases.map((c) => c.id)).size !== 91) throw new Error('identificadores duplicados');
  });

  for (const c of cases) {
    const presentation = presentationKeys(c.esperado);
    test(`${c.id} (${c.grupo}): contrato`, () => {
      assertMatchesContract(c.esperado, validator.validate(c.entrada));
    });
    if (presentation.length > 0) {
      test(`${c.id} (${c.grupo}): presentación ${presentation.join(', ')}`, { skip: 'presentación no autorizada: fuera de esta fase' }, () => {
        // Sin implementación: la interfaz y los textos de §7.6 no están autorizados.
      });
    }
  }
});
