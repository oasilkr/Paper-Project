import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';
import '../iron-swipeable-container.js';
import type { IronSwipeEvent, IronSwipeableContainer } from '../iron-swipeable-container.js';
import '../../paper-button/paper-button.js';
import '../../paper-slider/paper-slider.js';
import type { PaperSlider } from '../../paper-slider/paper-slider.js';
import '../../paper-item/paper-item.js';
import type { PaperItem } from '../../paper-item/paper-item.js';

const CARD = (id: string, inside = id, extra = '', mark = 'dismissible') =>
  `<div id="${id}" ${mark} ${extra} style="width: 300px; height: 60px; background: #eee">${inside}</div>`;

const mount = (content = CARD('a') + CARD('b'), attributes = '') =>
  mountElement<IronSwipeableContainer>(
    'iron-swipeable-container',
    `<iron-swipeable-container transition="40ms linear" ${attributes}>${content}</iron-swipeable-container>`,
  );

const card = (id: string) => fixture.querySelector<HTMLElement>(`#${id}`)!;

function drag(target: Element, dx: number, dy = 0) {
  const box = target.getBoundingClientRect();
  const start = { clientX: box.left + 20, clientY: box.top + box.height / 2 };
  const init: PointerEventInit = { button: 0, pointerId: 4, bubbles: true, composed: true, cancelable: true };
  target.dispatchEvent(new PointerEvent('pointerdown', { ...init, ...start }));
  const end = { clientX: start.clientX + dx, clientY: start.clientY + dy };
  const move = () => window.dispatchEvent(new PointerEvent('pointermove', { ...init, ...end }));
  move();
  return { move, release: (type = 'pointerup') => window.dispatchEvent(new PointerEvent(type, { ...init, ...end })) };
}

async function swipe(target: Element, dx: number, dy = 0): Promise<void> {
  drag(target, dx, dy).release();
  // Salida y cierre del hueco, también en una página que no avanza las animaciones.
  await wait(600);
}

test('arrastrar más de la mitad lo quita y avisa con el sentido', async () => {
  const element = await mount();
  const seen: string[] = [];
  element.addEventListener('iron-swipe', (event) => {
    const { direction, target } = (event as IronSwipeEvent).detail;
    seen.push(`${target.id} ${direction}`);
  });
  const a = card('a');
  await swipe(a, 200);
  await swipe(card('b'), -200);
  equal(seen.join(', '), 'a right, b left', 'avisos');
  equal(element.children.length, 0, 'fuera');
  equal(a.getAttribute('style')!.includes('transform'), false, 'sin restos');
});

const cursor = (selector: string) => getComputedStyle(fixture.querySelector(selector)!).cursor;

test('lo que se desliza muestra la mano, y cerrada mientras se agarra', async () => {
  await mount(CARD('a', '<input id="field"><span id="text">a</span>') + CARD('b', 'quieta', '', '') + CARD('c', CARD('d'), '', ''));
  equal(['#a', '#text', '#field', '#b', '#c', '#d'].map(cursor).join(' '), 'grab grab auto auto auto grab', 'en reposo');
  const gesture = drag(card('a'), 40);
  equal(cursor('#a'), 'grabbing', 'agarrado');
  gesture.release('pointercancel');
  await wait(150);
  equal(cursor('#a'), 'grab', 'suelto');
});

test('parado no ofrece agarrar, filas incluidas', async () => {
  const element = await mount(
    CARD('a') +
      CARD('off', 'off', 'disabled') +
      '<paper-item id="row" dismissible>fila</paper-item><paper-item id="fixed" dismissible class="disable-swipe">fija</paper-item><paper-item id="own" swipe>sola</paper-item>',
  );
  await settle(fixture.querySelector<PaperItem>('#own')!);
  const all = () => ['#a', '#off', '#row', '#fixed', '#own'].map(cursor).join(' ');
  equal(all(), 'grab auto grab pointer grab', 'en marcha');
  element.disabled = true;
  await settle(element);
  equal(all(), 'auto auto pointer pointer grab', 'parado');
  element.disabled = false;
  await settle(element);
  equal(all(), 'grab auto grab pointer grab', 'otra vez');
});

