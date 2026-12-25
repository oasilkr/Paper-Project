import '../paper-autocomplete.js';
import '../../paper-item/paper-item.js';
import '../../paper-item/paper-item-body.js';
import '../../paper-divider/paper-divider.js';
import '../../iron-ajax/iron-ajax.js';
import type { PaperAutocomplete } from '../paper-autocomplete.js';
import { foldText, optionLabel, optionValue } from '../paper-autocomplete.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import { count, equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

const CLIENTS = `
  <paper-item value="204560789"><paper-item-body><div>María Fernández</div><div secondary>204560789</div></paper-item-body></paper-item>
  <paper-item value="504020455"><paper-item-body><div>Owen Hernández Angulo</div><div secondary>504020455</div></paper-item-body></paper-item>
  <paper-item value="118230456"><paper-item-body><div>Carlos Ramírez</div><div secondary>118230456</div></paper-item-body></paper-item>`;

async function mount(markup: string): Promise<PaperAutocomplete> {
  fixture.innerHTML = markup;
  const box = fixture.querySelector('paper-autocomplete')!;
  await settle(box);
  await settle(field(box));
  return box;
}
const field = (box: PaperAutocomplete) => box.shadowRoot!.querySelector<PaperInput>('paper-input')!;
const input = (box: PaperAutocomplete) => field(box).shadowRoot!.querySelector('input')!;
const names = (box: PaperAutocomplete) => box.visibleOptions.map(optionLabel).join(', ');
const dropdownOpen = (box: PaperAutocomplete) =>
  until(() => {
    const dropdown = box.shadowRoot!.querySelector('iron-dropdown') as unknown as HTMLElement & { opened: boolean; _animating?: boolean };
    return box.opened && dropdown.opened && !dropdown._animating && dropdown.getAnimations({ subtree: true }).length === 0;
  }, 'sugerencias abiertas');

/** Escribe como el usuario: cambia el texto y avisa con `input`. */
async function type(box: PaperAutocomplete, text: string): Promise<void> {
  const native = input(box);
  native.value = text;
  native.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  await settle(box);
}

function press(box: PaperAutocomplete, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true, ...init });
  input(box).dispatchEvent(event);
  return event;
}

test('texto, rótulo y valor de una opción', async () => {
  equal(foldText('  María   FERNÁNDEZ '), 'maria fernandez', 'sin tildes ni mayúsculas');
  fixture.innerHTML = `<paper-item value="7" label="Siete">Otro texto</paper-item>
    <paper-item><paper-item-body><div>Ana Ruiz</div><div secondary>123</div></paper-item-body></paper-item>`;
  const [one, two] = fixture.querySelectorAll('paper-item');
  equal(`${optionLabel(one!)}|${optionValue(one!)}|${optionLabel(two!)}|${optionValue(two!)}`, 'Siete|7|Ana Ruiz|Ana Ruiz', 'label y value, o el primer renglón');
});

test('filtra al escribir, sin tildes ni mayúsculas y en cualquier renglón', async () => {
  const box = await mount(`<paper-autocomplete label="Cliente">${CLIENTS}</paper-autocomplete>`);
  input(box).focus();
  await type(box, 'fer');
  await dropdownOpen(box);
  equal(names(box), 'María Fernández', 'fer');
  await type(box, 'HERNANDEZ');
  equal(names(box), 'Owen Hernández Angulo', 'sin tilde');
  await type(box, '1182');
  equal(names(box), 'Carlos Ramírez', 'por el segundo renglón');
  await type(box, '');
  equal(box.visibleOptions.length, 3, 'vacío, todas');
  equal(`${box.value === ''} ${box.selectedItem}`, 'true null', 'nada elegido');
  box.close();
});

