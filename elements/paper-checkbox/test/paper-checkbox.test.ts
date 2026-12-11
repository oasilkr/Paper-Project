import '../paper-checkbox.js';
import type { PaperCheckbox } from '../paper-checkbox.js';
import { count, equal, fixture, key, mountElement, pointerDown, pointerUp, run, settle, test } from '../../test-support/harness.js';

const mount = (attributes = '', label = 'Avisos') =>
  mountElement<PaperCheckbox>('paper-checkbox', `<paper-checkbox ${attributes}>${label}</paper-checkbox>`);
const part = (element: PaperCheckbox, id: string) => element.shadowRoot!.getElementById(id)!;
const style = (element: PaperCheckbox, id: string) => getComputedStyle(part(element, id));
/** Sin transición, para leer los colores finales. */
const still = '--paper-checkbox-animation-duration:0s';

test('por defecto: sin marcar, role, aria-checked y tabindex', async () => {
  const element = await mount();
  equal(element.checked, false, 'checked');
  equal(element.getAttribute('role'), 'checkbox', 'role');
  equal(element.getAttribute('aria-checked'), 'false', 'aria-checked');
  equal(element.getAttribute('tabindex'), '0', 'tabindex');
  equal(element.hasAttribute('aria-pressed'), false, 'sin aria-pressed');
  equal(element.value, 'on', 'value');
  equal(style(element, 'checkmark').display, 'none', 'sin marca');
});

test('el clic marca y desmarca, con sus eventos', async () => {
  const element = await mount();
  const changes = count(element, 'change');
  const iron = count(element, 'iron-change');
  const own = count(element, 'checked-changed');
  element.click();
  await settle(element);
  equal(element.checked && element.hasAttribute('checked'), true, 'marcada');
  equal(element.getAttribute('aria-checked'), 'true', 'aria-checked');
  equal(style(element, 'checkmark').display, 'block', 'marca');
  element.click();
  equal(element.checked, false, 'desmarcada');
  equal(changes(), 2, 'change');
  equal(iron(), 2, 'iron-change');
  equal(own(), 2, 'checked-changed');
});

test('pulsar la etiqueta también marca', async () => {
  const element = await mount('', '<span>Texto</span>');
  element.querySelector('span')!.click();
  equal(element.checked, true, 'marcada');
});

test('asignar checked por código no emite change', async () => {
  const element = await mount();
  const changes = count(element, 'change');
  const iron = count(element, 'iron-change');
  element.checked = true;
  await settle(element);
  equal(element.active, true, 'active');
  equal(element.getAttribute('aria-checked'), 'true', 'aria-checked');
  equal(changes(), 0, 'change');
  equal(iron(), 1, 'iron-change');
});

test('teclado: Espacio al soltar y Enter', async () => {
  const element = await mount();
  key(element, 'keydown', ' ');
  equal(element.checked, false, 'aún no');
  key(element, 'keyup', ' ');
  equal(element.checked, true, 'Espacio');
  key(element, 'keydown', 'Enter');
  equal(element.checked, false, 'Enter');
});

test('deshabilitada: no cambia, no recibe puntero y se atenúa', async () => {
  const element = await mount(`disabled checked style="${still}"`);
  element.click();
  key(element, 'keydown', 'Enter');
  equal(element.checked, true, 'igual');
  equal(element.getAttribute('aria-disabled'), 'true', 'aria-disabled');
  equal(element.getAttribute('tabindex'), '-1', 'tabindex');
  equal(getComputedStyle(element).pointerEvents, 'none', 'puntero');
  equal(style(element, 'checkbox').opacity, '0.5', 'casilla');
  equal(style(element, 'checkbox').backgroundColor, 'rgb(33, 33, 33)', 'fondo');
});

