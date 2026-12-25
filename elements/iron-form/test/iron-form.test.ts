/** Pruebas de `iron-form` en navegador. Se abren con `test/index.html`. */
import { LitElement, html } from 'lit';
import '../iron-form.js';
import '../../iron-input/iron-input.js';
import '../../paper-input/paper-input.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import '../../paper-dropdown-menu/paper-dropdown-menu.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-item/paper-item.js';
import '../../paper-slider/paper-slider.js';
import '../../paper-button/paper-button.js';
import '../../paper-segment/paper-segment.js';
import '../../paper-segmented-button/paper-segmented-button.js';
import type { IronForm } from '../iron-form.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const ACTION = new URL('./respuesta.json', import.meta.url).href.replace('/dist/', '/');

async function form(inner: string, attributes = '', formAttributes = `action="${ACTION}"`): Promise<IronForm> {
  const element = await mountElement<IronForm>('iron-form', `<iron-form ${attributes}><form ${formAttributes}>${inner}</form></iron-form>`);
  await settle(element);
  await wait(20);
  return element;
}

const $ = <T extends Element = HTMLElement & Record<string, unknown>>(selector: string) => fixture.querySelector(selector) as unknown as T;

test('serializa nativos y nuestros; repetidos en lista; sin botones, archivos ni desactivados', async () => {
  const element = await form(`
    <input name="a" value="1"><input name="a" value="2">
    <input type="checkbox" name="n" value="si" checked><input type="checkbox" name="n2">
    <select name="s" multiple><option selected>x</option><option>y</option><option selected>z</option></select>
    <input type="file" name="f"><input name="off" value="no" disabled><button name="b" value="v">b</button>
    <paper-input name="campo" value="Ana"></paper-input>
    <paper-checkbox name="extra" value="queso" checked></paper-checkbox><paper-checkbox name="extra" value="mas"></paper-checkbox>
    <paper-toggle-button name="t" checked></paper-toggle-button>
    <paper-slider name="vol" value="30"></paper-slider>
    <paper-dropdown-menu name="color" no-animations><paper-listbox slot="dropdown-content" selected="1"><paper-item>Rojo</paper-item><paper-item>Azul</paper-item></paper-listbox></paper-dropdown-menu>`);
  await wait(30);
  equal(
    JSON.stringify(element.serializeForm()),
    '{"a":["1","2"],"n":"si","s":["x","z"],"campo":"Ana","extra":"queso","t":"on","vol":"30","color":"Azul"}',
    'datos',
  );
});

class FieldsInside extends LitElement {
  override render() {
    return html`<input name="dentro" value="sombra" /><input name="no" type="checkbox" />`;
  }
}
customElements.define('fields-inside', FieldsInside);

/** Un componente que pone el valor de su campo por código, ya dibujado. */
class FilledInside extends LitElement {
  override render() {
    return html`<paper-input name="nota"></paper-input>`;
  }
  override firstUpdated() {
    this.shadowRoot!.querySelector('paper-input')!.value = 'puesto';
  }
}
customElements.define('filled-inside', FilledInside);

class ChoiceInside extends LitElement {
  override render() {
    return html`<paper-segmented-button name="vista" selected="dia"><paper-segment value="dia">Día</paper-segment><paper-segment value="mes">Mes</paper-segment></paper-segmented-button>`;
  }
}
customElements.define('choice-inside', ChoiceInside);

test('también los campos dentro de la raíz de sombra de otro componente', async () => {
  const element = await form('<fields-inside></fields-inside><input name="fuera" value="luz">');
  equal(JSON.stringify(element.serializeForm()), '{"fuera":"luz","dentro":"sombra"}', 'datos');
});

test('validate: el formulario y cada campo muestran su error; novalidate lo salta', async () => {
  const element = await form('<paper-input name="nombre" required></paper-input><input name="x" required>');
  const input = $('paper-input');
  equal(`${element.validate()} ${input['invalid']}`, 'false true', 'inválido');
  input['value'] = 'Ana';
  ($('input[name="x"]') as unknown as HTMLInputElement).value = 'y';
  await settle(input as never);
  equal(`${element.validate()} ${input['invalid']}`, 'true false', 'válido');
  const skip = await form('<paper-input name="nombre" required></paper-input>', '', `action="${ACTION}" novalidate`);
  equal(skip.validate(), true, 'novalidate');
});

test('submit inválido: iron-form-invalid y nada se envía', async () => {
  const element = await form('<paper-input name="nombre" required></paper-input>');
  const invalid = count(element, 'iron-form-invalid');
  const sent = count(element, 'iron-form-submit');
  element.submit();
  equal(`${invalid()} ${sent()} ${element.request}`, '1 0 undefined', 'no enviado');
});

