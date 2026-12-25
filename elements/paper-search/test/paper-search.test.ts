/** Pruebas de `paper-search`. */
import '../paper-search.js';
import type { PaperSearch } from '../paper-search.js';
import '../../paper-card/paper-card.js';
import '../../paper-item/paper-item.js';
import '../../paper-icon-button/paper-icon-button.js';
import { contrast, equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const MARKUP = `<paper-search placeholder="Buscar en el correo">
  <paper-item value="1">Facturas de enero</paper-item>
  <paper-item value="2">Reunión de equipo</paper-item>
  <paper-item value="3">Fotos de la boda</paper-item></paper-search>`;

async function mount(markup = MARKUP, width = 800) {
  fixture.innerHTML = `<div style="width:${width}px;height:300px">${markup}</div>`;
  const search = fixture.querySelector<PaperSearch>('paper-search')!;
  await settle(search);
  await wait(120);
  return search;
}

const input = (search: PaperSearch) => search.shadowRoot!.querySelector('paper-input')!.shadowRoot!.querySelector('input')!;
const type = async (search: PaperSearch, text: string) => {
  const field = input(search);
  field.focus();
  field.value = text;
  field.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, data: text }));
  await wait(150);
};
const visible = (search: PaperSearch) => [...search.querySelectorAll<HTMLElement>('paper-item')].filter((item) => !item.hidden).map((item) => item.textContent!.trim());

test('barra: con lupa delante, ayuda y sin subrayado', async () => {
  const search = await mount();
  const lead = search.querySelector<HTMLElement>('[data-search-lead]')!;
  equal(lead.getAttribute('icon'), 'paper-search:search', 'icono de lupa');
  equal(input(search).placeholder, 'Buscar en el correo', 'ayuda, y su nombre si la página no le da otro');
  const field = search.shadowRoot!.querySelector<HTMLElement>('.field')!;
  equal(Math.round(field.getBoundingClientRect().height) >= 56, true, 'altura');
});

test('la barra y su lista tienen las esquinas de paper-card, y la lista deja lo mismo arriba que abajo', async () => {
  const search = await mount(`<paper-card><div class="card-content">${MARKUP.replace('<paper-search', '<paper-search no-animations')}</div></paper-card>`);
  const corners = (element: Element) => getComputedStyle(element).borderRadius;
  const corner = corners(fixture.querySelector('paper-card')!);
  const bar = search.shadowRoot!.querySelector('.field')!;
  const list = search.shadowRoot!.querySelector('.popup')!;
  equal(corners(bar), corner, 'barra');
  input(search).focus();
  search.open();
  await until(() => list.getBoundingClientRect().height > 0, 'lista abierta');
  await settle(search);
  equal(corners(bar), `${corner} ${corner} 0px 0px`, 'barra con la lista abierta: recta por donde se unen');
  equal(corners(list), `0px 0px ${corner} ${corner}`, 'lista');
  const rows = [...search.querySelectorAll('paper-item')].map((row) => row.getBoundingClientRect());
  const { top, bottom } = list.getBoundingClientRect();
  equal(Math.round(bottom - rows.at(-1)!.bottom), Math.round(rows[0]!.top - top - list.clientTop), 'hueco de abajo, como el de arriba');
});

test('un hijo slot=prefix reemplaza la lupa', async () => {
  const search = await mount(`<paper-search><paper-icon-button slot="prefix" icon="menu" aria-label="Menú"></paper-icon-button><paper-item>Uno</paper-item></paper-search>`);
  equal(!!search.querySelector('[data-search-lead]'), false, 'sin lupa');
  equal(search.querySelectorAll('[slot=prefix]').length, 1, 'solo el del usuario');
});

test('escribir filtra las sugerencias, abre la capa y aparece el botón de borrar; borrar vacía y mantiene el foco', async () => {
  const search = await mount();
  const clear = search.querySelector<HTMLElement>('[data-search-clear]')!;
  equal(clear.hidden, true, 'sin texto, sin botón');
  await type(search, 'foto');
  equal(visible(search).join('|'), 'Fotos de la boda', 'filtra sin tildes ni mayúsculas');
  equal(clear.hidden, false, 'con texto, con botón');
  equal(!!search.shadowRoot!.querySelector('#scrim'), true, 'con capa');
  clear.click();
  await wait(150);
  equal(input(search).value, '', 'texto borrado');
  equal(clear.hidden, true, 'botón oculto');
  equal(search.matches(':focus-within'), true, 'el foco sigue en la búsqueda');
});

test('Escape cierra las sugerencias y quita la capa; no-scrim la quita siempre', async () => {
  const search = await mount();
  await type(search, 'e');
  equal(!!search.shadowRoot!.querySelector('#scrim'), true, 'capa');
  key(input(search), 'keydown', 'Escape');
  await until(() => !search.shadowRoot!.querySelector('#scrim'), 'capa cerrada');
  const plain = await mount(MARKUP.replace('<paper-search', '<paper-search no-scrim'));
  await type(plain, 'e');
  equal(!!plain.shadowRoot!.querySelector('#scrim'), false, 'sin capa');
});

