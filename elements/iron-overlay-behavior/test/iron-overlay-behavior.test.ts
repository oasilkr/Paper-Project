import { html } from 'lit';
import { IronOverlayBehavior } from '../iron-overlay-behavior.js';
import { count, equal, fixture, key, mountElement, run, test, until, wait } from '../../test-support/harness.js';

class TestOverlay extends IronOverlayBehavior {
  override render() {
    return html`<slot></slot>`;
  }
}
customElements.define('test-overlay', TestOverlay);

const mount = (attributes = '', content = 'Hola') =>
  mountElement<TestOverlay>('test-overlay', `<test-overlay ${attributes}>${content}</test-overlay>`);
const opened = async (overlay: TestOverlay) => {
  const done = count(overlay, 'iron-overlay-opened');
  overlay.open();
  await until(() => done() === 1, 'abierta');
};
const closed = async (overlay: TestOverlay, action: () => void = () => overlay.close()) => {
  const done = count(overlay, 'iron-overlay-closed');
  action();
  await until(() => done() === 1, 'cerrada');
};

test('empieza oculta; open y close la muestran y avisan', async () => {
  const overlay = await mount();
  equal(overlay.style.display, 'none', 'oculta');
  equal(overlay.getAttribute('aria-hidden'), 'true', 'aria-hidden');
  const changes = count(overlay, 'opened-changed');
  await opened(overlay);
  equal(overlay.style.display, '', 'visible');
  equal(overlay.hasAttribute('aria-hidden'), false, 'sin aria-hidden');
  await closed(overlay);
  equal(overlay.style.display, 'none', 'oculta de nuevo');
  equal(overlay.closingReason?.canceled, false, 'no cancelada');
  equal(changes(), 2, 'opened-changed');
});

test('Escape y un clic fuera la cancelan; dentro no', async () => {
  const overlay = await mount();
  await opened(overlay);
  overlay.click();
  equal(overlay.opened, true, 'clic dentro');
  await closed(overlay, () => key(document.body, 'keydown', 'Escape'));
  equal(overlay.canceled, true, 'cancelada con Escape');
  await opened(overlay);
  await closed(overlay, () => document.body.click());
  equal(overlay.closingReason?.canceled, true, 'cancelada con clic');
});

test('Escape nada más cerrar la de encima llega a la de debajo', async () => {
  const below = await mount();
  await opened(below);
  const above = below.cloneNode() as typeof below;
  fixture.append(above);
  await opened(above);
  above.close();
  // En el mismo fotograma, cuando aún se está cerrando.
  key(document.body, 'keydown', 'Escape');
  equal(below.opened, false, 'cerrada');
  equal(below.closingReason?.canceled, true, 'con Escape');
  await until(() => below.style.display === 'none' && above.style.display === 'none', 'ocultas');
});

test('preventDefault en iron-overlay-canceled y los atributos no-cancel la conservan', async () => {
  const overlay = await mount();
  await opened(overlay);
  const stop = (event: Event) => event.preventDefault();
  overlay.addEventListener('iron-overlay-canceled', stop);
  document.body.click();
  equal(overlay.opened, true, 'cancelado el cierre');
  overlay.removeEventListener('iron-overlay-canceled', stop);
  overlay.noCancelOnEscKey = true;
  overlay.noCancelOnOutsideClick = true;
  key(document.body, 'keydown', 'Escape');
  document.body.click();
  equal(overlay.opened, true, 'sigue abierta');
  await closed(overlay);
});

test('el atributo opened la abre desde el marcado', async () => {
  const overlay = await mount('opened');
  await until(() => overlay.style.display === '', 'visible');
  await closed(overlay);
});

test('enfoca [autofocus] y restore-focus-on-close devuelve el foco', async () => {
  const overlay = await mount('restore-focus-on-close', '<button autofocus>Dentro</button>');
  const before = document.createElement('button');
  fixture.append(before);
  before.focus();
  await opened(overlay);
  equal(document.activeElement, overlay.querySelector('button'), 'foco dentro');
  await closed(overlay);
  equal(document.activeElement, before, 'foco devuelto');
});

test('with-backdrop crea el fondo, retiene Tab y lo quita al cerrar', async () => {
  const overlay = await mount('with-backdrop', '<button>Uno</button><button>Dos</button>');
  await opened(overlay);
  const backdrop = overlay.backdropElement;
  equal(backdrop.parentNode, document.body, 'fondo en body');
  equal(Number(backdrop.style.zIndex), Number(overlay.style.zIndex) - 1, 'debajo');
  const [one, two] = overlay.querySelectorAll('button');
  two!.focus();
  const tab = key(two!, 'keydown', 'Tab');
  equal(tab.defaultPrevented, true, 'Tab retenido');
  equal(document.activeElement, one, 'vuelve al primero');
  await closed(overlay);
  await until(() => !backdrop.isConnected, 'fondo quitado');
});

test('la última abierta queda encima y always-on-top se mantiene', async () => {
  fixture.innerHTML = '<test-overlay id="a" always-on-top>A</test-overlay><test-overlay id="b">B</test-overlay><test-overlay id="c">C</test-overlay>';
  const [a, b, c] = fixture.querySelectorAll<TestOverlay>('test-overlay');
  await opened(b!);
  await opened(c!);
  equal(Number(c!.style.zIndex) > Number(b!.style.zIndex), true, 'c sobre b');
  await opened(a!);
  const d = c!;
  await closed(d);
  await opened(d);
  equal(Number(a!.style.zIndex) > Number(d.style.zIndex), true, 'a sigue encima');
  for (const one of [a!, b!, d]) await closed(one);
});

test('scroll-action="lock" anula la rueda fuera, y deja de hacerlo al cerrar', async () => {
  const overlay = await mount('scroll-action="lock"');
  const wheel = () => {
    const event = new WheelEvent('wheel', { deltaY: 40, bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    return event.defaultPrevented;
  };
  await opened(overlay);
  equal(wheel(), true, 'bloqueada');
  await closed(overlay);
  equal(wheel(), false, 'libre');
});

test('scroll-action="cancel" la cierra al desplazar fuera', async () => {
  const overlay = await mount('scroll-action="cancel"');
  await opened(overlay);
  await wait(50);
  await closed(overlay, () => document.dispatchEvent(new Event('scroll')));
  equal(overlay.canceled, true, 'cancelada');
});

test('al quitarla del documento sale de la pila', async () => {
  const overlay = await mount('with-backdrop');
  await opened(overlay);
  const backdrop = overlay.backdropElement;
  overlay.remove();
  await until(() => !backdrop.isConnected, 'fondo quitado');
  const event = key(document.body, 'keydown', 'Tab');
  equal(event.defaultPrevented, false, 'Tab libre');
});

run();
