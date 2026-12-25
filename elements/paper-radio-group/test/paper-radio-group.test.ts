import type { PaperRadioButton } from '../../paper-radio-button/paper-radio-button.js';
import type { PaperRadioGroup } from '../paper-radio-group.js';
import '../paper-radio-group.js';
import '../../iron-form/iron-form.js';
import { count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const radio = (name: string, extra = '') => `<paper-radio-button name="${name}" ${extra}>${name}</paper-radio-button>`;
const THREE = radio('a') + radio('b') + radio('c');

const mount = async (attributes = '', content = THREE) => {
  const group = await mountElement<PaperRadioGroup>('paper-radio-group', `<paper-radio-group ${attributes}>${content}</paper-radio-group>`);
  for (const item of group.querySelectorAll('paper-radio-button')) await settle(item);
  return group;
};
const button = (group: PaperRadioGroup, name: string) => group.querySelector<PaperRadioButton>(`[name="${name}"]`)!;
const checked = (group: PaperRadioGroup) =>
  [...group.querySelectorAll('paper-radio-button')].filter((item) => item.checked).map((item) => item.name).join();
const focused = () => (document.activeElement as PaperRadioButton | null)?.name;
const press = (group: PaperRadioGroup, value: string) => {
  const target = document.activeElement!;
  key(target, 'keydown', value);
  key(target, 'keyup', value);
  return `${focused()}:${String(group.selected)}:${checked(group)}`;
};

test('papel y separación de los botones', async () => {
  const group = await mount();
  equal(group.getAttribute('role'), 'radiogroup', 'papel');
  equal(getComputedStyle(button(group, 'a')).paddingTop, '12px', 'separación');
  group.style.setProperty('--paper-radio-group-item-padding', '4px');
  equal(getComputedStyle(button(group, 'a')).paddingLeft, '4px', 'variable');
});

test('selected marca su botón', async () => {
  const group = await mount('selected="b"');
  equal(checked(group), 'b', 'marcado');
  await settle(button(group, 'b'));
  equal(button(group, 'b').getAttribute('aria-checked'), 'true', 'aria');
  equal(button(group, 'a').getAttribute('aria-checked'), 'false', 'los demás');
});

test('un clic elige y desmarca el anterior, con un aviso', async () => {
  const group = await mount('selected="a"');
  const group_changes = count(group, 'paper-radio-group-changed');
  const selections = count(group, 'selected-changed');
  button(group, 'c').click();
  equal([group.selected, checked(group)].join(), 'c,c', 'elegido');
  equal([group_changes(), selections()].join(), '1,1', 'eventos');
});

test('pulsar el elegido no hace nada, ni siquiera avisa', async () => {
  const group = await mount('selected="a"');
  const changes = count(group, 'change');
  const irons = count(group, 'iron-change');
  const groups = count(group, 'paper-radio-group-changed');
  button(group, 'a').click();
  equal([group.selected, checked(group)].join(), 'a,a', 'sigue');
  equal([changes(), irons(), groups()].join(), '0,0,0', 'silencio');
});

test('con allow-empty-selection pulsar el elegido lo quita', async () => {
  const group = await mount('selected="a" allow-empty-selection');
  button(group, 'a').click();
  equal(checked(group), '', 'ninguno');
  equal(group.selected, '', 'sin valor');
  button(group, 'b').click();
  equal(checked(group), 'b', 'otra vez');
});

test('un botón deshabilitado no se elige', async () => {
  const group = await mount('selected="a"', radio('a') + radio('b', 'disabled'));
  button(group, 'b').click();
  group.select('b');
  equal([group.selected, checked(group)].join(), 'a,a', 'igual');
});

test('las flechas mueven el foco y eligen, saltando los deshabilitados y dando la vuelta', async () => {
  const group = await mount('selected="a"', radio('a') + radio('b', 'disabled') + radio('c') + radio('d'));
  button(group, 'a').focus();
  equal(press(group, 'ArrowDown'), 'c:c:c', 'abajo');
  equal(press(group, 'ArrowRight'), 'd:d:d', 'derecha');
  equal(press(group, 'ArrowRight'), 'a:a:a', 'vuelta');
  equal(press(group, 'ArrowUp'), 'd:d:d', 'arriba');
  equal(press(group, 'ArrowLeft'), 'c:c:c', 'izquierda');
  equal(press(group, 'Home'), 'a:a:a', 'inicio');
  equal(press(group, 'End'), 'd:d:d', 'fin');
});

test('en RTL las flechas laterales se invierten', async () => {
  const group = await mount('selected="a" dir="rtl"');
  button(group, 'a').focus();
  equal(press(group, 'ArrowLeft'), 'b:b:b', 'izquierda avanza');
  equal(press(group, 'ArrowRight'), 'a:a:a', 'derecha retrocede');
});

test('con un solo botón disponible las flechas no quitan la selección', async () => {
  const group = await mount('selected="a" allow-empty-selection', radio('a') + radio('b', 'disabled'));
  button(group, 'a').focus();
  equal(press(group, 'ArrowDown'), 'a:a:a', 'sigue');
});

test('solo un botón entra en la tabulación y Espacio elige el enfocado', async () => {
  const group = await mount();
  const stops = () => [...group.querySelectorAll('paper-radio-button')].map((item) => item.tabIndex).join();
  equal(stops(), '0,-1,-1', 'el primero');
  group.selected = 'c';
  equal(stops(), '-1,-1,0', 'el elegido');
  button(group, 'b').focus();
  equal(press(group, ' '), 'b:b:b', 'Espacio');
});

test('cancelar iron-activate impide elegir', async () => {
  const group = await mount('selected="a"');
  group.addEventListener('iron-activate', (event) => event.preventDefault());
  button(group, 'a').focus();
  press(group, 'ArrowDown');
  equal(group.selected, 'a', 'sin cambio');
});

test('sin selected vale el que trae checked, y nunca quedan dos', async () => {
  const group = await mount('', radio('a', 'checked') + radio('b') + radio('c', 'checked'));
  equal([group.selected, checked(group)].join(), 'c,c', 'el último');
  button(group, 'a').checked = true;
  group.selected = 'b';
  equal(checked(group), 'b', 'uno');
  const preset = await mount('selected="a"', radio('a') + radio('b', 'checked'));
  equal(checked(preset), 'a', 'selected manda');
});

test('un botón añadido después entra en el grupo', async () => {
  const group = await mount('selected="a"');
  group.insertAdjacentHTML('beforeend', radio('d', 'checked'));
  await until(() => checked(group) === 'a', 'no desplaza al elegido');
  button(group, 'd').click();
  equal([group.selected, checked(group)].join(), 'd,d', 'se elige');
});

test('un grupo deshabilitado no cambia', async () => {
  const group = await mount('selected="a" disabled');
  button(group, 'b').click();
  equal([group.selected, checked(group)].join(), 'a,a', 'igual');
  equal(getComputedStyle(group).pointerEvents, 'none', 'puntero');
  equal([...group.querySelectorAll('paper-radio-button')].map((item) => item.tabIndex).join(), '-1,-1,-1', 'sin tabulación');
});

test('en un formulario se envía el elegido y al restaurar vuelve el inicial', async () => {
  fixture.innerHTML = `<form><paper-radio-group selected="b">${THREE}</paper-radio-group></form>`;
  const form = fixture.querySelector('form')!;
  const group = fixture.querySelector('paper-radio-group')!;
  await settle(group);
  const names = () => [...new FormData(form).keys()].join();
  equal(names(), 'b', 'inicial');
  button(group, 'c').click();
  equal(names(), 'c', 'cambiado');
  form.reset();
  await wait(30);
  equal([group.selected, checked(group), names()].join(), 'b,b,b', 'restaurado');
});

test('con saveResetValues() de iron-form vuelve al que estaba elegido entonces', async () => {
  fixture.innerHTML = `<iron-form><form><paper-radio-group selected="b">${THREE}</paper-radio-group></form></iron-form>`;
  const holder = fixture.querySelector('iron-form')!;
  const group = fixture.querySelector('paper-radio-group')!;
  await settle(group);
  await wait(20);
  button(group, 'c').click();
  holder.saveResetValues();
  button(group, 'a').click();
  holder.reset();
  await wait(30);
  equal([group.selected, checked(group)].join(), 'c,c', 'el guardado');
});

test('restaurar sin selección inicial deja el grupo vacío', async () => {
  fixture.innerHTML = `<form><paper-radio-group>${THREE}</paper-radio-group></form>`;
  const group = fixture.querySelector('paper-radio-group')!;
  await settle(group);
  button(group, 'c').click();
  fixture.querySelector('form')!.reset();
  await wait(30);
  equal(checked(group), '', 'vacío');
  button(group, 'a').click();
  equal([group.selected, checked(group)].join(), 'a,a', 'sigue sirviendo');
});

/** Cada `change`: botón que lo emite, `selected` y marcados en ese momento. */
const changesOf = (group: PaperRadioGroup) => {
  const seen: string[] = [];
  group.addEventListener('change', (event) => {
    seen.push(`${(event.target as PaperRadioButton).name}:${String(group.selected)}:${checked(group)}`);
  });
  return seen;
};

test('como los nativos: un clic emite un solo change, con selected ya puesto', async () => {
  const group = await mount('selected="a"');
  const seen = changesOf(group);
  button(group, 'c').click();
  equal(seen.join(' '), 'c:c:c', 'clic');
});

test('las flechas, Inicio, Fin y Espacio emiten change igual que un clic', async () => {
  const group = await mount('selected="a"');
  const seen = changesOf(group);
  button(group, 'a').focus();
  press(group, 'ArrowDown');
  press(group, 'ArrowRight');
  press(group, 'ArrowUp');
  press(group, 'ArrowLeft');
  press(group, 'End');
  press(group, 'Home');
  button(group, 'c').focus();
  press(group, ' ');
  equal(seen.join(' '), 'b:b:b c:c:c b:b:b a:a:a c:c:c a:a:a c:c:c', 'teclado');
});

test('quitar la selección con allow-empty-selection también emite change', async () => {
  const group = await mount('selected="a" allow-empty-selection');
  const seen = changesOf(group);
  button(group, 'a').click();
  equal(seen.join(' '), 'a::', 'vacío');
});

test('por código o al restaurar un formulario no hay change', async () => {
  fixture.innerHTML = `<form><paper-radio-group selected="a">${THREE}</paper-radio-group></form>`;
  const form = fixture.querySelector('form')!;
  const group = fixture.querySelector('paper-radio-group')!;
  await settle(group);
  const changes = count(form, 'change');
  group.selected = 'b';
  group.select('c');
  button(group, 'a').checked = true;
  form.reset();
  await wait(30);
  equal(changes(), 0, 'silencio');
  button(group, 'b').click();
  equal(changes(), 1, 'el formulario lo recibe');
});

test('cancelar iron-activate en un clic deja todo como estaba', async () => {
  const group = await mount('selected="a"');
  const seen = changesOf(group);
  group.addEventListener('iron-activate', (event) => event.preventDefault());
  button(group, 'c').click();
  equal([group.selected, checked(group), seen.length].join(), 'a,a,0', 'sin cambio');
});

test('un botón que llega al grupo por un slot tampoco emite change dos veces', async () => {
  fixture.innerHTML = `<div>${THREE}</div>`;
  const host = fixture.querySelector('div')!;
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<paper-radio-group selected="a"><slot></slot></paper-radio-group>';
  const group = root.querySelector('paper-radio-group')!;
  await settle(group);
  const changes = count(host, 'change');
  host.querySelector<PaperRadioButton>('[name="b"]')!.click();
  equal([group.selected, changes()].join(), 'b,1', 'uno');
});

test('con required en sus botones: sin elegir, todos en rojo; al elegir uno, ninguno', async () => {
  fixture.innerHTML = `<form><paper-radio-group>${['a', 'b', 'c'].map((name) => radio(name, 'required')).join('')}</paper-radio-group></form>`;
  const form = fixture.querySelector('form')!;
  const group = fixture.querySelector('paper-radio-group')!;
  await settle(group);
  const reds = () => [...group.querySelectorAll('paper-radio-button')].filter((item) => getComputedStyle(item.shadowRoot!.getElementById('offRadio')!).borderTopColor === 'rgb(221, 44, 0)').length;
  equal(form.checkValidity(), false, 'falta elegir');
  await until(() => reds() === 3, 'los tres');
  button(group, 'b').click();
  await until(() => reds() === 0, 'ninguno');
  equal(form.checkValidity(), true, 'vale');
  form.reset();
  await until(() => !group.selectedItem, 'sin elegir otra vez');
  equal(reds(), 0, 'restaurar no riñe');
  equal(form.checkValidity(), false, 'vuelve a faltar');
});

run();
