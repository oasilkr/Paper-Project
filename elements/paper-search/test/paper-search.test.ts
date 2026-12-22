/** Pruebas de `paper-search`. */
import '../paper-search.js';
import type { PaperSearch } from '../paper-search.js';
import '../../paper-item/paper-item.js';
import '../../paper-icon-button/paper-icon-button.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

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

test('barra: pastilla con lupa delante, ayuda y sin subrayado', async () => {
  const search = await mount();
  const lead = search.querySelector<HTMLElement>('[data-search-lead]')!;
  equal(lead.getAttribute('icon'), 'paper-search:search', 'icono de lupa');
  equal(input(search).placeholder, 'Buscar en el correo', 'ayuda');
  const field = search.shadowRoot!.querySelector<HTMLElement>('.field')!;
  equal(parseInt(getComputedStyle(field).borderRadius) >= 28, true, 'pastilla');
  equal(Math.round(field.getBoundingClientRect().height) >= 56, true, 'altura');
  equal(search.getAttribute('aria-label'), 'Buscar en el correo', 'nombre');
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

/** Luminancia de un `rgb(…)`. */
const light = (color: string) => {
  const [r, g, b] = color.match(/\d+/g)!.map((part) => {
    const value = Number(part) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

test('la ayuda se lee bien sobre la barra: 4,5 a 1; y el color del tema manda', async () => {
  const search = await mount();
  const help = () => getComputedStyle(input(search), '::placeholder').color;
  const back = getComputedStyle(search.shadowRoot!.querySelector('.field')!).backgroundColor;
  equal((light(back) + 0.05) / (light(help()) + 0.05) >= 4.5, true, `${help()} sobre ${back}`);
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

run();
