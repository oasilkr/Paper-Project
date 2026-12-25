/** Pruebas de `iron-a11y-keys` en navegador. Se abren con `test/index.html`. */
import '../iron-a11y-keys.js';
import '../../paper-input/paper-input.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-item/paper-item.js';
import type { IronA11yKeysElement } from '../iron-a11y-keys.js';
import type { KeyComboDetail } from '../../iron-a11y-keys-behavior/iron-a11y-keys-behavior.js';
import { equal, fixture, run, settle, test } from '../../test-support/harness.js';

const press = (target: EventTarget, key: string, init: KeyboardEventInit = {}, type = 'keydown') =>
  target.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, composed: true, cancelable: true, ...init }));

function listen(element: Element): string[] {
  const log: string[] = [];
  element.addEventListener('keys-pressed', (event) => log.push((event as CustomEvent<KeyComboDetail>).detail.combo));
  return log;
}

async function mount(markup: string): Promise<IronA11yKeysElement> {
  fixture.innerHTML = markup;
  const keys = fixture.querySelector('iron-a11y-keys') as IronA11yKeysElement;
  await settle(keys);
  return keys;
}

test('sin destino escucha al padre y no ocupa sitio', async () => {
  const keys = await mount('<div id="box"><iron-a11y-keys keys="enter ctrl+s"></iron-a11y-keys></div>');
  const log = listen(keys);
  const box = fixture.querySelector('#box')!;
  press(box, 'Enter');
  press(box, 's');
  press(box, 's', { ctrlKey: true });
  equal(log.join(), 'enter,ctrl+s', 'las dos combinaciones');
  equal(getComputedStyle(keys).display, 'none', 'invisible');
});

test('for="id": escucha a ese elemento, también dentro de un paper-input', async () => {
  const keys = await mount('<iron-a11y-keys for="campo" keys="enter"></iron-a11y-keys><paper-input id="campo" label="Nombre"></paper-input>');
  const log = listen(keys);
  const input = fixture.querySelector('paper-input')!;
  await settle(input as never);
  const inner = input.shadowRoot!.querySelector('input')!;
  press(inner, 'Enter');
  press(fixture, 'Enter');
  equal(log.join(), 'enter', 'solo desde el campo');
});

test('target tiene preferencia; cambiar keys cambia lo que atiende', async () => {
  const keys = await mount('<div id="a"></div><div id="b"></div><iron-a11y-keys for="a" keys="up"></iron-a11y-keys>');
  const log = listen(keys);
  keys.target = fixture.querySelector('#b');
  await settle(keys);
  press(fixture.querySelector('#a')!, 'ArrowUp');
  press(fixture.querySelector('#b')!, 'ArrowUp');
  keys.keys = 'down';
  await settle(keys);
  press(fixture.querySelector('#b')!, 'ArrowUp');
  press(fixture.querySelector('#b')!, 'ArrowDown');
  equal(log.join(), 'up,down', 'del destino, con las teclas nuevas');
  equal(keys.getAttribute('keys'), 'down', 'refleja keys');
});

test('keys-pressed burbujea y trae el evento de teclado; keyup', async () => {
  const keys = await mount('<div id="box"><iron-a11y-keys keys="esc:keyup"></iron-a11y-keys></div>');
  let detail: KeyComboDetail | undefined;
  fixture.addEventListener('keys-pressed', (event) => (detail = (event as CustomEvent<KeyComboDetail>).detail), { once: true });
  const box = fixture.querySelector('#box')!;
  press(box, 'Escape');
  equal(detail, undefined, 'al bajar, nada');
  press(box, 'Escape', {}, 'keyup');
  equal(`${detail?.key} ${detail?.event} ${detail?.keyboardEvent.type}`, 'esc keyup keyup', 'al soltar');
  void keys;
});

test('dentro de una lista: no es una fila y la lista sigue con sus flechas', async () => {
  await mount(
    `<paper-listbox><iron-a11y-keys keys="del"></iron-a11y-keys>
       <paper-item>Uno</paper-item><paper-item>Dos</paper-item></paper-listbox>`,
  );
  const list = fixture.querySelector('paper-listbox')!;
  await settle(list as never);
  const keys = list.querySelector('iron-a11y-keys')!;
  const log = listen(keys);
  equal((list as unknown as { items: Element[] }).items.length, 2, 'no es un elemento de la lista');
  const [first, second] = list.querySelectorAll('paper-item') as unknown as HTMLElement[];
  first!.focus();
  press(first!, 'ArrowDown');
  equal(document.activeElement, second, 'la flecha mueve el foco');
  press(second!, 'Delete');
  // La lista cancela sus flechas: un evento cancelado no se atiende, como en el original.
  equal(log.join(), 'del', 'la tecla que la lista no usa');
});

test('al salir de la página deja de escuchar', async () => {
  const keys = await mount('<div id="box"><iron-a11y-keys keys="enter"></iron-a11y-keys></div>');
  const log = listen(keys);
  const box = fixture.querySelector('#box')!;
  keys.remove();
  press(box, 'Enter');
  equal(log.length, 0, 'nada');
});

test('for: el destino puede llegar después, o cambiarse por otro', async () => {
  const keys = await mount('<iron-a11y-keys for="tarde" keys="enter"></iron-a11y-keys>');
  const log = listen(keys);
  const one = document.createElement('div');
  one.id = 'tarde';
  fixture.append(one);
  await settle(keys);
  press(one, 'Enter');
  equal(log.length, 1, 'el que llegó después');
  const two = document.createElement('div');
  two.id = 'tarde';
  one.replaceWith(two);
  await settle(keys);
  press(two, 'Enter');
  equal(log.length, 2, 'el que lo cambió');
  press(fixture, 'Enter');
  equal(log.length, 2, 'y nada más');
});

await run();