test('el cursor se retira con la marca, y el de la página se respeta', async () => {
  await mount(CARD('a') + '<div id="own" dismissible style="cursor: help">propio</div>');
  card('a').removeAttribute('dismissible');
  await wait(0);
  equal(`${card('a').style.cursor || '-'} ${cursor('#own')}`, '- help', 'cada uno');
});

test('menos de la mitad vuelve a su sitio', async () => {
  const element = await mount();
  const done = count(element, 'iron-swipe');
  const gesture = drag(card('a'), 100);
  equal(card('a').style.transform.includes('100px'), true, 'sigue al puntero');
  gesture.release();
  await wait(200);
  equal(`${done()} ${element.children.length} "${card('a').style.transform}"`, '0 2 ""', 'quieto');
});

const fadedAt = async (dx: number) => {
  const gesture = drag(card('a'), dx);
  const value = Number(card('a').style.opacity);
  gesture.release('pointercancel');
  await wait(150);
  return value.toFixed(2);
};

test('se vuelve translúcido a medida que se arrastra', async () => {
  await mount();
  equal([await fadedAt(30), await fadedAt(150), await fadedAt(-150), await fadedAt(300)].join(' '), '0.90 0.50 0.50 0.00', 'según lo recorrido');
  equal(card('a').style.opacity, '', 'cancelado');
});

const sideways = (box: Element) => getComputedStyle(box).overflowX;

test('lo que se mueve no lo recorta el contenedor, y la página no gana barra horizontal', async () => {
  const element = await mount();
  const page = document.documentElement;
  equal(`${sideways(element)} ${sideways(page)}`, 'visible visible', 'en reposo');
  const height = page.clientHeight;
  const gesture = drag(card('a'), 2000);
  equal(`${sideways(element)} ${sideways(page)} ${page.clientHeight}`, `visible hidden ${height}`, 'arrastrando');
  gesture.release('pointercancel');
  await wait(150);
  equal(`${element.hasAttribute('swiping')} "${page.getAttribute('style') ?? ''}"`, 'false ""', 'al volver');
  await swipe(card('a'), 250);
  equal(`${element.hasAttribute('swiping')} ${sideways(page)}`, 'false visible', 'al salir');
});

test('dentro de una caja con desplazamiento, es ella la que no gana barra', async () => {
  fixture.innerHTML = `<div id="box" style="width: 320px; height: 200px; overflow: auto">
    <iron-swipeable-container transition="40ms linear">${CARD('a')}</iron-swipeable-container></div>`;
  const box = card('box');
  await settle(box.querySelector<IronSwipeableContainer>('iron-swipeable-container')!);
  const height = box.clientHeight;
  const gesture = drag(card('a'), 250);
  equal(`${sideways(box)} ${box.clientHeight} ${sideways(document.documentElement)}`, `hidden ${height} visible`, 'arrastrando');
  gesture.release('pointercancel');
  await wait(150);
  equal(`${sideways(box)} ${box.style.overflow}`, 'auto auto', 'como estaba');
});

test('una caja que ya tenía barra horizontal se deja como está', async () => {
  fixture.innerHTML = `<div id="box" style="width: 200px; overflow: auto">
    <iron-swipeable-container transition="40ms linear">${CARD('a')}</iron-swipeable-container></div>`;
  await settle(card('box').querySelector<IronSwipeableContainer>('iron-swipeable-container')!);
  const gesture = drag(card('a'), 100);
  equal(sideways(card('box')), 'auto', 'arrastrando');
  gesture.release('pointercancel');
  await wait(150);
});