test('teclado: abre, marca con vuelta, Intro elige, Escape cierra; el foco no sale del campo', async () => {
  const box = await mount(`<paper-autocomplete label="Cliente">${CLIENTS}</paper-autocomplete>`);
  const changes = count(box, 'change');
  const picks: string[] = [];
  box.addEventListener('autocomplete-select', (event) => picks.push((event as CustomEvent<{ value: string }>).detail.value));
  input(box).focus();
  box.close();
  press(box, 'ArrowDown');
  await dropdownOpen(box);
  equal(box.activeItem && optionLabel(box.activeItem), 'María Fernández', 'abre y marca la primera');
  press(box, 'ArrowDown');
  press(box, 'ArrowDown');
  press(box, 'ArrowDown');
  equal(box.activeItem && optionLabel(box.activeItem), 'María Fernández', 'da la vuelta');
  press(box, 'ArrowUp');
  equal(box.activeItem && optionLabel(box.activeItem), 'Carlos Ramírez', 'hacia arriba, también');
  equal(box.activeItem!.hasAttribute('data-active'), true, 'se ve marcada');
  const enter = press(box, 'Enter');
  await settle(box);
  equal(`${enter.defaultPrevented} ${box.opened} ${box.value} ${input(box).value}`, 'true false 118230456 Carlos Ramírez', 'Intro elige');
  equal(`${changes()} ${picks.join()}`, '1 118230456', 'change y autocomplete-select');
  equal(box.shadowRoot!.activeElement, field(box), 'el foco sigue en el campo');
  press(box, 'ArrowDown');
  await dropdownOpen(box);
  equal(box.visibleOptions.length, 3, 'con lo elegido escrito, se ven todas');
  press(box, 'Escape');
  await until(() => !box.opened, 'Escape cierra');
  equal(box.text, 'Carlos Ramírez', 'cerrar no borra');
  equal(box.value, '118230456', 'Escape no cambia el valor');
});

test('Escape: abiertas, cierra; cerradas, borra; vacío, sigue su camino', async () => {
  const box = await mount(`<paper-autocomplete label="Cliente">${CLIENTS}</paper-autocomplete>`);
  const inputs = count(box, 'input');
  const changes = count(box, 'change');
  input(box).focus();
  box.value = '204560789';
  await type(box, 'mar');
  await dropdownOpen(box);
  const first = press(box, 'Escape');
  await until(() => !box.opened, 'cerradas');
  equal(`${first.defaultPrevented} ${box.text}`, 'true mar', 'la primera cierra y no borra');
  const second = press(box, 'Escape');
  await settle(box);
  equal(`${second.defaultPrevented}|${box.text}|${input(box).value}|${box.value}|${box.opened}`, 'true||||false', 'la segunda borra y no abre');
  equal(`${inputs()} ${changes()}`, '2 1', 'input al borrar; change porque cambió value');
  const third = press(box, 'Escape');
  equal(third.defaultPrevented, false, 'vacío: Escape sigue su camino');
});

test('no-escape: Escape no cierra ni borra', async () => {
  const box = await mount(`<paper-autocomplete label="Cliente" no-escape>${CLIENTS}</paper-autocomplete>`);
  input(box).focus();
  await type(box, 'mar');
  await dropdownOpen(box);
  const open = press(box, 'Escape');
  await wait(50);
  equal(`${open.defaultPrevented} ${box.opened}`, 'false true', 'sigue abierta');
  box.close();
  await until(() => !box.opened, 'cerrada');
  const closed = press(box, 'Escape');
  await settle(box);
  equal(`${closed.defaultPrevented} ${box.text}`, 'false mar', 'no borra');
});

test('un clic elige sin sacar el foco del campo', async () => {
  const box = await mount(`<paper-autocomplete label="Cliente">${CLIENTS}</paper-autocomplete>`);
  input(box).focus();
  await type(box, 'owen');
  await dropdownOpen(box);
  const item = box.visibleOptions[0]!;
  const down = new MouseEvent('mousedown', { bubbles: true, composed: true, cancelable: true });
  item.dispatchEvent(down);
  item.click();
  await settle(box);
  equal(`${down.defaultPrevented} ${box.value} ${input(box).value} ${box.opened}`, 'true 504020455 Owen Hernández Angulo false', 'elegida con el clic');
  equal(box.selectedItem, item, 'selectedItem');
  equal(item.classList.contains('iron-selected'), true, 'marcada como elegida en la lista');
});

