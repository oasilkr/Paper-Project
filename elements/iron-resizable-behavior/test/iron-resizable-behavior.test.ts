import { css, html } from 'lit';
import { equal, fixture, run, test, until, wait } from '../../test-support/harness.js';
import { IronResizableElement } from '../iron-resizable-behavior.js';
import '../../paper-dialog/paper-dialog.js';
import type { PaperDialog } from '../../paper-dialog/paper-dialog.js';
import '../../neon-animation/neon-animated-pages.js';

class XProbe extends IronResizableElement {
  static override styles = css`
    :host {
      display: block;
    }
  `;
  seen = 0;
  widths: number[] = [];
  constructor() {
    super();
    this.addEventListener('iron-resize', () => {
      this.seen++;
      this.widths.push(this.offsetWidth);
    });
  }
  override render() {
    return html`<slot></slot>`;
  }
}
customElements.define('x-probe', XProbe);

class XShell extends IronResizableElement {
  static override styles = css`
    :host {
      display: block;
    }
  `;
  override render() {
    return html`<x-probe id="inner"></x-probe>`;
  }
}
customElements.define('x-shell', XShell);

const probe = (selector: string) => fixture.querySelector<XProbe>(selector)!;

/** Deja pasar los avisos pendientes y los observadores. */
async function quiet(): Promise<void> {
  await wait(120);
}

async function mount(markup: string): Promise<void> {
  fixture.innerHTML = markup;
  await quiet();
}

const reset = (...probes: XProbe[]) => probes.forEach((one) => ((one.seen = 0), (one.widths = [])));

test('al conectarse avisa una sola vez, ya con tamaño', async () => {
  await mount('<x-probe id="a" style="width: 120px">texto</x-probe>');
  const a = probe('#a');
  equal(a.seen, 1, 'avisos');
  equal(a.widths[0], 120, 'ancho');
});

test('iron-resize no burbujea', async () => {
  await mount('<div id="box"><x-probe id="a">texto</x-probe></div>');
  let outside = 0;
  fixture.addEventListener('iron-resize', () => outside++);
  probe('#a').notifyResize();
  equal(outside, 0, 'fuera');
});

test('el antecesor avisa a sus descendientes y puede elegirlos', async () => {
  await mount('<x-probe id="p"><div><x-probe id="a">a</x-probe></div><x-probe id="b">b</x-probe></x-probe>');
  const [parent, a, b] = [probe('#p'), probe('#a'), probe('#b')];
  reset(parent, a, b);
  parent.notifyResize();
  equal(`${parent.seen} ${a.seen} ${b.seen}`, '1 1 1', 'todos');
  parent.resizerShouldNotify = (element) => element === a;
  reset(parent, a, b);
  parent.notifyResize();
  equal(`${parent.seen} ${a.seen} ${b.seen}`, '1 1 0', 'solo el elegido');
});

test('atraviesa los shadow root', async () => {
  await mount('<x-shell></x-shell>');
  const shell = fixture.querySelector<XShell>('x-shell')!;
  const inner = shell.shadowRoot!.querySelector<XProbe>('#inner')!;
  reset(inner);
  shell.notifyResize();
  equal(inner.seen, 1, 'avisado');
});

test('un antecesor que se define después recoge a los que ya estaban', async () => {
  class XLate extends IronResizableElement {
    static override styles = css`
      :host {
        display: block;
      }
    `;
    override render() {
      return html`<slot></slot>`;
    }
  }
  await mount('<x-late><x-probe id="a">a</x-probe></x-late>');
  customElements.define('x-late', XLate);
  await quiet();
  const a = probe('#a');
  reset(a);
  fixture.querySelector<XLate>('x-late')!.notifyResize();
  equal(a.seen, 1, 'avisado');
});

test('cambiar su tamaño avisa solo; el mismo tamaño, no', async () => {
  await mount('<div id="box" style="width: 200px"><x-probe id="a">a</x-probe></div>');
  const a = probe('#a');
  reset(a);
  fixture.querySelector<HTMLElement>('#box')!.style.width = '300px';
  await until(() => a.seen === 1, 'aviso');
  equal(a.widths[0], 300, 'ancho');
  fixture.querySelector<HTMLElement>('#box')!.style.color = 'red';
  await quiet();
  equal(a.seen, 1, 'sin más');
});

test('al ocultarse calla y al volver a verse avisa', async () => {
  await mount('<div id="box"><x-probe id="a">a</x-probe></div>');
  const a = probe('#a');
  const box = fixture.querySelector<HTMLElement>('#box')!;
  reset(a);
  box.style.display = 'none';
  await quiet();
  equal(a.seen, 0, 'oculto');
  box.style.display = '';
  await until(() => a.seen === 1, 'visible');
});

test('al cambiar la ventana avisa a los sueltos y, por ellos, a sus descendientes', async () => {
  await mount('<x-probe id="p"><x-probe id="a">a</x-probe></x-probe>');
  const [parent, a] = [probe('#p'), probe('#a')];
  reset(parent, a);
  window.dispatchEvent(new Event('resize'));
  equal(`${parent.seen} ${a.seen}`, '1 1', 'una vez cada uno');
});

test('al quitarlo deja de recibir avisos', async () => {
  await mount('<x-probe id="p"><x-probe id="a">a</x-probe></x-probe>');
  const [parent, a] = [probe('#p'), probe('#a')];
  a.remove();
  reset(parent, a);
  parent.notifyResize();
  window.dispatchEvent(new Event('resize'));
  equal(a.seen, 0, 'nada');
});

test('dentro de un diálogo se entera al abrirse, sin tocar el diálogo', async () => {
  await mount('<paper-dialog><div><x-probe id="a" style="width: 150px">a</x-probe></div></paper-dialog>');
  const a = probe('#a');
  const dialog = fixture.querySelector<PaperDialog>('paper-dialog')!;
  reset(a);
  dialog.open();
  await until(() => a.seen > 0, 'aviso');
  equal(a.widths.at(-1), 150, 'ancho');
  dialog.close();
  await quiet();
});

test('neon-animated-pages avisa a la página elegida y no a las ocultas', async () => {
  await mount(
    '<neon-animated-pages selected="0"><div><x-probe id="a">a</x-probe></div><div><x-probe id="b">b</x-probe></div></neon-animated-pages>',
  );
  const [a, b] = [probe('#a'), probe('#b')];
  const pages = fixture.querySelector('neon-animated-pages')!;
  reset(a, b);
  pages.selected = 1;
  await until(() => b.seen > 0, 'la nueva');
  await quiet();
  equal(a.seen, 0, 'la oculta no');
});

await run();
