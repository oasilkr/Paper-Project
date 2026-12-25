/** Pruebas de `iron-localstorage` en navegador. Se abren con `test/index.html`. */
import '../iron-localstorage.js';
import '../../paper-input/paper-input.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-tabs/paper-tabs.js';
import type { IronLocalstorage } from '../iron-localstorage.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const KEY = 'iron-localstorage-prueba';
const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

async function store(attributes = '', before?: string | null): Promise<IronLocalstorage> {
  localStorage.removeItem(KEY);
  if (before != null) localStorage.setItem(KEY, before);
  return mountElement<IronLocalstorage>('iron-localstorage', `<iron-localstorage name="${KEY}" ${attributes}></iron-localstorage>`);
}

test('carga lo guardado como JSON y avisa', async () => {
  localStorage.setItem(KEY, '{"a":1}');
  let loaded = 0;
  fixture.addEventListener('iron-localstorage-load', () => loaded++, { once: true });
  const element = await store('', '{"a":1}');
  equal(JSON.stringify(element.value), '{"a":1}', 'objeto');
  equal(loaded, 1, 'iron-localstorage-load');
});

test('sin nada guardado: null y load-empty', async () => {
  let empty = 0;
  fixture.addEventListener('iron-localstorage-load-empty', () => empty++, { once: true });
  const element = await store();
  equal(`${element.value} ${empty}`, 'null 1', 'vacío');
});

test('al cambiar value se guarda una vez; null borra', async () => {
  const element = await store();
  element.value = { b: 2 };
  element.value = { b: 3 };
  await frame();
  equal(localStorage.getItem(KEY), '{"b":3}', 'guardado');
  element.value = null;
  await frame();
  equal(localStorage.getItem(KEY), null, 'borrado');
});

test('use-raw y auto-save-disabled', async () => {
  const element = await store('use-raw auto-save-disabled', 'hola');
  equal(element.value, 'hola', 'texto tal cual');
  element.value = 'adiós';
  await frame();
  equal(localStorage.getItem(KEY), 'hola', 'no guarda solo');
  element.save();
  equal(localStorage.getItem(KEY), 'adiós', 'save()');
});

test('un valor ilegible da null y errorMessage', async () => {
  const element = await store('', '{roto');
  equal(`${element.value} ${Boolean(element.errorMessage)}`, 'null true', 'con aviso');
});

test('otra pestaña cambia la clave: se recarga', async () => {
  const element = await store('', '1');
  const changes = count(element, 'value-changed');
  localStorage.setItem(KEY, '5');
  window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
  equal(`${element.value} ${changes()}`, '5 1', 'recargado');
});

test('for: guarda lo que se escribe y lo devuelve', async () => {
  localStorage.setItem(KEY, '"Ana"');
  fixture.innerHTML = `<paper-input id="c" label="Nombre"></paper-input><iron-localstorage name="${KEY}" for="c"></iron-localstorage>`;
  const input = fixture.querySelector('paper-input') as HTMLElement & { value: string };
  const element = fixture.querySelector('iron-localstorage') as IronLocalstorage;
  await settle(element);
  await settle(input as never);
  equal(input.value, 'Ana', 'devuelto');
  const inner = input.shadowRoot!.querySelector('input')!;
  inner.value = 'Bea';
  inner.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  await frame();
  equal(localStorage.getItem(KEY), '"Bea"', 'guardado al escribir');
});

