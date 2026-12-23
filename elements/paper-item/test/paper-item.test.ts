import '../paper-item.js';
import '../paper-icon-item.js';
import '../paper-item-body.js';
import '../../paper-button/paper-button.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-ripple/paper-ripple.js';
import type { PaperButton } from '../../paper-button/paper-button.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import type { PaperRipple } from '../../paper-ripple/paper-ripple.js';
import type { PaperItem } from '../paper-item.js';
import type { PaperCheckbox } from '../../paper-checkbox/paper-checkbox.js';
import { count, equal, fixture, key, mountElement, pointerDown, pointerUp, run, settle, test, wait } from '../../test-support/harness.js';

const mount = (markup: string) => mountElement<PaperItem>('paper-item', markup);
const box = (element: Element) => element.getBoundingClientRect();

test('role, tabindex y alto mínimo', async () => {
  const element = await mount('<paper-item>Uno</paper-item>');
  equal(element.getAttribute('role'), 'option', 'role');
  equal(element.getAttribute('tabindex'), '0', 'tabindex');
  equal(Math.round(box(element).height), 48, 'alto');
  equal(getComputedStyle(element).display, 'flex', 'display');
  equal(getComputedStyle(element).paddingLeft, '16px', 'relleno');
});

test('respeta un role propio', async () => {
  const element = await mount('<paper-item role="menuitem">Uno</paper-item>');
  equal(element.getAttribute('role'), 'menuitem', 'role');
});

test('Enter y Espacio hacen un clic', async () => {
  const element = await mount('<paper-item>Uno</paper-item>');
  const clicks = count(element, 'click');
  key(element, 'keydown', 'Enter');
  key(element, 'keydown', ' ');
  equal(element.pressed, true, 'pulsado');
  key(element, 'keyup', ' ');
  equal(clicks(), 2, 'clics');
});

test('Enter y Espacio sobre un control interior no activan la fila', async () => {
  const element = await mount('<paper-item><button>b</button></paper-item>');
  const clicks = count(element, 'click');
  const button = element.querySelector('button')!;
  key(button, 'keydown', 'Enter');
  key(button, 'keydown', ' ');
  key(button, 'keyup', ' ');
  equal(clicks(), 0, 'clics');
});

test('cursor de mano', async () => {
  const element = await mount('<paper-item>Uno</paper-item>');
  equal(getComputedStyle(element).cursor, 'pointer', 'cursor');
  element.style.cursor = 'default';
  equal(getComputedStyle(element).cursor, 'default', 'se puede cambiar desde fuera');
});

test('foco y velo', async () => {
  const element = await mount('<paper-item>Uno</paper-item>');
  element.focus();
  await settle(element);
  equal(element.hasAttribute('focused'), true, 'focused');
  equal(getComputedStyle(element, '::before').opacity, '0.12', 'velo');
});

test('disabled', async () => {
  const element = await mount('<paper-item disabled>Uno</paper-item>');
  equal(element.getAttribute('tabindex'), '-1', 'tabindex');
  equal(element.getAttribute('aria-disabled'), 'true', 'aria');
  equal(getComputedStyle(element).pointerEvents, 'none', 'puntero');
  equal(getComputedStyle(element).color, 'rgb(155, 155, 155)', 'color');
  element.disabled = false;
  await settle(element);
  equal(element.getAttribute('tabindex'), '0', 'restaurado');
});

test('toggles emite change', async () => {
  const element = await mount('<paper-item toggles>Uno</paper-item>');
  const changes = count(element, 'change');
  element.click();
  await settle(element);
  equal(element.active, true, 'active');
  equal(element.getAttribute('aria-pressed'), 'true', 'aria-pressed');
  equal(changes(), 1, 'change');
});

test('iron-selected en negrita', async () => {
  const element = await mount('<paper-item class="iron-selected">Uno</paper-item>');
  equal(getComputedStyle(element).fontWeight, '700', 'peso');
});

