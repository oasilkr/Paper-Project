import { IronA11yAnnouncer } from '../iron-a11y-announcer.js';
import { equal, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const textOf = (element: IronA11yAnnouncer) => element.shadowRoot!.querySelector('div')!.textContent!.trim();

test('requestAvailability crea una sola región en el documento', async () => {
  IronA11yAnnouncer.requestAvailability();
  IronA11yAnnouncer.requestAvailability();
  equal(IronA11yAnnouncer.instance!.isConnected, true, 'en el documento');
  equal(document.querySelectorAll('body > iron-a11y-announcer').length, 1, 'una sola');
});

test('announce escribe el texto pasado el plazo', async () => {
  const announcer = IronA11yAnnouncer.instance!;
  announcer.announce('Guardado');
  await settle(announcer);
  equal(textOf(announcer), '', 'vacía antes del plazo');
  await until(() => textOf(announcer) === 'Guardado', 'texto');
});

test('el evento iron-announce llega a la región compartida', async () => {
  const announcer = IronA11yAnnouncer.instance!;
  document.body.dispatchEvent(new CustomEvent('iron-announce', { detail: { text: 'Enviado' }, bubbles: true }));
  await until(() => textOf(announcer) === 'Enviado', 'texto');
});

test('mode cambia aria-live y solo escucha la instancia compartida', async () => {
  const other = await mountElement<IronA11yAnnouncer>(
    'iron-a11y-announcer',
    '<iron-a11y-announcer mode="assertive"></iron-a11y-announcer>',
  );
  equal(other.shadowRoot!.querySelector('div')!.getAttribute('aria-live'), 'assertive', 'aria-live');
  document.dispatchEvent(new CustomEvent('iron-announce', { detail: { text: 'Uno' } }));
  await wait(250);
  equal(textOf(other), '', 'la segunda no escucha');
});

await run();
