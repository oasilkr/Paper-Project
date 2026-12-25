import '../paper-input.js';
import type { PaperInput } from '../paper-input.js';
import type { PaperInputContainer } from '../paper-input-container.js';
import { count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const containerOf = (element: PaperInput) => element.shadowRoot!.querySelector('paper-input-container')!;

/** Espera al campo, a su contenedor y a los avisos de slot. */
async function ready(element: PaperInput): Promise<void> {
  for (let round = 0; round < 3; round++) {
    await settle(element);
    await settle(containerOf(element));
    await wait(0);
  }
}

async function mount(markup: string): Promise<PaperInput> {
  const element = await mountElement<PaperInput>('paper-input', markup);
  await ready(element);
  return element;
}

const content = (container: PaperInputContainer) => container.shadowRoot!.querySelector('.input-content')!;
const floating = (element: PaperInput) => content(containerOf(element)).classList.contains('label-is-floating');
const part = (element: PaperInput, selector: string) => element.shadowRoot!.querySelector<HTMLElement>(selector)!;
const shown = (target: Element) => getComputedStyle(target).visibility === 'visible';

async function type(element: PaperInput, value: string): Promise<void> {
  const input = element.nativeInput!;
  input.value = value;
  input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  await ready(element);
}

test('etiqueta, nombre accesible y atributos por defecto', async () => {
  const element = await mount('<paper-input label="Nombre"></paper-input>');
  const input = element.nativeInput!;
  equal(part(element, 'label').textContent, 'Nombre', 'etiqueta');
  equal(input.getAttribute('aria-labelledby'), 'label', 'aria-labelledby');
  equal(input.getAttribute('autocomplete'), 'off', 'autocomplete');
  equal(input.getAttribute('autocapitalize'), 'none', 'autocapitalize');
  equal(input.hasAttribute('type'), false, 'type');
  equal(element.value, '', 'valor');
  equal(element.invalid, false, 'válido');
});

test('sin etiqueta se oculta label', async () => {
  const element = await mount('<paper-input></paper-input>');
  equal(getComputedStyle(part(element, 'label')).display, 'none', 'label');
  equal(element.nativeInput!.hasAttribute('aria-labelledby'), false, 'sin aria-labelledby');
});

test('pasa atributos al input', async () => {
  const element = await mount(
    '<paper-input type="email" title="Ayuda" inputmode="email" autocapitalize="words" maxlength="9" input-role="combobox" readonly></paper-input>',
  );
  const input = element.nativeInput!;
  equal(input.type, 'email', 'type');
  equal(input.title, 'Ayuda', 'title');
  equal(input.getAttribute('inputmode'), 'email', 'inputmode');
  equal(input.getAttribute('autocapitalize'), 'words', 'autocapitalize');
  equal(input.maxLength, 9, 'maxlength');
  equal(input.getAttribute('role'), 'combobox', 'role');
  equal(input.readOnly, true, 'readonly');
  element.autocapitalize = 'characters';
  await ready(element);
  equal(input.getAttribute('autocapitalize'), 'characters', 'propiedad nativa');
});

test('value: atributo, código y escritura', async () => {
  const element = await mount('<paper-input label="N" value="Ana"></paper-input>');
  equal(element.nativeInput!.value, 'Ana', 'atributo');
  equal(floating(element), true, 'etiqueta arriba');
  const values: string[] = [];
  element.addEventListener('value-changed', (event) => values.push((event as CustomEvent).detail.value));
  element.value = 'Eva';
  equal(element.nativeInput!.value, 'Eva', 'síncrono');
  element.value = 'Eva';
  let seen = '';
  element.addEventListener('input', () => (seen = element.value));
  await type(element, 'Luz');
  equal(element.value, 'Luz', 'escritura');
  equal(seen, 'Luz', 'value al llegar input');
  equal(values.join(), 'Eva,Luz', 'avisos');
  await type(element, '');
  equal(floating(element), false, 'etiqueta abajo');
  element.value = null;
  equal(element.value, '', 'null');
});

test('la etiqueta queda arriba con placeholder, always-float-label o fecha', async () => {
  for (const attribute of ['placeholder="x"', 'always-float-label', 'type="date"']) {
    const element = await mount(`<paper-input label="L" ${attribute}></paper-input>`);
    equal(floating(element), true, attribute);
  }
});

test('no-label-float oculta la etiqueta cuando hay contenido', async () => {
  const element = await mount('<paper-input label="L" no-label-float></paper-input>');
  equal(shown(part(element, 'label')), true, 'vacío');
  await type(element, 'a');
  equal(floating(element), false, 'no sube');
  await until(() => !shown(part(element, 'label')), 'oculta');
});

test('foco: llega al input, se refleja y resalta', async () => {
  const element = await mount('<paper-input label="L"></paper-input>');
  const changes: boolean[] = [];
  element.addEventListener('focused-changed', (event) => changes.push((event as CustomEvent).detail.value));
  element.focus();
  await ready(element);
  equal(element.shadowRoot!.activeElement, element.nativeInput, 'activo');
  equal(element.focused, true, 'focused');
  equal(element.hasAttribute('focused'), true, 'atributo');
  equal(floating(element), false, 'vacío no flota');
  const line = containerOf(element).shadowRoot!.querySelector('.underline')!;
  equal(line.classList.contains('is-highlighted'), true, 'subrayado');
  element.blur();
  await ready(element);
  equal(element.focused, false, 'sin foco');
  equal(changes.join(), 'true,false', 'avisos');
});

test('la etiqueta vuelve a su color aunque se salga del campo mientras aún se mueve', async () => {
  // El fallo iba y venía: varias veces, para no darlo por bueno por suerte.
  for (let turn = 1; turn <= 3; turn++) {
    const element = await mount('<paper-input label="L"></paper-input>');
    const label = part(element, 'label');
    const color = () => getComputedStyle(label).color;
    const still = color();
    element.focus();
    await type(element, '5');
    await wait(80);
    equal(label.getAnimations().length > 0 && color() !== still, true, `${turn}: moviéndose, con el color del foco`);
    element.nativeInput!.blur();
    await wait(60);
    equal(color(), still, `${turn}: fuera`);
  }
});

test('pasar el foco entre prefijo e input no sale del campo', async () => {
  const element = await mount('<paper-input label="L"><button slot="prefix">p</button></paper-input>');
  const changes = count(element, 'focused-changed');
  element.focus();
  element.querySelector('button')!.focus();
  await ready(element);
  equal(element.focused, true, 'focused');
  (document.activeElement as HTMLElement).blur();
  equal(changes() >= 2, true, 'avisos');
});

test('prefijo y sufijo llegan al contenedor', async () => {
  const element = await mount('<paper-input label="L"><span slot="prefix">$</span><span slot="suffix">€</span></paper-input>');
  const [prefix, suffix] = element.querySelectorAll('span');
  equal(getComputedStyle(prefix!).display, 'inline-block', 'estilo del contenedor a través del slot');
  equal(prefix!.getBoundingClientRect().right <= element.nativeInput!.getBoundingClientRect().left + 1, true, 'antes');
  equal(suffix!.getBoundingClientRect().left >= element.nativeInput!.getBoundingClientRect().right - 1, true, 'después');
});

test('disabled', async () => {
  const element = await mount('<paper-input label="L"></paper-input>');
  const changes = count(element, 'disabled-changed');
  element.focus();
  element.disabled = true;
  await ready(element);
  equal(element.nativeInput!.disabled, true, 'input');
  equal(element.focused, false, 'sin foco');
  equal(element.getAttribute('aria-disabled'), 'true', 'aria');
  equal(getComputedStyle(containerOf(element)).opacity, '0.33', 'opacidad');
  element.disabled = false;
  await ready(element);
  equal(element.nativeInput!.disabled, false, 'habilitado');
  equal(element.hasAttribute('disabled'), false, 'sin atributo');
  equal(changes(), 2, 'avisos');
});

test('disabled desde el marcado se puede quitar', async () => {
  const element = await mount('<paper-input disabled></paper-input>');
  equal(element.nativeInput!.disabled, true, 'deshabilitado');
  element.removeAttribute('disabled');
  await ready(element);
  equal(element.disabled, false, 'propiedad');
  equal(element.nativeInput!.disabled, false, 'input');
});

test('auto-validate con required: marca al salir y limpia al escribir', async () => {
  const element = await mount('<paper-input label="L" required auto-validate error-message="Falta"></paper-input>');
  equal(element.invalid, false, 'al cargar');
  const error = part(element, 'paper-input-error');
  equal(shown(error), false, 'error oculto');
  const changes = count(element, 'invalid-changed');
  element.focus();
  element.blur();
  await ready(element);
  equal(element.invalid, true, 'al salir');
  equal(element.hasAttribute('invalid'), true, 'atributo');
  equal(shown(error), true, 'error visible');
  equal(element.nativeInput!.getAttribute('aria-describedby'), 'error', 'describedby');
  equal(element.nativeInput!.getAttribute('aria-invalid'), 'true', 'aria-invalid');
  await type(element, 'a');
  equal(element.invalid, false, 'corregido');
  await until(() => !shown(error), 'error oculto otra vez');
  equal(changes(), 2, 'avisos');
});

test('auto-validate comprueba un valor inicial', async () => {
  const element = await mount('<paper-input auto-validate pattern="[0-9]+" value="abc" error-message="Solo números"></paper-input>');
  equal(element.invalid, true, 'no válido');
  equal(shown(part(element, 'paper-input-error')), true, 'error visible');
});

test('validate() justo después de asignar, y validador propio', async () => {
  const element = await mount('<paper-input></paper-input>');
  element.required = true;
  equal(element.validate(), false, 'required recién puesto');
  element.value = 'gato';
  equal(element.validate(), true, 'con valor');
  element.validator = (value) => value === 'perro';
  equal(element.validate(), false, 'validador');
  equal(element.invalid, true, 'marcado');
});

test('invalid puesto por código llega al contenedor', async () => {
  const element = await mount('<paper-input error-message="Mal"></paper-input>');
  element.invalid = true;
  await ready(element);
  equal(containerOf(element).invalid, true, 'contenedor');
  equal(shown(part(element, 'paper-input-error')), true, 'error');
});

test('error-message añadido después recibe el estado', async () => {
  const element = await mount('<paper-input></paper-input>');
  element.invalid = true;
  element.errorMessage = 'Tarde';
  await ready(element);
  equal(shown(part(element, 'paper-input-error')), true, 'visible');
});

test('contador de caracteres', async () => {
  const element = await mount('<paper-input char-counter maxlength="10"></paper-input>');
  const counter = part(element, 'paper-input-char-counter');
  const text = () => counter.shadowRoot!.textContent!.trim();
  await until(() => text() === '0/10', 'inicial');
  await type(element, 'abc');
  await until(() => text() === '3/10', 'tres');
  equal(element.nativeInput!.getAttribute('aria-describedby'), 'char-counter', 'describedby');
});

test('el contador sigue a maxlength si cambia', async () => {
  const element = await mount('<paper-input char-counter value="hola"></paper-input>');
  const text = () => part(element, 'paper-input-char-counter').shadowRoot!.textContent!.trim();
  await until(() => text() === '4', 'sin máximo');
  element.maxlength = 10;
  await until(() => text() === '4/10', 'con él');
  element.maxlength = undefined;
  await until(() => text() === '4', 'y otra vez sin él');
});

test('allowed-pattern', async () => {
  const element = await mount('<paper-input allowed-pattern="[0-9]"></paper-input>');
  await type(element, '12');
  await type(element, '12a');
  equal(element.value, '12', 'revertido');
});

test('change se vuelve a emitir fuera', async () => {
  const element = await mount('<paper-input></paper-input>');
  let detail: Event | undefined;
  fixture.addEventListener('change', (event) => (detail = (event as CustomEvent).detail.sourceEvent), { once: true });
  element.nativeInput!.dispatchEvent(new Event('change', { bubbles: true }));
  equal(detail?.type, 'change', 'sourceEvent');
});

test('updateValueAndPreserveCaret', async () => {
  const element = await mount('<paper-input value="abcd"></paper-input>');
  element.nativeInput!.setSelectionRange(2, 2);
  element.updateValueAndPreserveCaret('ABCD');
  equal(element.value, 'ABCD', 'valor');
  equal(element.nativeInput!.selectionStart, 2, 'cursor');
});

/** Lo seleccionado en el campo: con los dos números iguales, solo el cursor. */
const selection = (element: PaperInput) => `${element.nativeInput!.selectionStart}-${element.nativeInput!.selectionEnd}`;

test('focus() deja el cursor donde estaba, sin seleccionar lo escrito', async () => {
  const element = await mount('<paper-input label="Monto" value="30000"></paper-input>');
  element.focus();
  equal(selection(element), '5-5', 'la primera vez, al final');
  element.nativeInput!.setSelectionRange(2, 2);
  element.blur();
  element.focus();
  equal(selection(element), '2-2', 'luego, donde se dejó');
});

test('pulsar la etiqueta o un adorno lleva el cursor al campo, sin seleccionar lo escrito', async () => {
  const element = await mount(
    '<paper-input label="Monto" value="30000"><span slot="prefix">$</span><button slot="suffix">x</button></paper-input>',
  );
  const press = (target: Element) => !target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true, cancelable: true }));
  const label = part(element, 'label');
  for (const target of [label, element.querySelector('span')!]) {
    equal(press(target), true, 'se ocupa el campo');
    equal(`${element.focused} ${selection(element)}`, 'true 5-5', 'foco y cursor');
    equal(press(target), false, 'con el foco ya dentro, el navegador');
    element.blur();
  }
  for (const target of [element.nativeInput!, element.querySelector('button')!]) equal(press(target), false, 'el campo y los botones, el navegador');
  element.value = '';
  equal(press(label), false, 'sin nada escrito, el navegador');
});

