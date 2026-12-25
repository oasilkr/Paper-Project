/**
 * Lo que todo control de formulario ofrece por igual: envía su valor, vuelve al
 * inicial, lo recupera, se deshabilita (él o su `fieldset`) y tiene la misma
 * API de validez que uno nativo.
 *
 * Un control nuevo se añade a `CONTROLS`.
 */
import type { LitElement } from 'lit';
import '../../font-roboto-local/roboto.js';
import '../../iron-form/iron-form.js';
import '../../paper-autocomplete/paper-autocomplete.js';
import '../../paper-button/paper-button.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-color-picker/paper-color-picker.js';
import '../../paper-date-picker/paper-calendar.js';
import '../../paper-date-picker/paper-date-picker-range.js';
import '../../paper-country-picker/paper-country-picker.js';
import '../../paper-date-picker/paper-date-picker.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-light.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-multi.js';
import '../../paper-dropdown-menu/paper-dropdown-menu.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import '../../paper-input/paper-input.js';
import '../../paper-input/paper-textarea.js';
import '../../paper-item/paper-item.js';
import { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import '../../paper-radio-button/paper-radio-button.js';
import '../../paper-search/paper-search.js';
import '../../paper-segment/paper-segment.js';
import '../../paper-segmented-button/paper-segmented-button.js';
import '../../paper-slider/paper-slider-range.js';
import '../../paper-slider/paper-slider.js';
import '../../paper-swatch-picker/paper-swatch-picker.js';
import '../../paper-timepicker/paper-timepicker.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

type Control = LitElement & {
  disabled: boolean;
  readonly form: HTMLFormElement | null;
  readonly validity: ValidityState;
  readonly validationMessage: string;
  readonly willValidate: boolean;
  checkValidity(): boolean;
  reportValidity(): boolean;
  setCustomValidity(message: string): void;
  validate?(): boolean;
  invalid?: boolean;
  formStateRestoreCallback(state: unknown, mode: string): void;
  readonly _internals: ElementInternals;
};

interface Case {
  tag: string;
  attributes: string;
  content?: string;
  /** Lo que envía de serie. */
  sent: string;
  /** Lo cambia por código. */
  change(control: any): void;
  /** Lo que envía después. */
  changed: string;
  /** Lo que el navegador le devolvería al volver atrás con `changed` puesto. */
  state: () => unknown;
}

const LIST =
  '<paper-listbox slot="dropdown-content" attr-for-selected="value" SEL><paper-item value="uno">uno</paper-item><paper-item value="dos">dos</paper-item></paper-listbox>';
const SEGMENTS = '<paper-segment value="dia">Día</paper-segment><paper-segment value="mes">Mes</paper-segment><paper-segment value="ano">Año</paper-segment>';
const pair = (...values: string[]) => {
  const data = new FormData();
  for (const value of values) data.append('c', value);
  return data;
};
const text = (from: string, to: string): Pick<Case, 'attributes' | 'sent' | 'change' | 'changed' | 'state'> => ({
  attributes: `value="${from}"`,
  sent: from,
  change: (control) => (control.value = to),
  changed: to,
  state: () => to,
});
const check = { attributes: 'checked', sent: 'on', change: (control: any) => (control.checked = false), changed: '', state: () => null };

const CONTROLS: Record<string, Case> = {
  'paper-input': { tag: 'paper-input', ...text('Ana', 'Eva') },
  'paper-textarea': { tag: 'paper-textarea', ...text('Ana', 'Eva') },
  'paper-autocomplete': { tag: 'paper-autocomplete', ...text('Ana', 'Eva') },
  'paper-search': { tag: 'paper-search', ...text('Ana', 'Eva') },
  'paper-country-picker': { tag: 'paper-country-picker', ...text('CR', 'MX') },
  'paper-timepicker': { tag: 'paper-timepicker', ...text('09:30', '17:00') },
  'paper-date-picker': { tag: 'paper-date-picker', ...text('2026-01-05', '2026-02-06') },
  'paper-date-picker-range': { tag: 'paper-date-picker-range', ...text('2026-01-05/2026-01-09', '2026-02-06/2026-02-08') },
  'paper-calendar': { tag: 'paper-calendar', ...text('2026-01-05', '2026-02-06') },
  'paper-dropdown-menu': {
    tag: 'paper-dropdown-menu',
    ...text('uno', 'dos'),
    attributes: '',
    content: LIST.replace('SEL', 'selected="uno"'),
    change: (control) => (control.querySelector('paper-listbox').selected = 'dos'),
  },
  'paper-dropdown-menu-light': {
    tag: 'paper-dropdown-menu-light',
    ...text('uno', 'dos'),
    attributes: '',
    content: LIST.replace('SEL', 'selected="uno"'),
    change: (control) => (control.querySelector('paper-listbox').selected = 'dos'),
  },
  'paper-dropdown-menu-multi': {
    tag: 'paper-dropdown-menu-multi',
    attributes: '',
    content: LIST.replace('SEL', `selected-values='["uno"]'`),
    sent: 'uno',
    change: (control) => (control.querySelector('paper-listbox').selectedValues = ['uno', 'dos']),
    changed: 'uno,dos',
    state: () => '["uno","dos"]',
  },
  'paper-slider': { tag: 'paper-slider', ...text('20', '70'), change: (control) => (control.value = 70) },
  'paper-slider-range': {
    tag: 'paper-slider-range',
    attributes: 'value-start="10" value-end="40"',
    sent: '10,40',
    change: (control) => (control.valueEnd = 60),
    changed: '10,60',
    state: () => pair('10', '60'),
  },
  'paper-swatch-picker': { tag: 'paper-swatch-picker', ...text('#ff0000', '#00ff00'), attributes: 'color="#ff0000"', change: (control) => (control.color = '#00ff00') },
  'paper-color-picker': { tag: 'paper-color-picker', ...text('#ff0000', '#00ff00') },
  'paper-segmented-button': { tag: 'paper-segmented-button', ...text('dia', 'mes'), attributes: 'selected="dia"', content: SEGMENTS, change: (control) => (control.selected = 'mes') },
  'paper-segmented-button multi': {
    tag: 'paper-segmented-button',
    attributes: `multi selected-values='["dia"]'`,
    content: SEGMENTS,
    sent: 'dia',
    // Se envían en el orden en que se ven, no en el que se eligieron.
    change: (control) => (control.selectedValues = ['ano', 'dia']),
    changed: 'dia,ano',
    state: () => '["dia","ano"]',
  },
  'paper-checkbox': { tag: 'paper-checkbox', ...check },
  'paper-toggle-button': { tag: 'paper-toggle-button', ...check },
  'paper-radio-button': { tag: 'paper-radio-button', ...check },
};

const form = () => fixture.querySelector('form')!;
const sent = () => new FormData(form()).getAll('c').join();
const markup = ({ tag, attributes, content = '' }: Case, extra = '') =>
  `<${tag} name="c" aria-label="c" ${attributes} ${extra}>${content}</${tag}>`;

async function mount(html: string): Promise<Control> {
  fixture.innerHTML = `<form><fieldset>${html}</fieldset></form>`;
  const control = fixture.querySelector('fieldset')!.firstElementChild as Control;
  await settle(control);
  await wait(30);
  return control;
}

/** `true` si pedirle el foco lo lleva a él o a algo suyo. */
async function takesFocus(control: Control): Promise<boolean> {
  (document.activeElement as HTMLElement | null)?.blur();
  control.focus();
  await wait(20);
  return control.matches(':focus-within');
}

for (const [name, one] of Object.entries(CONTROLS)) {
  test(`${name}: envía su valor, también recién cambiado, y vuelve al inicial`, async () => {
    const control = await mount(markup(one));
    equal(control.form, form(), 'su formulario');
    equal(sent(), one.sent, 'de serie');
    one.change(control);
    equal(sent(), one.changed, 'en el mismo turno');
    await settle(control);
    equal(sent(), one.changed, 'después');
    form().reset();
    await settle(control);
    equal(sent(), one.sent, 'restablecido');
  });

  test(`${name}: con saveResetValues() de iron-form vuelve a lo que tenía entonces, entero`, async () => {
    fixture.innerHTML = `<iron-form><form><fieldset>${markup(one)}</fieldset></form></iron-form>`;
    const control = fixture.querySelector('fieldset')!.firstElementChild as Control;
    await settle(control);
    await wait(30);
    /** Lo que envía y lo que se ve elegido. */
    const state = () => [sent(), ...[...control.querySelectorAll('.iron-selected')].map((item) => item.textContent)].join();
    const first = state();
    one.change(control);
    await settle(control);
    const saved = state();
    equal(saved === first, false, 'ha cambiado');
    const holder = fixture.querySelector('iron-form')!;
    holder.saveResetValues();
    const reset = new Promise((resolve) => holder.addEventListener('iron-form-reset', resolve, { once: true }));
    holder.reset();
    await reset;
    await settle(control);
    equal(state(), saved, 'lo guardado');
  });

  test(`${name}: recupera lo que tenía al volver atrás`, async () => {
    const control = await mount(markup(one));
    control.formStateRestoreCallback(one.state(), 'restore');
    await settle(control);
    equal(sent(), one.changed, 'recuperado');
  });

  test(`${name}: deshabilitado, él o su fieldset, ni envía ni toma el foco; y vuelve`, async () => {
    const control = await mount(markup(one));
    const field = fixture.querySelector('fieldset')!;
    for (const [who, put] of [
      ['él', (value: boolean) => (control.disabled = value)],
      ['fieldset', (value: boolean) => (field.disabled = value)],
    ] as const) {
      equal(await takesFocus(control), true, `${who}: foco antes`);
      put(true);
      await wait(30);
      equal(`${sent()}|${await takesFocus(control)}|${control.willValidate}`, '|false|false', `${who}: deshabilitado`);
      put(false);
      await wait(30);
      equal(`${sent()}|${await takesFocus(control)}|${control.willValidate}`, `${one.sent}|true|true`, `${who}: otra vez habilitado`);
    }
  });

  test(`${name}: misma API de validez que un control nativo`, async () => {
    const control = await mount(markup(one));
    const native = document.createElement('input');
    const state = (field: Pick<Control, 'checkValidity' | 'validity' | 'validationMessage' | 'willValidate'>) =>
      `${field.checkValidity()} ${field.validity.valid} ${field.validity.customError} ${field.validationMessage} ${field.willValidate}`;
    equal(state(control), state(native), 'de serie');
    for (const field of [control, native]) field.setCustomValidity('No vale');
    equal(state(control), state(native), 'con un mensaje');
    equal(`${control.reportValidity()} ${form().checkValidity()}`, 'false false', 'el formulario tampoco vale');
    if (control.validate) equal(`${control.validate()} ${control.invalid}`, 'false true', 'validate() lo marca');
    // Cambiar el valor no quita el mensaje: lo quita quien lo puso.
    one.change(control);
    await settle(control);
    equal(control.validationMessage, 'No vale', 'sigue tras cambiar');
    for (const field of [control, native]) field.setCustomValidity('');
    equal(state(control), state(native), 'sin él');
    if (control.validate) equal(`${control.validate()} ${control.invalid}`, 'true false', 'validate() lo desmarca');
  });
}

/** Pide enviar el formulario, como un botón; `true` si sale. */
function submit(): boolean {
  let out = false;
  const onSubmit = (event: Event) => {
    event.preventDefault();
    out = true;
  };
  form().addEventListener('submit', onSubmit);
  form().requestSubmit();
  form().removeEventListener('submit', onSubmit);
  return out;
}

/** El mismo control, sin nada puesto. */
const blank = (one: Case): Case => ({
  ...one,
  attributes: '',
  content: (one.content ?? '').replace(/ selected(-values)?=("[^"]*"|'[^']*')/, ''),
});

/** Lo cambia una persona: escribe y sale, elige de la lista o pulsa. */
const write = (value: string) => (control: Control) => {
  const field = control.shadowRoot!.querySelector<PaperInput>('paper-input.field') ?? (control as unknown as PaperInput);
  const input = field.nativeInput!;
  input.value = value;
  input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
};
/** Busca, y elige con Intro. */
const search = (text: string) => (control: Control) => {
  write(text)(control);
  const input = control.shadowRoot!.querySelector<PaperInput>('paper-input.field')!.nativeInput!;
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }));
};
const choose = (control: Control) => control.querySelectorAll<HTMLElement>('paper-item')[1]!.click();
const press = (control: Control) => control.click();

