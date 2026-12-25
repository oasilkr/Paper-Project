/** Pruebas de `paper-avatar` en navegador. Se abren con `test/index.html`. */
import '../paper-avatar.js';
import { colorOf, initialsOf, type PaperAvatar } from '../paper-avatar.js';
import '../../paper-badge/paper-badge.js';
import '../../paper-item/paper-icon-item.js';
import '../../iron-icons/iron-icons.js';
import { contrast, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const mount = (markup: string) => mountElement<PaperAvatar>('paper-avatar', markup);
const disc = (avatar: PaperAvatar) => avatar.shadowRoot!.querySelector('.disc') as HTMLElement;

test('iniciales y color de un nombre: siempre los mismos', async () => {
  equal(initialsOf('Ana Mora'), 'AM', 'dos palabras');
  equal(initialsOf('  diego   soto vargas '), 'DV', 'primera y última');
  equal(initialsOf('marta'), 'M', 'una');
  equal(initialsOf(''), '', 'vacío');
  equal(initialsOf(null), '', 'nulo');
  equal(colorOf('Ana Mora'), colorOf(' ana mora '), 'sin importar mayúsculas ni espacios');
  equal(/^#[0-9a-f]{6}$/.test(colorOf('Luis')), true, 'un color');
});

test('muestra las iniciales con el nombre, y el nombre es el accesible', async () => {
  const avatar = await mount('<paper-avatar name="Ana Mora"></paper-avatar>');
  equal(avatar.shadowRoot!.querySelector('.initials')!.textContent, 'AM', 'iniciales');
  equal(`${avatar.getAttribute('role')} ${avatar.getAttribute('aria-label')}`, 'img Ana Mora', 'role y nombre');
  equal(getComputedStyle(disc(avatar)).backgroundColor !== 'rgba(0, 0, 0, 0)', true, 'con color');
  avatar.name = 'Luis Pérez';
  await avatar.updateComplete;
  equal(`${avatar.shadowRoot!.querySelector('.initials')!.textContent} ${avatar.getAttribute('aria-label')}`, 'LP Luis Pérez', 'cambia');
});

test('tamaño, forma y color propios', async () => {
  const avatar = await mount('<paper-avatar name="Ana Mora" size="64" square color="rgb(0, 0, 0)"></paper-avatar>');
  const box = avatar.getBoundingClientRect();
  equal(`${Math.round(box.width)} ${Math.round(box.height)}`, '64 64', 'lado');
  equal(getComputedStyle(disc(avatar)).backgroundColor, 'rgb(0, 0, 0)', 'color propio');
  equal(getComputedStyle(disc(avatar)).borderRadius === '50%', false, 'cuadrado: no es un círculo');
  avatar.square = false;
  await avatar.updateComplete;
  equal(getComputedStyle(disc(avatar)).borderRadius, '50%', 'círculo');
});

test('foto, y si no carga vuelve a las iniciales', async () => {
  const avatar = await mount('<paper-avatar name="Ana Mora" src="/no-existe-404.png"></paper-avatar>');
  await until(() => !avatar.shadowRoot!.querySelector('img') && !!avatar.shadowRoot!.querySelector('.initials'), 'iniciales tras el error');
  avatar.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
  await avatar.updateComplete;
  equal(!!avatar.shadowRoot!.querySelector('img'), true, 'con otra foto, la intenta de nuevo');
});

test('referrerpolicy: pide la foto como diga la página, y al cambiarlo', async () => {
  const avatar = await mount(
    '<paper-avatar name="Ana" src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=" referrerpolicy="no-referrer"></paper-avatar>',
  );
  const image = () => avatar.shadowRoot!.querySelector('img')!;
  equal(image().referrerPolicy, 'no-referrer', 'el de la página');
  avatar.removeAttribute('referrerpolicy');
  await settle(avatar);
  equal(image().hasAttribute('referrerpolicy'), false, 'sin él, el normal');
});

test('icono sin nombre; sin nada, solo el círculo', async () => {
  const avatar = await mount('<paper-avatar icon="icons:store"></paper-avatar>');
  equal(!!avatar.shadowRoot!.querySelector('iron-icon'), true, 'icono');
  const empty = await mount('<paper-avatar></paper-avatar>');
  equal(`${!!empty.shadowRoot!.querySelector('iron-icon')} ${!!empty.shadowRoot!.querySelector('.initials')}`, 'false false', 'vacío');
});

test('sin nombre es un adorno; con él, una imagen que lo dice', async () => {
  const avatar = await mount('<paper-avatar icon="icons:store"></paper-avatar>');
  equal(avatar.getAttribute('role'), null, 'sin nombre');
  avatar.name = 'Ana Mora';
  await settle(avatar);
  equal(avatar.getAttribute('role'), 'img', 'con nombre');
  avatar.name = null;
  await settle(avatar);
  equal(avatar.getAttribute('role'), null, 'se le quita');
  avatar.setAttribute('aria-label', 'Tienda');
  equal(avatar.getAttribute('role'), 'img', 'el que ponga la página también vale');
  equal((await mount('<paper-avatar role="none" name="Ana"></paper-avatar>')).getAttribute('role'), 'none', 'el rol de la página se respeta');
});

test('un aria-label de la página se respeta, aunque haya name o cambie', async () => {
  const avatar = await mount('<paper-avatar name="Ana Mora" aria-label="Quien lo firma"></paper-avatar>');
  equal(avatar.getAttribute('aria-label'), 'Quien lo firma', 'el de la página');
  avatar.name = 'Luis';
  await settle(avatar);
  equal(avatar.getAttribute('aria-label'), 'Quien lo firma', 'al cambiar el nombre');
  avatar.name = null;
  await settle(avatar);
  equal(`${avatar.getAttribute('role')} ${avatar.getAttribute('aria-label')}`, 'img Quien lo firma', 'y al quitarlo');
});

test('una insignia no es contenido; el contenido propio sustituye a todo', async () => {
  const avatar = await mount('<paper-avatar name="Ana Mora"><paper-badge label="3"></paper-badge></paper-avatar>');
  await wait(60);
  equal(!!avatar.shadowRoot!.querySelector('.initials'), true, 'las iniciales siguen');
  const badge = avatar.querySelector('paper-badge')!;
  // Se coloca con el primer fotograma, que con el equipo cargado tarda.
  await until(() => {
    const dot = badge.getBoundingClientRect();
    return dot.width > 0 && Math.abs(dot.left + dot.width / 2 - avatar.getBoundingClientRect().right) < 3;
  }, 'insignia sobre la esquina derecha');
  const custom = await mount('<paper-avatar name="Ana Mora"><span id="mio">X</span></paper-avatar>');
  await until(() => !custom.shadowRoot!.querySelector('.initials'), 'sin iniciales');
  equal(custom.querySelector('#mio')!.getBoundingClientRect().width > 0, true, 'su contenido se ve');
});

test('en una fila de lista, en el hueco del icono', async () => {
  fixture.innerHTML = '<paper-icon-item><paper-avatar slot="item-icon" name="Ana Mora"></paper-avatar>Ana</paper-icon-item>';
  const avatar = fixture.querySelector('paper-avatar')!;
  await until(() => avatar.getBoundingClientRect().width === 40, 'tamaño de siempre');
  equal(Math.round(avatar.getBoundingClientRect().height), 40, 'alto');
});

test('las iniciales se leen bien en todos los colores: 4,5 a 1 con el blanco', async () => {
  const names = new Map(Array.from({ length: 200 }, (_, index) => [colorOf(`nombre ${index}`), `nombre ${index}`]));
  equal(names.size, 8, 'todos los colores');
  fixture.innerHTML = `<paper-avatar icon="icons:store"></paper-avatar>${[...names.values()].map((name) => `<paper-avatar name="${name}"></paper-avatar>`).join('')}`;
  const faint: string[] = [];
  for (const avatar of fixture.querySelectorAll('paper-avatar')) {
    await settle(avatar);
    const ratio = contrast(avatar.shadowRoot!.querySelector('.initials, iron-icon')!);
    if (ratio < 4.5) faint.push(`${avatar.name ?? 'sin nombre'} ${ratio.toFixed(2)}`);
  }
  equal(faint.join(), '', 'poco contraste');
});

await run();