test('colores por defecto y propios', async () => {
  const element = await mount(`style="${still}"`);
  equal(style(element, 'checkbox').borderTopColor, 'rgb(33, 33, 33)', 'borde');
  element.checked = true;
  await settle(element);
  equal(style(element, 'checkbox').backgroundColor, 'rgb(63, 81, 181)', 'marcada');
  element.style.setProperty('--paper-checkbox-checked-color', 'rgb(1, 2, 3)');
  element.style.setProperty('--paper-checkbox-checkmark-color', 'rgb(4, 5, 6)');
  element.style.setProperty('--paper-checkbox-label-color', 'rgb(7, 8, 9)');
  equal(style(element, 'checkbox').backgroundColor, 'rgb(1, 2, 3)', 'fondo propio');
  equal(style(element, 'checkmark').borderRightColor, 'rgb(4, 5, 6)', 'marca propia');
  equal(style(element, 'checkboxLabel').color, 'rgb(7, 8, 9)', 'etiqueta');
  element.style.setProperty('--paper-checkbox-label-checked-color', 'rgb(10, 11, 12)');
  equal(style(element, 'checkboxLabel').color, 'rgb(10, 11, 12)', 'etiqueta marcada');
});

test('tamaño y separación de la etiqueta', async () => {
  const element = await mount();
  equal(style(element, 'checkboxContainer').width, '18px', 'tamaño');
  equal(style(element, 'checkboxLabel').paddingLeft, '8px', 'separación');
  const gap = part(element, 'checkboxLabel').getBoundingClientRect().left - part(element, 'checkboxContainer').getBoundingClientRect().right;
  equal(Math.abs(gap) < 0.5, true, `sin hueco extra: ${gap}`);
  element.style.setProperty('--paper-checkbox-size', '30px');
  element.style.setProperty('--paper-checkbox-label-spacing', '2px');
  equal(style(element, 'checkboxContainer').width, '30px', 'propio');
  equal(style(element, 'checkboxLabel').paddingLeft, '2px', 'propia');
});

test('las partes checkbox y label se estilizan desde fuera', async () => {
  const sheet = document.createElement('style');
  sheet.textContent = 'paper-checkbox::part(label){font-size:20px}paper-checkbox::part(checkbox){border-radius:9px}';
  document.head.append(sheet);
  try {
    const element = await mount();
    equal(style(element, 'checkboxLabel').fontSize, '20px', 'label');
    equal(style(element, 'checkbox').borderTopLeftRadius, '9px', 'checkbox');
  } finally {
    sheet.remove();
  }
});

test('la onda: dentro de la casilla, circular, centrada y de 48px', async () => {
  const element = await mount();
  equal(element.hasRipple(), false, 'sin onda al principio');
  pointerDown(element);
  pointerUp();
  const ripple = element.getRipple();
  equal(ripple.parentElement?.id, 'checkboxContainer', 'contenedor');
  equal(ripple.id, 'ink', 'id');
  equal(ripple.classList.contains('circle'), true, 'circular');
  const ink = ripple.getBoundingClientRect();
  const box = part(element, 'checkboxContainer').getBoundingClientRect();
  equal(Math.round(ink.width), 48, 'ancho');
  equal(Math.round(ink.height), 48, 'alto');
  equal(Math.abs(ink.left + ink.width / 2 - (box.left + box.width / 2)) < 0.5, true, 'centro x');
  equal(Math.abs(ink.top + ink.height / 2 - (box.top + box.height / 2)) < 0.5, true, 'centro y');
});

test('la onda sigue al tamaño y admite uno propio', async () => {
  const element = await mount('style="--paper-checkbox-size:36px"');
  const ripple = element.getRipple();
  equal(Math.round(ripple.getBoundingClientRect().width), 96, '8/3 del tamaño');
  element.style.setProperty('--paper-checkbox-ink-size', '60px');
  equal(Math.round(ripple.getBoundingClientRect().width), 60, 'propio');
});