test('paper-icon-item reserva la columna del icono', async () => {
  await mount('<paper-item></paper-item><paper-icon-item><span slot="item-icon">★</span><span class="text">Texto</span></paper-icon-item>');
  const element = fixture.querySelector('paper-icon-item')!;
  await settle(element);
  const column = element.shadowRoot!.querySelector('.content-icon')!;
  equal(Math.round(box(column).width), 56, 'columna');
  equal(Math.round(box(element.querySelector('.text')!).left - box(element).left), 72, 'texto');
  equal(element.getAttribute('role'), 'option', 'role');
});

test('paper-item-body: dos y tres líneas', async () => {
  await mount(
    '<paper-item><paper-item-body two-line><div>Título</div><div secondary>Detalle</div></paper-item-body></paper-item>' +
      '<paper-item><paper-item-body three-line><div>T</div></paper-item-body></paper-item>',
  );
  const [two, three] = fixture.querySelectorAll('paper-item-body');
  await settle(two!);
  await settle(three!);
  equal(Math.round(box(two!).height), 72, 'dos');
  equal(Math.round(box(three!).height), 88, 'tres');
  const secondary = getComputedStyle(two!.querySelector('[secondary]')!);
  equal(secondary.fontSize, '14px', 'tamaño');
  equal(secondary.color, 'rgb(115, 115, 115)', 'color');
  equal(secondary.textOverflow, 'ellipsis', 'recorte');
});

const shadow = (element: Element) => getComputedStyle(element).boxShadow;

test('elevation: por defecto la fila es plana y sin atributo', async () => {
  const element = await mount('<paper-item>Uno</paper-item>');
  equal(element.elevation, 0, 'valor');
  equal(element.hasAttribute('elevation'), false, 'atributo');
  equal(shadow(element), 'none', 'sombra');
  equal(getComputedStyle(element).backgroundColor, 'rgba(0, 0, 0, 0)', 'fondo');
  equal(getComputedStyle(element).borderTopLeftRadius, '0px', 'esquinas');
});

test('elevation: de 1 a 5 hay sombra, fondo, esquinas y separación', async () => {
  const element = await mount('<paper-item elevation="1">Uno</paper-item>');
  const seen = new Set<string>();
  for (const level of [1, 2, 3, 4, 5]) {
    element.elevation = level;
    await settle(element);
    equal(element.getAttribute('elevation'), String(level), 'reflejo');
    equal(shadow(element) === 'none', false, `sombra ${level}`);
    equal(getComputedStyle(element).backgroundColor, 'rgb(255, 255, 255)', 'fondo');
    equal(getComputedStyle(element).borderTopLeftRadius, '2px', 'esquinas');
    equal(getComputedStyle(element).margin, '8px 12px', `separación ${level}`);
    seen.add(shadow(element));
  }
  equal(seen.size, 5, 'sombras distintas');
});

test('elevation: las planas van unidas y las elevadas se separan solas', async () => {
  await mount('<paper-item>A</paper-item><paper-item>B</paper-item><paper-item elevation="1">C</paper-item><paper-item elevation="1">D</paper-item>');
  const rows = [...fixture.querySelectorAll('paper-item')];
  for (const row of rows) await settle(row);
  const gap = (index: number) => Math.round(box(rows[index]!).top - box(rows[index - 1]!).bottom);
  equal(gap(1), 0, 'planas');
  equal(gap(2), 8, 'plana y elevada');
  equal(gap(3), 8, 'elevadas');
  rows[2]!.elevation = 0;
  await settle(rows[2]!);
  equal(gap(2), 0, 'al quitar la elevación se une');
});

test('elevation: la separación se cambia desde la página', async () => {
  const element = await mount('<paper-item elevation="1">Uno</paper-item>');
  element.style.margin = '0';
  equal(getComputedStyle(element).marginTop, '0px', 'margen propio');
});

test('elevation: 0 o quitar el atributo la deja plana', async () => {
  const element = await mount('<paper-item elevation="3">Uno</paper-item>');
  element.elevation = 0;
  await settle(element);
  equal(shadow(element), 'none', 'cero');
  element.setAttribute('elevation', '2');
  await settle(element);
  element.removeAttribute('elevation');
  await settle(element);
  equal(element.elevation, 0, 'valor restaurado');
  equal(shadow(element), 'none', 'sin atributo');
});

