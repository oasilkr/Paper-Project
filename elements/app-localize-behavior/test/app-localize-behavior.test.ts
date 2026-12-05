import { LitElement, html } from 'lit';
import { AppLocalizeMixin, MessageFormat, type AppLocalize } from '../app-localize-behavior.js';
import { count, equal, mountElement, run, settle, test } from '../../test-support/harness.js';

class Greeting extends AppLocalizeMixin(LitElement) implements AppLocalize {
  override render() {
    return html`<span>${this.localize('hola', 'nombre', 'Ana')}</span>`;
  }
}
customElements.define('x-greeting', Greeting);

const text = (element: Greeting) => element.shadowRoot!.querySelector('span')!.textContent;
const mount = async () => {
  const element = await mountElement<Greeting>('x-greeting', '<x-greeting language="es"></x-greeting>');
  element.resources = { es: { hola: 'Hola, {nombre}' }, en: { hola: 'Hello, {nombre}' } };
  await settle(element);
  return element;
};
const say = (message: string, values: Record<string, unknown> = {}, language = 'es') =>
  new MessageFormat(message, language).format(values);

test('traduce y se vuelve a dibujar al cambiar de idioma', async () => {
  const element = await mount();
  equal(text(element), 'Hola, Ana', 'es');
  element.language = 'en';
  await settle(element);
  equal(text(element), 'Hello, Ana', 'en');
});

test('sin texto devuelve vacío, o la clave con use-key-if-missing', async () => {
  const element = await mount();
  equal(element.localize('nada'), '', 'vacío');
  element.useKeyIfMissing = true;
  equal(element.localize('nada'), 'nada', 'clave');
  element.language = 'de';
  equal(element.localize('hola'), 'hola', 'idioma sin textos');
});

test('un mensaje mal escrito se muestra tal cual', async () => {
  const element = await mount();
  element.resources = { es: { roto: 'Hola {', hola: '' } };
  equal(element.localize('roto'), 'Hola {', 'tal cual');
});

test('plural, con =0, offset y #', async () => {
  const plural = '{n, plural, offset:1 =0 {nadie} =1 {solo tú} one {tú y # persona} other {tú y # personas}}';
  equal(say(plural, { n: 0 }), 'nadie', '0');
  equal(say(plural, { n: 1 }), 'solo tú', '1');
  equal(say(plural, { n: 2 }), 'tú y 1 persona', '2');
  equal(say(plural, { n: 5 }), 'tú y 4 personas', '5');
});

test('ordinales, select y anidados', async () => {
  const ordinal = '{n, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}';
  equal([1, 2, 3, 4, 22].map((n) => say(ordinal, { n }, 'en')).join(), '1st,2nd,3rd,4th,22nd', 'ordinal');
  const nested = '{sexo, select, f {ella tiene {n, plural, one {# gato} other {# gatos}}} other {tiene {n}}}';
  equal(say(nested, { sexo: 'f', n: 2 }), 'ella tiene 2 gatos', 'anidado');
  equal(say(nested, { sexo: 'x', n: 2 }), 'tiene 2', 'other');
});

test('números, fechas y formatos propios', async () => {
  equal(say('{n, number}', { n: 1234.5 }, 'en'), '1,234.5', 'número');
  equal(say('{n, number, percent}', { n: 0.25 }, 'en'), '25%', 'porcentaje');
  const own = new MessageFormat('{n, number, USD}', 'en', { number: { USD: { style: 'currency', currency: 'USD' } } });
  equal(own.format({ n: 3 }), '$3.00', 'propio');
  const date = new Date(2026, 11, 4, 15, 30);
  equal(say('{d, date, long}', { d: date }, 'en'), 'December 4, 2026', 'fecha');
  equal(say('{d, time, short}', { d: date }, 'en').replace(/\s/g, ' '), '3:30 PM', 'hora');
});

test('apóstrofos, llaves literales y variables sin valor', async () => {
  equal(say("l'eau y it''s"), "l'eau y it's", 'apóstrofos');
  equal(say("'{no es variable}' y \\{tampoco\\}"), '{no es variable} y {tampoco}', 'literales');
  equal(say('Precio # {x}'), 'Precio # {x}', 'sin valor');
});

test('un idioma mal escrito no rompe', async () => {
  equal(say('{n, plural, one {uno} other {varios}}', { n: 1 }, '??'), say('{n, plural, one {uno} other {varios}}', { n: 1 }, navigator.language), 'cae al del navegador');
  equal(say('hola', {}, 'es_ES'), 'hola', 'guion bajo');
});

test('carga archivos, los combina y avisa', async () => {
  const element = await mountElement<Greeting>('x-greeting', '<x-greeting language="es"></x-greeting>');
  const loaded = count(element, 'app-localize-resources-loaded');
  // Los JSON no se compilan: están junto al código fuente de la prueba.
  const base = new URL('.', import.meta.url).pathname.replace('/dist/', '/');
  await element.loadResources(`${base}locales.json`);
  await settle(element);
  equal(text(element), 'Hola, Ana', 'cargado');
  await element.loadResources(`${base}fr.json`, 'fr', true);
  element.language = 'fr';
  await settle(element);
  equal(text(element), 'Salut, Ana', 'francés');
  equal(element.resources!['es']!['adios'], 'Adiós', 'se conserva');
  await element.loadResources(`${base}fr.json`, 'fr');
  equal(Object.keys(element.resources!).join(), 'fr', 'sin merge, sustituye');
  equal(loaded(), 3, 'avisos');
});

test('un archivo que no existe avisa del error y se puede reintentar', async () => {
  const element = await mount();
  const failed = count(element, 'app-localize-resources-error');
  await element.loadResources('/no-existe.json');
  await element.loadResources('/no-existe.json');
  equal(failed(), 2, 'avisos');
  equal(text(element), 'Hola, Ana', 'no cambia');
});

await run();