test('el color de la onda cambia al marcar', async () => {
  const element = await mount();
  const ripple = element.getRipple();
  equal(getComputedStyle(ripple).color, 'rgb(33, 33, 33)', 'sin marcar');
  element.checked = true;
  equal(ripple.hasAttribute('checked'), true, 'atributo');
  equal(getComputedStyle(ripple).color, 'rgb(63, 81, 181)', 'marcada');
});

test('el foco de teclado mantiene la onda', async () => {
  const element = await mount();
  element.focus({ focusVisible: true } as FocusOptions);
  await settle(element);
  equal(element.getRipple().holdDown, true, 'mantenida');
  element.blur();
  await settle(element);
  equal(element.getRipple().holdDown, false, 'suelta');
});

test('noink no hace ondas', async () => {
  const element = await mount('noink');
  pointerDown(element);
  equal(element.getRipple().ripples.length, 0, 'sin ondas');
  pointerUp();
});

test('formulario: envía solo marcada, con su value, y restaura', async () => {
  fixture.innerHTML = `<form><paper-checkbox name="a">A</paper-checkbox>
    <paper-checkbox name="b" value="si" checked>B</paper-checkbox></form>`;
  const form = fixture.querySelector('form')!;
  const [a, b] = [...form.querySelectorAll('paper-checkbox')] as [PaperCheckbox, PaperCheckbox];
  await settle(a);
  await settle(b);
  equal(JSON.stringify([...new FormData(form)]), '[["b","si"]]', 'inicial');
  a.click();
  b.click();
  equal(JSON.stringify([...new FormData(form)]), '[["a","on"]]', 'cambiado');
  form.reset();
  equal(a.checked, false, 'a');
  equal(b.checked, true, 'b');
});

test('required: invalida el formulario y se marca en rojo', async () => {
  fixture.innerHTML = `<form><paper-checkbox name="t" required style="${still}">T</paper-checkbox></form>`;
  const form = fixture.querySelector('form')!;
  const element = form.querySelector('paper-checkbox')!;
  await settle(element);
  equal(element.getAttribute('aria-required'), 'true', 'aria-required');
  equal(form.checkValidity(), false, 'inválido');
  await settle(element);
  equal(element.invalid, true, 'invalid');
  equal(style(element, 'checkbox').borderTopColor, 'rgb(221, 44, 0)', 'rojo');
  element.click();
  equal(form.checkValidity(), true, 'válido');
  equal(element.validate(), true, 'validate');
  equal(element.invalid, false, 'sin marca');
});

test('indeterminate: raya, aria-checked="mixed" y al pulsar se quita', async () => {
  const element = await mount(`indeterminate style="${still}"`);
  const changed = count(element, 'indeterminate-changed');
  equal(element.getAttribute('aria-checked'), 'mixed', 'aria-checked');
  equal(`${style(element, 'dash').display} ${style(element, 'checkmark').display}`, 'block none', 'raya, sin marca');
  equal(style(element, 'checkbox').backgroundColor, 'rgb(63, 81, 181)', 'rellena como marcada');
  element.checked = true;
  await settle(element);
  equal(`${element.getAttribute('aria-checked')} ${style(element, 'checkmark').display}`, 'mixed none', 'marcada por código: sigue a medias');
  element.checked = false;
  await settle(element);
  const changes = count(element, 'change');
  element.click();
  await settle(element);
  equal(`${element.indeterminate} ${element.checked} ${element.getAttribute('aria-checked')} ${changes()} ${changed()}`, 'false true true 1 1', 'el clic la quita y la marca');
  equal(`${style(element, 'dash').display} ${style(element, 'checkmark').display}`, 'none block', 'marca, sin raya');
  element.indeterminate = true;
  await settle(element);
  element.indeterminate = false;
  await settle(element);
  equal(`${element.getAttribute('aria-checked')} ${changed()}`, 'true 3', 'al quitarla por código vuelve aria-checked');
});

await run();
