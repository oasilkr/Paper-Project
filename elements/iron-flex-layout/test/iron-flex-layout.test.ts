/** Pruebas de `iron-flex-layout` en navegador. Se abren con `test/index.html`. */
import { LitElement, css, html } from 'lit';
import {
  ironFlex,
  ironFlexAlignment,
  ironFlexFactors,
  ironFlexLayoutClasses,
  ironFlexReverse,
  ironPositioning,
  layout,
  useLayoutClasses,
} from '../iron-flex-layout.js';
import { equal, fixture, mountElement, run, settle, test } from '../../test-support/harness.js';

const style = (element: Element) => getComputedStyle(element);
const $ = (selector: string) => fixture.querySelector(selector) as HTMLElement;

test('useLayoutClasses añade los cinco módulos a la página una sola vez', async () => {
  const before = document.adoptedStyleSheets.length;
  useLayoutClasses();
  useLayoutClasses();
  equal(document.adoptedStyleSheets.length - before, 5, 'cinco hojas');
  equal(ironFlexLayoutClasses.join() === [ironFlex, ironFlexReverse, ironFlexAlignment, ironFlexFactors, ironPositioning].join(), true, 'en orden');
});

test('clases de iron-flex en la página', async () => {
  fixture.innerHTML = `<div class="layout horizontal center-center" style="width:300px;height:100px">
      <span class="flex">a</span><span class="flex-none" style="width:50px">b</span></div>
    <div class="layout vertical wrap"></div><div class="layout inline"></div>`;
  const row = $('.horizontal');
  equal(`${style(row).display} ${style(row).flexDirection} ${style(row).alignItems} ${style(row).justifyContent}`, 'flex row center center', 'fila');
  equal(Math.round($('.flex').getBoundingClientRect().width), 250, 'flex ocupa el resto');
  equal(`${style($('.vertical')).flexDirection} ${style($('.vertical')).flexWrap} ${style($('.inline')).display}`, 'column wrap inline-flex', 'columna e inline');
});

test('reverse, alineación y factores', async () => {
  fixture.innerHTML = `<div class="layout horizontal-reverse end around-justified between-aligned" style="width:600px">
      <span class="flex-2 self-baseline">a</span><span class="flex-4">b</span></div>`;
  const row = $('.layout');
  equal(
    `${style(row).flexDirection} ${style(row).alignItems} ${style(row).justifyContent} ${style(row).alignContent}`,
    'row-reverse flex-end space-around space-between',
    'contenedor',
  );
  const [a, b] = fixture.querySelectorAll('span');
  equal(`${style(a!).flexGrow} ${style(a!).alignSelf} ${style(b!).flexGrow}`, '2 baseline 4', 'hijos');
  equal(Math.round(b!.getBoundingClientRect().width / a!.getBoundingClientRect().width), 2, 'proporción');
});

test('posicionamiento', async () => {
  fixture.innerHTML = `<div class="relative" style="width:200px;height:100px"><div class="fit"></div></div>
    <div class="invisible"></div><div class="block" hidden></div><div class="scroll"></div><div class="fixed-bottom"></div>`;
  const fit = $('.fit').getBoundingClientRect();
  equal(`${fit.width} ${fit.height}`, '200 100', 'fit llena su caja');
  equal(`${style($('.invisible')).visibility} ${style($('.block')).display} ${style($('.scroll')).overflowY}`, 'hidden none auto', 'invisible, hidden, scroll');
  equal(`${style($('.fixed-bottom')).position} ${style($('.fixed-bottom')).bottom}`, 'fixed 0px', 'fixed-bottom');
});

class FlexProbe extends LitElement {
  static override styles = [
    ironFlex,
    css`
      :host { ${layout.horizontal} ${layout.centerJustified} width: 300px; }
      .grow { ${layout.flex} }
      .fixed { ${layout.flexNone} width: 40px; }
    `,
  ];

  override render() {
    return html`<span class="grow">a</span><span class="fixed">b</span><div class="layout vertical">c</div>`;
  }
}
customElements.define('flex-probe', FlexProbe);

test('fragmentos layout.* y clases dentro de un componente', async () => {
  const probe = await mountElement<FlexProbe>('flex-probe', '<flex-probe></flex-probe>');
  await settle(probe);
  equal(`${style(probe).display} ${style(probe).flexDirection} ${style(probe).justifyContent}`, 'flex row center', 'host');
  const grow = probe.shadowRoot!.querySelector('.grow')!;
  const inner = probe.shadowRoot!.querySelector('.layout')!;
  equal(`${style(grow).flexGrow} ${style(inner).display} ${style(inner).flexDirection}`, '1 flex column', 'dentro');
  equal(String(layout.fit).replace(/\s+/g, ' '), 'position: absolute; top: 0; right: 0; bottom: 0; left: 0;', 'fit');
  equal(Object.keys(layout).length, 52, 'los 52 mixins del original');
});

await run();