async function form(markup: string) {
  const element = await mount(`<form>${markup}</form>`);
  const parent = element.closest('form')!;
  let submits = 0;
  parent.addEventListener('submit', (event) => {
    event.preventDefault();
    submits++;
  });
  return { element, parent, submits: () => submits };
}

test('formulario: envía el valor y se reinicia', async () => {
  const { element, parent } = await form('<paper-input name="city" value="Lima"></paper-input>');
  equal(element.form, parent, 'form');
  equal(new FormData(parent).get('city'), 'Lima', 'inicial');
  await type(element, 'Quito');
  equal(new FormData(parent).get('city'), 'Quito', 'escrito');
  parent.reset();
  await ready(element);
  equal(element.value, 'Lima', 'reinicio');
});

test('formulario: validación nativa', async () => {
  const { element, parent } = await form('<paper-input name="n" required error-message="Falta"></paper-input>');
  equal(element.matches(':invalid'), true, ':invalid');
  equal(element.validationMessage, 'Falta', 'mensaje');
  equal(element.invalid, false, 'sin marcar');
  equal(parent.checkValidity(), false, 'form');
  equal(element.invalid, true, 'marcado');
  element.value = 'a';
  equal(parent.checkValidity(), true, 'válido');
});

test('formulario: fieldset deshabilitado', async () => {
  const { element, parent } = await form('<fieldset disabled><paper-input name="n" value="a"></paper-input></fieldset>');
  equal(element.nativeInput!.disabled, true, 'input');
  equal(new FormData(parent).get('n'), null, 'no se envía');
  parent.querySelector('fieldset')!.disabled = false;
  await ready(element);
  equal(element.nativeInput!.disabled, false, 'habilitado');
});