test('submit con GET: params, iron-form-submit y la respuesta', async () => {
  const element = await form('<paper-input name="nombre" value="Ana"></paper-input><paper-checkbox name="ok" checked></paper-checkbox>');
  let detail: unknown;
  let response: unknown;
  element.addEventListener('iron-form-submit', (event) => (detail = (event as CustomEvent).detail));
  element.addEventListener('iron-form-response', (event) => (response = (event as CustomEvent).detail.response));
  element.submit();
  await until(() => response !== undefined, 'respuesta');
  equal(JSON.stringify(detail), '{"nombre":"Ana","ok":"on"}', 'enviado');
  equal(JSON.stringify(element.request!.params), '{"nombre":"Ana","ok":"on"}', 'como params');
  equal(`${element.request!.method} ${element.request!.lastRequest!.url.endsWith('respuesta.json?nombre=Ana&ok=on')}`, 'GET true', 'dirección');
  equal((response as { saludo: string }).saludo, 'hola', 'respuesta');
});

test('POST pone body; presubmit cancelado no envía', async () => {
  const element = await form('<input name="a" value="1">', 'headers=\'{"x-prueba": "1"}\'', `action="${ACTION}" method="post"`);
  element.addEventListener('iron-form-presubmit', (event) => event.preventDefault(), { once: true });
  const sent = count(element, 'iron-form-submit');
  element.submit();
  equal(`${JSON.stringify(element.request!.body)} ${element.request!.method} ${element.request!.contentType} ${sent()}`, '{"a":"1"} post application/x-www-form-urlencoded 0', 'preparado');
  equal(`${element.request!.headers['x-prueba']} ${element.request!.lastRequest}`, '1 undefined', 'cabeceras y sin enviar');
});

test('paper-button type="submit" envía por iron-form; el submit nativo no recarga', async () => {
  const element = await form('<input name="a" value="1"><paper-button type="submit">Enviar</paper-button>');
  const sent = count(element, 'iron-form-submit');
  $('paper-button').click();
  await until(() => sent() === 1, 'enviado');
  equal(location.pathname.endsWith('/test/index.html'), true, 'sin navegar');
});

test('un botón de enviar con campos inválidos: sin globo, iron-form-invalid y foco en el primero', async () => {
  const element = await form('<paper-input name="a" value="x"></paper-input><paper-input name="b" required></paper-input><paper-button type="submit">Enviar</paper-button>');
  const invalid = count(element, 'iron-form-invalid');
  const sent = count(element, 'iron-form-submit');
  let prevented = 0;
  element.form!.addEventListener('invalid', (event) => event.defaultPrevented && prevented++, true);
  $('paper-button').click();
  await until(() => invalid() === 1, 'aviso');
  const second = fixture.querySelectorAll('paper-input')[1] as unknown as HTMLElement & { invalid: boolean };
  equal(`${sent()} ${prevented} ${second.invalid} ${document.activeElement === second}`, '0 1 true true', 'aviso propio');
});

test('al pulsar con el ratón un botón nativo: un solo iron-form-invalid y el foco en el primero, no en el último', async () => {
  const element = await form('<paper-input name="a" required></paper-input><paper-input name="b" required></paper-input><paper-input name="c" required></paper-input><button>Enviar</button>');
  const invalid = count(element, 'iron-form-invalid');
  const fields = [...fixture.querySelectorAll('paper-input')];
  const focused: number[] = [];
  element.addEventListener('focusin', (event) => focused.push(fields.indexOf(event.target as (typeof fields)[number])));
  // Con un clic de verdad no hay código en marcha: entre un aviso y el siguiente
  // corren las microtareas. Con `click()` no, así que se avisa a mano.
  for (const field of fields) {
    field.dispatchEvent(new Event('invalid', { cancelable: true }));
    await null;
  }
  await until(() => invalid() > 0, 'aviso');
  await wait(20);
  equal(`${invalid()} ${focused.join()}`, '1 0', 'avisos y focos');
});

test('reset: valores iniciales, sin errores; saveResetValues guarda otros', async () => {
  const element = await form('<paper-input name="n" value="Ana" required></paper-input><paper-checkbox name="c"></paper-checkbox><fields-inside></fields-inside>');
  const input = $('paper-input');
  const box = $('paper-checkbox');
  const shadowInput = $('fields-inside').shadowRoot!.querySelector('input') as HTMLInputElement;
  const resets = count(element, 'iron-form-reset');
  input['value'] = '';
  element.validate();
  box['checked'] = true;
  shadowInput.value = 'cambiado';
  element.reset();
  await until(() => resets() === 1, 'reset');
  equal(`${input['value']} ${input['invalid']} ${box['checked']} ${shadowInput.value}`, 'Ana false false sombra', 'restablecido');
  input['value'] = 'Bea';
  box['checked'] = true;
  element.saveResetValues();
  input['value'] = 'otro';
  element.reset();
  await until(() => resets() === 2, 'reset 2');
  equal(`${input['value']} ${box['checked']}`, 'Bea true', 'guardados a mano');
});

