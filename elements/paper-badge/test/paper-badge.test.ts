import '../paper-badge.js';
import '../../iron-icons/social-icons.js';
import type { PaperBadge } from '../paper-badge.js';
import { equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

/** Monta `markup` y espera a que la primera insignia esté colocada. */
async function mount(markup: string): Promise<PaperBadge> {
  fixture.innerHTML = markup;
  const badge = fixture.querySelector('paper-badge')!;
  await settle(badge);
  if (!badge.hidden) await until(() => badge.style.left !== '', 'colocación');
  return badge;
}

const ANCHOR = '<div style="padding:40px"><div id="t" style="width:100px;height:30px;background:#ddd"></div>';
const anchored = (attributes = 'label="4"') => mount(`${ANCHOR}<paper-badge for="t" ${attributes}></paper-badge></div>`);
const byId = (id: string) => document.getElementById(id)!;

/** Distancia del centro de la insignia a la esquina superior derecha. */
function offset(badge: PaperBadge, target: Element = byId('t')): [number, number] {
  const own = badge.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  return [Math.round(own.left + own.width / 2 - box.right), Math.round(own.top + own.height / 2 - box.top)];
}
const centred = (badge: PaperBadge, label: string, target?: Element) => equal(String(offset(badge, target)), '0,0', label);
const inner = (badge: PaperBadge) => getComputedStyle(badge.shadowRoot!.querySelector('.badge')!);
const text = (badge: PaperBadge) => badge.shadowRoot!.getElementById('badge-text')?.textContent;

test('accesibilidad: role status, tabindex y aria-label con label', async () => {
  const badge = await anchored();
  equal(badge.getAttribute('role'), 'status', 'role');
  equal(badge.getAttribute('tabindex'), '0', 'tabindex');
  equal(badge.getAttribute('aria-label'), '4', 'aria-label');
  equal(text(badge), '4', 'texto');
  badge.label = '12';
  await settle(badge);
  equal(badge.getAttribute('aria-label'), '12', 'aria-label nuevo');
  equal(text(badge), '12', 'texto nuevo');
});

test('respeta role y tabindex ajenos', async () => {
  const badge = await anchored('label="1" role="note" tabindex="-1"');
  equal(badge.getAttribute('role'), 'note', 'role');
  equal(badge.getAttribute('tabindex'), '-1', 'tabindex');
});

test('con icon muestra el icono en lugar del texto', async () => {
  const badge = await anchored('label="contento" icon="social:mood"');
  const icon = badge.shadowRoot!.querySelector('iron-icon')!;
  await settle(icon);
  equal(icon.icon, 'social:mood', 'icono');
  equal(text(badge), undefined, 'sin texto');
  equal(badge.getAttribute('aria-label'), 'contento', 'aria-label');
  equal(getComputedStyle(icon).width, '12px', 'tamaño');
  equal(Boolean(icon.shadowRoot!.querySelector('svg')), true, 'dibujado');
  badge.icon = '';
  await settle(badge);
  equal(text(badge), 'contento', 'vuelve el texto');
});

test('estilo por defecto', async () => {
  const badge = await anchored();
  const style = inner(badge);
  equal(style.width, '20px', 'ancho');
  equal(style.height, '20px', 'alto');
  equal(style.backgroundColor, 'rgb(255, 64, 129)', 'fondo');
  equal(style.color, 'rgb(255, 255, 255)', 'texto');
  equal(style.fontSize, '11px', 'letra');
});

test('variables propias, también las del icono', async () => {
  const badge = await anchored(
    'icon="social:mood" label="x" style="--paper-badge-background:rgb(1,2,3);--paper-badge-width:30px;--paper-badge-height:32px;--paper-badge-opacity:.5;--paper-badge-icon-width:18px"',
  );
  const style = inner(badge);
  equal(style.backgroundColor, 'rgb(1, 2, 3)', 'fondo');
  equal(style.width, '30px', 'ancho');
  equal(style.height, '32px', 'alto');
  equal(style.opacity, '0.5', 'opacidad');
  equal(getComputedStyle(badge.shadowRoot!.querySelector('iron-icon')!).width, '18px', 'icono');
});

test('la parte badge se estiliza desde fuera', async () => {
  const sheet = document.createElement('style');
  sheet.textContent = 'paper-badge::part(badge){border-radius:3px}';
  document.head.append(sheet);
  try {
    equal(inner(await anchored()).borderTopLeftRadius, '3px', 'radio');
  } finally {
    sheet.remove();
  }
});

test('for: centrada en la esquina superior derecha, sin caja posicionada', async () => {
  centred(await anchored(), 'esquina');
});

test('dentro de una caja posicionada con borde, relleno y desplazamiento', async () => {
  const badge = await mount(`<div id="s" style="position:relative;border:7px solid;padding:30px;height:80px;overflow:auto">
    <div style="height:20px"></div><div id="t" style="width:90px;height:30px"></div><div style="height:200px"></div>
    <paper-badge for="t" label="1"></paper-badge></div>`);
  centred(badge, 'con borde');
  byId('s').scrollTop = 15;
  badge.updatePosition();
  centred(badge, 'desplazada');
});

test('sin for se ancla al padre', async () => {
  const badge = await mount('<div style="padding:40px"><div id="t" style="display:inline-block">Buzón<paper-badge label="4"></paper-badge></div></div>');
  equal(badge.target, byId('t'), 'target');
  centred(badge, 'esquina');
});

test('colgada de un shadow root se ancla al host; for busca en ese árbol', async () => {
  fixture.innerHTML = '<div style="padding:40px"><div id="h" style="display:inline-block;width:80px;height:30px"></div></div>';
  const host = byId('h');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<div id="in" style="width:40px;height:20px"></div><paper-badge label="a"></paper-badge><paper-badge for="in" label="b"></paper-badge>';
  const [own, other] = [...root.querySelectorAll('paper-badge')] as [PaperBadge, PaperBadge];
  await settle(other);
  await until(() => own.style.left !== '' && other.style.left !== '', 'colocación');
  equal(own.target, host, 'host');
  equal(other.target, root.getElementById('in'), 'for');
  centred(own, 'sobre el host', host);
  centred(other, 'sobre el interior', root.getElementById('in')!);
});

test('los márgenes del host siguen desplazando la insignia', async () => {
  const badge = await anchored('label="1" style="margin-left:5px;margin-top:3px"');
  equal(String(offset(badge)), '5,3', 'desplazada');
});

test('--paper-badge-margin-left cuenta dentro de la insignia', async () => {
  const badge = await anchored('label="1" style="--paper-badge-margin-left:20px"');
  const own = badge.shadowRoot!.querySelector('.badge')!.getBoundingClientRect();
  equal(Math.round(own.left + own.width / 2 - byId('t').getBoundingClientRect().right), 10, 'círculo');
});

test('se recoloca sola cuando el elemento cambia de tamaño', async () => {
  const badge = await anchored();
  byId('t').style.width = '180px';
  await until(() => String(offset(badge)) === '0,0', 'ancho nuevo');
});

test('se recoloca al cambiar la ventana', async () => {
  const badge = await anchored();
  byId('t').style.marginLeft = '50px';
  window.dispatchEvent(new Event('resize'));
  centred(badge, 'tras resize');
});

test('si solo cambia de sitio, la recoloca updatePosition', async () => {
  const badge = await mount(`<div style="position:relative;width:400px;height:120px">
    <div id="t" style="position:absolute;left:20px;top:30px;width:60px;height:20px"></div><paper-badge for="t" label="1"></paper-badge></div>`);
  byId('t').style.left = '200px';
  await wait(100);
  equal(offset(badge)[0] === 0, false, 'sin aviso no se entera');
  badge.updatePosition();
  centred(badge, 'recolocada');
});

test('oculta no ocupa; al mostrarse se coloca', async () => {
  const badge = await anchored('label="1" hidden');
  equal(getComputedStyle(badge).display, 'none', 'oculta');
  await wait(50);
  badge.hidden = false;
  await until(() => badge.style.left !== '' && String(offset(badge)) === '0,0', 'mostrada');
});

test('cambiar for la lleva a otro elemento', async () => {
  const badge = await mount(`<div style="padding:40px"><div id="t" style="width:100px;height:30px"></div>
    <div id="u" style="width:200px;height:30px;margin-top:20px"></div><paper-badge for="t" label="1"></paper-badge></div>`);
  badge.for = 'u';
  await until(() => String(offset(badge, byId('u'))) === '0,0', 'nuevo ancla');
});

test('quitarla y volverla a poner la recoloca', async () => {
  const badge = await anchored();
  const parent = badge.parentElement!;
  badge.remove();
  byId('t').style.width = '150px';
  parent.append(badge);
  await until(() => String(offset(badge)) === '0,0', 'recolocada');
});

test('for sin elemento no falla', async () => {
  fixture.innerHTML = '<paper-badge for="no-existe" label="1"></paper-badge>';
  const badge = fixture.querySelector('paper-badge')!;
  await settle(badge);
  await wait(50);
  badge.updatePosition();
  equal(badge.target, null, 'target');
  equal(badge.style.left, '', 'sin colocar');
});

test('sin texto, con 0 o en blanco no se pinta; con dot o icon sí; al llegar un texto aparece', async () => {
  fixture.innerHTML = '<div style="position:relative;width:60px;height:60px"><paper-badge></paper-badge></div>';
  const badge = fixture.querySelector('paper-badge') as PaperBadge;
  await settle(badge);
  const shown = () => getComputedStyle(badge).display !== 'none';
  equal(`${badge.blank} ${shown()}`, 'true false', 'vacía');
  for (const empty of ['0', ' 0 ', '00', '  ']) {
    badge.label = empty;
    await settle(badge);
    equal(shown(), false, `«${empty}» no se pinta`);
  }
  badge.label = '3';
  await settle(badge);
  await until(() => badge.getBoundingClientRect().width > 0, 'a la vista');
  equal(`${badge.blank} ${shown()}`, 'false true', 'con texto');
  badge.label = '';
  badge.dot = true;
  await settle(badge);
  equal(shown(), true, 'dot la pinta sin texto');
  badge.dot = false;
  badge.icon = 'social:person';
  await settle(badge);
  equal(shown(), true, 'un icono la pinta');
  badge.icon = '';
  badge.label = '0';
  badge.showZero = true;
  await settle(badge);
  equal(shown(), true, 'con show-zero, el 0 sí se pinta');
});

test('dentro de algo ampliado o que se abre creciendo, sigue en la esquina', async () => {
  const scaled = (scale: number) => `<div style="position:relative;transform:scale(${scale});transform-origin:0 0">${ANCHOR}<paper-badge for="t" label="4"></paper-badge></div></div>`;
  centred(await mount(scaled(2)), 'al doble');
  const badge = await mount(scaled(0.5));
  centred(badge, 'a la mitad');
  fixture.querySelector<HTMLElement>('[style*=scale]')!.style.transform = '';
  centred(badge, 'y al llegar a su tamaño, también');
});

await run();