test('pantalla completa en ventanas estrechas: ocupa la ventana, volver la cierra', async () => {
  const search = await mount(MARKUP.replace('<paper-search', `<paper-search fullscreen-below="${innerWidth + 400}"`));
  input(search).focus();
  await until(() => search.hasAttribute('fullscreen-active'), 'a pantalla completa');
  const box = search.getBoundingClientRect();
  equal(`${Math.round(box.width)} ${Math.round(box.height)}`, `${document.documentElement.clientWidth} ${document.documentElement.clientHeight}`, 'toda la ventana');
  const back = search.querySelector<HTMLElement>('[data-search-lead]')!;
  equal(back.getAttribute('icon'), 'paper-search:arrow-back', 'botón de volver');
  let seen = 0;
  search.addEventListener('search-back', () => seen++);
  back.click();
  await until(() => !search.hasAttribute('fullscreen-active'), 'vuelve');
  equal(seen, 1, 'avisa');
  const wide = await mount(MARKUP.replace('<paper-search', '<paper-search fullscreen-below="100"'));
  input(wide).focus();
  await wait(100);
  equal(wide.hasAttribute('fullscreen-active'), false, 'ancha: acoplada');
});

test('con la capa puesta, la barra queda por encima: el clic que da el foco no cae en la capa', async () => {
  const search = await mount();
  input(search).focus();
  search.open();
  await until(() => search.opened && !!search.shadowRoot!.getElementById('scrim'), 'capa puesta');
  await wait(30);
  const box = search.shadowRoot!.querySelector('paper-input')!.getBoundingClientRect();
  const root = search.shadowRoot!;
  const scrim = root.getElementById('scrim')!;
  const hit = root.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  equal(!!hit && hit !== scrim && root.querySelector('paper-input')!.contains(hit), true, 'bajo el puntero está la barra, no la capa');
  const bar = root.querySelector('paper-input')!;
  equal(Number(getComputedStyle(bar).zIndex) > Number(getComputedStyle(scrim).zIndex), true, 'la barra tiene más z-index que la capa');
  equal(getComputedStyle(scrim).position, 'fixed', 'la capa sigue cubriendo la ventana');
});

test('la ayuda se lee bien sobre la barra: 4,5 a 1; y el color del tema manda', async () => {
  const search = await mount();
  const help = () => getComputedStyle(input(search), '::placeholder').color;
  const ratio = contrast(input(search), '::placeholder');
  equal(ratio >= 4.5, true, `${help()}: ${ratio.toFixed(2)}`);
  search.style.setProperty('--secondary-text-color', 'rgb(1, 2, 3)');
  equal(help(), 'rgb(1, 2, 3)', 'tema');
  search.style.setProperty('--paper-input-container-color', 'rgb(4, 5, 6)');
  equal(help(), 'rgb(4, 5, 6)', 'color propio');
});

test('el texto y los iconos quedan a media altura de la barra, también con otra altura y con botones', async () => {
  const buttons = '<paper-icon-button slot="prefix" icon="menu" aria-label="Menú"></paper-icon-button><paper-icon-button slot="suffix" icon="mic" aria-label="Voz"></paper-icon-button>';
  const cases = {
    normal: MARKUP,
    alta: MARKUP.replace('<paper-search', '<paper-search style="--paper-search-height:72px"'),
    baja: MARKUP.replace('<paper-search', '<paper-search style="--paper-search-height:44px"'),
    botones: MARKUP.replace('</paper-search>', `${buttons}</paper-search>`),
  };
  for (const [name, markup] of Object.entries(cases)) {
    const search = await mount(markup);
    const middle = (element: Element) => {
      const box = element.getBoundingClientRect();
      return box.top + box.height / 2;
    };
    const bar = search.shadowRoot!.querySelector('.field')!;
    const pieces = [input(search), ...[...search.querySelectorAll('[slot="prefix"], [slot="suffix"]')].filter((one) => one.checkVisibility())];
    equal(pieces.map((one) => Math.round(Math.abs(middle(one) - middle(bar)))).filter((off) => off > 1).join(), '', name);
  }
});

test('el botón de borrar sale siempre que haya texto: puesto de entrada, por código o elegido', async () => {
  const search = await mount('<paper-search value="hola"><paper-item>Uno</paper-item></paper-search>');
  const clear = () => !search.querySelector<HTMLElement>('[data-search-clear]')!.hidden;
  equal(clear(), true, 'de entrada');
  search.value = '';
  await settle(search);
  equal(clear(), false, 'vaciado por código');
  search.value = 'Uno';
  await settle(search);
  equal(clear(), true, 'puesto por código');
  search.querySelector<HTMLElement>('[data-search-clear]')!.click();
  await settle(search);
  equal(`${search.value}|${clear()}`, '|false', 'al pulsarlo');
  input(search).focus();
  search.open();
  await wait(100);
  search.querySelector<HTMLElement>('paper-item')!.click();
  await until(() => search.value === 'Uno', 'elegida');
  await settle(search);
  equal(clear(), true, 'al elegir');
});

test('a pantalla completa, a volver se llega con el tabulador, y lo pulsan Intro y Espacio', async () => {
  for (const pressed of ['Enter', ' ']) {
    const search = await mount(`<paper-search fullscreen-below="${window.innerWidth + 100}"><paper-item>Uno</paper-item></paper-search>`);
    const lead = search.querySelector<HTMLElement>('[data-search-lead]')!;
    equal(lead.tabIndex, -1, 'la lupa no es una parada');
    let backs = 0;
    search.addEventListener('search-back', () => backs++);
    input(search).focus();
    await wait(100);
    equal(lead.tabIndex, 0, 'volver sí');
    lead.focus();
    await wait(50);
    equal(`${document.activeElement === lead} ${search.hasAttribute('fullscreen-active')}`, 'true true', 'con el foco, sigue abierta');
    key(lead, 'keydown', pressed);
    await wait(100);
    equal(`${backs} ${search.hasAttribute('fullscreen-active')} ${lead.tabIndex}`, '1 false -1', `«${pressed}» la cierra`);
  }
});

run();
