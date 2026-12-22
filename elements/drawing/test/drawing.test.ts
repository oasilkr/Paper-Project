/**
 * Cada elemento se dibuja una sola vez al crearse. Lo que un elemento cambia en
 * sí mismo al terminar de dibujarse (`updated`, `firstUpdated`) cuesta otro
 * dibujo entero, y la versión de desarrollo de Lit avisa de ello en la consola:
 * lo que se pueda saber antes va en `willUpdate`.
 */
import { ReactiveElement } from 'lit';
import { equal, fixture, run, test, wait } from '../../test-support/harness.js';
import { MARKUP } from '../../accessibility/test/markup.js';

/** Los que han de verse dibujados para saber qué dibujar, y por qué. */
const MEASURED: Record<string, string> = {
  'paper-carousel': 'el ancho que tiene decide cuántos caben',
};

const redrawn: string[] = [];
const prototype = ReactiveElement.prototype as unknown as { performUpdate(this: ReactiveElement): void };
const perform = prototype.performUpdate;
prototype.performUpdate = function () {
  const due = this.isUpdatePending;
  perform.call(this);
  if (due && this.isUpdatePending) redrawn.push(this.localName);
};

for (const [name, markup] of Object.entries(MARKUP)) {
  test(`${name} se dibuja una sola vez al crearse`, async () => {
    redrawn.length = 0;
    fixture.innerHTML = markup;
    await wait(120);
    equal(redrawn.filter((one) => !(one in MEASURED)).join(' '), '', 'pidieron otro dibujo nada más terminar');
  });
}

test('la prueba lo ve: el que se mide se dibuja dos veces', async () => {
  redrawn.length = 0;
  fixture.innerHTML = MARKUP['paper-carousel']!;
  await wait(120);
  equal(redrawn.join(' '), 'paper-carousel', 'el carrusel');
});

await run();
