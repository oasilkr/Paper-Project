import { LitElement } from 'lit';
import { IronScrollTargetMixin, type IronScrollTarget } from '../iron-scroll-target-behavior.js';
import { equal, fixture, mountElement, run, test, until, wait } from '../../test-support/harness.js';

class Watcher extends IronScrollTargetMixin(LitElement) implements IronScrollTarget {
  seen = 0;
  override _scrollHandler(): void {
    this.seen++;
  }
}
customElements.define('x-watcher', Watcher);

const box = (id: string) =>
  `<div id="${id}" style="width: 100px; height: 100px; overflow: auto"><div style="width: 400px; height: 400px"></div></div>`;
const mount = (markup: string) => mountElement<Watcher>('x-watcher', markup);

test('sin indicar nada atiende a la página', async () => {
  const watcher = await mount('<x-watcher></x-watcher><div style="height: 3000px"></div>');
  equal(watcher.scrollTarget === document.documentElement, true, 'destino');
  watcher.scroll({ top: 50 });
  await until(() => watcher.seen > 0, 'aviso');
  equal(watcher._scrollTop, 50, 'posición');
  equal(watcher._scrollTargetHeight, innerHeight, 'alto');
  watcher._scrollTop = 0;
  await wait(100);
});

test('por id, aunque venga después en la página', async () => {
  const watcher = await mount(`<x-watcher scroll-target="abajo"></x-watcher>${box('abajo')}`);
  const target = fixture.querySelector<HTMLElement>('#abajo')!;
  equal(watcher.scrollTarget === target, true, 'destino');
  await wait(60);
  target.scrollTop = 30;
  await until(() => watcher.seen > 0, 'aviso');
  equal(watcher._scrollTop, 30, 'posición');
  equal(watcher._scrollTargetWidth, 100, 'ancho');
});

test('por id: puede llegar mucho después, y cambiarse por otro', async () => {
  const watcher = await mount('<x-watcher scroll-target="tarde"></x-watcher>');
  await wait(60);
  const arrive = async () => {
    fixture.querySelector('#tarde')?.remove();
    fixture.insertAdjacentHTML('beforeend', box('tarde'));
    await wait(20);
    watcher.seen = 0;
    fixture.querySelector('#tarde')!.scrollTop = 30;
  };
  await arrive();
  await until(() => watcher.seen > 0, 'atiende al que llegó');
  await arrive();
  await until(() => watcher.seen > 0, 'y al que lo sustituye');
});

test('por referencia; al cambiar deja el anterior', async () => {
  const watcher = await mount(`<x-watcher></x-watcher>${box('a')}${box('b')}`);
  const a = fixture.querySelector<HTMLElement>('#a')!;
  const b = fixture.querySelector<HTMLElement>('#b')!;
  watcher.scrollTarget = a;
  watcher.scrollTarget = b;
  a.scrollTop = 10;
  await wait(100);
  equal(watcher.seen, 0, 'el anterior ya no');
  b.scrollTop = 10;
  await until(() => watcher.seen > 0, 'el nuevo sí');
});

test('scroll solo cambia lo que se le dice; las dos formas', async () => {
  const watcher = await mount(`<x-watcher scroll-target="c"></x-watcher>${box('c')}`);
  watcher.scroll(20, 30);
  equal(`${watcher._scrollLeft},${watcher._scrollTop}`, '20,30', 'dos números');
  watcher.scroll({ top: 40 });
  equal(`${watcher._scrollLeft},${watcher._scrollTop}`, '20,40', 'solo arriba');
  watcher._scrollLeft = 5;
  equal(`${watcher._scrollLeft},${watcher._scrollTop}`, '5,40', 'propiedad');
});

test('se puede dejar de escuchar, y fuera de la página no escucha', async () => {
  const watcher = await mount(`<x-watcher scroll-target="d"></x-watcher>${box('d')}`);
  const target = fixture.querySelector<HTMLElement>('#d')!;
  watcher.toggleScrollListener(false);
  target.scrollTop = 10;
  await wait(100);
  equal(watcher.seen, 0, 'apagado');
  watcher.toggleScrollListener(true);
  watcher.remove();
  target.scrollTop = 20;
  await wait(100);
  equal(watcher.seen, 0, 'fuera');
  fixture.prepend(watcher);
  target.scrollTop = 30;
  await until(() => watcher.seen > 0, 'de vuelta');
});

test('un destino que no existe no rompe nada', async () => {
  const watcher = await mount('<x-watcher scroll-target="nada"></x-watcher>');
  equal(watcher.scrollTarget, null, 'sin destino');
  equal(watcher._scrollTop, 0, 'posición');
  watcher.scroll({ top: 10 });
});

await run();