test('sin require-selection vale lo escrito; el texto exacto de una opción la elige', async () => {
  const box = await mount(`<paper-autocomplete label="Cliente">${CLIENTS}</paper-autocomplete>`);
  input(box).focus();
  await type(box, 'Alguien nuevo');
  equal(box.value, 'Alguien nuevo', 'texto libre');
  await type(box, 'maria fernandez');
  equal(`${box.value} ${box.selectedItem && optionLabel(box.selectedItem)}`, '204560789 María Fernández', 'exacto, aunque sin tildes');
  box.close();
});

test('require-selection: lo escrito no vale y al salir se borra', async () => {
  fixture.innerHTML = `<paper-autocomplete label="Cliente" require-selection>${CLIENTS}</paper-autocomplete><paper-input id="otro"></paper-input>`;
  const box = fixture.querySelector('paper-autocomplete')!;
  await settle(box);
  await settle(field(box));
  input(box).focus();
  await type(box, 'Alguien');
  equal(box.value, '', 'sin elegir, vacío');
  (fixture.querySelector('#otro') as HTMLElement).focus();
  await settle(box);
  equal(`${box.text}|${input(box).value}|${box.opened}`, '||false', 'al salir se borra y cierra');
  box.value = '504020455';
  await settle(box);
  equal(`${box.text} ${box.value}`, 'Owen Hernández Angulo 504020455', 'value a mano escribe su rótulo');
  box.value = 'nada';
  equal(box.value, '', 'un value que no es de ninguna opción no vale');
});

test('auto-active-first, min-length, opciones deshabilitadas', async () => {
  const box = await mount(`<paper-autocomplete auto-active-first min-length="2">${CLIENTS}<paper-item value="x" disabled>Carla Desactivada</paper-item></paper-autocomplete>`);
  input(box).focus();
  await type(box, 'c');
  equal(box.opened, false, 'una letra no basta');
  await type(box, 'car');
  await dropdownOpen(box);
  equal(`${names(box)} | ${box.activeItem && optionLabel(box.activeItem)}`, 'Carlos Ramírez | Carlos Ramírez', 'la primera queda marcada; la deshabilitada no cuenta');
  press(box, 'Enter');
  await settle(box);
  equal(box.value, '118230456', 'Intro elige la primera');
});

test('grupos: títulos y divisores solo con opciones en su grupo; empty si nada coincide', async () => {
  const box = await mount(`<paper-autocomplete>
      <div id="t1">Bolsos</div>
      <paper-item>Bolso de cuero</paper-item><paper-item>Bolso de tela</paper-item>
      <paper-divider id="d1"></paper-divider>
      <div id="t2">Carteras</div>
      <paper-item>Cartera</paper-item>
      <div slot="empty">Sin resultados</div>
    </paper-autocomplete>`);
  const seen = () => ['t1', 'd1', 't2'].filter((id) => !box.querySelector(`#${id}`)!.hasAttribute('hidden')).join(' ');
  input(box).focus();
  await type(box, 'bolso');
  await dropdownOpen(box);
  equal(`${names(box)} | ${seen()}`, 'Bolso de cuero, Bolso de tela | t1', 'solo el grupo de bolsos, sin divisor');
  await type(box, 'cart');
  equal(`${names(box)} | ${seen()}`, 'Cartera | t2', 'solo el de carteras, sin divisor delante');
  await type(box, '');
  equal(seen(), 't1 d1 t2', 'sin filtro, todo');
  await type(box, 'zzz');
  const empty = box.shadowRoot!.querySelector<HTMLElement>('.empty')!;
  equal(`${box.opened} ${empty.hidden} ${box.visibleOptions.length}`, 'true false 0', 'abierta con el texto de empty');
  equal(box.options.length, 3, 'el texto de empty y los títulos no son opciones');
  box.close();
});

test('sin empty y sin coincidencias, se cierra; no-filter no oculta', async () => {
  const box = await mount(`<paper-autocomplete>${CLIENTS}</paper-autocomplete>`);
  input(box).focus();
  await type(box, 'zzz');
  equal(box.opened, false, 'cerrada');
  box.noFilter = true;
  await settle(box);
  await type(box, 'zzz');
  await dropdownOpen(box);
  equal(box.visibleOptions.length, 3, 'no-filter: todas');
  box.close();
});

