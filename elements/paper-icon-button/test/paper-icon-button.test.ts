import '../paper-icon-button.js';
import '../paper-icon-button-light.js';
import type { PaperIconButton } from '../paper-icon-button.js';
import type { PaperIconButtonLight } from '../paper-icon-button-light.js';
import type { PaperRipple } from '../../paper-ripple/paper-ripple.js';
import type { IronIcon } from '../../iron-icon/iron-icon.js';
import { count, equal, key, mountElement, pointerDown, pointerUp, run, settle, test, until } from '../../test-support/harness.js';

const mount = (markup: string) => mountElement<PaperIconButton>('paper-icon-button', markup);
const light = (markup: string) => mountElement<PaperIconButtonLight>('paper-icon-button-light', markup);
const ripple = (element: Element) => element.shadowRoot!.querySelector<PaperRipple>('paper-ripple');
const icon = (element: Element) => element.shadowRoot!.querySelector<IronIcon>('iron-icon')!;
const keyboardFocus = (element: HTMLElement) => element.focus({ focusVisible: true } as FocusOptions);

test('role, tabindex, tamaño y cursor', async () => {
  const element = await mount('<paper-icon-button></paper-icon-button>');
  equal(element.getAttribute('role'), 'button', 'role');
  equal(element.getAttribute('tabindex'), '0', 'tabindex');
  const box = element.getBoundingClientRect();
  equal(`${box.width}x${box.height}`, '40x40', 'tamaño');
  const style = getComputedStyle(element);
  equal(style.paddingTop, '8px', 'relleno');
  equal(style.cursor, 'pointer', 'cursor');
  equal(style.display, 'inline-block', 'display');
  equal(icon(element).getBoundingClientRect().width, 24, 'icono');
});

test('el icono llena el botón al cambiar su tamaño', async () => {
  const element = await mount('<paper-icon-button style="width: 100px; height: 100px"></paper-icon-button>');
  equal(icon(element).getBoundingClientRect().width, 84, 'icono');
});

test('active-icon: se muestra mientras está activo', async () => {
  const element = await mount('<paper-icon-button icon="star-border" active-icon="star" alt="destacar" toggles></paper-icon-button>');
  const shown = async () => {
    await settle(element);
    return icon(element).icon;
  };
  equal(await shown(), 'star-border', 'apagado');
  element.click();
  equal(await shown(), 'star', 'encendido');
  equal(element.getAttribute('aria-pressed'), 'true', 'aria-pressed');
  equal(element.getAttribute('aria-label'), 'destacar', 'el nombre no cambia');
  equal(element.icon, 'star-border', 'icon se conserva');
  element.click();
  equal(await shown(), 'star-border', 'apagado otra vez');
  key(element, 'keydown', ' ');
  key(element, 'keyup', ' ');
  equal(await shown(), 'star', 'con la barra');
});

test('active-icon: también por código, y sin él no cambia', async () => {
  const element = await mount('<paper-icon-button icon="menu" active></paper-icon-button>');
  equal(icon(element).icon, 'menu', 'sin active-icon');
  element.setAttribute('active-icon', 'close');
  await settle(element);
  equal(element.activeIcon, 'close', 'propiedad');
  equal(icon(element).icon, 'close', 'al ponerlo');
  element.active = false;
  await settle(element);
  equal(icon(element).icon, 'menu', 'al apagar');
  element.setAttribute('active', '');
  element.removeAttribute('active-icon');
  await settle(element);
  equal(icon(element).icon, 'menu', 'al quitarlo');
});

test('icon y src llegan al iron-icon', async () => {
  const element = await mount('<paper-icon-button icon="menu"></paper-icon-button>');
  equal(icon(element).icon, 'menu', 'icon');
  element.icon = undefined;
  element.src = '/elements/demo-assets/coffee.svg';
  await settle(element);
  await settle(icon(element));
  equal(icon(element).shadowRoot!.querySelector('img') !== null, true, 'imagen');
});

test('alt pone aria-label, lo actualiza y lo quita', async () => {
  const element = await mount('<paper-icon-button alt="menú"></paper-icon-button>');
  equal(element.getAttribute('aria-label'), 'menú', 'inicial');
  element.alt = 'cerrar';
  await settle(element);
  equal(element.getAttribute('aria-label'), 'cerrar', 'cambia');
  element.removeAttribute('alt');
  await settle(element);
  equal(element.hasAttribute('aria-label'), false, 'se quita');
});

test('alt no pisa un aria-label propio', async () => {
  const element = await mount('<paper-icon-button aria-label="Mío" alt="menú"></paper-icon-button>');
  equal(element.getAttribute('aria-label'), 'Mío', 'inicial');
  element.alt = 'otro';
  await settle(element);
  equal(element.getAttribute('aria-label'), 'Mío', 'después');
});

test('la onda se crea al pulsar, redonda y centrada', async () => {
  const element = await mount('<paper-icon-button></paper-icon-button>');
  equal(ripple(element), null, 'antes');
  pointerDown(element);
  const ink = ripple(element)!;
  equal(ink.id, 'ink', 'id');
  equal(ink.classList.contains('circle'), true, 'círculo');
  equal(ink.center, true, 'centrada');
  equal(ink.ripples.length, 1, 'una onda');
  equal(getComputedStyle(ink).color, 'rgb(33, 33, 33)', 'color');
  equal(getComputedStyle(ink).opacity, '0.6', 'opacidad');
  pointerUp();
  await until(() => ink.ripples.length === 0, 'se desvanece');
});

