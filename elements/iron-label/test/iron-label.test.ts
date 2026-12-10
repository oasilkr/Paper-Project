/** Pruebas de `iron-label` en navegador. Se abren con `test/index.html`. */
import '../iron-label.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import '../../paper-button/paper-button.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-item/paper-item.js';
import type { IronLabel } from '../iron-label.js';
import { equal, fixture, mountElement, run, settle, test } from '../../test-support/harness.js';

type Checkable = HTMLElement & { checked: boolean };

const textNode = (label: Element) => [...label.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())!;

/** Un clic en el texto suelto: llega a la etiqueta como en el navegador. */
function clickText(label: Element): void {
  const span = document.createElement('span');
  const text = textNode(label);
  label.insertBefore(span, text);
  span.append(text);
  span.click();
  label.insertBefore(text, span);
  span.remove();
}

test('nombra al primer hijo y le pone un id propio', async () => {
  const label = await mountElement<IronLabel>('iron-label', '<iron-label>Avisarme <paper-toggle-button></paper-toggle-button></iron-label>');
  const toggle = label.querySelector('paper-toggle-button')!;
  equal(/^iron-label-\d+$/.test(label.id), true, 'id generado');
  equal(toggle.getAttribute('aria-labelledby'), label.id, 'aria-labelledby');
  equal(label.target, toggle, 'target');
});

test('pulsar el texto enfoca y pulsa el destino; pulsar el destino, solo una vez', async () => {
  const label = await mountElement<IronLabel>('iron-label', '<iron-label>Acepto <paper-checkbox></paper-checkbox></iron-label>');
  const box = label.querySelector('paper-checkbox') as Checkable;
  await settle(box as never);
  clickText(label);
  await settle(box as never);
  equal(`${box.checked} ${document.activeElement === box}`, 'true true', 'marcada y enfocada');
  box.click();
  await settle(box as never);
  equal(box.checked, false, 'un clic directo no se duplica');
});

test('iron-label-target elige otro hijo', async () => {
  const label = await mountElement<IronLabel>(
    'iron-label',
    '<iron-label><span id="t">Texto</span> <paper-checkbox iron-label-target></paper-checkbox></iron-label>',
  );
  const box = label.querySelector('paper-checkbox') as Checkable;
  (label.querySelector('#t') as HTMLElement).click();
  await settle(box as never);
  equal(`${box.checked} ${box.getAttribute('aria-labelledby') === label.id}`, 'true true', 'el marcado');
  equal(label.querySelector('#t')!.hasAttribute('aria-labelledby'), false, 'no el texto');
});

test('for: un destino lejano, también si cambia', async () => {
  const label = await mountElement<IronLabel>(
    'iron-label',
    '<iron-label id="lbl" for="a">Pulsa</iron-label><paper-button id="a" toggles></paper-button><paper-button id="b" toggles></paper-button>',
  );
  const a = fixture.querySelector('#a') as HTMLElement & { active: boolean };
  const b = fixture.querySelector('#b') as HTMLElement & { active: boolean };
  equal(a.getAttribute('aria-labelledby'), 'lbl', 'conserva su id');
  label.click();
  equal(a.active, true, 'pulsa el lejano');
  label.for = 'b';
  await settle(label);
  equal(`${a.hasAttribute('aria-labelledby')} ${b.getAttribute('aria-labelledby')}`, 'false lbl', 'pasa al nuevo');
  label.click();
  equal(`${a.active} ${b.active}`, 'true true', 'pulsa el nuevo');
});

test('el destino que llega después y el que se va', async () => {
  const label = await mountElement<IronLabel>('iron-label', '<iron-label>Texto</iron-label>');
  equal(label.target, null, 'sin destino');
  const box = document.createElement('paper-checkbox');
  label.append(box);
  await new Promise((resolve) => setTimeout(resolve));
  equal(box.getAttribute('aria-labelledby'), label.id, 'lo nombra');
  label.remove();
  equal(box.hasAttribute('aria-labelledby'), false, 'al salir lo suelta');
});

test('dentro de una fila de lista: pulsar el texto cambia el interruptor, no la selección por dos', async () => {
  await mountElement(
    'paper-listbox',
    '<paper-listbox><paper-item><iron-label>Modo oscuro <paper-toggle-button></paper-toggle-button></iron-label></paper-item></paper-listbox>',
  );
  const label = fixture.querySelector('iron-label') as IronLabel;
  const toggle = label.querySelector('paper-toggle-button') as Checkable;
  await settle(toggle as never);
  clickText(label);
  await settle(toggle as never);
  equal(toggle.checked, true, 'cambia una vez');
});

await run();