test('reset: también un control nuestro dentro de otro componente, y lo que guarde', async () => {
  const element = await form('<choice-inside></choice-inside>');
  const choice = $('choice-inside').shadowRoot!.querySelector('paper-segmented-button')!;
  const resets = count(element, 'iron-form-reset');
  choice.selected = 'mes';
  element.reset();
  await until(() => resets() === 1, 'reset');
  equal(choice.selected, 'dia', 'el inicial');
  choice.selected = 'mes';
  element.saveResetValues();
  choice.selected = 'dia';
  element.reset();
  await until(() => resets() === 2, 'reset 2');
  equal(choice.selected, 'mes', 'el guardado');
});

test('reset: dentro de otro componente, lo inicial es lo que tenía al empezar, aunque lo pusiera su código', async () => {
  const element = await form('<filled-inside></filled-inside>');
  const input = $('filled-inside').shadowRoot!.querySelector('paper-input')!;
  const resets = count(element, 'iron-form-reset');
  equal(input.value, 'puesto', 'al empezar');
  input.value = 'cambiado';
  element.reset();
  await until(() => resets() === 1, 'reset');
  equal(input.value, 'puesto', 'vuelve');
});

test('un <form> añadido después también se atiende', async () => {
  const element = await mountElement<IronForm>('iron-form', '<iron-form></iron-form>');
  equal(element.form, null, 'sin form');
  element.innerHTML = `<form action="${ACTION}"><input name="tarde" value="si"></form>`;
  await wait(10);
  equal(`${element.form?.localName} ${JSON.stringify(element.serializeForm())}`, 'form {"tarde":"si"}', 'atendido');
});

/** Lo que sale por la red: tipo y cuerpo, sin llegar a enviarlo. */
async function capture(element: IronForm): Promise<{ type: string | undefined; body: unknown }> {
  const { send, setRequestHeader } = XMLHttpRequest.prototype;
  let type: string | undefined;
  let body: unknown;
  XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
    if (name.toLowerCase() === 'content-type') type = value;
    setRequestHeader.call(this, name, value);
  };
  XMLHttpRequest.prototype.send = (sent) => void (body = sent);
  try {
    element.submit();
  } finally {
    Object.assign(XMLHttpRequest.prototype, { send, setRequestHeader });
  }
  return { type, body };
}

test('POST: un nombre repetido se envía una vez por valor', async () => {
  const element = await form('<paper-checkbox name="c" value="a" checked>A</paper-checkbox><paper-checkbox name="c" value="b" checked>B</paper-checkbox>', '', `action="${ACTION}" method="post"`);
  const { type, body } = await capture(element);
  equal(`${type} ${String(body)}`, 'application/x-www-form-urlencoded c=a&c=b', 'dos parejas');
});

test('POST multipart/form-data: FormData con archivos y campos nuestros; el navegador pone el tipo', async () => {
  const element = await form('<paper-input name="n" value="Ana"></paper-input><input type="file" name="f"><fields-inside></fields-inside>', '', `action="${ACTION}" method="post" enctype="multipart/form-data"`);
  const files = new DataTransfer();
  files.items.add(new File(['hola'], 'nota.txt', { type: 'text/plain' }));
  $<HTMLInputElement>('input[type=file]').files = files.files;
  const inside = element.serializeForm();
  const { type, body } = await capture(element);
  equal(body instanceof FormData, true, 'FormData');
  const data = body as FormData;
  equal(`${type} ${String(data.get('n'))} ${(data.get('f') as File).name}`, 'undefined Ana nota.txt', 'campo y archivo, sin tipo a mano');
  equal([...data.keys()].filter((name) => name !== 'f').join(), Object.keys(inside).join(), 'los mismos campos que serializeForm');
  equal('f' in inside, false, 'serializeForm sigue sin archivos');
});

test('reset: un iron-input vuelve con su input, también a lo guardado con saveResetValues', async () => {
  fixture.innerHTML = '<iron-form><form><iron-input><input name="cajas" value="2"></iron-input></form></iron-form>';
  const element = fixture.querySelector('iron-form')!;
  const field = fixture.querySelector('iron-input')!;
  const input = fixture.querySelector('input')!;
  await until(() => field.bindValue === '2', 'listo');
  await wait(20);
  const resets = count(element, 'iron-form-reset');
  field.bindValue = '15';
  element.reset();
  await until(() => resets() === 1, 'avisa');
  await wait(20);
  equal(`${input.value} ${field.bindValue}`, '2 2', 'lo del principio');
  field.bindValue = '30';
  element.saveResetValues();
  field.bindValue = '40';
  element.reset();
  await until(() => resets() === 2, 'avisa otra vez');
  await wait(20);
  equal(`${input.value} ${field.bindValue}`, '30 30', 'lo guardado');
});

await run();
