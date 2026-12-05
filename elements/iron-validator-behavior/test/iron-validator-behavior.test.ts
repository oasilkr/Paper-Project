import { LitElement } from 'lit';
import { IronValidatorMixin, type IronValidatorElement } from '../iron-validator-behavior.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import '../../paper-input/paper-input.js';
import { equal, fixture, mountElement, run, test } from '../../test-support/harness.js';

class CatsOnly extends IronValidatorMixin(LitElement) implements IronValidatorElement {
  override validate(value: unknown): boolean {
    return /^(gato)?$/i.test(String(value ?? ''));
  }
}
class AnyThing extends IronValidatorMixin(LitElement) implements IronValidatorElement {}
customElements.define('cats-only', CatsOnly);
customElements.define('any-thing', AnyThing);

test('se registra con su etiqueta y no se ve', async () => {
  const validator = await mountElement<CatsOnly>('cats-only', '<cats-only></cats-only>');
  equal(validator.validatorName, 'cats-only', 'nombre');
  equal(getComputedStyle(validator).display, 'none', 'oculto');
});

test('un campo lo usa por su nombre', async () => {
  fixture.innerHTML = '<cats-only></cats-only><paper-input validator="cats-only" value="perro"></paper-input>';
  const input = fixture.querySelector('paper-input') as PaperInput;
  await input.updateComplete;
  equal(input.validate(), false, 'perro');
  input.value = 'gato';
  equal(input.validate(), true, 'gato');
});

test('sin redefinir validate todo vale', async () => {
  const validator = await mountElement<AnyThing>('any-thing', '<any-thing></any-thing>');
  equal(validator.validate('lo que sea'), true, 'vale');
});

await run();