/** Los que se marcan en rojo, y cómo los llena una persona. */
const BY_HAND: Record<string, (control: Control) => void> = {
  'paper-input': write('Eva'),
  'paper-textarea': write('Eva'),
  'paper-autocomplete': write('Eva'),
  'paper-search': write('Eva'),
  'paper-country-picker': search('méxico'),
  'paper-timepicker': write('17:00'),
  'paper-date-picker': write('6/2/2026'),
  'paper-date-picker-range': write('6/2/2026 – 8/2/2026'),
  'paper-dropdown-menu': choose,
  'paper-dropdown-menu-light': choose,
  'paper-dropdown-menu-multi': choose,
  'paper-checkbox': press,
  'paper-toggle-button': press,
  'paper-radio-button': press,
};

for (const [name, byHand] of Object.entries(BY_HAND)) {
  const one = CONTROLS[name]!;
  const byCode = (control: Control) => ('checked' in control ? void (control.checked = true) : one.change(control));
  const ways = [['a mano', byHand], ['por código', byCode]] as const;
  const red = async (control: Control) => {
    await settle(control);
    // Lo de dentro va con él: ni se queda atrás ni se adelanta.
    const inner = control.shadowRoot!.querySelector<Control>('paper-input');
    return inner && inner.invalid !== control.invalid ? `dentro ${inner.invalid}, fuera ${control.invalid}` : control.invalid;
  };

  for (const [how, fill] of ways) {
    test(`${name}: el rojo de un envío se quita al llenarlo ${how}`, async () => {
      const control = await mount(markup(blank(one), 'required'));
      equal(`${submit()} ${await red(control)}`, 'false true', 'vacío no sale y se marca');
      fill(control);
      equal(await red(control), false, 'lleno');
      equal(`${submit()} ${await red(control)}`, 'true false', 'sale');
    });

    test(`${name}: el rojo que pone la página se queda al cambiarlo ${how}`, async () => {
      const control = await mount(markup(one, 'invalid'));
      equal(await red(control), true, 'al pintarse, con un valor que vale');
      fill(control);
      equal(await red(control), true, 'cambiado');
      control.invalid = false;
      equal(await red(control), false, 'lo quita la página');
    });

    test(`${name}: marcado por la página y por un envío, el rojo es de la página: sigue al llenarlo ${how}`, async () => {
      for (const first of ['la página', 'el envío']) {
        const control = await mount(markup(blank(one), 'required'));
        if (first === 'el envío') submit();
        control.invalid = true;
        if (first === 'la página') submit();
        fill(control);
        equal(await red(control), true, `lleno; antes ${first}`);
        equal(submit(), true, 'sale: manda el valor');
      }
    });
  }

  test(`${name}: lo que marca validate() se quita al corregirlo o al dejar de ser obligatorio, no antes`, async () => {
    const control = await mount(markup(blank(one), 'required')) as Control & { required: boolean };
    equal(`${control.validate!()} ${await red(control)}`, 'false true', 'vacío');
    await takesFocus(control);
    (document.activeElement as HTMLElement | null)?.blur();
    equal(await red(control), true, 'sigue vacío');
    byCode(control);
    equal(await red(control), false, 'lleno');
    const other = await mount(markup(blank(one), 'required')) as Control & { required: boolean };
    other.validate!();
    other.required = false;
    equal(await red(other), false, 'ya no es obligatorio');
  });

  test(`${name}: con un mensaje de setCustomValidity() el rojo dura lo que el mensaje`, async () => {
    const control = await mount(markup(one));
    control.setCustomValidity('Ya está cogido');
    equal(`${control.validate!()} ${await red(control)}`, 'false true', 'con el mensaje');
    byCode(control);
    equal(await red(control), true, 'cambiado, con el mensaje');
    control.setCustomValidity('');
    equal(await red(control), false, 'sin él');
  });
}