test('elevation: fondo de la lista, y cambios desde fuera', async () => {
  const element = await mount('<paper-item elevation="1">Uno</paper-item>');
  fixture.style.setProperty('--paper-listbox-background-color', 'rgb(38, 50, 56)');
  equal(getComputedStyle(element).backgroundColor, 'rgb(38, 50, 56)', 'de la lista');
  fixture.style.removeProperty('--paper-listbox-background-color');
  element.style.background = 'rgb(1, 2, 3)';
  equal(getComputedStyle(element).backgroundColor, 'rgb(1, 2, 3)', 'desde fuera');
  element.style.setProperty('--paper-material-elevation-1', 'rgb(255, 0, 0) 0px 0px 4px 0px');
  equal(shadow(element), 'rgb(255, 0, 0) 0px 0px 4px 0px', 'sombra propia');
});

test('elevation: el velo del foco respeta las esquinas', async () => {
  const element = await mount('<paper-item elevation="2">Uno</paper-item>');
  element.focus();
  await settle(element);
  equal(getComputedStyle(element, '::before').borderTopLeftRadius, '2px', 'velo');
});

test('elevation: también en paper-icon-item', async () => {
  await mount('<paper-item></paper-item><paper-icon-item elevation="2">Dos</paper-icon-item>');
  const element = fixture.querySelector('paper-icon-item')!;
  await settle(element);
  equal(element.elevation, 2, 'valor');
  equal(shadow(element) === 'none', false, 'sombra');
  equal(getComputedStyle(element).borderTopLeftRadius, '2px', 'esquinas');
  equal(element.getAttribute('role'), 'option', 'role');
});

const column = (element: Element, name: 'icon' | 'action') => element.shadowRoot!.querySelector<HTMLElement>(`.content-${name}`)!;
const withBoth = '<paper-item><span slot="item-icon">★</span><span class="text">Texto</span><paper-button slot="item-action">Abrir</paper-button></paper-item>';

async function mountRow(markup: string) {
  const element = await mount(markup);
  await wait(0);
  await settle(element);
  const button = element.querySelector('paper-button') as PaperButton;
  if (button) await settle(button);
  return { element, button };
}

test('sin icono ni acción no se reserva espacio', async () => {
  const { element } = await mountRow('<paper-item><span class="text">Texto</span></paper-item>');
  equal(getComputedStyle(column(element, 'icon')).display, 'none', 'icono');
  equal(getComputedStyle(column(element, 'action')).display, 'none', 'acción');
  equal(Math.round(box(element.querySelector('.text')!).left - box(element).left), 16, 'texto');
});

test('icono al inicio y acción al final', async () => {
  const { element, button } = await mountRow(withBoth);
  equal(Math.round(box(column(element, 'icon')).width), 56, 'columna');
  equal(Math.round(box(element.querySelector('.text')!).left - box(element).left), 72, 'texto');
  equal(Math.round(box(element).right - box(column(element, 'action')).right), 16, 'al final');
  element.classList.add('iron-selected');
  equal(getComputedStyle(button).fontWeight, '400', 'el botón no hereda la negrita');
});

test('quitar el icono o la acción libera el espacio', async () => {
  const { element, button } = await mountRow(withBoth);
  button.remove();
  element.querySelector('[slot="item-icon"]')!.remove();
  await wait(0);
  await settle(element);
  equal(getComputedStyle(column(element, 'action')).display, 'none', 'acción');
  equal(getComputedStyle(column(element, 'icon')).display, 'none', 'icono');
});

test('un clic o una pulsación en la acción no son de la fila', async () => {
  const { element, button } = await mountRow(withBoth.replace('<paper-item>', '<paper-item toggles>'));
  const own = count(button, 'click');
  const bubbled = count(fixture, 'click');
  pointerDown(button);
  equal(element.pressed, false, 'sin pulsar la fila');
  pointerUp();
  button.click();
  await settle(element);
  equal(element.active, false, 'la fila no cambia');
  equal(own(), 1, 'el botón recibe el clic');
  equal(bubbled(), 1, 'y sigue burbujeando');
  element.querySelector<HTMLElement>('.text')!.click();
  equal(element.active, true, 'el resto de la fila sí');
});

