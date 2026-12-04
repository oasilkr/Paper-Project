import type { PaperDialog } from '../paper-dialog.js';
import '../paper-dialog.js';
import '../../paper-tabs/paper-tabs.js';
import '../../neon-animation/neon-animation.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const mount = (attributes = '', before = '') =>
  mountElement<PaperDialog>('paper-dialog', `${before}<paper-dialog ${attributes}><h2>Título</h2><p>Texto</p></paper-dialog>`);
const $ = (id: string) => fixture.querySelector<HTMLElement>(`#${id}`)!;
const opened = async (dialog: PaperDialog, action: () => void = () => dialog.open()) => {
  const done = count(dialog, 'iron-overlay-opened');
  action();
  await until(() => done() === 1, 'abierto');
};
const closed = async (dialog: PaperDialog, action: () => void = () => dialog.close()) => {
  const done = count(dialog, 'iron-overlay-closed');
  action();
  await until(() => done() === 1, 'cerrado');
};
/** Nombres de las animaciones en marcha sobre el diálogo, por lo que animan. */
const animated = (dialog: PaperDialog) =>
  [...new Set(dialog.getAnimations().flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes().flatMap(Object.keys)))]
    .filter((name) => name === 'opacity' || name === 'transform')
    .sort()
    .join();
const running = async (dialog: PaperDialog, action: () => void) => {
  action();
  await until(() => dialog.getAnimations().length > 0, 'sin animación');
  return animated(dialog);
};
const BUTTON = '<button id="go">Abrir</button>';

test('sin animación abre y cierra al momento', async () => {
  const dialog = await mount();
  await opened(dialog);
  equal(dialog.getAnimations().length, 0, 'ninguna');
  equal(dialog.getAttribute('role'), 'dialog', 'papel');
  await closed(dialog);
  equal(dialog.style.display, 'none', 'oculto');
});

test('entry-animation y exit-animation se reproducen antes de avisar', async () => {
  const dialog = await mount('entry-animation="scale-up-animation" exit-animation="fade-out-animation"');
  const done = count(dialog, 'iron-overlay-opened');
  equal(await running(dialog, () => dialog.open()), 'transform', 'entrada');
  equal(done(), 0, 'aún no');
  await until(() => done() === 1, 'abierto');
  equal(dialog.getAnimations().length, 0, 'sin restos');
  const gone = count(dialog, 'iron-overlay-closed');
  equal(await running(dialog, () => dialog.close()), 'opacity', 'salida');
  equal(dialog.style.display, '', 'visible mientras sale');
  await until(() => gone() === 1, 'cerrado');
  equal(dialog.style.display, 'none', 'oculto');
});

test('animation elige las dos con un valor y manda sobre los nombres', async () => {
  const dialog = await mount('animation="scale" entry-animation="fade-in-animation"');
  equal(await running(dialog, () => dialog.open()), 'transform', 'crece');
  await until(() => dialog.getAnimations().length === 0, 'fin');
  equal(await running(dialog, () => dialog.close()), 'transform', 'encoge');
  await until(() => dialog.style.display === 'none', 'oculto');
  dialog.animation = 'slide-down';
  equal(await running(dialog, () => dialog.open()), 'opacity,transform', 'desliza y funde');
  await closed(dialog);
});

test('animationConfig también vale, y animation="none" lo apaga todo', async () => {
  const dialog = await mount();
  dialog.animationConfig = { entry: [{ name: 'fade-in-animation' }], exit: [{ name: 'fade-out-animation' }] };
  equal(await running(dialog, () => dialog.open()), 'opacity', 'configurada');
  await closed(dialog);
  dialog.animation = 'none';
  await settle(dialog);
  await opened(dialog);
  equal(dialog.getAnimations().length, 0, 'ninguna');
  await closed(dialog);
});

test('cerrar a media entrada no lo deja a medias; una animación inexistente tampoco', async () => {
  const dialog = await mount('animation="scale"');
  await running(dialog, () => dialog.open());
  await closed(dialog);
  equal([dialog.opened, dialog.style.display, dialog.getAnimations().length].join(), 'false,none,0', 'cerrado');
  const odd = await mount('entry-animation="no-existe-animation"');
  await opened(odd);
  await closed(odd);
});

test('for: un clic en ese elemento lo abre, y repetirlo no lo cancela', async () => {
  const dialog = await mount('for="go"', BUTTON);
  const canceled = count(dialog, 'iron-overlay-canceled');
  await opened(dialog, () => $('go').click());
  $('go').click();
  await wait(20);
  equal([dialog.opened, canceled()].join(), 'true,0', 'sigue');
  await closed(dialog, () => document.body.click());
  equal(canceled(), 1, 'fuera sí');
});

