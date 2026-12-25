/** Pruebas de `paper-segmented-button` en navegador. Se abren con `test/index.html`. */
import '../paper-segmented-button.js';
import type { PaperSegmentedButton } from '../paper-segmented-button.js';
import '../../paper-segment/paper-segment.js';
import type { PaperSegment } from '../../paper-segment/paper-segment.js';
import { count, equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const SEGMENTS =
  '<paper-segment value="a">A</paper-segment><paper-segment value="b">B</paper-segment><paper-segment value="c" disabled>C</paper-segment><paper-segment value="d">D</paper-segment>';

async function mount(attributes = '', segments = SEGMENTS) {
  fixture.innerHTML = `<paper-segmented-button ${attributes}>${segments}</paper-segmented-button>`;
  const group = fixture.querySelector<PaperSegmentedButton>('paper-segmented-button')!;
  await settle(group);
  const items = [...group.querySelectorAll<PaperSegment>('paper-segment')];
  for (const item of items) await settle(item);
  await until(() => group.items.length === items.length, 'segmentos');
  return { group, items };
}
const chosen = (items: PaperSegment[]) => items.map((item) => (item.selected ? 'X' : '.')).join('');

test('una opción: selected por value, clic cambia y avisa', async () => {
  const { group, items } = await mount('selected="b"');
  equal(chosen(items), '.X..', 'elegida de serie');
  const changes = count(group, 'selected-changed');
  items[3]!.click();
  await settle(group);
  equal(`${group.selected} ${chosen(items)} ${changes()}`, 'd ...X 1', 'elige otra');
  items[3]!.click();
  await settle(group);
  equal(`${group.selected} ${changes()}`, 'd 1', 'volver a pulsar la elegida no la quita');
});

test('roles: grupo de opciones y opciones con aria-checked', async () => {
  const { group, items } = await mount('selected="a"');
  equal(`${group.getAttribute('role')} ${items[0]!.getAttribute('role')} ${items[0]!.getAttribute('aria-checked')} ${items[1]!.getAttribute('aria-checked')}`, 'radiogroup radio true false', 'una');
  group.multi = true;
  await settle(group);
  await until(() => items[0]!.getAttribute('role') === 'checkbox', 'roles de varias');
  equal(`${group.getAttribute('role')} ${group.hasAttribute('aria-multiselectable')}`, 'group false', 'varias: un grupo no admite aria-multiselectable');
});

test('multi: cada clic la elige o la quita', async () => {
  const { group, items } = await mount('multi');
  items[0]!.click();
  items[3]!.click();
  await settle(group);
  equal(`${chosen(items)} ${JSON.stringify(group.selectedValues)}`, 'X..X ["a","d"]', 'dos');
  items[0]!.click();
  await settle(group);
  equal(`${chosen(items)} ${JSON.stringify(group.selectedValues)}`, '...X ["d"]', 'quita una');
});

test('la marca sustituye al icono cuando está elegida', async () => {
  const { items } = await mount('selected="a"', '<paper-segment value="a" icon="icons:star">A</paper-segment><paper-segment value="b" icon="icons:star">B</paper-segment>');
  const icon = (item: PaperSegment) => item.shadowRoot!.querySelector('iron-icon')!.getAttribute('icon');
  equal(`${icon(items[0]!)} ${icon(items[1]!)}`, 'paper-segment:check icons:star', 'marca / icono');
});

test('solo con icono, queda centrado; al ponerle texto, vuelve el hueco', async () => {
  const { items } = await mount('', '<paper-segment value="a" icon="icons:today" aria-label="Hoy">\n</paper-segment>');
  const segment = items[0]!;
  const off = () => {
    const box = segment.getBoundingClientRect();
    const icon = segment.shadowRoot!.querySelector('[part=icon]')!.getBoundingClientRect();
    return Math.round((icon.left + icon.right - box.left - box.right) / 2);
  };
  equal(off(), 0, 'centrado');
  segment.textContent = 'Hoy';
  await settle(segment);
  const icon = segment.shadowRoot!.querySelector('[part=icon]')!.getBoundingClientRect();
  const label = segment.shadowRoot!.querySelector('[part=label]')!.getBoundingClientRect();
  equal(Math.round(label.left - icon.right), 8, 'el hueco');
});

test('el fondo de la elegida es un tinte del color principal, también si la página lo cambia', async () => {
  fixture.innerHTML = '<paper-segmented-button selected="a"><paper-segment value="a">A</paper-segment></paper-segmented-button>';
  const segment = fixture.querySelector<HTMLElement>('paper-segment')!;
  await until(() => segment.hasAttribute('selected'), 'elegida');
  const background = () => {
    const context = new OffscreenCanvas(1, 1).getContext('2d')!;
    context.fillStyle = getComputedStyle(segment).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    return { green: green! > red! && green! > blue!, blue: blue! > green!, alpha: Math.round((alpha! / 255) * 100) };
  };
  equal(JSON.stringify(background()), '{"green":false,"blue":true,"alpha":14}', 'índigo, como siempre');
  fixture.style.setProperty('--primary-color', '#2e7d32');
  const changed = background();
  fixture.style.removeProperty('--primary-color');
  equal(JSON.stringify(changed), '{"green":true,"blue":false,"alpha":14}', 'verde');
});

test('teclado: flechas, Inicio y Fin saltan lo deshabilitado; Intro elige', async () => {
  const { group, items } = await mount('selected="a"');
  items[0]!.focus();
  key(items[0]!, 'keydown', 'ArrowRight');
  equal(document.activeElement, items[1], 'derecha');
  key(items[1]!, 'keydown', 'ArrowRight');
  equal(document.activeElement, items[3], 'salta la deshabilitada');
  key(items[3]!, 'keydown', 'ArrowRight');
  equal(document.activeElement, items[0], 'da la vuelta');
  key(items[0]!, 'keydown', 'End');
  equal(document.activeElement, items[3], 'Fin');
  key(items[3]!, 'keydown', 'Home');
  equal(document.activeElement, items[0], 'Inicio');
  key(items[0]!, 'keydown', 'ArrowRight');
  key(items[1]!, 'keydown', 'Enter');
  await settle(group);
  equal(group.selected, 'b', 'Intro elige');
});

test('una opción deshabilitada no se elige; el grupo deshabilitado tampoco', async () => {
  const { group, items } = await mount('selected="a"');
  items[2]!.click();
  await settle(group);
  equal(group.selected, 'a', 'segmento deshabilitado');
  group.disabled = true;
  await settle(group);
  equal(getComputedStyle(group).pointerEvents, 'none', 'grupo deshabilitado no recibe clics');
});

test('derecha a izquierda: la flecha izquierda va al siguiente', async () => {
  const { group, items } = await mount('selected="a"');
  group.dir = 'rtl';
  await wait(30);
  items[0]!.focus();
  key(items[0]!, 'keydown', 'ArrowLeft');
  equal(document.activeElement, items[1], 'izquierda = siguiente');
});

test('en un formulario envía lo elegido; con multi, uno por segmento y en el orden en que se ven', async () => {
  fixture.innerHTML = `<form><paper-segmented-button name="una">${SEGMENTS}</paper-segmented-button><paper-segmented-button name="varias" multi>${SEGMENTS}</paper-segmented-button></form>`;
  const form = fixture.querySelector('form')!;
  const [one, many] = [...form.querySelectorAll<PaperSegmentedButton>('paper-segmented-button')] as [PaperSegmentedButton, PaperSegmentedButton];
  await settle(one);
  await settle(many);
  const sent = () => [...new FormData(form)].map((entry) => entry.join('=')).join('&');
  equal(sent(), '', 'nada elegido, nada enviado');
  for (const [group, value] of [[one, 'b'], [many, 'd'], [many, 'a']] as const) group.querySelector<HTMLElement>(`[value="${value}"]`)!.click();
  equal(sent(), 'una=b&varias=a&varias=d', 'elegidos');
  many.querySelector('[value="a"]')!.remove();
  await until(() => many.items.length === 3, 'sin el primero');
  equal(sent(), 'una=b&varias=d', 'uno que se quita deja de enviarse');
  many.insertAdjacentHTML('afterbegin', '<paper-segment value="z">Z</paper-segment>');
  await until(() => many.items.length === 4, 'uno nuevo');
  many.querySelector<HTMLElement>('[value="z"]')!.click();
  equal(sent(), 'una=b&varias=z&varias=d', 'uno que se añade');
  form.reset();
  equal(sent(), '', 'restablecido');
});

test('las esquinas: 6 px, mida lo que mida', async () => {
  const { group } = await mount();
  equal(getComputedStyle(group).borderRadius, '6px', 'de serie');
  group.style.setProperty('--paper-segmented-button-height', '56px');
  equal(getComputedStyle(group).borderRadius, '6px', 'más alto');
});

test('las opciones de los extremos siguen las esquinas del grupo, también de derecha a izquierda', async () => {
  const corners = (item: PaperSegment) => {
    const { borderTopLeftRadius, borderTopRightRadius, borderBottomRightRadius, borderBottomLeftRadius } = getComputedStyle(item);
    return [borderTopLeftRadius, borderTopRightRadius, borderBottomRightRadius, borderBottomLeftRadius].map(parseFloat).join(' ');
  };
  const { group, items } = await mount('', `${SEGMENTS}<paper-tooltip for="x">Ayuda</paper-tooltip>`);
  // El borde del grupo mide 1 px: por dentro, la esquina es de 5.
  equal(items.map(corners).join(' | '), '5 0 0 5 | 0 0 0 0 | 0 0 0 0 | 0 5 5 0', 'de izquierda a derecha');
  group.dir = 'rtl';
  await settle(group);
  equal(items.map(corners).join(' | '), '0 5 5 0 | 0 0 0 0 | 0 0 0 0 | 5 0 0 5', 'de derecha a izquierda');
  const single = await mount('', '<paper-segment value="a">A</paper-segment>');
  equal(corners(single.items[0]!), '5 5 5 5', 'una sola, las cuatro');
});

await run();