test('el clic sobre una acción deshabilitada tampoco es de la fila', async () => {
  const { element, button } = await mountRow(withBoth.replace('<paper-item>', '<paper-item toggles>').replace('slot="item-action"', 'slot="item-action" disabled'));
  element.scrollIntoView();
  const area = box(button);
  const hit = element.shadowRoot!.elementFromPoint(area.left + area.width / 2, area.top + area.height / 2) as HTMLElement;
  equal(hit, column(element, 'action'), 'el puntero cae en la zona de acciones');
  pointerDown(hit);
  equal(element.pressed, false, 'sin pulsar la fila');
  pointerUp();
  hit.click();
  await settle(element);
  equal(element.active, false, 'la fila no cambia');
});

test('Enter en la acción no activa la fila', async () => {
  const { element, button } = await mountRow(withBoth);
  const rows = count(element, 'click');
  key(button, 'keydown', 'Enter');
  equal(rows(), 1, 'solo el clic del botón');
});

test('una onda puesta en la fila no nace en la acción', async () => {
  const { element, button } = await mountRow(withBoth.replace('</paper-item>', '<paper-ripple></paper-ripple></paper-item>'));
  const ripple = element.querySelector('paper-ripple') as PaperRipple;
  await settle(ripple);
  pointerDown(button);
  pointerUp();
  equal(ripple.ripples.length, 0, 'en la acción');
  pointerDown(element.querySelector('.text')!);
  equal(ripple.ripples.length, 1, 'en la fila');
});

const start = (attributes = '', label = '★') =>
  `<paper-item toggles><paper-button slot="item-icon" ${attributes}>${label}</paper-button><span class="text">Texto</span><paper-button slot="item-action">Abrir</paper-button></paper-item>`;

test('un botón al inicio es otra acción y no es de la fila', async () => {
  const { element, button } = await mountRow(start());
  const clicks = count(button, 'click');
  pointerDown(button);
  equal(element.pressed, false, 'sin pulsar la fila');
  pointerUp();
  button.click();
  key(button, 'keydown', 'Enter');
  await settle(element);
  equal(element.active, false, 'la fila no cambia');
  equal(clicks(), 2, 'el botón recibe clic y Enter');
  equal(Math.round(box(column(element, 'icon')).width), 56, 'columna');
  equal(Math.round(box(element.querySelector('.text')!).left - box(element).left), 72, 'texto alineado');
});

test('un texto largo al inicio ensancha la columna', async () => {
  const { element, button } = await mountRow(start('', 'Seguir leyendo'));
  const area = box(column(element, 'icon'));
  equal(area.width > 56, true, 'crece');
  equal(box(button).right <= area.right, true, 'sin desbordar');
  equal(box(element.querySelector('.text')!).left >= area.right, true, 'el texto va después');
});

test('al inicio, un control deshabilitado tampoco activa la fila', async () => {
  const { element, button } = await mountRow(start('disabled'));
  element.scrollIntoView();
  const area = box(button);
  const hit = element.shadowRoot!.elementFromPoint(area.left + area.width / 2, area.top + area.height / 2) as HTMLElement;
  equal(hit, column(element, 'icon'), 'el puntero cae en la columna');
  hit.click();
  equal(element.active, false, 'la fila no cambia');
});

test('un icono al inicio sigue siendo de la fila', async () => {
  const { element } = await mountRow(withBoth.replace('<paper-item>', '<paper-item toggles>'));
  element.querySelector<HTMLElement>('[slot="item-icon"]')!.click();
  equal(element.active, true, 'en el icono');
  column(element, 'icon').click();
  equal(element.active, false, 'en su columna');
});