test('al salir se desvanece del todo aunque recorra poco', async () => {
  await mount(CARD('a'), 'width-ratio="0.6" opacity-rate="1"');
  const a = card('a');
  drag(a, 200).release();
  equal(a.style.opacity, '0', 'invisible al terminar');
  await wait(600);
});

test('el hueco de lo descartado se cierra poco a poco', async () => {
  await mount();
  const next = card('b');
  const top = () => next.getBoundingClientRect().top;
  const start = top();
  const seen = new Set<number>();
  drag(card('a'), 250).release();
  for (let i = 0; i < 40; i++) {
    await wait(10);
    seen.add(Math.round(top()));
  }
  equal(seen.size > 2, true, `pasos intermedios: ${[...seen]}`);
  equal(Math.round(start - top()), 60, 'sube lo que medía');
});

test('opacity-rate retrasa el desvanecido', async () => {
  await mount(undefined, 'opacity-rate="0.5"');
  equal(`${await fadedAt(150)} ${await fadedAt(240)}`, '1.00 0.70', 'a partir de la mitad');
});

test('curve además lo hace girar', async () => {
  await mount(CARD('a'), 'swipe-style-curve');
  const gesture = drag(card('a'), 200);
  equal(card('a').style.transform.includes('rotate('), true, 'gira');
  gesture.release('pointercancel');
});

test('hacia arriba o abajo es desplazar', async () => {
  const element = await mount();
  await swipe(card('a'), 40, 200);
  equal(`${element.children.length} "${card('a').style.transform}"`, '2 ""', 'quieto');
});

for (const attribute of ['disabled', 'disable-swipe']) {
  test(`con ${attribute} no se arrastra nada`, async () => {
    const element = await mount(undefined, attribute);
    await swipe(card('a'), 250);
    equal(element.children.length, 2, 'siguen');
    equal(card('a').style.touchAction, '', 'sin tocar');
  });
}

test('solo se desliza lo que lleva dismissible; swipe no basta', async () => {
  const element = await mount(CARD('a', 'a', '', '') + CARD('b', 'b', '', 'swipe') + CARD('c'));
  equal(`"${card('a').style.touchAction}${card('b').style.touchAction}"`, '""', 'sin tocar');
  for (const id of ['a', 'b', 'c']) await swipe(card(id), 250);
  equal([...element.children].map((one) => one.id).join(), 'a,b', 'quedan los que no lo pidieron');
});

test('se desliza lo que lo pide aunque esté más adentro, no lo que lo envuelve', async () => {
  const element = await mount(CARD('a', CARD('b') + 'resto', '', ''));
  await swipe(card('a'), 0);
  await swipe(card('b'), 250);
  equal(`${element.children.length} ${fixture.querySelector('#b')} ${card('a').style.transform === ''}`, '1 null true', 'solo lo de dentro');
});

const LIST = (rows: string) => `<div id="list" style="width: 300px">${rows}</div>`;
const row = (id: string) => fixture.querySelector<PaperItem>(`#${id}`)!;

test('una lista dentro no se desliza; una fila dismissible la desliza el contenedor', async () => {
  const element = await mount(LIST('<paper-item id="still">quieta</paper-item><paper-item id="own" dismissible>se cierra</paper-item>'), 'swipe-style-curve');
  const own = row('own');
  const seen: HTMLElement[] = [];
  element.addEventListener('iron-swipe', (event) => seen.push((event as IronSwipeEvent).detail.target));
  await settle(own);
  await swipe(card('still'), 250);
  equal(`${seen.length} ${card('list').children.length} "${card('list').style.transform}${card('still').style.transform}"`, '0 2 ""', 'quietas');
  equal(own.style.touchAction, 'pan-y', 'preparada');
  const gesture = drag(own, 220);
  const surface = own.swipeSurface!;
  equal(surface.style.transform.includes('rotate('), true, 'con el movimiento del contenedor');
  gesture.release();
  await wait(600);
  equal(`${seen[0]?.id} ${own.parentElement?.id} ${own.dismissed} ${own.offsetHeight}`, 'own list true 0', 'cerrada, sin salir de la lista');
  own.dismissed = false;
  await settle(own);
  equal(`${own.offsetHeight > 0} "${surface.style.transform}${surface.style.opacity}"`, 'true ""', 'vuelve entera');
});

