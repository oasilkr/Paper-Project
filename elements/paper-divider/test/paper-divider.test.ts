import '../paper-divider.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-item/paper-item.js';
import '../../paper-item/paper-icon-item.js';
import '../../paper-card/paper-card.js';
import '../../iron-icons/iron-icons.js';
import { LitElement } from 'lit';
import type { PaperDivider } from '../paper-divider.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import { equal, fixture, run, settle, test } from '../../test-support/harness.js';

async function mount<T extends Element>(markup: string, selector: string): Promise<T> {
  fixture.innerHTML = markup;
  const found = fixture.querySelector(selector) as T;
  for (const one of fixture.querySelectorAll('*')) if (one instanceof LitElement) await settle(one);
  return found;
}
const box = (element: Element) => element.getBoundingClientRect();

test('horizontal: 1 px a todo el ancho, role separator', async () => {
  const divider = await mount<PaperDivider>('<div style="width:300px"><paper-divider></paper-divider></div>', 'paper-divider');
  equal(`${box(divider).width} ${box(divider).height}`, '300 1', 'medidas');
  equal(`${divider.getAttribute('role')} ${divider.getAttribute('aria-orientation')}`, 'separator horizontal', 'aria');
  equal(divider.hasAttribute('tabindex'), false, 'no recibe el foco');
  equal(getComputedStyle(divider).borderTopColor, 'rgba(0, 0, 0, 0.12)', 'color por defecto');
});

test('vertical: se estira en una fila flexible y cambia aria-orientation', async () => {
  const divider = await mount<PaperDivider>(
    '<div style="display:flex;align-items:center;height:40px"><span>a</span><paper-divider vertical></paper-divider><span>b</span></div>',
    'paper-divider',
  );
  equal(`${box(divider).width} ${box(divider).height}`, '1 40', 'medidas');
  const [a, b] = fixture.querySelectorAll('span');
  equal(`${box(divider).left - box(a!).right} ${box(b!).left - box(divider).right}`, '8 8', 'aire a los lados');
  equal(divider.getAttribute('aria-orientation'), 'vertical', 'aria');
  divider.vertical = false;
  await settle(divider);
  equal(divider.getAttribute('aria-orientation'), 'horizontal', 'vuelve');
});

test('vertical en una línea de texto: tiene alto', async () => {
  const divider = await mount<PaperDivider>('<p style="font-size:16px">uno <paper-divider vertical></paper-divider> dos</p>', 'paper-divider');
  equal(box(divider).height >= 16, true, 'alto de una línea');
});

test('inset: empieza donde el texto de un paper-icon-item', async () => {
  const list = await mount<PaperListbox>(
    `<paper-listbox style="width:320px">
      <paper-icon-item><iron-icon slot="item-icon" icon="icons:inbox"></iron-icon>Entrada</paper-icon-item>
      <paper-divider inset></paper-divider>
      <paper-icon-item><iron-icon slot="item-icon" icon="icons:send"></iron-icon>Enviados</paper-icon-item>
    </paper-listbox>`,
    'paper-listbox',
  );
  const divider = list.querySelector('paper-divider')!;
  const item = list.querySelector('paper-icon-item')!;
  const text = [...item.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())!;
  const range = document.createRange();
  range.selectNodeContents(text);
  equal(Math.round(box(divider).left - box(list).left), Math.round(range.getBoundingClientRect().left - box(list).left), 'mismo inicio');
  equal(Math.round(box(divider).right), Math.round(box(list).right), 'llega al final');
});

test('en paper-listbox no es una fila: ni se elige ni recibe el foco', async () => {
  const list = await mount<PaperListbox>(
    `<paper-listbox selected="1">
      <paper-item>Uno</paper-item>
      <paper-divider></paper-divider>
      <paper-item>Dos</paper-item>
      <div role="separator"></div>
      <paper-item>Tres</paper-item>
    </paper-listbox>`,
    'paper-listbox',
  );
  equal(list.items.length, 3, 'tres filas');
  equal(list.selectedItem?.textContent, 'Dos', 'el índice 1 es la segunda fila');
  const divider = list.querySelector('paper-divider')!;
  equal(`${divider.getAttribute('role')} ${divider.hasAttribute('aria-orientation')}`, 'presentation false', 'una lista solo admite opciones');
  list.before(divider);
  equal(`${divider.getAttribute('role')} ${divider.getAttribute('aria-orientation')}`, 'separator horizontal', 'fuera de ella, separa');
  list.querySelector('paper-item')!.after(divider);
  const items = list.querySelectorAll('paper-item');
  items[0]!.focus();
  items[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
  await settle(list);
  equal(document.activeElement?.textContent, 'Dos', 'la flecha salta el divisor');
});

test('en paper-card separa contenido y acciones a todo el ancho', async () => {
  const card = await mount<HTMLElement>(
    '<paper-card style="width:280px"><div class="card-content">Texto</div><paper-divider></paper-divider><div class="card-actions">Acciones</div></paper-card>',
    'paper-card',
  );
  const divider = card.querySelector('paper-divider')!;
  equal(`${Math.round(box(divider).width)}`, `${Math.round(box(card).width)}`, 'todo el ancho');
});

test('role ajeno y variables', async () => {
  const divider = await mount<PaperDivider>(
    '<paper-divider role="presentation" style="--paper-divider-color:red;--paper-divider-width:3px"></paper-divider>',
    'paper-divider',
  );
  equal(divider.getAttribute('role'), 'presentation', 'respeta role');
  equal(divider.hasAttribute('aria-orientation'), false, 'sin aria-orientation');
  equal(`${getComputedStyle(divider).borderTopColor} ${box(divider).height}`, 'rgb(255, 0, 0) 3', 'variables');
});

run();
