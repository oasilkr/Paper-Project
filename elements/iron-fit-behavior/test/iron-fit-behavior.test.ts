import { IronFitBehavior } from '../iron-fit-behavior.js';
import { equal, fixture, mountElement, run, test } from '../../test-support/harness.js';
import { html } from 'lit';

class TestFit extends IronFitBehavior {
  override render() {
    return html`<slot></slot>`;
  }
}
customElements.define('test-fit', TestFit);

const BOX = 'display:block;width:100px;height:50px';
const mount = (style = BOX, attributes = '') =>
  mountElement<TestFit>('test-fit', `<test-fit style="${style}" ${attributes}></test-fit>`);
const near = (actual: number, expected: number, label: string) => {
  if (Math.abs(actual - expected) > 1.5) equal(actual, expected, label);
};
const container = async (style = 'position:fixed;left:40px;top:60px;width:300px;height:200px') => {
  const box = document.createElement('div');
  box.style.cssText = style;
  fixture.append(box);
  return box;
};

test('sin alineación, fit() centra en la ventana', async () => {
  const element = await mount();
  element.fit();
  const rect = element.getBoundingClientRect();
  near(rect.left, (innerWidth - 100) / 2, 'izquierda');
  near(rect.top, (innerHeight - 50) / 2, 'arriba');
});

test('fitInto centra dentro de otro elemento', async () => {
  const element = await mount();
  element.fitInto = await container();
  element.fit();
  const rect = element.getBoundingClientRect();
  near(rect.left, 40 + 100, 'izquierda');
  near(rect.top, 60 + 75, 'arriba');
});

test('limita el tamaño al de la ventana', async () => {
  const element = await mount('display:block;width:5000px;height:5000px;overflow:auto');
  element.fit();
  const rect = element.getBoundingClientRect();
  near(rect.width, innerWidth, 'ancho');
  near(rect.height, innerHeight, 'alto');
});

test('lo que ya fija el CSS no se toca', async () => {
  const element = await mount(`${BOX};position:fixed;top:7px;left:9px`);
  element.fit();
  const rect = element.getBoundingClientRect();
  near(rect.top, 7, 'arriba');
  near(rect.left, 9, 'izquierda');
});

test('horizontal-align y vertical-align colocan respecto de positionTarget', async () => {
  const element = await mount(BOX, 'horizontal-align="right" vertical-align="bottom"');
  element.positionTarget = await container();
  element.fit();
  const rect = element.getBoundingClientRect();
  near(rect.right, 340, 'derecha');
  near(rect.bottom, 260, 'abajo');
});

test('los desplazamientos y el margen se respetan', async () => {
  const element = await mount(`${BOX};margin:10px`, 'horizontal-align="left" vertical-align="top" vertical-offset="20" horizontal-offset="5"');
  element.positionTarget = await container();
  element.fit();
  const rect = element.getBoundingClientRect();
  near(rect.left, 40 + 5 + 10, 'izquierda');
  near(rect.top, 60 + 20 + 10, 'arriba');
});

test('no-overlap no tapa el objetivo', async () => {
  const element = await mount(BOX, 'horizontal-align="left" vertical-align="top" no-overlap');
  const target = await container('position:fixed;left:150px;top:150px;width:40px;height:30px');
  element.positionTarget = target;
  element.fit();
  const a = element.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  equal(a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top, false, 'sin solape');
});

test('dynamic-align elige el lado que cabe', async () => {
  const element = await mount(BOX, 'horizontal-align="left" vertical-align="top" dynamic-align');
  element.positionTarget = await container('position:fixed;right:0;bottom:0;width:20px;height:20px');
  element.fit();
  const rect = element.getBoundingClientRect();
  equal(rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1, true, 'dentro de la ventana');
});

test('dynamic-align, si no cabe por ningún lado pero sí en la ventana, lo corre lo justo', async () => {
  const height = innerHeight - 40;
  const element = await mount(`width:100px;height:${height}px`, 'horizontal-align="left" vertical-align="top" dynamic-align');
  element.positionTarget = await container(`position:fixed;left:0;top:${innerHeight * 0.3}px;width:20px;height:20px`);
  element.fit();
  near(element.getBoundingClientRect().height, height, 'entero');
  near(element.getBoundingClientRect().bottom, innerHeight, 'hasta el borde de abajo');
  // Más cerca de abajo que de arriba, cuelga hacia arriba: hasta el borde de arriba.
  element.positionTarget = await container(`position:fixed;left:0;top:${innerHeight * 0.7}px;width:20px;height:20px`);
  element.refit();
  near(element.getBoundingClientRect().height, height, 'entero también');
  near(element.getBoundingClientRect().top, 0, 'hasta el borde de arriba');
});

test('dynamic-align no lo corre encima de aquello de lo que se separa', async () => {
  const height = innerHeight - 40;
  const element = await mount(`width:100px;height:${height}px`, 'horizontal-align="left" vertical-align="top" vertical-offset="20" dynamic-align');
  const target = await container(`position:fixed;left:0;top:${innerHeight / 3}px;width:20px;height:20px`);
  element.positionTarget = target;
  element.fit();
  near(element.getBoundingClientRect().top, target.getBoundingClientRect().bottom, 'debajo, sin taparlo');
});

test('resetFit devuelve los estilos propios; refit sigue los cambios', async () => {
  const element = await mount(BOX, 'horizontal-align="left" vertical-align="top"');
  const target = await container();
  element.positionTarget = target;
  element.fit();
  target.style.left = '80px';
  element.refit();
  near(element.getBoundingClientRect().left, 80, 'sigue al objetivo');
  element.resetFit();
  equal(element.style.left, '', 'sin left');
  equal(element.style.width, '100px', 'conserva lo suyo');
});

test('expand-sizing-target-for-scrollbars suma el grosor de la barra', async () => {
  const sheet = document.createElement('style');
  sheet.textContent = '.bars::-webkit-scrollbar { width: 20px; height: 20px; background: #ccc; }';
  const measure = async (attributes: string) => {
    const element = await mount('display:block;overflow:auto', `class="bars" horizontal-align="left" vertical-align="top" ${attributes}`);
    fixture.append(sheet);
    // Al limitar el alto aparece la barra vertical.
    element.innerHTML = '<div style="width:100px;height:900px"></div>';
    element.positionTarget = await container('position:fixed;left:40px;top:60px;width:10px;height:10px');
    element.fitInto = window;
    element.refit();
    return parseFloat(element.style.maxWidth);
  };
  const plain = await measure('');
  const expanded = await measure('expand-sizing-target-for-scrollbars');
  near(expanded - plain, 20, 'el límite crece lo que mide la barra');
});

run();