test('una fila se mueve y se recorta ella, por estrecho que sea el contenedor', async () => {
  const element = await mount(
    '<div style="width: 400px"><paper-item id="own" dismissible>fila</paper-item></div>',
    'style="width:200px"',
  );
  const own = row('own');
  await settle(own);
  const surface = own.swipeSurface!;
  const before = own.getBoundingClientRect();
  const page = document.documentElement.scrollWidth;
  const gesture = drag(own, 150);
  const after = own.getBoundingClientRect();
  equal(`${after.left === before.left} ${after.width} "${own.style.transform}${own.style.opacity}"`, 'true 400 ""', 'la fila, quieta y entera');
  equal(surface.style.transform.includes('150px'), true, 'se mueve su contenido');
  equal(`${getComputedStyle(element).overflowX} ${getComputedStyle(own).overflowX}`, 'visible clip', 'recorta ella');
  equal(document.documentElement.scrollWidth, page, 'sin ensanchar la página');
  gesture.release('pointercancel');
  await wait(200);
  equal(surface.style.transform, '', 'vuelve');
});

test('en curva, la fila sale entera: sin recortarse, con fondo y sobre las demás', async () => {
  const element = await mount(LIST('<paper-item id="own" dismissible>sale</paper-item><paper-item>queda</paper-item>'), 'swipe-style-curve');
  const own = row('own');
  await settle(own);
  const surface = own.swipeSurface!;
  const page = document.documentElement;
  const look = () => {
    const host = getComputedStyle(own);
    const piece = getComputedStyle(surface);
    return `${host.overflowX} ${host.zIndex} ${piece.backgroundColor} ${piece.boxShadow !== 'none'}`;
  };
  equal(look(), 'clip auto rgba(0, 0, 0, 0) false', 'en reposo');
  const height = page.clientHeight;
  const gesture = drag(own, 220);
  equal(look(), 'visible 1 rgb(255, 255, 255) true', 'agarrada');
  equal(`${getComputedStyle(page).overflowX} ${page.clientHeight} ${element.hasAttribute('swiping')}`, `hidden ${height} true`, 'sin barra horizontal');
  gesture.release('pointercancel');
  await wait(200);
  equal(`${look()} ${own.hasAttribute('lifted')} "${page.getAttribute('style') ?? ''}"`, 'clip auto rgba(0, 0, 0, 0) false false ""', 'de vuelta');
  await swipe(own, 220);
  equal(`${own.dismissed} ${own.hasAttribute('lifted')} "${surface.style.transform}" "${page.getAttribute('style') ?? ''}"`, 'true false "" ""', 'cerrada, sin restos');
});

test('en horizontal la fila sigue recortándose ella', async () => {
  const element = await mount(LIST('<paper-item id="own" dismissible>sale</paper-item>'));
  const own = row('own');
  await settle(own);
  const gesture = drag(own, 150);
  equal(`${own.hasAttribute('lifted')} ${getComputedStyle(own).overflowX} ${element.hasAttribute('swiping')}`, 'false clip false', 'arrastrando');
  gesture.release('pointercancel');
  await wait(200);
});

test('una fila en curva dentro de una lista con desplazamiento no le pone barra', async () => {
  await mount(`<div id="box" style="width: 300px; height: 120px; overflow: auto">${LIST('<paper-item id="own" dismissible>sale</paper-item>')}</div>`, 'swipe-style-curve');
  const own = row('own');
  await settle(own);
  const gesture = drag(own, 220);
  equal(sideways(card('box')), 'hidden', 'arrastrando');
  gesture.release('pointercancel');
  await wait(200);
  equal(sideways(card('box')), 'auto', 'como estaba');
});