for (const [name, one] of Object.entries(CONTROLS)) {
  test(`${name}: si no vale, el navegador lleva a él el foco al enviar`, async () => {
    const control = await mount(markup(blank(one), 'required'));
    // Sin `checkValidity()`, que pondría al día lo que aquí se comprueba.
    if (control.validity.valid) control.setCustomValidity('No vale');
    (document.activeElement as HTMLElement | null)?.blur();
    equal(submit(), false, 'no sale');
    equal(control.matches(':focus-within'), true, 'el foco');
  });
}

for (const [name, one] of Object.entries(CONTROLS)) {
  test(`${name}: el navegador no tiene mensaje que enseñar en su globo; se lee en validationMessage`, async () => {
    const control = await mount(markup(blank(one), 'required'));
    if (control.validity.valid) control.setCustomValidity('No vale');
    submit();
    const { validationMessage } = control;
    equal(`«${control._internals.validationMessage.trim()}» ${validationMessage !== ''}`, '«» true', 'en blanco para él');
    control.setCustomValidity('Otro');
    equal(`«${control._internals.validationMessage.trim()}» ${control.validationMessage}`, '«» Otro', 'cambiado');
  });
}

test('en Firefox, que abre el globo aunque esté en blanco, el navegador se queda con el mensaje', async () => {
  Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0' });
  try {
    const control = await mount('<paper-checkbox name="c" aria-label="c"></paper-checkbox>');
    control.setCustomValidity('No vale');
    equal(`${control._internals.validationMessage}|${control.validationMessage}`, 'No vale|No vale', 'el mismo');
  } finally {
    delete (navigator as { userAgent?: string }).userAgent;
  }
});