test('formulario: Enter envía', async () => {
  const { element, submits } = await form('<paper-input name="n"></paper-input><input name="other">');
  key(element.nativeInput!, 'keydown', 'Enter');
  await wait(10);
  equal(submits(), 1, 'enviado');
  element.addEventListener('keydown', (event) => event.preventDefault());
  key(element.nativeInput!, 'keydown', 'Enter');
  await wait(10);
  equal(submits(), 1, 'cancelado');
});

test('formulario: Enter respeta un botón de envío deshabilitado', async () => {
  const { element, submits } = await form('<paper-input name="n"></paper-input><button disabled>ok</button>');
  key(element.nativeInput!, 'keydown', 'Enter');
  await wait(10);
  equal(submits(), 0, 'no enviado');
});

test('contenedor con input nativo, error y contador', async () => {
  const container = await mountElement<PaperInputContainer>(
    'paper-input-container',
    `<paper-input-container auto-validate>
       <label slot="label">L</label>
       <input slot="input" required maxlength="5">
       <paper-input-error slot="add-on">Falta</paper-input-error>
       <paper-input-char-counter slot="add-on"></paper-input-char-counter>
     </paper-input-container>`,
  );
  const input = container.querySelector('input')!;
  const error = container.querySelector('paper-input-error')!;
  const counter = container.querySelector('paper-input-char-counter')!;
  await wait(0);
  input.value = 'ab';
  input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await settle(container);
  equal(content(container).classList.contains('label-is-floating'), true, 'flota');
  await until(() => counter.shadowRoot!.textContent!.trim() === '2/5', 'contador');
  input.value = '';
  input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await settle(container);
  equal(container.invalid, true, 'no válido');
  equal(shown(error), true, 'error');
});

