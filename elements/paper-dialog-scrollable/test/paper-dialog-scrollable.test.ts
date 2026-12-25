import type { PaperDialog } from '../../paper-dialog/paper-dialog.js';
import type { PaperDialogScrollable } from '../paper-dialog-scrollable.js';
import '../../paper-dialog/paper-dialog.js';
import '../paper-dialog-scrollable.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const lines = (total: number) => Array.from({ length: total }, (_, i) => `<p>Línea ${i}</p>`).join('');
const markup = (content: string) =>
  `<paper-dialog><h2>Título</h2><paper-dialog-scrollable>${content}</paper-dialog-scrollable><div class="buttons"><button>Vale</button></div></paper-dialog>`;
const mount = async (content = lines(40)) => {
  const dialog = await mountElement<PaperDialog>('paper-dialog', markup(content));
  const scrollable = dialog.querySelector('paper-dialog-scrollable')!;
  await settle(scrollable);
  return { dialog, scrollable };
};
const opened = async (dialog: PaperDialog) => {
  const done = count(dialog, 'iron-overlay-opened');
  dialog.open();
  await until(() => done() === 1, 'abierto');
};
const close = async (dialog: PaperDialog) => {
  const done = count(dialog, 'iron-overlay-closed');
  dialog.close();
  await until(() => done() === 1, 'cerrado');
};
const state = (element: PaperDialogScrollable) =>
  ['can-scroll', 'is-scrolled', 'scrolled-to-bottom'].filter((name) => element.classList.contains(name)).join();
const dividers = (element: PaperDialogScrollable) =>
  [getComputedStyle(element, '::before').content, getComputedStyle(element, '::after').content]
    .map((content) => (content === 'none' || content === 'normal' ? '-' : '+'))
    .join('');

test('en un diálogo es lo que se limita: cabe en la ventana y se desplaza dentro', async () => {
  const { dialog, scrollable } = await mount();
  equal(scrollable.classList.contains('no-padding'), true, 'sin relleno exterior');
  equal(dialog.sizingTarget === scrollable.scrollTarget, true, 'sizingTarget');
  equal(scrollable.dialogElement === dialog, true, 'dialogElement');
  await opened(dialog);
  const box = dialog.getBoundingClientRect();
  equal(box.top >= 23 && box.bottom <= innerHeight - 23, true, `cabe: ${box.top} ${box.bottom} ${innerHeight}`);
  const target = scrollable.scrollTarget;
  equal(target.scrollHeight > target.clientHeight, true, 'desplazable');
  equal(getComputedStyle(target).paddingLeft, '24px', 'relleno interior');
  await close(dialog);
});

test('si el diálogo tiene su propio alto máximo, se encoge la zona y no se desplaza el diálogo', async () => {
  for (const limit of ['300px', '50vh', '50%']) {
    const { dialog, scrollable } = await mount();
    dialog.style.maxHeight = limit;
    await opened(dialog);
    const box = dialog.getBoundingClientRect();
    const buttons = dialog.querySelector('.buttons')!.getBoundingClientRect();
    equal(dialog.scrollHeight - dialog.clientHeight, 0, `${limit}: el diálogo no se desplaza`);
    equal(buttons.bottom <= box.bottom + 0.5, true, `${limit}: los botones, a la vista (${buttons.bottom} ${box.bottom})`);
    equal(scrollable.scrollTarget.scrollHeight > scrollable.scrollTarget.clientHeight, true, `${limit}: la zona sí`);
    equal(Math.round(box.height), limit === '300px' ? 300 : Math.round(innerHeight / 2), `${limit}: llega a su alto`);
    await close(dialog);
  }
});

test('las líneas están al abrir y siguen al desplazamiento', async () => {
  const { dialog, scrollable } = await mount();
  await opened(dialog);
  await until(() => state(scrollable) === 'can-scroll', `al abrir: ${state(scrollable)}`);
  equal(dividers(scrollable), '-+', 'solo abajo');
  scrollable.scrollTarget.scrollTop = 30;
  await until(() => state(scrollable) === 'can-scroll,is-scrolled', 'en medio');
  equal(dividers(scrollable), '++', 'las dos');
  scrollable.scrollTarget.scrollTop = 100000;
  await until(() => state(scrollable) === 'can-scroll,is-scrolled,scrolled-to-bottom', 'al final');
  equal(dividers(scrollable), '+-', 'solo arriba');
  await close(dialog);
});