for (const name of ['paper-input', 'paper-textarea', 'paper-autocomplete', 'paper-search', 'paper-country-picker', 'paper-timepicker', 'paper-date-picker', 'paper-date-picker-range']) {
  test(`${name}: al pasar el ratón por él vacío y obligatorio el navegador no enseña su mensaje, y sí el title de la página`, async () => {
    // Lo enseña si no hay ningún `title`, ni en blanco, desde el campo nativo hacia arriba.
    const titles = (control: Control) => {
      const field = control.shadowRoot!.querySelector<PaperInput>('paper-input.field') ?? (control as unknown as PaperInput);
      const found: string[] = [];
      for (let node: Element | null | undefined = field.nativeInput; node; node = node.parentElement ?? (node.getRootNode() as Partial<ShadowRoot>).host) {
        const title = node.getAttribute('title');
        if (title !== null) found.push(`«${title}»`);
      }
      return found[0] ?? 'ninguno';
    };
    const one = CONTROLS[name]!;
    const control = await mount(markup(blank(one), 'required'));
    equal(titles(control), '«»', 'vacío');
    one.change(control);
    await settle(control);
    equal(titles(control), 'ninguno', 'lleno');
    equal(titles(await mount(markup(blank(one), 'required title="Ayuda"'))), '«Ayuda»', 'con el suyo');
    fixture.innerHTML = `<form><fieldset title="Datos">${markup(blank(one), 'required')}</fieldset></form>`;
    const inside = fixture.querySelector('fieldset')!.firstElementChild as Control;
    await settle(inside);
    await wait(30);
    equal(titles(inside), '«Datos»', 'con el de lo que lo contiene');
  });
}