test('outlined: borde en vez de subrayado, con el texto a la misma altura', async () => {
  const element = await mount('<paper-input outlined label="Nombre" style="width:215px"></paper-input>');
  const container = containerOf(element);
  const inside = (selector: string) => container.shadowRoot!.querySelector<HTMLElement>(selector)!;
  const host = element.getBoundingClientRect();
  const rel = (target: Element) => {
    const box = target.getBoundingClientRect();
    return `${Math.round(box.left - host.left)} ${Math.round(box.top - host.top)} ${Math.round(box.width)} ${Math.round(box.height)}`;
  };
  equal(element.hasAttribute('outlined') && container.hasAttribute('outlined'), true, 'reflejado y pasado al contenedor');
  equal(element.offsetHeight, 72, 'alto');
  equal(rel(inside('.input-wrapper')), '0 16 215 48', 'campo');
  equal(rel(inside('fieldset')), '0 7 215 57', 'borde, que deja sitio al hueco');
  equal(getComputedStyle(inside('.underline')).display, 'none', 'sin subrayado');
  const frame = getComputedStyle(inside('fieldset'));
  equal(`${frame.borderTopWidth} ${frame.borderTopColor} ${frame.borderTopLeftRadius}`, '1px rgb(115, 115, 115) 4px', 'borde gris');
  equal(rel(element.nativeInput!).startsWith('12 28 '), true, `texto a 12px, a la altura del subrayado: ${rel(element.nativeInput!)}`);
  const label = part(element, 'label');
  equal(rel(label).startsWith('12 28 '), true, 'etiqueta dentro');
  equal(inside('legend').getBoundingClientRect().width < 1, true, 'hueco cerrado');
  await type(element, 'Ana');
  await until(() => {
    const { top, height } = label.getBoundingClientRect();
    return Math.abs(top + height / 2 - inside('.input-wrapper').getBoundingClientRect().top) <= 1;
  }, 'sobre el borde');
  equal(Math.round(label.getBoundingClientRect().left - host.left), 12, 'etiqueta a 12px');
  const range = document.createRange();
  range.selectNodeContents(label);
  const notch = inside('legend span').getBoundingClientRect().width;
  equal(Math.abs(notch - 8 - range.getBoundingClientRect().width) <= 1.5, true, `hueco a medida: ${notch}`);
});

