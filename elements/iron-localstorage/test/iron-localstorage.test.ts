/** Pruebas de `iron-localstorage` en navegador. Se abren con `test/index.html`. */
import '../iron-localstorage.js';
import '../../paper-input/paper-input.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-tabs/paper-tabs.js';
import type { IronLocalstorage } from '../iron-localstorage.js';
import { count, equal, fixture, mountElement, run, settle, test, wait } from '../../test-support/harness.js';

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

await run();