test('paper-icon-item admite acción y conserva la columna sin icono', async () => {
  await mount('<paper-item></paper-item><paper-icon-item><span class="text">T</span><paper-button slot="item-action">Ir</paper-button></paper-icon-item>');
  const element = fixture.querySelector('paper-icon-item')!;
  await wait(0);
  await settle(element);
  equal(Math.round(box(element.querySelector('.text')!).left - box(element).left), 72, 'texto');
  equal(getComputedStyle(column(element, 'action')).display, 'flex', 'acción');
});

test('checkbox: un paper-checkbox al final que sigue a la selección, sin ser un control', async () => {
  const element = await mount('<paper-item checkbox>Uno<paper-button slot="item-action">B</paper-button></paper-item>');
  element.style.setProperty('--paper-checkbox-animation-duration', '0s');
  await wait(0);
  await settle(element);
  const mark = () => element.shadowRoot!.querySelector<PaperCheckbox>('[part="checkbox"]')!;
  const fill = () => getComputedStyle(mark().shadowRoot!.querySelector('#checkbox')!).backgroundColor;
  equal(mark().localName, 'paper-checkbox', 'es un paper-checkbox');
  await settle(mark());
  equal(fill(), 'rgba(0, 0, 0, 0)', 'vacía');
  equal(mark().checked, false, 'sin marcar');
  const action = element.querySelector('paper-button')!;
  equal(box(mark()).left >= box(action).right, true, 'detrás de las acciones');
  equal(Math.round(box(element).right - box(mark()).right), 16, 'al final');
  equal(`${box(mark()).width}x${box(mark()).height}`, '18x18', 'sin etiqueta');
  element.classList.add('iron-selected');
  await settle(element);
  await settle(mark());
  equal(mark().checked, true, 'marcada');
  equal(fill(), 'rgb(63, 81, 181)', 'en índigo');
  // Ni foco ni clics: la fila es el control y la que se anuncia.
  equal(mark().closest('[inert]') !== null, true, 'inerte');
  mark().focus();
  equal(mark().matches(':focus'), false, 'sin foco');
  const center = box(mark());
  const hit = element.shadowRoot!.elementFromPoint(center.left + 9, center.top + 9);
  equal(hit !== null && !mark().contains(hit) && hit !== mark(), true, 'el clic es de la fila');
  equal(element.textContent, 'UnoB', 'texto intacto');
  element.checkbox = false;
  await settle(element);
  equal(mark(), null, 'quitada');
});

test('checkbox: sus eventos no salen de la fila y vuelve sola al estado de la fila', async () => {
  const element = await mount('<paper-item checkbox>Uno</paper-item>');
  await settle(element);
  const mark = element.shadowRoot!.querySelector<PaperCheckbox>('paper-checkbox')!;
  const heard = count(element, 'iron-change');
  const heardChange = count(element, 'change');
  element.classList.add('iron-selected');
  await settle(element);
  equal(mark.checked, true, 'marcada');
  equal(heard(), 0, 'iron-change no sale');
  equal(heardChange(), 0, 'change no sale');
  // Como hace el reset() de iron-form, que entra en las sombras.
  mark.checked = false;
  await settle(element);
  equal(mark.checked, true, 'vuelve a la fila');
  element.classList.remove('iron-selected');
  await settle(element);
  equal(mark.checked, false, 'se desmarca con la fila');
  element.disabled = true;
  await settle(element);
  equal(mark.disabled, true, 'deshabilitada con la fila');
});

test('checkbox en una fila con toggles: sigue a active', async () => {
  const element = await mount('<paper-item checkbox toggles>Uno</paper-item>');
  element.style.setProperty('--paper-checkbox-animation-duration', '0s');
  await settle(element);
  const mark = element.shadowRoot!.querySelector<PaperCheckbox>('[part="checkbox"]')!;
  element.click();
  await settle(element);
  await settle(mark);
  equal(mark.checked, true, 'marcada');
  equal(getComputedStyle(mark.shadowRoot!.querySelector('#checkbox')!).backgroundColor, 'rgb(63, 81, 181)', 'en índigo');
});