test('paper-calendar: el foco va al día de ahora aunque se haya cambiado de mes', async () => {
  const control = await mount('<paper-calendar name="c" aria-label="c" required></paper-calendar>');
  control.shadowRoot!.querySelector('.grid')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, composed: true }));
  await settle(control);
  (document.activeElement as HTMLElement | null)?.blur();
  submit();
  equal((control.shadowRoot!.activeElement as HTMLElement | null)?.tabIndex, 0, 'un día al que llega el tabulador');
});

for (const name of ['paper-input', 'paper-textarea', 'paper-autocomplete', 'paper-country-picker', 'paper-timepicker', 'paper-date-picker', 'paper-date-picker-range', 'paper-dropdown-menu', 'paper-dropdown-menu-light', 'paper-dropdown-menu-multi']) {
  test(`${name}: el mensaje de setCustomValidity se lee en el campo, en vez de error-message`, async () => {
    const control = await mount(markup(CONTROLS[name]!, 'error-message="Otro"'));
    /** El texto que se ve, con sus raíces de sombra. */
    const shown = (node: Node): string => {
      if (node instanceof Text) return node.data;
      // Un `slot` no tiene caja: decide lo que lleva dentro.
      if (node instanceof Element && node.localName !== 'slot' && (node.localName === 'style' || !node.checkVisibility({ visibilityProperty: true }))) return '';
      const nodes = node instanceof HTMLSlotElement && node.assignedNodes().length ? node.assignedNodes() : ((node as Element).shadowRoot ?? node).childNodes;
      return [...nodes].map(shown).join('');
    };
    control.setCustomValidity('Ya está cogido');
    control.validate!();
    await until(() => shown(control).includes('Ya está cogido'), 'se lee');
    equal(shown(control).includes('Otro'), false, 'sin el otro');
    control.setCustomValidity('');
    control.invalid = true;
    await until(() => shown(control).includes('Otro'), 'sin mensaje, el suyo');
  });
}

for (const [number, tag] of ['paper-dropdown-menu', 'paper-dropdown-menu-light', 'paper-dropdown-menu-multi'].entries()) {
  test(`${tag}: vuelve al inicial aunque su lista se registre después que él`, async () => {
    const late = `x-lista-tardia-${number}`;
    fixture.innerHTML = `<form><${tag} name="c"><${late} slot="dropdown-content" selected="1" selected-values="[1]"><paper-item>Uno</paper-item><paper-item>Dos</paper-item></${late}></${tag}></form>`;
    await settle(fixture.querySelector<Control>(tag)!);
    await wait(30);
    customElements.define(late, class extends PaperListbox {});
    const list = fixture.querySelector<PaperListbox>(late)!;
    await until(() => sent() === 'Dos', 'inicial');
    if (tag.endsWith('multi')) list.selectedValues = [0];
    else list.selected = 0;
    await until(() => sent() === 'Uno', 'cambiado');
    form().reset();
    await wait(30);
    equal(sent(), 'Dos', 'restablecido');
  });
}