test('con poco texto no hay líneas, y al añadir aparecen', async () => {
  const { dialog, scrollable } = await mount(lines(1));
  await opened(dialog);
  await wait(50);
  equal(dividers(scrollable), '--', 'ninguna');
  scrollable.insertAdjacentHTML('beforeend', lines(40));
  await until(() => dividers(scrollable) === '-+', `crece: ${state(scrollable)}`);
  const box = dialog.getBoundingClientRect();
  await until(() => dialog.getBoundingClientRect().bottom <= innerHeight - 23, `se recoloca: ${box.bottom}`);
  await close(dialog);
});

test('cambiar solo un texto también se nota', async () => {
  const { dialog, scrollable } = await mount('<p>corto</p>');
  await opened(dialog);
  scrollable.querySelector('p')!.firstChild!.textContent = 'palabra '.repeat(2000);
  await until(() => scrollable.classList.contains('can-scroll'), 'crece');
  await close(dialog);
});

test('con mucho texto y nada que enfocar, Tab llega a la zona para desplazarla', async () => {
  const { dialog, scrollable } = await mount();
  await opened(dialog);
  const zone = scrollable.scrollTarget as HTMLElement & { ariaLabelledByElements?: readonly Element[] | null };
  const look = () => `${zone.getAttribute('tabindex')} ${zone.getAttribute('role')} ${zone.ariaLabelledByElements?.[0]?.textContent}`;
  await until(() => look() === '0 group Título', 'es una parada, con el nombre del diálogo');
  scrollable.insertAdjacentHTML('beforeend', '<button>Uno</button>');
  await until(() => look() === 'null null undefined', 'con algo dentro no hace falta');
  scrollable.lastElementChild!.remove();
  await until(() => look() === '0 group Título', 'otra vez');
  scrollable.innerHTML = '<p>corto</p>';
  await until(() => look() === 'null null undefined', 'cabe entero');
  await close(dialog);
});

test('si es el primero o el último no pone esa línea', async () => {
  const dialog = await mountElement<PaperDialog>('paper-dialog', `<paper-dialog><paper-dialog-scrollable>${lines(40)}</paper-dialog-scrollable></paper-dialog>`);
  const scrollable = dialog.querySelector('paper-dialog-scrollable')!;
  await opened(dialog);
  await until(() => scrollable.classList.contains('can-scroll'), 'desplazable');
  scrollable.scrollTarget.scrollTop = 30;
  await until(() => scrollable.classList.contains('is-scrolled'), 'desplazado');
  equal(dividers(scrollable), '--', 'sin líneas');
  await close(dialog);
});

test('fuera de un diálogo llena su caja', async () => {
  fixture.innerHTML = `<section style="display:flex;flex-direction:column;height:200px"><div>Cabecera</div><paper-dialog-scrollable style="flex:1">${lines(30)}</paper-dialog-scrollable><div>Pie</div></section>`;
  const scrollable = fixture.querySelector('paper-dialog-scrollable')!;
  await settle(scrollable);
  const target = scrollable.scrollTarget;
  equal(target.classList.contains('fit'), true, 'fit');
  equal(target.offsetHeight, scrollable.offsetHeight, 'alto');
  await until(() => dividers(scrollable) === '-+', 'línea inferior');
  scrollable.style.setProperty('--divider-color', 'rgb(1, 2, 3)');
  equal(getComputedStyle(scrollable, '::after').backgroundColor, 'rgb(1, 2, 3)', 'color');
});

test('con una caja de por medio, dialogElement señala el diálogo', async () => {
  const dialog = await mountElement<PaperDialog>('paper-dialog', `<paper-dialog><div><paper-dialog-scrollable>${lines(40)}</paper-dialog-scrollable></div></paper-dialog>`);
  const scrollable = dialog.querySelector('paper-dialog-scrollable')!;
  await settle(scrollable);
  equal(dialog.sizingTarget === dialog, true, 'sin señalar');
  scrollable.dialogElement = dialog;
  equal(dialog.sizingTarget === scrollable.scrollTarget, true, 'señalado, sin volver a insertarlo');
  equal(scrollable.scrollTarget.classList.contains('fit'), false, 'sin fit');
});

test('al quitarlo el diálogo recupera su límite, y al volver lo cede', async () => {
  const { dialog, scrollable } = await mount();
  scrollable.remove();
  equal(dialog.sizingTarget === dialog, true, 'recuperado');
  await opened(dialog);
  dialog.insertBefore(scrollable, dialog.querySelector('.buttons'));
  equal(dialog.sizingTarget === scrollable.scrollTarget, true, 'cedido');
  await until(() => dialog.getBoundingClientRect().bottom <= innerHeight - 23, 'cabe');
  await close(dialog);
});

run();
