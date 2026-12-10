/** Pruebas de `iron-location` e `iron-query-params` en navegador. Se abren con `test/index.html`. */
import '../iron-location.js';
import '../iron-query-params.js';
import type { IronLocation } from '../iron-location.js';
import { decodeParams, encodeParams, type IronQueryParams } from '../iron-query-params.js';
import { count, equal, fixture, mountElement, run, settle, test } from '../../test-support/harness.js';

const START = location.pathname;
const restore = () => history.replaceState({}, '', START);

test('lee la dirección actual', async () => {
  history.replaceState({}, '', `${START}?a=1&b=2#parte%20dos`);
  const loc = await mountElement<IronLocation>('iron-location', '<iron-location></iron-location>');
  equal(`${loc.path} | ${loc.query} | ${loc.hash}`, `${START} | a=1&b=2 | parte dos`, 'partes');
  equal(getComputedStyle(loc).display, 'none', 'invisible');
  loc.remove();
  restore();
});

test('cambiar las propiedades cambia la dirección; seguido, sustituye en el historial', async () => {
  restore();
  const loc = await mountElement<IronLocation>('iron-location', '<iron-location></iron-location>');
  const before = history.length;
  const changed = count(window, 'location-changed');
  loc.query = 'q=hola mundo';
  loc.hash = 'arriba';
  equal(location.search + location.hash, '?q=hola%20mundo#arriba', 'en la barra');
  equal(history.length, before, 'sin entradas nuevas dentro de dwell-time');
  equal(changed(), 2, 'location-changed');
  loc.remove();
  restore();
});

test('dwell-time negativo añade cada cambio al historial; espacios como +', async () => {
  restore();
  const loc = await mountElement<IronLocation>('iron-location', '<iron-location dwell-time="-1" encode-space-as-plus-in-query></iron-location>');
  const before = history.length;
  loc.query = 'q=a b';
  equal(`${location.search} ${history.length - before}`, '?q=a+b 1', 'una entrada');
  loc.remove();
  restore();
});

test('popstate y hashchange actualizan las propiedades y avisan', async () => {
  restore();
  const loc = await mountElement<IronLocation>('iron-location', '<iron-location></iron-location>');
  const hashes = count(loc, 'hash-changed');
  history.replaceState({}, '', `${START}?x=1#h`);
  window.dispatchEvent(new PopStateEvent('popstate'));
  equal(`${loc.query} ${loc.hash} ${hashes()}`, 'x=1 h 1', 'leídas');
  loc.remove();
  restore();
});

test('un enlace del sitio no recarga; otro sitio, _blank, Ctrl o fuera de url-space-regex, sí', async () => {
  restore();
  const loc = await mountElement<IronLocation>(
    'iron-location',
    `<iron-location url-space-regex="^${START}"></iron-location>
     <a id="in" href="${START}?ir=1">dentro</a>
     <a id="out" href="/otra/pagina">fuera del espacio</a>
     <a id="blank" href="${START}?b=1" target="_blank">nueva</a>
     <a id="far" href="https://example.com/">otro sitio</a>`,
  );
  const clicked = (id: string, init: MouseEventInit = {}) => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0, ...init });
    fixture.querySelector(`#${id}`)!.dispatchEvent(event);
    return event.defaultPrevented;
  };
  // Para que la prueba no navegue de verdad, se cancelan después de mirar.
  const stop = (event: Event) => event.preventDefault();
  equal(clicked('in'), true, 'atendido');
  equal(loc.query, 'ir=1', 'dirección nueva');
  document.addEventListener('click', stop);
  const handled = (id: string, init?: MouseEventInit) => {
    const before = location.href;
    clicked(id, init);
    return location.href !== before;
  };
  equal([handled('out'), handled('blank'), handled('far'), handled('in', { ctrlKey: true })].join(), 'false,false,false,false', 'no atendidos');
  document.removeEventListener('click', stop);
  loc.remove();
  restore();
});

test('iron-query-params: de texto a objeto y de vuelta', async () => {
  equal(JSON.stringify(decodeParams('a=1&b&c=hola+mundo&d=%2F')), '{"a":"1","b":"","c":"hola mundo","d":"/"}', 'decodifica');
  equal(encodeParams({ a: 1, b: '', c: null, d: 'x/y?' }), 'a=1&b&d=x/y?', 'codifica');
  const params = await mountElement<IronQueryParams>('iron-query-params', '<iron-query-params params-string="q=gato"></iron-query-params>');
  await settle(params);
  equal(JSON.stringify(params.paramsObject), '{"q":"gato"}', 'desde el atributo');
  const strings = count(params, 'params-string-changed');
  params.paramsObject = { q: 'perro', orden: 'nombre' };
  equal(`${params.paramsString} ${strings()}`, 'q=perro&orden=nombre 1', 'desde el objeto');
});

await run();