test('una fila con swipe se desliza sola, aunque además sea dismissible', async () => {
  const element = await mount(LIST('<paper-item id="both" swipe dismissible>las dos</paper-item>'));
  const done = count(element, 'iron-swipe');
  const both = row('both');
  await settle(both);
  equal(both.style.touchAction, '', 'sin tocar');
  drag(both, 220).release('pointercancel');
  await wait(100);
  equal(`${done()} "${both.style.transform}"`, '0 ""', 'el contenedor no interviene');
});

test('la fila puede negarse y vuelve a su sitio', async () => {
  const element = await mount(LIST('<paper-item id="own" dismissible>fila</paper-item>'));
  const done = count(element, 'iron-swipe');
  const own = row('own');
  own.addEventListener('paper-item-dismiss', (event) => event.preventDefault());
  await settle(own);
  await swipe(own, 220);
  await wait(200);
  equal(`${done()} ${own.parentElement?.id} "${own.style.transform}"`, '0 list ""', 'se queda');
});

test('Supr, su botón dismiss y dismiss() pasan por el contenedor', async () => {
  const action = '<paper-button slot="item-action" dismiss>x</paper-button>';
  const element = await mount(
    LIST(`<paper-item id="one" dismissible>1</paper-item><paper-item id="two" dismissible>2${action}</paper-item><paper-item id="three" dismissible>3</paper-item>`),
  );
  const done = count(element, 'iron-swipe');
  const told = count(fixture, 'paper-item-dismissed');
  const [one, two, three] = ['one', 'two', 'three'].map(row);
  await settle(three!);
  one!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, composed: true, cancelable: true }));
  two!.querySelector('paper-button')!.click();
  await three!.dismiss();
  await until(() => done() === 3, 'tres avisos');
  await wait(100);
  const closed = [one, two, three].filter((each) => each!.dismissed).length;
  equal(`${done()} ${told()} ${closed}`, '3 3 3', 'una vez cada una');
});

test('con el contenedor deshabilitado sus filas tampoco se deslizan', async () => {
  await mount(LIST('<paper-item id="own" dismissible>fila</paper-item>'), 'disabled');
  const own = row('own');
  await settle(own);
  await swipe(own, 250);
  await wait(300);
  equal(`${card('list').children.length} ${own.dismissed} "${own.style.transform}"`, '1 false ""', 'quieta');
});

test('pedirlo o dejar de pedirlo después también cuenta', async () => {
  const element = await mount(CARD('a', 'a', '', ''));
  card('a').setAttribute('dismissible', '');
  await wait(20);
  equal(card('a').style.touchAction, 'pan-y', 'preparado');
  card('a').removeAttribute('dismissible');
  await wait(20);
  equal(card('a').style.touchAction, '', 'suelto');
  await swipe(card('a'), 250);
  equal(element.children.length, 1, 'sigue');
});

test('la clase disable-swipe deja quieto a ese hijo', async () => {
  const element = await mount(CARD('a', 'a', 'class="disable-swipe"') + CARD('b'));
  await swipe(card('a'), 250);
  await swipe(card('b'), 250);
  equal([...element.children].map((one) => one.id).join(), 'a', 'queda');
});

test('los hijos que llegan después también', async () => {
  const element = await mount('');
  element.insertAdjacentHTML('beforeend', CARD('c'));
  await wait(20);
  equal(card('c').style.touchAction, 'pan-y', 'preparado');
  await swipe(card('c'), 250);
  equal(element.children.length, 0, 'fuera');
});

test('soltar tras arrastrar no es pulsar', async () => {
  await mount();
  const clicks = count(fixture, 'click');
  drag(card('a'), 60).release();
  card('a').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  equal(clicks(), 0, 'tragado');
  card('a').click();
  equal(clicks(), 1, 'el siguiente vale');
});