test('si la lista no cabe debajo sale encima del campo, no al lado', async () => {
  const box = await mount(`<div style="position:fixed;left:8px;bottom:8px;width:200px"><paper-autocomplete label="Cliente" no-animations>${CLIENTS}</paper-autocomplete></div>`);
  input(box).focus();
  await dropdownOpen(box);
  const own = field(box).getBoundingClientRect();
  const list = box.shadowRoot!.querySelector('.popup')!.getBoundingClientRect();
  equal(`${Math.round(list.left - own.left)} ${Math.round(own.top - list.bottom)}`, '0 0', 'a la izquierda y pegada');
  box.close();
});

test('Tab cierra la lista, y mientras se cierra ya no puede quedarse con el foco', async () => {
  const box = await mount(`<paper-autocomplete label="Cliente">${CLIENTS}</paper-autocomplete>`);
  input(box).focus();
  await dropdownOpen(box);
  press(box, 'Tab');
  await settle(box);
  equal(getComputedStyle(box.shadowRoot!.querySelector('iron-dropdown')!).display === 'none', false, 'aún se ve');
  box.options[0]!.focus();
  equal(document.activeElement === box, true, 'el foco no entra en una opción');
});

test('opened-changed avisa una vez al abrir y otra al cerrar', async () => {
  const box = await mount(`<paper-autocomplete label="Cliente" no-animations>${CLIENTS}</paper-autocomplete>`);
  const told: boolean[] = [];
  box.addEventListener('opened-changed', (event) => told.push((event as CustomEvent<{ value: boolean }>).detail.value));
  input(box).focus();
  await dropdownOpen(box);
  box.close();
  await settle(box);
  equal(told.join(), 'true,false', 'avisos');
});

test('opciones que llegan después: value puesto antes, y la lista se actualiza abierta', async () => {
  const box = await mount('<paper-autocomplete value="118230456"></paper-autocomplete>');
  equal(`${box.value}|${box.text}`, '118230456|118230456', 'sin opciones todavía');
  box.insertAdjacentHTML('beforeend', CLIENTS);
  await until(() => box.text === 'Carlos Ramírez', 'rótulo al llegar la opción');
  input(box).focus();
  await type(box, 'ma');
  await dropdownOpen(box);
  box.insertAdjacentHTML('beforeend', '<paper-item value="9">Mario Gómez</paper-item>');
  await until(() => names(box) === 'María Fernández, Mario Gómez', 'filtra la nueva');
  box.close();
});

test('required: valida, en un formulario envía value; los avisos de dentro no salen', async () => {
  fixture.innerHTML = `<form><paper-autocomplete name="cliente" required error-message="Elige un cliente">${CLIENTS}</paper-autocomplete></form>`;
  const box = fixture.querySelector('paper-autocomplete')!;
  await settle(box);
  const outside = count(document, 'iron-select');
  equal(`${box.validate()} ${box.invalid} ${(box.form as HTMLFormElement).checkValidity()}`, 'false true false', 'vacío no vale');
  await settle(box);
  equal(field(box).errorMessage, 'Elige un cliente', 'mensaje');
  box.value = '204560789';
  await settle(box);
  equal(`${box.validate()} ${new FormData(box.form!).get('cliente')}`, 'true 204560789', 'con valor, vale y se envía');
  equal(outside(), 0, 'iron-select de la lista no sale');
  box.form!.reset();
  await settle(box);
  equal(`${box.value}|${box.text}`, '|', 'reset');
});

test('disabled y readonly no abren', async () => {
  const box = await mount(`<paper-autocomplete disabled>${CLIENTS}</paper-autocomplete>`);
  box.open();
  equal(box.opened, false, 'disabled');
  box.disabled = false;
  box.readonly = true;
  await settle(box);
  box.open();
  equal(box.opened, false, 'readonly');
  await wait(0);
});

const CLIENTS_URL = new URL('./clientes.json', import.meta.url).href.replace('/dist/', '/');
const PROVINCES_URL = new URL('./provincias.json', import.meta.url).href.replace('/dist/', '/');
type Ajax = HTMLElement & { requestUrl: string; lastResponse: unknown; loading: boolean };

