/** Pruebas de `iron-pages` en navegador. Se abren con `test/index.html`. */
import '../iron-pages.js';
import '../../paper-tabs/paper-tabs.js';
import '../../paper-tooltip/paper-tooltip.js';
import '../../iron-resizable-behavior/iron-resizable-behavior.js';
import type { IronPages } from '../iron-pages.js';
import type { PaperTabs } from '../../paper-tabs/paper-tabs.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const shown = (pages: Element) =>
  [...pages.children].filter((child) => getComputedStyle(child).display !== 'none').map((child) => child.id).join();

test('solo se ve la página elegida', async () => {
  const pages = await mountElement<IronPages>(
    'iron-pages',
    '<iron-pages selected="1"><div id="a">A</div><div id="b">B</div><div id="c">C</div></iron-pages>',
  );
  equal(shown(pages), 'b', 'la segunda');
  equal(getComputedStyle(pages).display, 'block', 'es un bloque');
  pages.selectNext();
  await settle(pages);
  equal(shown(pages), 'c', 'selectNext');
  pages.selectNext();
  await settle(pages);
  equal(shown(pages), 'a', 'da la vuelta');
  pages.selectPrevious();
  await settle(pages);
  equal(shown(pages), 'c', 'selectPrevious');
});

test('sin selección no se ve ninguna; fallback-selection elige una', async () => {
  const pages = await mountElement<IronPages>('iron-pages', '<iron-pages><div id="a">A</div><div id="b">B</div></iron-pages>');
  equal(shown(pages), '', 'ninguna');
  pages.fallbackSelection = 1;
  pages.selected = 'nada';
  await settle(pages);
  equal(shown(pages), 'b', 'la de reserva');
});

test('attr-for-selected: elige por nombre', async () => {
  const pages = await mountElement<IronPages>(
    'iron-pages',
    '<iron-pages attr-for-selected="name" selected="dos"><div id="a" name="uno"></div><div id="b" name="dos"></div></iron-pages>',
  );
  equal(shown(pages), 'b', 'por nombre');
  pages.select('uno');
  await settle(pages);
  equal(shown(pages), 'a', 'select()');
});

test('pulsar una página no cambia la selección', async () => {
  const pages = await mountElement<IronPages>(
    'iron-pages',
    '<iron-pages selected="0"><div id="a">A</div><div id="b">B</div></iron-pages>',
  );
  const changes = count(pages, 'selected-changed');
  (pages.children[0] as HTMLElement).click();
  await settle(pages);
  equal(`${pages.selected} ${changes()}`, '0 0', 'sigue igual');
});

test('un rótulo entre las páginas no es una página ni se oculta', async () => {
  const pages = await mountElement<IronPages>(
    'iron-pages',
    '<iron-pages selected="1"><div id="a">A</div><paper-tooltip id="t" for="a">Hola</paper-tooltip><div id="b">B</div></iron-pages>',
  );
  equal(pages.items.map((item) => item.id).join(), 'a,b', 'dos páginas');
  equal(shown(pages), 't,b', 'la elegida y el rótulo');
});

test('paper-tabs for: cambia de página y las enlaza', async () => {
  await mountElement<PaperTabs>(
    'paper-tabs',
    `<paper-tabs selected="0" for="p"><paper-tab id="t1">Uno</paper-tab><paper-tab id="t2">Dos</paper-tab></paper-tabs>
     <iron-pages id="p" selected="0"><div id="a">A</div><div id="b">B</div></iron-pages>`,
  );
  const tabs = fixture.querySelector('paper-tabs') as PaperTabs;
  const pages = fixture.querySelector('iron-pages') as IronPages;
  (fixture.querySelector('#t2') as HTMLElement).click();
  await settle(tabs);
  await until(() => shown(pages) === 'b', 'la segunda página');
  const page = fixture.querySelector('#b')!;
  equal(page.getAttribute('role'), 'tabpanel', 'es un panel');
  equal(fixture.querySelector('#t2')!.getAttribute('aria-controls'), 'b', 'la pestaña la controla');
});

test('al cambiar, avisa iron-resize dentro de la página nueva, no en las ocultas', async () => {
  const pages = await mountElement<IronPages>(
    'iron-pages',
    `<iron-pages selected="0">
       <div id="a"><iron-pages-probe id="pa"></iron-pages-probe></div>
       <div id="b"><iron-pages-probe id="pb"></iron-pages-probe></div>
     </iron-pages>`,
  );
  await wait(50);
  const a = count(fixture.querySelector('#pa')!, 'iron-resize');
  const b = count(fixture.querySelector('#pb')!, 'iron-resize');
  pages.selected = 1;
  await settle(pages);
  await wait(80);
  equal(`${a()} ${b() > 0}`, '0 true', 'solo la nueva');
});

/* Un elemento mínimo que escucha avisos de tamaño. */
import { IronResizableMixin } from '../../iron-resizable-behavior/iron-resizable-behavior.js';
if (!customElements.get('iron-pages-probe')) {
  customElements.define('iron-pages-probe', class extends IronResizableMixin(HTMLElement) {});
}

await run();