test('for: casillas por checked y pestañas por selected', async () => {
  localStorage.setItem(KEY, 'true');
  localStorage.setItem(`${KEY}-2`, '2');
  fixture.innerHTML = `<paper-checkbox id="c"></paper-checkbox><iron-localstorage name="${KEY}" for="c"></iron-localstorage>
    <paper-tabs id="t" selected="0"><paper-tab>A</paper-tab><paper-tab>B</paper-tab><paper-tab>C</paper-tab></paper-tabs>
    <iron-localstorage name="${KEY}-2" for="t"></iron-localstorage>`;
  const [a, b] = fixture.querySelectorAll('iron-localstorage') as unknown as IronLocalstorage[];
  await settle(a!);
  await settle(b!);
  await wait(20);
  const box = fixture.querySelector('paper-checkbox') as HTMLElement & { checked: boolean };
  const tabs = fixture.querySelector('paper-tabs') as HTMLElement & { selected: unknown };
  equal(`${box.checked} ${tabs.selected}`, 'true 2', 'devueltos');
  box.click();
  (fixture.querySelectorAll('paper-tab')[0] as HTMLElement).click();
  await frame();
  equal(`${localStorage.getItem(KEY)} ${localStorage.getItem(`${KEY}-2`)}`, 'false 0', 'guardados');
  localStorage.removeItem(`${KEY}-2`);
});

test('for con property de varias palabras: oye su aviso, que va con guiones', async () => {
  localStorage.setItem(KEY, '[0]');
  fixture.innerHTML = `<paper-listbox id="l" multi><paper-item>A</paper-item><paper-item>B</paper-item></paper-listbox>
    <iron-localstorage name="${KEY}" for="l" property="selectedValues"></iron-localstorage>`;
  const element = fixture.querySelector('iron-localstorage') as IronLocalstorage;
  const list = fixture.querySelector('paper-listbox') as HTMLElement & { selectedValues: unknown[]; select(value: unknown): void };
  await settle(element);
  await wait(20);
  equal(JSON.stringify(list.selectedValues), '[0]', 'devuelto');
  list.select(1);
  await frame();
  equal(localStorage.getItem(KEY), '[0,1]', 'guardado');
});

test('for: un control que se define después recibe lo guardado, no lo pisa', async () => {
  localStorage.setItem(KEY, 'true');
  const name = `prueba-tarde-${Date.now()}`;
  fixture.innerHTML = `<${name} id="c"></${name}><iron-localstorage name="${KEY}" for="c"></iron-localstorage>`;
  const element = fixture.querySelector('iron-localstorage') as IronLocalstorage;
  await settle(element);
  customElements.define(
    name,
    class extends HTMLElement {
      checked = false;
    },
  );
  await wait(20);
  const late = fixture.querySelector(name) as HTMLElement & { checked: boolean };
  equal(`${late.checked} ${localStorage.getItem(KEY)}`, 'true true', 'devuelto a checked');
  late.checked = false;
  late.dispatchEvent(new Event('change'));
  await frame();
  equal(localStorage.getItem(KEY), 'false', 'guardado');
});

test('for: si apunta a otro mientras el primero no está definido, se queda con el nuevo', async () => {
  localStorage.setItem(KEY, 'true');
  const name = `prueba-olvidada-${Date.now()}`;
  fixture.innerHTML = `<${name} id="a"></${name}><paper-checkbox id="b"></paper-checkbox><iron-localstorage name="${KEY}" for="a"></iron-localstorage>`;
  const element = fixture.querySelector('iron-localstorage') as IronLocalstorage;
  await settle(element);
  element.for = 'b';
  await settle(element);
  customElements.define(name, class extends HTMLElement {});
  await wait(20);
  (fixture.querySelector('paper-checkbox') as HTMLElement).click();
  await frame();
  equal(localStorage.getItem(KEY), 'false', 'guarda el de ahora');
});

test('for: el control puede llegar después, o cambiarse por otro', async () => {
  localStorage.setItem(KEY, '"Ana"');
  fixture.innerHTML = `<iron-localstorage name="${KEY}" for="c"></iron-localstorage>`;
  await settle(fixture.querySelector('iron-localstorage') as IronLocalstorage);
  const make = () => Object.assign(document.createElement('paper-input'), { id: 'c' }) as HTMLElement & { value: string };
  const one = make();
  fixture.append(one);
  await until(() => one.value === 'Ana', 'el que llegó después lo recibe');
  one.value = 'Bea';
  await frame();
  await until(() => localStorage.getItem(KEY) === '"Bea"', 'y lo guarda');
  const two = make();
  one.replaceWith(two);
  await until(() => two.value === 'Bea', 'el que lo cambió, también');
});

await run();