test('iron-ajax hijo: carga una vez, cada dato es un paper-item y se filtra aquí', async () => {
  const box = await mount(`<paper-autocomplete label="Cliente" items-path="data" item-label="nombre" item-value="cedula" item-secondary="cedula">
      <iron-ajax auto url="${CLIENTS_URL}"></iron-ajax>
    </paper-autocomplete>`);
  await until(() => box.options.length === 4, 'opciones cargadas');
  const first = box.options[0]!;
  equal(`${first.getAttribute('value')}|${optionLabel(first)}|${first.querySelector('[secondary]')?.textContent}`, '204560789|María Fernández|204560789', 'valor, texto y segundo renglón');
  input(box).focus();
  await type(box, '5040');
  await dropdownOpen(box);
  equal(names(box), 'Owen Hernández Angulo', 'filtra por el segundo renglón');
  press(box, 'ArrowDown');
  press(box, 'Enter');
  await settle(box);
  equal(`${box.value} ${box.text}`, '504020455 Owen Hernández Angulo', 'elegida');
  equal(box.querySelector('iron-ajax')!.hasAttribute('hidden'), false, 'el iron-ajax no es opción ni título');
});

test('from y una lista de textos; value puesto antes de que lleguen', async () => {
  fixture.innerHTML = `<iron-ajax id="provincias" url="${PROVINCES_URL}"></iron-ajax>
    <paper-autocomplete label="Provincia" from="provincias" value="Cartago"></paper-autocomplete>`;
  const box = fixture.querySelector('paper-autocomplete')!;
  await settle(box);
  equal(box.options.length, 0, 'sin pedir, nada');
  (fixture.querySelector('#provincias') as HTMLElement & { generateRequest(): void }).generateRequest();
  await until(() => box.options.length === 7, 'llegaron');
  equal(`${box.selectedItem && optionLabel(box.selectedItem)} ${box.value}`, 'Cartago Cartago', 'la elegida, al llegar');
});

test('query-param: lo escrito va al servidor con debounce, y lo que llega no se vuelve a filtrar', async () => {
  fixture.innerHTML = `<iron-ajax id="remoto" url="${CLIENTS_URL}" params='{"tipo": "activos"}'></iron-ajax>
    <paper-autocomplete label="Cliente" from="remoto" query-param="q" debounce="80" min-length="2" items-path="data" item-label="nombre" item-value="cedula">
      <div slot="loading">Buscando…</div>
    </paper-autocomplete>`;
  const box = fixture.querySelector('paper-autocomplete')!;
  const ajax = fixture.querySelector('#remoto') as Ajax;
  await settle(box);
  await settle(field(box));
  const urls: string[] = [];
  ajax.addEventListener('request', () => urls.push(decodeURIComponent(ajax.requestUrl.split('?')[1] ?? '')));
  input(box).focus();
  await wait(150);
  equal(urls.length, 0, 'al entrar sin min-length letras no pide');
  await type(box, 'c');
  await type(box, 'ca');
  await type(box, 'car');
  await wait(30);
  equal(urls.length, 0, 'el debounce espera');
  await until(() => urls.length === 1, 'una sola petición');
  equal(urls.join(' | '), 'tipo=activos&q=car', 'con sus params y lo escrito');
  await until(() => !ajax.loading, 'respondió');
  await dropdownOpen(box);
  equal(box.visibleOptions.length, 4, 'lo del servidor, sin filtrar aquí');
  await type(box, 'x');
  await wait(150);
  equal(urls.length, 1, 'con menos de min-length no pide');
  box.close();
});

test('slot loading: se ve mientras se pide', async () => {
  fixture.innerHTML = `<iron-ajax id="lento" url="${CLIENTS_URL}"></iron-ajax>
    <paper-autocomplete from="lento" query-param="q" items-path="data" item-label="nombre"><div slot="loading">Buscando…</div></paper-autocomplete>`;
  const box = fixture.querySelector('paper-autocomplete')!;
  const ajax = fixture.querySelector('#lento') as Ajax;
  await settle(box);
  await settle(field(box));
  const seen: string[] = [];
  ajax.addEventListener('loading-changed', () => {
    void box.updateComplete.then(() => seen.push(`${ajax.loading}:${box.shadowRoot!.querySelector<HTMLElement>('.loading')!.hidden}`));
  });
  input(box).focus();
  await until(() => seen.length === 2, 'pidió y respondió');
  equal(seen.join(' '), 'true:false false:true', 'visible solo mientras carga');
  box.close();
});