test('outlined: foco, error y un hueco que sigue a la etiqueta', async () => {
  const element = await mount('<paper-input outlined label="Nombre" required auto-validate error-message="Falta"></paper-input>');
  const container = containerOf(element);
  const frame = () => getComputedStyle(container.shadowRoot!.querySelector('fieldset')!);
  element.nativeInput!.focus();
  await ready(element);
  equal(`${frame().borderTopWidth} ${frame().borderTopColor}`, '2px rgb(63, 81, 181)', 'foco en índigo');
  element.nativeInput!.blur();
  await ready(element);
  equal(element.invalid, true, 'no válido');
  equal(frame().borderTopColor, 'rgb(221, 44, 0)', 'error en rojo');
  const error = part(element, 'paper-input-error');
  equal(Math.round(error.getBoundingClientRect().left - element.getBoundingClientRect().left), 12, 'error a 12px');
  element.label = 'Nombre completo';
  await type(element, 'Ana');
  equal(container.shadowRoot!.querySelector('legend span')!.textContent, 'Nombre completo', 'el hueco sigue a la etiqueta');
  element.label = '';
  await ready(element);
  equal(container.shadowRoot!.querySelector('legend'), null, 'sin etiqueta no hay hueco');
  const top = (selector: string) => container.shadowRoot!.querySelector(selector)!.getBoundingClientRect().top;
  equal(top('fieldset'), top('.input-wrapper'), 'y el borde no sobresale');
  element.outlined = false;
  await ready(element);
  equal(container.shadowRoot!.querySelector('fieldset'), null, 'quitar outlined lo quita');
  equal(getComputedStyle(container.shadowRoot!.querySelector('.underline')!).display, 'block', 'vuelve el subrayado');
});

