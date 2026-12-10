/** Pruebas de `IronA11yKeysMixin` en navegador. Se abren con `test/index.html`. */
import { LitElement } from 'lit';
import {
  IronA11yKeysMixin,
  keyboardEventMatchesKeys,
  normalizedKeyForEvent,
  type KeyBindings,
  type KeyComboDetail,
} from '../iron-a11y-keys-behavior.js';
import { equal, fixture, run, test } from '../../test-support/harness.js';

class KeyBase extends IronA11yKeysMixin(LitElement) {
  static override keyBindings: KeyBindings = { space: '_onSpace' };
  log: string[] = [];
  _onSpace(event: CustomEvent<KeyComboDetail>) {
    this.log.push(`space:${event.detail.event}`);
  }
}

class KeyChild extends KeyBase {
  static override keyBindings: KeyBindings = {
    'enter tab': '_onEnterOrTab',
    'shift+tab': '_onShiftTab',
    'esc:keyup': '_onEscUp',
    'alt+m': '_onAltM',
    'up down': '_prevent',
    'down:keydown': '_never',
  };
  _onEnterOrTab(event: CustomEvent<KeyComboDetail>) {
    this.log.push(event.detail.combo);
  }
  _onShiftTab() {
    this.log.push('shift+tab');
  }
  _onEscUp() {
    this.log.push('esc:keyup');
  }
  _onAltM() {
    this.log.push('alt+m');
  }
  _prevent(event: CustomEvent<KeyComboDetail>) {
    this.log.push(`prevent:${event.detail.key}`);
    event.preventDefault();
  }
  _never() {
    this.log.push('never');
  }
}
customElements.define('key-child', KeyChild);

const press = (target: EventTarget, key: string, init: KeyboardEventInit = {}, type = 'keydown') => {
  const event = new KeyboardEvent(type, { key, bubbles: true, composed: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

async function mount(): Promise<KeyChild> {
  fixture.innerHTML = '<key-child></key-child>';
  const element = fixture.querySelector('key-child') as KeyChild;
  await element.updateComplete;
  return element;
}

test('las teclas tienen nombre corto', async () => {
  const name = (init: KeyboardEventInit) => normalizedKeyForEvent(new KeyboardEvent('keydown', init));
  equal(
    [name({ key: 'ArrowUp' }), name({ key: 'Escape' }), name({ key: ' ' }), name({ key: 'Enter' }), name({ key: 'F2' }), name({ key: 'A' })].join(),
    'up,esc,space,enter,f2,a',
    'por key',
  );
  equal(name({ keyCode: 13 } as KeyboardEventInit), 'enter', 'por keyCode si no hay key');
  equal(keyboardEventMatchesKeys(new KeyboardEvent('keydown', { key: 'µ', keyCode: 77, altKey: true } as KeyboardEventInit), 'alt+m'), true, 'Alt+M en macOS');
});

test('atiende las combinaciones de la clase y de las que hereda', async () => {
  const element = await mount();
  press(element, ' ');
  press(element, 'Enter');
  press(element, 'Tab');
  press(element, 'Escape');
  press(element, 'Escape', {}, 'keyup');
  equal(element.log.join(), 'space:keydown,enter,tab,esc:keyup', 'cada una con su evento');
});

test('con modificadores se prueba antes; sin ellos no los mira', async () => {
  const element = await mount();
  press(element, 'Tab', { shiftKey: true });
  // Como en el original: `tab`, sin modificadores, no mira si hay Mayúsculas.
  equal(element.log.join(), 'shift+tab,tab', 'primero shift+tab');
  element.log = [];
  press(element, 'm');
  press(element, 'm', { altKey: true });
  equal(element.log.join(), 'alt+m', 'm sola no cuenta');
});

test('preventDefault en el manejador cancela el teclado y para', async () => {
  const element = await mount();
  const event = press(element, 'ArrowDown');
  equal(`${event.defaultPrevented} ${element.log.join()}`, 'true prevent:down', 'no llega a la segunda');
  element.log = [];
  const cancelled = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
  cancelled.preventDefault();
  element.dispatchEvent(cancelled);
  equal(element.log.length, 0, 'un evento ya cancelado no se atiende');
});

test('addOwnKeyBinding y removeOwnKeyBindings', async () => {
  const element = await mount();
  element.addOwnKeyBinding('ctrl+s', () => element.log.push('guardar'));
  press(element, 's', { ctrlKey: true });
  element.removeOwnKeyBindings();
  press(element, 's', { ctrlKey: true });
  press(element, 'Enter');
  equal(element.log.join(), 'guardar,enter', 'se quita la propia, quedan las de la clase');
});

test('keyEventTarget: escucha en otro sitio; null deja de escuchar', async () => {
  const element = await mount();
  const other = document.createElement('div');
  fixture.append(other);
  element.keyEventTarget = other;
  press(element, 'Enter');
  press(other, 'Enter');
  element.keyEventTarget = null;
  press(other, 'Enter');
  equal(element.log.join(), 'enter', 'solo la del otro, una vez');
});

test('stopKeyboardEventPropagation y desconectar', async () => {
  const element = await mount();
  let reached = 0;
  const listener = () => reached++;
  fixture.addEventListener('keydown', listener);
  element.stopKeyboardEventPropagation = true;
  press(element, 'Enter');
  element.remove();
  press(element, 'Enter');
  fixture.removeEventListener('keydown', listener);
  equal(`${reached} ${element.log.join()}`, '0 enter', 'no sale y, fuera, no atiende');
});

await run();