test('dentro de un fieldset deshabilitado se ven y se anuncian como con disabled', async () => {
  for (const [name, one] of Object.entries(CONTROLS)) {
    const look = (control: Control) => {
      const parts = [control, ...control.shadowRoot!.querySelectorAll('*')].filter((part) => !['style', 'slot'].includes(part.localName));
      return parts.map((part) => {
        const { opacity, color, backgroundColor, borderTopColor, pointerEvents } = getComputedStyle(part);
        return [opacity, color, backgroundColor, borderTopColor, pointerEvents].join(' ');
      }).join('\n');
    };
    const own = await mount(markup(one, 'disabled'));
    await wait(350);
    const expected = `${own.getAttribute('aria-disabled')}\n${look(own)}`;
    const inside = await mount(markup(one));
    fixture.querySelector('fieldset')!.disabled = true;
    await wait(400);
    const got = `${inside.getAttribute('aria-disabled')}\n${look(inside)}`;
    if (got !== expected) {
      const lines = expected.split('\n');
      const at = got.split('\n').findIndex((line, i) => line !== lines[i]);
      equal(got.split('\n')[at], lines[at], `${name}, ${at ? `pieza ${at}` : 'aria-disabled'}`);
    }
  }
});

for (const name of ['paper-checkbox', 'paper-toggle-button', 'paper-radio-button', 'paper-segmented-button']) {
  test(`${name}: dentro de un fieldset deshabilitado no cambia con clic ni con teclado`, async () => {
    const one = CONTROLS[name]!;
    const control = await mount(markup(name === 'paper-segmented-button' ? one : { ...one, attributes: '' }));
    const field = fixture.querySelector('fieldset')!;
    const target = (control.querySelector('[value="mes"]') ?? control) as HTMLElement;
    const values = () => {
      const { checked, selected } = control as unknown as { checked?: boolean; selected?: string };
      return String(checked ?? selected);
    };
    const before = values();
    field.disabled = true;
    await wait(30);
    target.click();
    key(target, 'keydown', 'Enter');
    key(target, 'keydown', ' ');
    key(target, 'keyup', ' ');
    await wait(20);
    equal(values(), before, 'igual');
    field.disabled = false;
    await wait(30);
    target.click();
    equal(values() === before, false, 'habilitado, cambia');
  });
}

/* Los campos de texto envían con Intro, como uno nativo: también lo recién escrito. */
for (const [tag, text, sent] of [
  ['paper-input', 'Eva', 'Eva'],
  ['paper-autocomplete', 'Eva', 'Eva'],
  ['paper-search', 'Eva', 'Eva'],
  ['paper-country-picker', '', ''],
  ['paper-timepicker', '17:00', '17:00'],
  ['paper-date-picker', '', ''],
] as const) {
  test(`${tag}: Intro envía el formulario, y no si el botón de envío está deshabilitado`, async () => {
    fixture.innerHTML = `<form><${tag} name="x"></${tag}><paper-button type="submit">Enviar</paper-button></form>`;
    const control = fixture.querySelector(tag) as unknown as Control;
    await settle(control);
    await wait(20);
    const sends: string[] = [];
    form().addEventListener('submit', (event) => {
      event.preventDefault();
      sends.push(String(new FormData(form()).get('x') ?? ''));
    });
    const input = (control.shadowRoot!.querySelector<PaperInput>('paper-input') ?? (control as unknown as PaperInput)).nativeInput!;
    input.focus();
    if (text) {
      input.value = text;
      input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    }
    key(input, 'keydown', 'Enter');
    await wait(30);
    equal(sends.join('|'), sent, 'lo enviado');
    equal(sends.length, 1, 'una vez');
    key(input, 'keydown', 'Enter', { shiftKey: true });
    await wait(30);
    equal(sends.length, 1, 'con Mayús no');
    fixture.querySelector<HTMLElement & { disabled: boolean }>('paper-button')!.disabled = true;
    key(input, 'keydown', 'Enter');
    await wait(30);
    equal(sends.length, 1, 'botón deshabilitado');
  });
}

run();
