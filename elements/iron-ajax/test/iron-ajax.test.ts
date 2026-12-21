/** Pruebas de `iron-ajax` e `iron-request` en navegador. Se abren con `test/index.html`. */
import '../iron-ajax.js';
import type { IronAjax } from '../iron-ajax.js';
import type { IronRequest } from '../iron-request.js';
import { count, equal, mountElement, run, settle, test, until } from '../../test-support/harness.js';

const DATA = new URL('./datos.json', import.meta.url).href.replace('/dist/', '/');
const PREFIXED = DATA.replace('datos.json', 'prefijo.json');
const MISSING = DATA.replace('datos.json', 'no-existe.json');

async function ajax(attributes: string): Promise<IronAjax> {
  const element = await mountElement<IronAjax>('iron-ajax', `<iron-ajax ${attributes}></iron-ajax>`);
  await settle(element);
  return element;
}

test('invisible; params, cabeceras y opciones', async () => {
  const element = await ajax(`url="/x?a=1" params='{"b": "dos tres", "c": [1, 2], "d": null}' headers='{"X-Prueba": 7}' content-type="application/json"`);
  equal(getComputedStyle(element).display, 'none', 'oculto');
  equal(element.requestUrl, '/x?a=1&b=dos%20tres&c=1&c=2&d', 'requestUrl');
  equal(JSON.stringify(element.requestHeaders), '{"content-type":"application/json","X-Prueba":"7"}', 'requestHeaders');
  element.removeAttribute('content-type');
  element.contentType = null;
  element.body = 'a=1';
  equal(element.requestHeaders['content-type'], 'application/x-www-form-urlencoded', 'texto en body');
});

test('generateRequest: JSON, eventos y estado', async () => {
  const element = await ajax(`url="${DATA}"`);
  const responses = count(element, 'response');
  const loading: boolean[] = [];
  element.addEventListener('loading-changed', (event) => loading.push((event as CustomEvent).detail.value));
  const request = element.generateRequest();
  equal(`${element.loading} ${element.hasAttribute('loading')} ${element.activeRequests.length}`, 'true true 1', 'en curso');
  await request.completes;
  await until(() => element.activeRequests.length === 0, 'termina');
  equal(JSON.stringify(element.lastResponse), '{"saludo":"hola","numeros":[1,2,3]}', 'lastResponse');
  equal(`${responses()} ${loading.join()} ${element.activeRequests.length} ${request.status}`, '1 true,false 0 200', 'después');
});

test('auto pide al cambiar url, juntando cambios seguidos', async () => {
  const element = await ajax(`auto debounce-duration="30"`);
  const requests = count(element, 'iron-ajax-request');
  element.url = MISSING;
  element.url = DATA;
  await until(() => element.lastResponse != null, 'respuesta');
  equal(`${requests()} ${element.lastRequest?.url}`, `1 ${DATA}`, 'una sola');
});

test('un error rellena lastError y lanza iron-ajax-error', async () => {
  const element = await ajax(`url="${MISSING}"`);
  const errors = count(element, 'iron-ajax-error');
  const request = element.generateRequest();
  let rejected = false;
  await request.completes.catch(() => (rejected = true));
  await until(() => !element.loading, 'termina');
  equal(`${rejected} ${element.lastError?.status} ${errors()} ${element.lastResponse}`, 'true 404 1 null', 'error');
});

test('iron-ajax-presend cancelado no envía nada', async () => {
  const element = await ajax(`url="${DATA}"`);
  element.addEventListener('iron-ajax-presend', (event) => event.preventDefault(), { once: true });
  const sent = count(element, 'request');
  const request = element.generateRequest();
  await request.completes.catch(() => undefined);
  equal(`${sent()} ${request.aborted} ${element.loading}`, '0 true false', 'cancelada');
});

test('handle-as text y json-prefix', async () => {
  const text = await ajax(`url="${DATA}" handle-as="text"`);
  await text.generateRequest().completes;
  equal(typeof text.lastResponse, 'string', 'texto');
  const prefixed = await ajax(`url="${PREFIXED}" json-prefix=")]}'"`);
  await prefixed.generateRequest().completes;
  equal(JSON.stringify(prefixed.lastResponse), '{"protegido":true}', 'sin prefijo');
});

const newRequest = () => document.createElement('iron-request') as IronRequest;

test('iron-request: codifica el cuerpo según el tipo', async () => {
  const sent: unknown[] = [];
  const original = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (body) {
    sent.push(body);
  };
  try {
    newRequest().send({ url: DATA, method: 'POST', body: { a: 'x y', b: 'l1\nl2' }, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    newRequest().send({ url: DATA, method: 'POST', body: { a: 1 }, headers: { 'content-type': 'application/json' } });
    newRequest().send({ url: DATA, method: 'POST', body: 'tal cual' });
    newRequest().send({ url: DATA, method: 'POST', body: { c: ['a', 'b y'], d: [] }, headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  } finally {
    XMLHttpRequest.prototype.send = original;
  }
  equal(sent.join(' | '), 'a=x+y&b=l1%0D%0Al2 | {"a":1} | tal cual | c=a&c=b+y', 'cuerpos');
  const request = newRequest();
  equal(request.send({ url: DATA, handleAs: 'json' }) instanceof Promise, true, 'primera vez');
  equal(request.send({ url: DATA }), null, 'segunda vez');
  await request.completes;
  equal(`${request.succeeded} ${(request.response as { saludo: string }).saludo}`, 'true hola', 'respuesta');
});

await run();