test('--paper-icon-button-ink-color', async () => {
  const element = await mount('<paper-icon-button style="--paper-icon-button-ink-color: rgb(9, 8, 7)"></paper-icon-button>');
  pointerDown(element);
  equal(getComputedStyle(ripple(element)!).color, 'rgb(9, 8, 7)', 'color');
});

test('Enter y Espacio hacen un clic con onda', async () => {
  const element = await mount('<paper-icon-button></paper-icon-button>');
  const clicks = count(element, 'click');
  key(element, 'keydown', 'Enter');
  key(element, 'keydown', ' ');
  equal(element.pressed, true, 'pulsado');
  key(element, 'keyup', ' ');
  equal(clicks(), 2, 'clics');
  equal(ripple(element) !== null, true, 'onda');
});

test('el foco por teclado deja la onda puesta hasta perderlo', async () => {
  const element = await mount('<paper-icon-button></paper-icon-button>');
  keyboardFocus(element);
  await settle(element);
  equal(element.matches(':focus-visible'), true, 'precondición :focus-visible');
  const ink = ripple(element)!;
  equal(ink.holdDown, true, 'fija');
  equal(ink.ripples.length, 1, 'una onda');
  element.blur();
  await settle(element);
  equal(ink.holdDown, false, 'suelta');
  await until(() => ink.ripples.length === 0, 'se desvanece');
});

test('un clic sobre el botón enfocado suelta la fija y hace una nueva', async () => {
  const element = await mount('<paper-icon-button></paper-icon-button>');
  keyboardFocus(element);
  await settle(element);
  const ink = ripple(element)!;
  const held = ink.ripples[0];
  pointerDown(element);
  equal(ink.holdDown, false, 'suelta');
  equal(ink.ripples.some((wave) => wave !== held), true, 'onda nueva');
});

test('noink quita la onda al pulsar, no la del foco', async () => {
  const element = await mount('<paper-icon-button noink></paper-icon-button>');
  pointerDown(element);
  pointerUp();
  equal(ripple(element), null, 'al pulsar');
  keyboardFocus(element);
  await settle(element);
  equal(ripple(element)?.ripples.length, 1, 'con foco');
});

test('disabled', async () => {
  const element = await mount('<paper-icon-button disabled></paper-icon-button>');
  const style = getComputedStyle(element);
  equal(style.color, 'rgb(155, 155, 155)', 'color');
  equal(style.pointerEvents, 'none', 'puntero');
  equal(style.cursor, 'auto', 'cursor');
  equal(element.getAttribute('tabindex'), '-1', 'tabindex');
  pointerDown(element);
  equal(ripple(element), null, 'sin onda');
  element.disabled = false;
  await settle(element);
  equal(element.getAttribute('tabindex'), '0', 'restaurado');
});

test('toggles y hidden', async () => {
  const element = await mount('<paper-icon-button toggles></paper-icon-button>');
  element.click();
  await settle(element);
  equal(element.getAttribute('aria-pressed'), 'true', 'aria-pressed');
  element.hidden = true;
  equal(getComputedStyle(element).display, 'none', 'oculto');
});

test('light: mide 24px y el botón lo llena', async () => {
  const element = await light('<paper-icon-button-light style="color: rgb(1, 2, 3)"><button title="x">x</button></paper-icon-button-light>');
  const button = element.querySelector('button')!;
  equal(element.getBoundingClientRect().width, 24, 'ancho');
  equal(button.getBoundingClientRect().height, 24, 'botón');
  equal(getComputedStyle(button).color, 'rgb(1, 2, 3)', 'color');
  equal(getComputedStyle(button).cursor, 'pointer', 'cursor');
  equal(element.hasAttribute('tabindex'), false, 'el foco es del botón');
});

test('light: onda al pulsar el botón', async () => {
  const element = await light('<paper-icon-button-light><button>x</button></paper-icon-button-light>');
  equal(ripple(element), null, 'antes');
  pointerDown(element.querySelector('button')!);
  const ink = ripple(element)!;
  equal(ink.ripples.length, 1, 'una onda');
  equal(ink.classList.contains('circle'), true, 'círculo');
  pointerUp();
  await until(() => ink.ripples.length === 0, 'se desvanece');
});

test('light: el foco por teclado deja la onda puesta', async () => {
  const element = await light('<paper-icon-button-light><button>x</button></paper-icon-button-light>');
  const button = element.querySelector('button')!;
  keyboardFocus(button);
  equal(button.matches(':focus-visible'), true, 'precondición :focus-visible');
  equal(ripple(element)?.holdDown, true, 'fija');
  button.blur();
  equal(ripple(element)!.holdDown, false, 'suelta');
});

test('light: botón deshabilitado y noink', async () => {
  const element = await light('<paper-icon-button-light><button disabled>x</button></paper-icon-button-light>');
  const button = element.querySelector('button')!;
  equal(getComputedStyle(button).color, 'rgb(155, 155, 155)', 'color');
  pointerDown(button);
  equal(ripple(element), null, 'sin onda');
  button.disabled = false;
  element.noink = true;
  pointerDown(button);
  equal(ripple(element), null, 'noink');
});

test('light: un botón añadido después también funciona', async () => {
  const element = await light('<paper-icon-button-light></paper-icon-button-light>');
  const button = document.createElement('button');
  element.append(button);
  pointerDown(button);
  equal(ripple(element)?.ripples.length, 1, 'onda');
});

await run();