test('for admite varios, uno añadido después, y no los deshabilitados', async () => {
  const dialog = await mount('for="uno dos"', '<button id="uno" disabled>1</button>');
  $('uno').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  equal(dialog.opened, false, 'deshabilitado');
  fixture.insertAdjacentHTML('beforeend', '<button id="dos"><span id="hijo">2</span></button>');
  await opened(dialog, () => $('hijo').click());
  await closed(dialog);
});

test('for: con alineación se coloca junto al que se pulsó', async () => {
  const buttons = '<div style="display:flex;gap:150px;padding:20px"><button id="a">A</button><button id="b">B</button></div>';
  const dialog = await mount('for="a b" no-overlap horizontal-align="left" vertical-align="top" style="margin:0;width:120px"', buttons);
  await opened(dialog, () => $('a').click());
  const gap = (id: string) => {
    const target = $(id).getBoundingClientRect();
    const box = dialog.getBoundingClientRect();
    return `${Math.round(box.left - target.left)},${Math.round(box.top - target.bottom)}`;
  };
  equal(gap('a'), '0,0', 'bajo el primero');
  $('b').click();
  await until(() => gap('b') === '0,0', `bajo el segundo: ${gap('b')}`);
  await closed(dialog);
});

test('for: el botón que confirma un diálogo puede abrir el siguiente', async () => {
  await mount('id="first"', '');
  fixture.innerHTML = '<paper-dialog id="first"><button id="next" dialog-confirm>Seguir</button></paper-dialog><paper-dialog id="second" for="next"><p>Dos</p></paper-dialog>';
  const first = $('first') as PaperDialog;
  const second = $('second') as PaperDialog;
  await settle(first);
  await opened(first);
  const done = count(second, 'iron-overlay-opened');
  await closed(first, () => $('next').click());
  await until(() => done() === 1, 'segundo');
  equal(first.closingReason?.confirmed, true, 'primero confirmado');
  await closed(second);
});

test('al quitarlo deja de escuchar', async () => {
  const dialog = await mount('for="go"', BUTTON);
  dialog.remove();
  $('go').click();
  equal(dialog.opened, false, 'suelto');
});

test('un cambio de tamaño durante la entrada se corrige al terminar', async () => {
  const dialog = await mount('animation="fade"');
  const done = count(dialog, 'iron-overlay-opened');
  await running(dialog, () => dialog.open());
  dialog.querySelector('p')!.style.height = '300px';
  await until(() => done() === 1, 'abierto');
  await until(() => {
    const box = dialog.getBoundingClientRect();
    return Math.abs(box.y + box.height / 2 - innerHeight / 2) <= 1;
  }, 'centrado');
  await closed(dialog);
});

test('pestañas y páginas dentro de un diálogo funcionan sin estilos ni clases', async () => {
  const dialog = await mountElement<PaperDialog>(
    'paper-dialog',
    `<paper-dialog style="width: 400px"><h2>Título</h2>
       <paper-tabs selected="0" for="vistas"><paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab></paper-tabs>
       <neon-animated-pages id="vistas" animation="slide-left">
         <neon-animatable><div style="height: 40px">Primera</div></neon-animatable>
         <neon-animatable><div style="height: 100px">Segunda</div></neon-animatable>
       </neon-animated-pages>
       <div class="buttons"><button dialog-dismiss>Cerrar</button></div></paper-dialog>`,
  );
  await opened(dialog);
  const tabs = dialog.querySelector('paper-tabs')!;
  const pages = dialog.querySelector('neon-animated-pages')!;
  const buttons = dialog.querySelector<HTMLElement>('.buttons')!;
  await until(() => String(pages.selected) === '0', 'la página sigue a la pestaña');
  equal(Math.round(tabs.getBoundingClientRect().width), 400, 'pestañas a todo el ancho');
  equal(pages.offsetHeight, 100, 'alto de las páginas');
  equal(buttons.getBoundingClientRect().top >= pages.getBoundingClientRect().bottom - 1, true, 'botones debajo');
  const top = tabs.getBoundingClientRect().top;
  const done = count(pages, 'neon-animation-finish');
  tabs.selected = 1;
  await settle(pages);
  equal(getComputedStyle(pages).overflow, 'clip', 'no se sale al deslizar');
  await until(() => done() === 1, 'fin');
  equal(tabs.getBoundingClientRect().top, top, 'las pestañas no se mueven');
  await closed(dialog);
});

run();
