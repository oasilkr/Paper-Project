/** Pruebas de `paper-card-stack` en navegador. Se abren con `test/index.html`. */
import '../paper-card-stack.js';
import type { PaperCardStack } from '../paper-card-stack.js';
import '../../paper-card/paper-card.js';
import '../../paper-button/paper-button.js';
import '../../paper-tooltip/paper-tooltip.js';
import '../../paper-page-indicator/paper-page-indicator.js';
import type { PaperPageIndicator } from '../../paper-page-indicator/paper-page-indicator.js';
import '../../paper-tabs/paper-tabs.js';
import '../../paper-tabs/paper-tab.js';
import type { PaperTabs } from '../../paper-tabs/paper-tabs.js';
import '../../paper-table/paper-table.js';
import type { PaperTable } from '../../paper-table/paper-table.js';
import { equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

const CARDS = `
  <paper-card id="uno"><div class="card-content">Uno<br />con<br />tres líneas</div></paper-card>
  <paper-card id="dos"><div class="card-content">Dos <paper-button>Ir</paper-button></div></paper-card>
  <paper-card id="tres"><div class="card-content">Tres</div></paper-card>
  <paper-card id="cuatro"><div class="card-content">Cuatro</div></paper-card>`;

async function mount(attributes = '', extra = ''): Promise<PaperCardStack> {
  fixture.innerHTML = `<paper-card-stack ${attributes}>${CARDS}${extra}</paper-card-stack>`;
  const stack = fixture.querySelector('paper-card-stack')!;
  await settle(stack);
  await wait(0);
  return stack;
}

const ids = (stack: PaperCardStack, attribute: string) =>
  stack.items.filter((card) => (attribute === 'top' ? card.classList.contains('iron-selected') : card.hasAttribute(attribute))).map((card) => card.id).join();
const visible = (card: Element) => getComputedStyle(card).visibility !== 'hidden';

test('una encima, el borde de la siguiente debajo; las demás no se ven', async () => {
  const stack = await mount('', '<paper-tooltip>Ayuda</paper-tooltip><paper-page-indicator slot="indicator" vertical></paper-page-indicator>');
  equal(stack.items.map((card) => card.id).join(), 'uno,dos,tres,cuatro', 'ni el rótulo ni el indicador son tarjetas');
  equal(`${stack.selected} ${ids(stack, 'top')} ${ids(stack, 'peek')}`, '0 uno dos', 'sin elegir, la primera; debajo, la segunda');
  equal(stack.items.map((card) => `${visible(card)}/${card.inert}`).join(' '), 'true/false true/true false/true false/true', 'se ven dos; solo la de arriba se usa');
  const [uno, dos] = stack.items as [HTMLElement, HTMLElement];
  const a = uno.getBoundingClientRect();
  const b = dos.getBoundingClientRect();
  equal(`${a.height === b.height} ${Math.round(b.bottom - a.bottom)} ${b.left > a.left} ${b.right < a.right}`, 'true 10 true true', 'misma altura; asoma 10px y entra por los lados');
  const host = stack.getBoundingClientRect();
  equal(Math.round(host.height - a.height), 10, 'el mazo deja sitio a lo que asoma');
  const tooltip = stack.querySelector('paper-tooltip')!;
  equal(tooltip.inert, false, 'el rótulo no se toca');
});

test('pasar: la de arriba se va hacia arriba y sube la de debajo', async () => {
  const stack = await mount();
  const [uno, dos] = stack.items as [HTMLElement, HTMLElement];
  stack.selectNext();
  await wait(0);
  equal(`${ids(stack, 'top')} ${ids(stack, 'peek')} ${uno.getAttribute('leaving')} ${visible(uno)}`, 'dos tres up true', 'mientras se anima, la que se va sigue a la vista');
  equal(dos.getAnimations().length > 0, true, 'la de debajo sube animada');
  await until(() => !uno.hasAttribute('leaving'), 'termina');
  equal(`${visible(uno)} ${uno.inert} ${dos.inert}`, 'false true false', 'la que se fue ya no se ve');
  stack.selectPrevious();
  await wait(0);
  equal(`${ids(stack, 'top')} ${ids(stack, 'peek')} ${ids(stack, 'leaving')}`, 'uno dos,tres tres', 'al volver, la de arriba vuelve al mazo y la de debajo se va');
  await until(() => !stack.items.some((card) => card.hasAttribute('leaving')), 'termina al volver');
  equal(`${ids(stack, 'top')} ${ids(stack, 'peek')}`, 'uno dos', 'como al principio');
  stack.selected = 3;
  stack.selected = 1;
  await wait(0);
  equal(`${ids(stack, 'top')} ${ids(stack, 'peek')}`, 'dos tres', 'un cambio encima de otro corta el anterior');
  await until(() => !stack.items.some((card) => card.hasAttribute('leaving')), 'sin restos');
  equal(stack.items.filter(visible).map((card) => card.id).join(), 'dos,tres', 'solo dos a la vista');
});

test('si la tarjeta que se va tenía el foco, pasa a la que llega', async () => {
  fixture.innerHTML = `<paper-card-stack><div><button id="b1">1</button></div><div><p>2</p><button id="b2">2</button></div><div>3</div></paper-card-stack><button id="otro">otro</button>`;
  const stack = fixture.querySelector<PaperCardStack>('paper-card-stack')!;
  await settle(stack);
  const focused = () => document.activeElement?.id || 'nada';
  fixture.querySelector<HTMLElement>('#b1')!.focus();
  stack.selectNext();
  await settle(stack);
  equal(focused(), 'b2', 'al primer control de la que llega');
  fixture.querySelector<HTMLElement>('#otro')!.focus();
  stack.selectPrevious();
  await settle(stack);
  equal(focused(), 'otro', 'el foco de fuera no se toca');
});

test('no-animation: cambia en seco', async () => {
  const stack = await mount('no-animation');
  stack.selectNext();
  await wait(0);
  equal(`${ids(stack, 'top')} ${ids(stack, 'leaving')} ${stack.items[1]!.getAnimations().length}`, 'dos  0', 'sin animar');
  stack.selected = 3;
  await wait(0);
  equal(`${ids(stack, 'top')}|${ids(stack, 'peek')}`, 'cuatro|', 'en la última no asoma nada');
});

test('wheel: un gesto pasa una tarjeta; con el indicador también, solo una', async () => {
  const stack = await mount('wheel no-animation', '<paper-page-indicator slot="indicator" vertical wheel></paper-page-indicator>');
  const spin = (deltaY: number) => {
    const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
    stack.items.find((card) => card.classList.contains('iron-selected'))!.dispatchEvent(event);
    return event.defaultPrevented;
  };
  equal(spin(80), true, 'la toma');
  await wait(0);
  equal(stack.selected, 1, 'una sola, aunque el indicador también escuche');
  spin(80);
  spin(80);
  await wait(0);
  equal(stack.selected, 1, 'el mismo gesto no pasa otra');
  await wait(500);
  spin(80);
  await wait(500);
  spin(80);
  await wait(0);
  equal(stack.selected, 3, 'otros gestos, otras');
  await wait(500);
  equal(spin(80), false, 'en la última, la rueda es de la página');
  equal(spin(-80), true, 'hacia atrás sí');
  stack.wheel = false;
  const indicator = stack.querySelector<PaperPageIndicator>('paper-page-indicator')!;
  indicator.wheel = false;
  await settle(stack);
  await settle(indicator);
  await wait(500);
  equal(spin(-80), false, 'sin wheel, nada');
});

test('indicador: sin for, el del mazo que lo contiene', async () => {
  const stack = await mount('no-animation', '<paper-page-indicator slot="indicator" vertical></paper-page-indicator>');
  const indicator = stack.querySelector<PaperPageIndicator>('paper-page-indicator')!;
  await settle(indicator);
  const dots = () => [...indicator.shadowRoot!.querySelectorAll<HTMLButtonElement>('button')];
  equal(`${dots().length} ${indicator.selectedIndex}`, '4 0', 'un punto por tarjeta');
  dots()[2]!.click();
  await wait(0);
  equal(`${stack.selected} ${ids(stack, 'top')}`, '2 tres', 'un punto lleva a su tarjeta');
  stack.selectPrevious();
  await settle(indicator);
  equal(indicator.selectedIndex, 1, 'el punto sigue al mazo');
  const box = indicator.getBoundingClientRect();
  const card = stack.items[1]!.getBoundingClientRect();
  equal(`${box.right < card.right && card.right - box.right < 24} ${Math.abs((box.top + box.bottom) / 2 - (card.top + card.bottom) / 2) < 2}`, 'true true', 'a la derecha y en medio de la tarjeta');
  equal(dots()[1]!.getAttribute('aria-selected'), 'true', 'accesible');
});

test('paper-tabs con for y attr-for-selected', async () => {
  fixture.innerHTML = `
    <paper-tabs for="mazo" attr-for-selected="name" selected="dos">
      <paper-tab name="uno">Uno</paper-tab><paper-tab name="dos">Dos</paper-tab><paper-tab name="tres">Tres</paper-tab>
    </paper-tabs>
    <paper-card-stack id="mazo" attr-for-selected="name" no-animation>
      <paper-card name="uno">Uno</paper-card><paper-card name="dos">Dos</paper-card><paper-card name="tres">Tres</paper-card>
    </paper-card-stack>`;
  const stack = fixture.querySelector('paper-card-stack')!;
  const tabs = fixture.querySelector<PaperTabs>('paper-tabs')!;
  await until(() => stack.selected === 'dos', 'las pestañas eligen');
  equal(stack.panelFor('tres')?.textContent, 'Tres', 'panelFor');
  tabs.selected = 'tres';
  await until(() => stack.selectedItem?.textContent === 'Tres', 'cambia de tarjeta');
  stack.selected = 'uno';
  await until(() => tabs.selected === 'uno', 'la pestaña sigue al mazo');
});

test('dentro del detalle de una paper-table', async () => {
  fixture.innerHTML = `
    <paper-table row-key="id">
      <paper-column key="nombre"></paper-column>
      <template slot="detail">
        <paper-card-stack wheel no-animation>
          <paper-card><div class="card-content">Inicio de [[item.nombre]]</div></paper-card>
          <paper-card><div class="card-content">Socios de [[item.nombre]]</div></paper-card>
          <paper-page-indicator slot="indicator" vertical></paper-page-indicator>
        </paper-card-stack>
      </template>
    </paper-table>`;
  const table = fixture.querySelector<PaperTable>('paper-table')!;
  table.items = [{ id: 1, nombre: 'Día' }, { id: 2, nombre: 'Mes' }];
  await until(() => table.rows.length === 2, 'filas');
  const row = table.rows[0]!;
  row.click();
  await until(() => row.querySelector('paper-card-stack') !== null, 'el detalle');
  const stack = row.querySelector('paper-card-stack')!;
  await settle(stack);
  await wait(0);
  equal(`${stack.items.length} ${stack.selectedItem?.textContent?.trim()}`, '2 Inicio de Día', 'sus tarjetas con los datos de la fila');
  const indicator = stack.querySelector<PaperPageIndicator>('paper-page-indicator')!;
  await settle(indicator);
  indicator.shadowRoot!.querySelectorAll('button')[1]!.click();
  await wait(0);
  equal(`${stack.selectedItem?.textContent?.trim()} ${row.expanded} ${table.selectedItems.length}`, 'Socios de Día true 0', 'los puntos no cierran ni eligen la fila');
  stack.items[1]!.click();
  await wait(0);
  equal(row.expanded, true, 'pulsar la tarjeta no cierra la fila');
});

void test('wheel-delay: con una pausa corta, giros seguidos pasan más tarjetas; con una larga, una sola', async () => {
  const stack = await mount('wheel no-animation wheel-delay="40"');
  const spin = () => stack.items.find((card) => card.classList.contains('iron-selected'))!.dispatchEvent(new WheelEvent('wheel', { deltaY: 80, bubbles: true, cancelable: true }));
  spin();
  await wait(90);
  spin();
  await wait(0);
  equal(stack.selected, 2, 'corta (40 ms): el giro tras una pausa de 90 ms es otro gesto');
  stack.wheelDelay = 1000;
  await settle(stack);
  await wait(1100);
  spin();
  await wait(600);
  spin();
  await wait(0);
  equal(stack.selected, 3, 'larga (1000 ms): 600 ms después sigue siendo el mismo gesto');
});

test('wheel-trap: en la última tarjeta la rueda sigue siendo del mazo', async () => {
  const stack = await mount('wheel no-animation wheel-trap');
  stack.selected = 3;
  await settle(stack);
  await wait(500);
  equal(stack.selected, 3, 'en la última');
  const event = new WheelEvent('wheel', { deltaY: 80, bubbles: true, cancelable: true });
  stack.items[3]!.dispatchEvent(event);
  equal(event.defaultPrevented, true, 'no sigue a la página');
  equal(stack.selected, 3, 'y la selección no se pierde');
  stack.wheelTrap = false;
  await wait(500);
  const free = new WheelEvent('wheel', { deltaY: 80, bubbles: true, cancelable: true });
  stack.items[3]!.dispatchEvent(free);
  equal(free.defaultPrevented, false, 'sin wheel-trap, sí');
});

test('wheel-delay vacío o inválido usa la pausa de siempre: un gesto, una tarjeta', async () => {
  const stack = await mount('wheel no-animation wheel-delay=""');
  const spin = () => stack.items.find((card) => card.classList.contains('iron-selected'))!.dispatchEvent(new WheelEvent('wheel', { deltaY: 80, bubbles: true, cancelable: true }));
  spin();
  spin();
  spin();
  await wait(0);
  equal(stack.selected, 1, 'tres giros seguidos, una sola tarjeta');
});

run();