/** Lo que hay bajo el puntero en el centro de `target`, dentro de la sombra de `row`. */
function under(row: Element, target: Element = row): Element | null {
  const area = box(target);
  return row.shadowRoot!.elementFromPoint(area.left + area.width / 2, area.top + area.height / 2);
}

/** Pone a cero la dirección de la página y dice si después de `act` se siguió el enlace. */
async function follows(act: () => void): Promise<boolean> {
  history.replaceState(null, '', '#');
  act();
  await wait(0);
  return location.hash === '#destino';
}

test('href: la fila entera es un enlace de verdad, menos sus acciones', async () => {
  const { element, button } = await mountRow(withBoth.replace('<paper-item>', '<paper-item href="#destino" target="_self">'));
  element.scrollIntoView();
  for (const [name, target] of [['el icono', element.children[0]!], ['el texto', element.children[1]!], ['el centro', element]] as const) {
    const link = under(element, target) as HTMLAnchorElement;
    equal(`${link.localName} ${link.getAttribute('href')} ${link.target}`, 'a #destino _self', name);
  }
  equal(under(element, button), button, 'la acción queda por encima');
  const first = await mountRow(start().replace('<paper-item toggles>', '<paper-item href="#destino">'));
  equal(under(first.element, first.button), first.button, 'también la del inicio');
  const plain = await mount('<paper-item>Uno</paper-item>');
  equal(plain.shadowRoot!.querySelector('a'), null, 'sin href no hay enlace');
});

test('href: se sigue una sola vez con un clic, Intro, Espacio o un lector de pantalla; la página puede evitarlo', async () => {
  const { element, button } = await mountRow(withBoth.replace('<paper-item>', '<paper-item href="#destino">'));
  const link = element.shadowRoot!.querySelector('a')!;
  const clicks = count(fixture, 'click');
  const ways: [string, () => void][] = [
    ['el puntero', () => link.click()],
    ['click()', () => element.click()],
    ['Intro', () => key(element, 'keydown', 'Enter')],
    ['Espacio', () => (key(element, 'keydown', ' '), key(element, 'keyup', ' '))],
    // Un lector de pantalla pulsa la fila, no lo que hay dentro.
    ['un clic en la fila', () => element.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }))],
  ];
  for (const [name, act] of ways) {
    const before = clicks();
    equal(`${await follows(act)} ${clicks() - before}`, 'true 1', name);
  }
  equal(await follows(() => button.click()), false, 'una acción no lo sigue');
  element.addEventListener('click', (event) => event.preventDefault(), { once: true });
  equal(await follows(() => element.click()), false, 'preventDefault() lo evita');
  element.disabled = true;
  await settle(element);
  equal(await follows(() => element.click()), false, 'deshabilitada no lleva a ningún sitio');
});

test('href: el foco es siempre de la fila, y abrirlo en otra pestaña no la elige', async () => {
  fixture.innerHTML = '<paper-listbox><paper-item href="#uno">Uno</paper-item><paper-item href="#destino">Dos</paper-item></paper-listbox>';
  const list = fixture.querySelector('paper-listbox') as PaperListbox;
  await settle(list);
  const [one, two] = [...list.children] as PaperItem[];
  await settle(two!);
  const link = two!.shadowRoot!.querySelector('a')!;
  link.focus();
  equal(document.activeElement === two && two!.shadowRoot!.activeElement === null, true, 'pulsarlo deja el foco en la fila');
  equal(`${two!.focused} ${one!.tabIndex} ${two!.tabIndex} ${link.tabIndex}`, 'true -1 0 -1', 'una sola parada con Tab');
  // El navegador lo abre aparte: aquí no ha cambiado nada. Se evita para no abrir una pestaña de verdad.
  const heard = count(two!, 'click');
  two!.addEventListener('click', (event) => event.preventDefault());
  for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) {
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, ...init }));
  }
  equal(`${heard()} ${list.selected}`, '3 undefined', 'la fila se entera; la lista no elige');
  link.click();
  equal(list.selected, 1, 'un clic normal, sí');
});

await run();