await test('lo de slot="prefix" y "suffix" no se trata como título de grupo', async () => {
  const field = await mount(`<paper-autocomplete label="x"><span slot="prefix" id="p">Pre</span><paper-item>Uno</paper-item></paper-autocomplete>`);
  const prefix = field.querySelector<HTMLElement>('#p')!;
  equal(getComputedStyle(prefix).paddingLeft, '0px', 'sin el relleno de los títulos');
  equal(getComputedStyle(prefix).fontSize !== '12px', true, 'sin la letra pequeña de los títulos');
});

test('no descarga nada de los selectores de fecha: el idioma lo elige una función común', async () => {
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  equal(loaded.some((name) => name.includes('/iron-behaviors/')), true, 'se ve lo que se descarga');
  equal(loaded.filter((name) => name.includes('/paper-date-picker/')).length, 0, 'archivos de los selectores de fecha');
});

test('con desplazamiento suave, un campo que no se ve abre su lista entera al llegar a él', async () => {
  const root = document.documentElement;
  const box = await mount('<paper-autocomplete label="Cliente"><paper-item>Ana</paper-item><paper-item>Eva</paper-item></paper-autocomplete>');
  box.style.cssText = 'display:block;margin:3000px 0 2000px';
  root.style.scrollBehavior = 'smooth';
  scrollTo({ top: 0, behavior: 'instant' });
  try {
    input(box).focus();
    const list = box.shadowRoot!.querySelector<HTMLElement>('.popup')!;
    await until(() => list.getBoundingClientRect().height > 90, 'la lista');
    const { top } = box.getBoundingClientRect();
    equal(top >= 0 && top < innerHeight, true, 'el campo se ve');
  } finally {
    root.style.scrollBehavior = '';
    input(box).blur();
    fixture.innerHTML = '';
    scrollTo(0, 0);
  }
});

test('si la lista se estrecha estando abierta, vuelve bajo el campo', async () => {
  const long = 'Una opción con un texto bastante más largo que el campo donde se escribe, y que no se parte en renglones';
  const box = await mount(`<paper-autocomplete label="x" no-animations><paper-item style="white-space:nowrap">${long}</paper-item><paper-item>Eva</paper-item></paper-autocomplete>`);
  box.style.cssText = 'display:block;width:160px;margin-left:auto';
  input(box).focus();
  await dropdownOpen(box);
  const list = box.shadowRoot!.querySelector<HTMLElement>('.popup')!;
  const left = (one: Element) => one.getBoundingClientRect().left;
  await until(() => left(list) < left(box) - 20, 'la ancha se corre a la izquierda para caber');
  await type(box, 'Ev');
  await until(() => Math.abs(left(list) - left(box)) < 2, 'otra vez bajo el campo');
});

test('con la lista abierta, si el mensaje de error sale o se va, la lista sigue pegada al campo', async () => {
  const box = await mount(`<paper-autocomplete label="Cliente" error-message="Falta">${CLIENTS}</paper-autocomplete>`);
  const plain = field(box).offsetHeight;
  const gap = () => Math.round(box.shadowRoot!.querySelector('.popup')!.getBoundingClientRect().top - field(box).getBoundingClientRect().bottom);
  input(box).focus();
  await dropdownOpen(box);
  await until(() => gap() === 0, 'abierta, pegada');
  box.invalid = true;
  await until(() => field(box).offsetHeight === plain + 20, 'sale el mensaje');
  await until(() => gap() === 0, 'la lista baja con el campo');
  box.invalid = false;
  await until(() => field(box).offsetHeight === plain, 'se va');
  await until(() => gap() === 0, 'y sube');
  input(box).blur();
});

run();