test('un deslizador de dentro se lleva su arrastre', async () => {
  const element = await mount(CARD('a', '<paper-slider aria-label="Volumen"></paper-slider>'));
  const slider = fixture.querySelector<PaperSlider>('paper-slider')!;
  await settle(slider);
  await swipe(slider, 250);
  equal(element.children.length, 1, 'sigue');
});

test('un campo y una fila que se desliza sola, igual', async () => {
  const element = await mount(CARD('a', '<input id="field">') + CARD('b', '<paper-item id="row" swipe>fila</paper-item>'));
  await settle(fixture.querySelector<PaperItem>('paper-item')!);
  await swipe(card('field'), 250);
  drag(card('row'), 20).release('pointercancel');
  equal(element.children.length, 2, 'siguen');
  equal(card('b').style.transform, '', 'la tarjeta no se mueve');
});

test('un dismiss descarta lo más cercano que se desliza, no todo el hijo', async () => {
  const element = await mount(CARD('a', CARD('b', '<paper-button dismiss>Quitar</paper-button>'), '', ''));
  const done = count(element, 'iron-swipe');
  fixture.querySelector('paper-button')!.click();
  await until(() => done() === 1, 'aviso');
  equal(`${element.children.length} ${fixture.querySelector('#b')}`, '1 null', 'solo el de dentro');
});

test('la acción dismiss de una fila la atiende solo el contenedor, y la fila vuelve entera', async () => {
  const element = await mount(
    '<paper-item id="row">fila<paper-button slot="item-action" dismiss>Quitar</paper-button></paper-item>' + CARD('b'),
  );
  const row = fixture.querySelector<PaperItem>('#row')!;
  const done = count(element, 'iron-swipe');
  row.querySelector('paper-button')!.click();
  await wait(600);
  equal(`${done()} ${row.parentElement} ${row.dismissed}`, '1 null false', 'solo el contenedor');
  element.prepend(row);
  await settle(row);
  equal(row.offsetHeight > 0, true, 'vuelve a verse');
});

test('la de una fila más adentro sin pedirlo, o con swipe, la atiende solo la fila', async () => {
  const action = '<paper-button slot="item-action" dismiss>Quitar</paper-button>';
  const element = await mount(
    `<div id="a"><paper-item id="deep">fila${action}</paper-item></div><paper-item id="own" swipe>otra${action}</paper-item>`,
  );
  const done = count(element, 'iron-swipe');
  for (const id of ['deep', 'own']) fixture.querySelector(`#${id} paper-button`)!.dispatchEvent(
    new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }),
  );
  await wait(1500);
  const dismissed = ['deep', 'own'].map((id) => fixture.querySelector<PaperItem>(`#${id}`)!.dismissed);
  equal(`${done()} ${element.children.length} ${dismissed}`, '0 2 true,true', 'cada una la suya');
});

test('un control con dismiss descarta su hijo sin arrastrar', async () => {
  const element = await mount(CARD('a', '<paper-button dismiss>Quitar</paper-button>') + CARD('b'));
  const done = count(element, 'iron-swipe');
  fixture.querySelector('paper-button')!.click();
  await until(() => done() === 1, 'aviso');
  equal(element.children.length, 1, 'quitado');
});

test('en contenedores anidados responde el de dentro', async () => {
  const element = await mount(
    CARD('a', '<iron-swipeable-container id="inner" transition="40ms linear">' + CARD('b') + '</iron-swipeable-container>'),
  );
  await swipe(card('b'), 250);
  equal(`${element.children.length} ${card('inner').children.length}`, '1 0', 'solo el de dentro');
});

test('swipeAway funciona también oculto', async () => {
  const element = await mount();
  fixture.style.display = 'none';
  await element.swipeAway(card('a'), 'left');
  fixture.style.display = '';
  equal(element.children.length, 1, 'quitado');
});

await run();
