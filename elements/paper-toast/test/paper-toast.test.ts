import { PaperToast } from '../paper-toast.js';
import '../paper-toast.js';
import { count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const mount = (attributes = 'text="Hola" duration="0"', content = '') =>
  mountElement<PaperToast>('paper-toast', `<paper-toast ${attributes}>${content}</paper-toast>`);
const opened = async (toast: PaperToast, action: () => void = () => toast.open()) => {
  const done = count(toast, 'iron-overlay-opened');
  action();
  await until(() => done() === 1, 'abierto');
};
const closed = async (toast: PaperToast, action: () => void = () => toast.close()) => {
  const done = count(toast, 'iron-overlay-closed');
  action();
  await until(() => done() === 1, 'cerrado');
};
const label = (toast: PaperToast) => toast.shadowRoot!.getElementById('label')!.textContent;
const near = (actual: number, expected: number, name: string) => {
  if (Math.abs(actual - expected) > 1.5) equal(actual, expected, name);
};

test('empieza oculto', async () => {
  const toast = await mount();
  equal(toast.opened, false, 'cerrado');
  equal(getComputedStyle(toast).display, 'none', 'oculto');
});

test('open lo muestra con su texto y close lo oculta al acabar la transición', async () => {
  const toast = await mount();
  await opened(toast);
  equal(label(toast), 'Hola', 'texto');
  equal(toast.classList.contains('paper-toast-open'), true, 'clase');
  equal(getComputedStyle(toast).opacity, '1', 'opaco');
  await closed(toast);
  equal(getComputedStyle(toast).display, 'none', 'oculto');
});

test('se coloca abajo a la izquierda con su margen', async () => {
  const toast = await mount();
  await opened(toast);
  const rect = toast.getBoundingClientRect();
  near(rect.left, 12, 'izquierda');
  near(rect.bottom, innerHeight - 12, 'abajo');
  await closed(toast);
});

test('fit-bottom ocupa todo el ancho', async () => {
  const toast = await mount('text="Hola" duration="0" class="fit-bottom"');
  await opened(toast);
  const rect = toast.getBoundingClientRect();
  near(rect.width, document.documentElement.clientWidth, 'ancho');
  near(rect.bottom, innerHeight, 'pegado abajo');
  await closed(toast);
});

test('fitInto lo coloca dentro de otro elemento', async () => {
  const toast = await mount('text="Hola" duration="0" class="fit-bottom"');
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:30px;top:30px;width:320px;height:200px';
  fixture.append(box);
  toast.fitInto = box;
  await opened(toast);
  const rect = toast.getBoundingClientRect();
  near(rect.left, 30, 'izquierda');
  near(rect.bottom, 230, 'abajo');
  near(rect.width, 320, 'ancho');
  await closed(toast);
});

test('se cierra solo pasado duration, sin contar como cancelado', async () => {
  const toast = await mount('text="Hola" duration="150"');
  await closed(toast, () => toast.open());
  equal(toast.canceled, false, 'no cancelado');
});

test('con duration 0, negativo o Infinity se queda', async () => {
  for (const duration of [0, -1, Infinity]) {
    const toast = await mount();
    toast.duration = duration;
    await opened(toast);
    await wait(80);
    equal(toast.opened, true, `duration ${duration}`);
    await closed(toast);
  }
});

test('el atributo opened lo abre y respeta el plazo', async () => {
  const toast = await mount('text="Hola" duration="200" opened');
  await until(() => toast.classList.contains('paper-toast-open'), 'visible');
  await until(() => !toast.opened, 'cerrado solo');
});

test('solo hay un aviso a la vez', async () => {
  fixture.innerHTML = '<paper-toast duration="0" text="A"></paper-toast><paper-toast duration="0" text="B"></paper-toast>';
  const [a, b] = fixture.querySelectorAll('paper-toast');
  await opened(a!);
  await opened(b!);
  equal(a!.opened, false, 'el primero se cierra');
  await closed(b!);
});

test('show acepta texto u opciones y anuncia', async () => {
  const toast = await mount('duration="0"');
  const texts: string[] = [];
  toast.addEventListener('iron-announce', (event) => texts.push((event as CustomEvent<{ text: string }>).detail.text));
  await opened(toast, () => toast.show('Guardado'));
  await settle(toast);
  equal(label(toast), 'Guardado', 'texto');
  toast.show({ text: 'Enviado' });
  await settle(toast);
  equal(label(toast), 'Enviado', 'texto nuevo');
  equal(texts.join(), 'Guardado,Enviado', 'anuncios');
  await closed(toast, () => toast.hide());
  equal(document.querySelectorAll('body > iron-a11y-announcer').length, 1, 'región de anuncios');
});

test('show sobre uno abierto reinicia el plazo', async () => {
  const toast = await mount('duration="400"');
  toast.show('Uno');
  await wait(250);
  toast.show('Dos');
  await wait(250);
  equal(toast.opened, true, 'sigue abierto');
  await until(() => !toast.opened, 'se cierra después');
});

test('un clic fuera no lo cierra; Escape sí', async () => {
  const toast = await mount();
  await opened(toast);
  document.body.click();
  equal(toast.opened, true, 'clic fuera');
  await closed(toast, () => key(document.body, 'keydown', 'Escape'));
  equal(toast.canceled, true, 'cancelado');
});

test('no roba el foco, y su contenido se puede usar', async () => {
  const toast = await mount('text="Hola" duration="0"', '<button>Deshacer</button>');
  const before = document.createElement('button');
  fixture.append(before);
  before.focus();
  await opened(toast);
  equal(document.activeElement, before, 'foco donde estaba');
  const clicks = count(toast.querySelector('button')!, 'click');
  toast.querySelector('button')!.click();
  equal(clicks(), 1, 'clic');
  await closed(toast);
});

test('sin transición termina igual', async () => {
  const toast = await mount();
  toast.style.setProperty('transition-duration', '0s');
  const style = document.createElement('style');
  style.textContent = 'paper-toast { transition: none !important; }';
  fixture.append(style);
  await opened(toast);
  await closed(toast);
});

const pointer = (toast: PaperToast, type: 'pointerenter' | 'pointerleave', pointerType = 'mouse') =>
  toast.dispatchEvent(new PointerEvent(type, { pointerType }));

/** Sin esperar a la transición, que dura más que estos plazos. */
const start = async (toast: PaperToast) => {
  toast.open();
  await settle(toast);
  await until(() => toast.checkVisibility(), 'a la vista');
};

test('con el puntero encima no se cierra solo; al salir, el plazo vuelve a empezar', async () => {
  const toast = await mount('text="Hola" duration="250"');
  await start(toast);
  pointer(toast, 'pointerenter');
  await wait(500);
  equal(toast.opened, true, 'espera');
  pointer(toast, 'pointerleave');
  await wait(120);
  equal(toast.opened, true, 'plazo nuevo');
  await until(() => !toast.opened, 'se cierra');
});

test('con el foco dentro no se cierra solo; ni aunque se vaya el puntero', async () => {
  const toast = await mount('text="Hola" duration="250"', '<button>Deshacer</button><button>Ver</button>');
  await start(toast);
  const [undo, view] = toast.querySelectorAll('button');
  undo!.focus();
  pointer(toast, 'pointerenter');
  pointer(toast, 'pointerleave');
  view!.focus();
  await wait(500);
  equal(toast.opened, true, 'espera');
  view!.blur();
  await until(() => !toast.opened, 'se cierra');
});

test('volver a llamar a show con el puntero encima tampoco lo cierra', async () => {
  const toast = await mount('text="Hola" duration="150"');
  await start(toast);
  pointer(toast, 'pointerenter');
  toast.show('Otro');
  await wait(350);
  equal(toast.opened, true, 'espera');
  await closed(toast);
});

test('un toque no lo deja abierto para siempre, y cerrado a mano no recuerda el puntero', async () => {
  const toast = await mount('text="Hola" duration="200"');
  await start(toast);
  pointer(toast, 'pointerenter', 'touch');
  await until(() => !toast.opened, 'toque');
  await start(toast);
  pointer(toast, 'pointerenter');
  await closed(toast);
  await start(toast);
  await until(() => !toast.opened, 'segunda vez');
});

test('salir de un aviso sin plazo no lo cierra', async () => {
  const toast = await mount();
  await opened(toast);
  pointer(toast, 'pointerenter');
  pointer(toast, 'pointerleave');
  await wait(80);
  equal(toast.opened, true, 'sigue');
  await closed(toast);
});

test('entre el texto y el contenido queda un espacio, como en el original', async () => {
  const toast = await mount('text="Hola" duration="0"', '<b>más</b>');
  await opened(toast);
  const gap = toast.querySelector('b')!.getBoundingClientRect().left - toast.shadowRoot!.getElementById('label')!.getBoundingClientRect().right;
  equal(gap > 2 && gap < 6, true, `${gap}px`);
  await closed(toast);
});

test('al cerrarse con el foco dentro, vuelve a donde estaba antes de entrar en él', async () => {
  fixture.innerHTML = '<button id="fuera">Fuera</button><paper-toast duration="0" text="Hola"><button id="dentro">Cerrar</button></paper-toast>';
  const toast = fixture.querySelector('paper-toast')!;
  const outside = fixture.querySelector<HTMLElement>('#fuera')!;
  await settle(toast);
  toast.open();
  await until(() => getComputedStyle(toast).opacity === '1', 'a la vista');
  outside.focus();
  fixture.querySelector<HTMLElement>('#dentro')!.focus();
  toast.close();
  await until(() => getComputedStyle(toast).display === 'none', 'cerrado');
  equal((document.activeElement as HTMLElement).id, 'fuera', 'el foco');
  // Si el foco no estaba en él, no se toca.
  toast.open();
  await until(() => getComputedStyle(toast).opacity === '1', 'otra vez');
  outside.blur();
  toast.close();
  await until(() => getComputedStyle(toast).display === 'none', 'cerrado otra vez');
  equal(document.activeElement, document.body, 'sin foco se queda');
});

test('cerrado antes de empezar a verse, se va del todo; abierto antes de empezar a irse, acaba de abrirse', async () => {
  const toast = await mount();
  // El retardo alarga el instante en que la transición aún no ha empezado.
  const slow = Object.assign(document.createElement('style'), { textContent: 'paper-toast { transition-delay: 0.2s !important }' });
  fixture.append(slow);
  const opening = () => toast.classList.contains('paper-toast-open');
  toast.open();
  await until(opening, 'se abre');
  await closed(toast);
  equal(getComputedStyle(toast).display, 'none', 'oculto');
  await opened(toast);
  toast.close();
  await until(() => !opening(), 'se cierra');
  await opened(toast);
  equal(getComputedStyle(toast).opacity, '1', 'a la vista');
});

run();
