/** Pruebas de `paper-snackbar` en navegador. Se abren con `test/index.html`. */
import '../paper-snackbar.js';
import { PaperSnackbar } from '../paper-snackbar.js';
import { count, equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

const mount = async (markup: string) => {
  fixture.innerHTML = markup;
  const bars = [...fixture.querySelectorAll<PaperSnackbar>('paper-snackbar')];
  for (const bar of bars) await settle(bar);
  return bars;
};
const part = (bar: PaperSnackbar, name: string) => bar.shadowRoot!.querySelector(`[part=${name}]`) as HTMLElement | null;

test('muestra el texto; con duration se cierra solo', async () => {
  const [bar] = await mount('<paper-snackbar text="Hola" duration="150"></paper-snackbar>');
  bar!.show();
  await until(() => bar!.opened, 'abierto');
  equal(part(bar!, 'label')!.textContent, 'Hola', 'texto');
  await until(() => !bar!.opened, 'cerrado solo');
});

test('acción: emite snackbar-action y cierra', async () => {
  const [bar] = await mount('<paper-snackbar text="Archivado" action="Deshacer" duration="0"></paper-snackbar>');
  const actions = count(bar!, 'snackbar-action');
  bar!.show();
  await until(() => bar!.opened, 'abierto');
  equal(part(bar!, 'action')!.textContent!.trim(), 'Deshacer', 'botón');
  part(bar!, 'action')!.click();
  await until(() => !bar!.opened, 'cerrado');
  equal(actions(), 1, 'un aviso');
});

test('closeable: el botón cierra; sin él, no hay botón', async () => {
  const [a, b] = await mount('<paper-snackbar text="A" closeable duration="0"></paper-snackbar><paper-snackbar text="B" duration="0"></paper-snackbar>');
  equal(`${!!part(a!, 'close')} ${!!part(b!, 'close')} ${!!part(b!, 'action')}`, 'true false false', 'botones');
  equal(part(a!, 'close')!.getAttribute('aria-label'), 'Cerrar', 'nombre del botón');
  a!.show();
  await until(() => a!.opened, 'abierto');
  part(a!, 'close')!.click();
  await until(() => !a!.opened, 'cerrado');
});

test('cola: de uno en uno, en orden', async () => {
  const [a, b, c] = await mount('<paper-snackbar text="1" duration="120"></paper-snackbar><paper-snackbar text="2" duration="120"></paper-snackbar><paper-snackbar text="3" duration="120"></paper-snackbar>');
  const seen = new Set<string>();
  const sample = () => seen.add([a, b, c].map((bar) => (bar!.opened ? 1 : 0)).join(''));
  const timer = setInterval(sample, 10);
  a!.show();
  b!.show();
  c!.show();
  equal(PaperSnackbar.pending, 2, 'dos esperan');
  await until(() => c!.opened, 'llega el tercero');
  await until(() => ![a, b, c].some((bar) => bar!.opened), 'todos cerrados');
  clearInterval(timer);
  equal([...seen].filter((state) => state.split('1').length > 2).length, 0, 'nunca dos a la vez');
  equal(seen.has('100') && seen.has('010') && seen.has('001'), true, `uno tras otro (${[...seen].join(',')})`);
  equal(PaperSnackbar.pending, 0, 'cola vacía');
});

test('cerrar uno que espera lo saca de la cola; show() otra vez no lo duplica', async () => {
  const [a, b] = await mount('<paper-snackbar text="1" duration="0"></paper-snackbar><paper-snackbar text="2" duration="0"></paper-snackbar>');
  a!.show();
  await until(() => a!.opened, 'primero');
  b!.show();
  b!.show({ text: 'otro texto' });
  equal(PaperSnackbar.pending, 1, 'una vez');
  b!.hide();
  equal(PaperSnackbar.pending, 0, 'fuera de la cola');
  a!.hide();
  await until(() => !a!.opened, 'cerrado');
  await wait(100);
  equal(b!.opened, false, 'el que se canceló no sale');
});

test('duration 0 se queda abierto', async () => {
  const [bar] = await mount('<paper-snackbar text="fijo" duration="0"></paper-snackbar>');
  bar!.show();
  await until(() => bar!.opened, 'abierto');
  await wait(400);
  equal(bar!.opened, true, 'sigue');
  bar!.hide();
  await until(() => !bar!.opened, 'cerrado');
});

test('cola: si se quita el abierto de la página, sale el siguiente', async () => {
  const [a, b] = await mount('<paper-snackbar text="1" duration="0"></paper-snackbar><paper-snackbar text="2" duration="0"></paper-snackbar>');
  a!.show();
  await until(() => a!.opened, 'abierto');
  b!.show();
  equal(PaperSnackbar.pending, 1, 'espera');
  a!.remove();
  await until(() => b!.opened, 'sale el segundo');
  equal(PaperSnackbar.pending, 0, 'cola vacía');
  b!.hide();
  await until(() => !b!.opened, 'cerrado');
});

test('cola: si se quitan todos a la vez, no queda nada pendiente ni se abre ninguno', async () => {
  const [a, b, c] = await mount('<paper-snackbar text="1" duration="0"></paper-snackbar><paper-snackbar text="2" duration="0"></paper-snackbar><paper-snackbar text="3" duration="0"></paper-snackbar>');
  a!.show();
  await until(() => a!.opened, 'abierto');
  b!.show();
  c!.show();
  fixture.innerHTML = '';
  await wait(50);
  equal(`${PaperSnackbar.pending} ${b!.opened} ${c!.opened}`, '0 false false', 'limpio');
  const [d] = await mount('<paper-snackbar text="4" duration="0"></paper-snackbar>');
  d!.show();
  await until(() => d!.opened, 'uno nuevo sale');
  d!.hide();
  await until(() => !d!.opened, 'cerrado');
});

test('con el foco en su botón no se cierra solo, y al pasar de un botón a otro tampoco', async () => {
  const [bar] = await mount('<paper-snackbar text="Archivado" action="Deshacer" closeable duration="250"></paper-snackbar>');
  bar!.show();
  await until(() => bar!.opened && bar!.checkVisibility(), 'a la vista');
  await settle(bar!);
  part(bar!, 'action')!.focus();
  part(bar!, 'close')!.focus();
  await wait(500);
  equal(bar!.opened, true, 'espera');
  part(bar!, 'close')!.blur();
  await until(() => !bar!.opened, 'cerrado solo');
});

test('tras su acción, el foco vuelve a donde estaba', async () => {
  fixture.innerHTML = '<button id="fuera">Fuera</button><paper-snackbar action="Deshacer" text="Archivado"></paper-snackbar>';
  const snackbar = fixture.querySelector('paper-snackbar')!;
  const outside = fixture.querySelector<HTMLElement>('#fuera')!;
  await settle(snackbar);
  outside.focus();
  snackbar.show();
  await until(() => getComputedStyle(snackbar).opacity === '1', 'a la vista');
  const action = snackbar.shadowRoot!.querySelector('paper-button')!;
  action.focus();
  action.click();
  await until(() => getComputedStyle(snackbar).display === 'none', 'cerrada');
  equal(document.activeElement, outside, 'el foco');
});

test('en una ventana estrecha cabe entera, con su margen a los dos lados', async () => {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'width: 320px; height: 300px; border: 0';
  const map = document.querySelector('script[type=importmap]')?.outerHTML ?? '';
  frame.srcdoc = `<!doctype html>${map}<script type="module" src="${new URL('../paper-snackbar.js', import.meta.url).href}"></script>
    <paper-snackbar text="Mensaje archivado" action="Deshacer" closeable duration="0"></paper-snackbar>`;
  fixture.replaceChildren(frame);
  await until(() => frame.contentDocument?.querySelector('paper-snackbar')?.shadowRoot, 'cargada');
  const bar = frame.contentDocument!.querySelector('paper-snackbar')!;
  bar.show();
  await until(() => bar.offsetWidth > 0, 'a la vista');
  const { left, right } = bar.getBoundingClientRect();
  equal(`${Math.round(left)} ${Math.round(right)}`, '12 308', 'los lados');
});

await run();
