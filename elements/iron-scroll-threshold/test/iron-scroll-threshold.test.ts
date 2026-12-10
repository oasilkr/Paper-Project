/** Pruebas de `iron-scroll-threshold` en navegador. Se abren con `test/index.html`. */
import '../iron-scroll-threshold.js';
import type { IronScrollThreshold } from '../iron-scroll-threshold.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const tall = (n = 50) => Array.from({ length: n }, (_, i) => `<div style="height: 40px">${i}</div>`).join('');

async function region(attributes = ''): Promise<IronScrollThreshold> {
  const element = await mountElement<IronScrollThreshold>(
    'iron-scroll-threshold',
    `<iron-scroll-threshold style="height: 200px" ${attributes}>${tall()}</iron-scroll-threshold>`,
  );
  await wait(20);
  return element;
}

test('se desplaza él mismo y, arriba de entrada, avisa del límite superior', async () => {
  const element = await region();
  equal(getComputedStyle(element).overflowY, 'auto', 'overflow auto');
  equal(`${element.upperTriggered} ${element.lowerTriggered}`, 'true false', 'arriba');
  equal(element.hasAttribute('upper-triggered'), true, 'reflejado');
});

test('al llegar abajo avisa una vez; clearTriggers vuelve a vigilar', async () => {
  const element = await region();
  const lower = count(element, 'lower-threshold');
  element.scrollTop = element.scrollHeight;
  await until(() => lower() === 1, 'lower-threshold');
  element.scrollTop -= 10;
  await wait(250);
  equal(lower(), 1, 'una sola vez');
  element.append(...new DOMParser().parseFromString(tall(), 'text/html').body.children);
  element.clearTriggers();
  equal(element.lowerTriggered, false, 'limpio');
  element.scrollTop = element.scrollHeight;
  await until(() => lower() === 2, 'de nuevo');
});

test('los avisos están limitados a uno cada 200 ms', async () => {
  const element = await region();
  element.clearTriggers();
  const lower = count(element, 'lower-threshold');
  element.scrollTop = element.scrollHeight;
  await wait(60);
  equal(lower(), 0, 'aún no');
  await until(() => lower() === 1, 'después sí');
});

test('un límite a 0 no avisa', async () => {
  const element = await region('lower-threshold="0"');
  const lower = count(element, 'lower-threshold');
  element.scrollTop = element.scrollHeight;
  await wait(260);
  equal(lower(), 0, 'nada');
});

test('horizontal', async () => {
  const element = await mountElement<IronScrollThreshold>(
    'iron-scroll-threshold',
    '<iron-scroll-threshold horizontal style="width: 200px"><div style="width: 2000px; height: 20px"></div></iron-scroll-threshold>',
  );
  await wait(20);
  const lower = count(element, 'lower-threshold');
  element.scrollLeft = 2000;
  await until(() => lower() === 1, 'al final a la derecha');
});

test('scroll-target: vigila otro elemento y no se desplaza él', async () => {
  fixture.innerHTML = `<div id="box" style="height: 150px; overflow: auto">${tall()}</div><iron-scroll-threshold scroll-target="box"></iron-scroll-threshold>`;
  const element = fixture.querySelector('iron-scroll-threshold') as IronScrollThreshold;
  await settle(element);
  await wait(20);
  equal(element.hasAttribute('data-scroller'), false, 'sin overflow propio');
  const lower = count(element, 'lower-threshold');
  const box = fixture.querySelector('#box')!;
  box.scrollTop = box.scrollHeight;
  await until(() => lower() === 1, 'del otro');
});

await run();