test('outlined: prefijo a 12px, sufijo a 8px y no-label-float de 40px', async () => {
  fixture.innerHTML =
    '<paper-input outlined label="Precio" style="width:215px"><span slot="prefix">$</span><span slot="suffix" style="display:inline-block;width:24px">€</span></paper-input>' +
    '<paper-input outlined no-label-float label="Buscar"></paper-input>';
  const [priced, search] = [...fixture.querySelectorAll('paper-input')] as PaperInput[];
  await ready(priced!);
  await ready(search!);
  const host = priced!.getBoundingClientRect();
  const prefix = priced!.querySelector('[slot="prefix"]')!.getBoundingClientRect();
  const suffix = priced!.querySelector('[slot="suffix"]')!.getBoundingClientRect();
  equal(Math.round(prefix.left - host.left), 12, 'prefijo');
  equal(Math.round(host.right - suffix.right), 8, 'sufijo');
  equal(Math.round(suffix.left - priced!.nativeInput!.getBoundingClientRect().right), 4, 'hueco ante el sufijo');
  equal(search!.offsetHeight, 48, 'sin hueco arriba');
  const wrapper = containerOf(search!).shadowRoot!.querySelector('.input-wrapper')!;
  equal(wrapper.getBoundingClientRect().height, 40, 'campo');
  equal(containerOf(search!).shadowRoot!.querySelector('legend'), null, 'sin hueco');
});

test('outlined en RTL: la etiqueta flotante y su hueco van a la derecha', async () => {
  const element = await mount('<paper-input outlined dir="rtl" label="Nombre" value="Ana" style="width:215px"></paper-input>');
  await wait(300);
  const host = element.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(part(element, 'label'));
  equal(Math.round(host.right - range.getBoundingClientRect().right), 12, 'etiqueta a 12px del borde derecho');
  const legend = containerOf(element).shadowRoot!.querySelector('legend span')!.getBoundingClientRect();
  equal(Math.round(host.right - legend.right), 8, 'hueco a la derecha');
});

for (const [kind, attributes] of [['con subrayado', ''], ['con borde', 'outlined'], ['con contador', 'char-counter maxlength="9"']] as const) {
  test(`el mensaje de error abre su sitio al salir y lo devuelve al irse: ${kind}`, async () => {
    fixture.innerHTML = `<paper-input label="L" ${attributes} error-message="Falta"></paper-input><p style="margin:0">Debajo</p>`;
    const element = fixture.querySelector('paper-input')!;
    const below = fixture.querySelector('p')!;
    await ready(element);
    const plain = element.offsetHeight;
    element.invalid = true;
    await until(() => element.offsetHeight === plain + 20, 'crece un renglón');
    const error = part(element, 'paper-input-error');
    equal(error.getBoundingClientRect().bottom <= below.getBoundingClientRect().top, true, 'no pisa lo de debajo');
    if (attributes.startsWith('char')) {
      const counter = part(element, 'paper-input-char-counter').getBoundingClientRect();
      equal(Math.round(counter.top), Math.round(error.getBoundingClientRect().top), 'el contador, en su mismo renglón');
      equal(Math.round(counter.right), Math.round(element.getBoundingClientRect().right), 'y a la derecha');
      equal(getComputedStyle(part(element, 'paper-input-char-counter')).overflow, 'visible', 'se ve, aunque no ocupe alto');
    }
    element.invalid = false;
    await until(() => element.offsetHeight === plain, 'vuelve a su alto');
  });
}

test('un mensaje de error largo ocupa los renglones que necesita', async () => {
  const element = await mount('<paper-input style="width:80px" error-message="Escriba su nombre completo, como en el pasaporte"></paper-input>');
  const plain = element.offsetHeight;
  element.invalid = true;
  await until(() => element.offsetHeight >= plain + 60, 'tres renglones o más');
});

test('sin mensaje de error, el campo no válido no cambia de alto', async () => {
  const element = await mount('<paper-input label="L"></paper-input>');
  const plain = element.offsetHeight;
  element.invalid = true;
  await ready(element);
  await wait(300);
  equal(element.offsetHeight, plain, 'alto');
});

await run();
