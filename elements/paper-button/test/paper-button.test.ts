/** Pruebas de `paper-button` en navegador. Se abren con `test/index.html`. */
import '../paper-button.js';
import type { PaperButton } from '../paper-button.js';
import {
  count, equal, fixture, key, mountElement, pointerDown, pointerUp, run, settle, test, until,
} from '../../test-support/harness.js';

const mount = (markup = '<paper-button>Botón</paper-button>') =>
  mountElement<PaperButton>('paper-button', markup);

const ripple = (button: PaperButton) => button.shadowRoot!.querySelector('paper-ripple');
const waves = (button: PaperButton) => ripple(button)?.ripples.length ?? 0;

test('valores por defecto: role, tabindex, elevación 0, sin aria-pressed', async () => {
  const b = await mount();
  equal(b.getAttribute('role'), 'button', 'role');
  equal(b.getAttribute('tabindex'), '0', 'tabindex');
  equal(b.getAttribute('elevation'), '0', 'elevation');
  equal(b.hasAttribute('aria-pressed'), false, 'aria-pressed');
  equal(b.hasAttribute('aria-disabled'), false, 'aria-disabled');
  equal(getComputedStyle(b).textTransform, 'uppercase', 'text-transform');
  equal(getComputedStyle(b).display, 'inline-flex', 'display');
});

test('respeta role y tabindex puestos por quien lo usa', async () => {
  const b = await mount('<paper-button role="menuitem" tabindex="3">x</paper-button>');
  equal(b.getAttribute('role'), 'menuitem', 'role');
  equal(b.getAttribute('tabindex'), '3', 'tabindex');
});

test('raised: elevación 1 con sombra de 2dp; al quitarlo vuelve a 0', async () => {
  const b = await mount('<paper-button raised>x</paper-button>');
  equal(b.getAttribute('elevation'), '1', 'elevation');
  equal(getComputedStyle(b).boxShadow.includes('0px 2px 2px 0px'), true, 'sombra 2dp');
  b.raised = false;
  await settle(b);
  equal(b.getAttribute('elevation'), '0', 'elevation sin raised');
});

test('las variables de elevación existentes sustituyen la sombra', async () => {
  const b = await mount('<paper-button raised style="--shadow-elevation-2dp: 0 0 0 7px red">x</paper-button>');
  await until(() => getComputedStyle(b).boxShadow.includes('7px'), '--shadow-elevation-2dp');
  b.style.setProperty('--paper-material-elevation-1', '0 0 0 9px red');
  await until(() => getComputedStyle(b).boxShadow.includes('9px'), '--paper-material-elevation-1');
});

test('disabled: aria, tabindex, elevación, puntero; al habilitar restaura', async () => {
  const b = await mount('<paper-button raised tabindex="2">x</paper-button>');
  b.disabled = true;
  await settle(b);
  equal(b.getAttribute('aria-disabled'), 'true', 'aria-disabled');
  equal(b.getAttribute('tabindex'), '-1', 'tabindex');
  equal(b.getAttribute('elevation'), '0', 'elevation');
  equal(getComputedStyle(b).pointerEvents, 'none', 'pointer-events');
  b.disabled = false;
  await settle(b);
  equal(b.getAttribute('aria-disabled'), 'false', 'aria-disabled restaurado');
  equal(b.getAttribute('tabindex'), '2', 'tabindex restaurado');
});

test('disabled declarado en el HTML y habilitado después', async () => {
  const b = await mount('<paper-button disabled>x</paper-button>');
  equal(b.getAttribute('tabindex'), '-1', 'tabindex');
  b.disabled = false;
  await settle(b);
  equal(b.getAttribute('tabindex'), '0', 'tabindex restaurado');
});

test('disabled no responde a clic, puntero ni teclado', async () => {
  const b = await mount('<paper-button toggles disabled>x</paper-button>');
  const changes = count(b, 'change');
  const clicks = count(b, 'click');
  b.click();
  pointerDown(b);
  key(b, 'keydown', 'Enter');
  key(b, 'keydown', ' ');
  key(b, 'keyup', ' ');
  await settle(b);
  equal(b.active, false, 'active');
  equal(b.pressed, false, 'pressed');
  equal(changes(), 0, 'change');
  equal(clicks(), 1, 'solo el clic programático');
  equal(waves(b), 0, 'ondas');
});

test('toggles: el clic alterna active, aria-pressed y emite change', async () => {
  const b = await mount('<paper-button toggles raised>x</paper-button>');
  const changes = count(fixture, 'change');
  equal(b.getAttribute('aria-pressed'), 'false', 'aria-pressed inicial');
  b.click();
  await settle(b);
  equal(b.hasAttribute('active'), true, 'active');
  equal(b.getAttribute('aria-pressed'), 'true', 'aria-pressed');
  equal(b.getAttribute('elevation'), '4', 'elevation activo');
  b.click();
  await settle(b);
  equal(b.active, false, 'active tras segundo clic');
  equal(changes(), 2, 'change (burbujea)');
  b.active = true;
  await settle(b);
  equal(changes(), 2, 'un cambio programático no emite change');
});

test('sin toggles: el clic no emite change ni deja active', async () => {
  const b = await mount('<paper-button active>x</paper-button>');
  const changes = count(b, 'change');
  b.click();
  await settle(b);
  equal(b.active, false, 'active');
  equal(changes(), 0, 'change');
});

test('aria-pressed ajeno se conserva; al quitar toggles se retira el propio', async () => {
  const own = await mount('<paper-button aria-pressed="mixed">x</paper-button>');
  equal(own.getAttribute('aria-pressed'), 'mixed', 'atributo ajeno');
  const b = await mount('<paper-button toggles>x</paper-button>');
  b.toggles = false;
  await settle(b);
  equal(b.hasAttribute('aria-pressed'), false, 'retirado');
});

test('aria-active-attribute cambia el atributo ARIA usado', async () => {
  const b = await mount('<paper-button toggles active>x</paper-button>');
  b.ariaActiveAttribute = 'aria-checked';
  await settle(b);
  equal(b.getAttribute('aria-checked'), 'true', 'nuevo');
  equal(b.hasAttribute('aria-pressed'), false, 'anterior');
});

test('Enter hace un clic', async () => {
  const b = await mount();
  const clicks = count(b, 'click');
  const event = key(b, 'keydown', 'Enter');
  equal(clicks(), 1, 'clics');
  equal(event.defaultPrevented, true, 'preventDefault');
});

test('Espacio: pulsado al bajar, un solo clic al soltar', async () => {
  const b = await mount('<paper-button raised>x</paper-button>');
  const clicks = count(b, 'click');
  const down = key(b, 'keydown', ' ');
  key(b, 'keydown', ' ', { repeat: true });
  await settle(b);
  equal(down.defaultPrevented, true, 'sin desplazamiento');
  equal(b.hasAttribute('pressed'), true, 'pressed');
  equal(b.getAttribute('elevation'), '4', 'elevation');
  equal(waves(b), 1, 'una sola onda');
  equal(clicks(), 0, 'sin clic todavía');
  key(b, 'keyup', ' ');
  await settle(b);
  equal(clicks(), 1, 'clics');
  equal(b.pressed, false, 'pressed al soltar');
});

test('con Ctrl, Alt o Meta no hay clic', async () => {
  const b = await mount();
  const clicks = count(b, 'click');
  for (const modifier of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
    const enter = key(b, 'keydown', 'Enter', modifier);
    key(b, 'keydown', ' ', modifier);
    key(b, 'keyup', ' ', modifier);
    equal(enter.defaultPrevented, false, 'el atajo no se consume');
  }
  equal(clicks(), 0, 'clics');
  equal(b.pressed, false, 'pressed');
});

test('con Shift, Enter y Espacio activan', async () => {
  const b = await mount();
  const clicks = count(b, 'click');
  key(b, 'keydown', 'Enter', { shiftKey: true });
  equal(clicks(), 1, 'Enter');
  key(b, 'keydown', ' ', { shiftKey: true });
  key(b, 'keyup', ' ', { shiftKey: true });
  equal(clicks(), 2, 'Espacio');
});

test('preventDefault previo en un ancestro o en el botón anula la tecla', async () => {
  const b = await mount();
  const clicks = count(b, 'click');
  for (const target of [fixture as HTMLElement, b]) {
    const cancel = (event: Event) => event.preventDefault();
    target.addEventListener('keydown', cancel, true);
    key(b, 'keydown', 'Enter');
    key(b, 'keydown', ' ');
    equal(b.pressed, false, 'pressed');
    key(b, 'keyup', ' ');
    target.removeEventListener('keydown', cancel, true);
  }
  equal(clicks(), 0, 'clics');
  equal(waves(b), 0, 'ondas');
  key(b, 'keydown', 'Enter');
  equal(clicks(), 1, 'sin cancelación vuelve a activar');
});

test('preventDefault al soltar Espacio libera el botón sin clic', async () => {
  const b = await mount();
  const clicks = count(b, 'click');
  const cancel = (event: Event) => event.preventDefault();
  fixture.addEventListener('keyup', cancel, true);
  key(b, 'keydown', ' ');
  key(b, 'keyup', ' ');
  fixture.removeEventListener('keyup', cancel, true);
  equal(clicks(), 0, 'clics');
  equal(b.pressed, false, 'pressed');
});

function changes(target: EventTarget, type: string): boolean[] {
  const values: boolean[] = [];
  target.addEventListener(type, (event) => values.push((event as CustomEvent<{ value: boolean }>).detail.value));
  return values;
}

test('active-changed: síncrono, también por código, solo si cambia y sin burbujear', async () => {
  const b = await mount();
  const own = changes(b, 'active-changed');
  const outside = count(fixture, 'active-changed');
  b.active = true;
  equal(own.join(), 'true', 'síncrono');
  b.active = true;
  b.active = false;
  b.setAttribute('active', '');
  b.removeAttribute('active');
  equal(own.join(), 'true,false,true,false', 'valores');
  equal(outside(), 0, 'no burbujea');
});

test('active-changed llega antes que change al hacer clic', async () => {
  const b = await mount('<paper-button toggles>x</paper-button>');
  const order: string[] = [];
  b.addEventListener('active-changed', () => order.push('active-changed'));
  b.addEventListener('change', () => order.push('change'));
  b.click();
  equal(order.join(), 'active-changed,change', 'orden');
});

test('revertir active dentro de active-changed deja atributos coherentes', async () => {
  const b = await mount('<paper-button toggles>x</paper-button>');
  b.addEventListener('active-changed', () => (b.active = false));
  b.click();
  await settle(b);
  equal(b.active, false, 'active');
  equal(b.hasAttribute('active'), false, 'atributo');
  equal(b.getAttribute('aria-pressed'), 'false', 'aria-pressed');
});

test('disabled-changed informa de los cambios', async () => {
  const b = await mount();
  const values = changes(b, 'disabled-changed');
  b.disabled = true;
  b.disabled = false;
  equal(values.join(), 'true,false', 'valores');
});

test('una propiedad asignada antes de registrar el elemento se aplica', async () => {
  const detached = document.implementation.createHTMLDocument().createElement('paper-button');
  (detached as unknown as { active: boolean }).active = true;
  fixture.innerHTML = '';
  fixture.append(detached);
  const b = detached as unknown as PaperButton;
  await settle(b);
  equal(b.active, true, 'active');
  equal(b.hasAttribute('active'), true, 'atributo');
});

test('focused-changed: al enfocar, desenfocar y deshabilitar con foco', async () => {
  const b = await mount();
  const values = changes(b, 'focused-changed');
  b.focus();
  b.blur();
  b.focus();
  b.disabled = true;
  await settle(b);
  equal(values.join(), 'true,false,true,false', 'valores');
});

test('ripple-end: una vez al terminar la última onda, y burbujea', async () => {
  const b = await mount();
  const ends = count(fixture, 'ripple-end');
  pointerDown(b);
  pointerUp();
  pointerDown(b);
  pointerUp();
  equal(ends(), 0, 'no antes de terminar');
  await until(() => ends() > 0, 'ripple-end');
  equal(ends(), 1, 'una sola vez');
  equal(waves(b), 0, 'sin ondas');
});

test('ripple-end también tras Enter', async () => {
  const b = await mount();
  const ends = count(b, 'ripple-end');
  key(b, 'keydown', 'Enter');
  await until(() => ends() === 1, 'ripple-end');
});

test('sin onda no hay ripple-end: noink, click() y retirada del documento', async () => {
  fixture.innerHTML = '<paper-button noink>a</paper-button><paper-button>b</paper-button>';
  const [silent, removed] = [...fixture.querySelectorAll('paper-button')] as [PaperButton, PaperButton];
  await settle(silent);
  await settle(removed);
  const a = count(silent, 'ripple-end');
  const b = count(removed, 'ripple-end');
  pointerDown(silent);
  pointerUp();
  silent.click();
  pointerDown(removed);
  removed.remove();
  await new Promise((resolve) => setTimeout(resolve, 700));
  equal(a(), 0, 'noink');
  equal(b(), 0, 'retirado');
});

test('las teclas de un hijo enfocable no activan el botón', async () => {
  const b = await mount('<paper-button><input></paper-button>');
  const clicks = count(b, 'click');
  const input = b.querySelector('input')!;
  key(input, 'keydown', 'Enter');
  const space = key(input, 'keydown', ' ');
  key(input, 'keyup', ' ');
  equal(clicks(), 0, 'clics');
  equal(space.defaultPrevented, false, 'el espacio llega al input');
});

test('puntero: pressed y onda; se libera aunque se suelte fuera', async () => {
  const b = await mount('<paper-button raised>Botón</paper-button>');
  pointerDown(b);
  await settle(b);
  equal(b.pressed, true, 'pressed');
  equal(b.getAttribute('elevation'), '4', 'elevation');
  equal(waves(b), 1, 'onda');
  pointerUp();
  await settle(b);
  equal(b.pressed, false, 'pressed tras soltar');
  equal(b.getAttribute('elevation'), '1', 'elevation tras soltar');
  await until(() => waves(b) === 0, 'la onda se elimina');
});

test('la onda es un único paper-ripple creado al necesitarlo', async () => {
  const b = await mount();
  equal(ripple(b), null, 'no existe antes de interactuar');
  pointerDown(b);
  equal(waves(b), 1, 'una onda, sin duplicados');
  pointerUp();
  key(b, 'keydown', 'Enter');
  equal(b.shadowRoot!.querySelectorAll('paper-ripple').length, 1, 'se reutiliza');
  equal(ripple(b)!.target, null, 'lo maneja el botón');
  equal(ripple(b)!.getAttribute('aria-hidden'), 'true', 'oculto a lectores');
});

test('el botón secundario del puntero no pulsa', async () => {
  const b = await mount();
  pointerDown(b, 2);
  equal(b.pressed, false, 'pressed');
  equal(waves(b), 0, 'ondas');
});

test('noink no crea ondas', async () => {
  const b = await mount('<paper-button noink>x</paper-button>');
  pointerDown(b);
  pointerUp();
  key(b, 'keydown', 'Enter');
  equal(waves(b), 0, 'ondas');
});

test('--paper-button-ink-color tiñe la onda; sin él usa el color del texto', async () => {
  const b = await mount('<paper-button style="color: rgb(0, 0, 255)">x</paper-button>');
  pointerDown(b);
  const wave = () => ripple(b)!.ripples[0]!;
  equal(getComputedStyle(wave()).backgroundColor, 'rgb(0, 0, 255)', 'color del texto');
  b.style.setProperty('--paper-button-ink-color', 'rgb(255, 0, 0)');
  equal(getComputedStyle(wave()).backgroundColor, 'rgb(255, 0, 0)', 'variable');
  pointerUp();
});

test('foco: refleja focused y al perderlo suelta el espacio sin clic', async () => {
  const b = await mount();
  const clicks = count(b, 'click');
  b.focus();
  await settle(b);
  equal(b.hasAttribute('focused'), true, 'focused');
  key(b, 'keydown', ' ');
  b.blur();
  await settle(b);
  equal(b.hasAttribute('focused'), false, 'sin foco');
  equal(b.pressed, false, 'pressed');
  key(b, 'keyup', ' ');
  equal(clicks(), 0, 'clics');
});

test('foco por teclado: como en el original, negrita y sombra, sin contorno', async () => {
  const b = await mount('<paper-button raised>x</paper-button>');
  const style = getComputedStyle(b);
  b.focus({ focusVisible: true } as FocusOptions);
  await settle(b);
  equal(b.matches(':focus-visible'), true, 'precondición :focus-visible (recargue sin hacer clic antes)');
  // Un ancho 0 no basta: con el estilo `auto`, el navegador pinta su anillo azul igual.
  equal(style.outlineStyle, 'none', 'sin contorno');
  equal(style.fontWeight, '700', 'negrita');
  equal(b.getAttribute('elevation'), '3', 'sombra');
  b.blur();
  await settle(b);
  equal(style.fontWeight, '400', 'al perder el foco');
});

test('deshabilitar mientras tiene foco y está pulsado lo suelta', async () => {
  const b = await mount('<paper-button raised>x</paper-button>');
  b.focus();
  pointerDown(b);
  b.disabled = true;
  await settle(b);
  equal(b.pressed, false, 'pressed');
  equal(b.focused, false, 'focused');
  equal(document.activeElement === b, false, 'sin foco real');
});

test('retirar del documento mientras está pulsado limpia el estado', async () => {
  const b = await mount();
  pointerDown(b);
  b.remove();
  await settle(b);
  equal(b.pressed, false, 'pressed');
  equal(waves(b), 0, 'ondas');
});

test('hidden lo oculta', async () => {
  const b = await mount('<paper-button hidden>x</paper-button>');
  equal(getComputedStyle(b).display, 'none', 'display');
});

const formWith = async (markup: string) => {
  fixture.innerHTML = `<form id="f"><input name="a" value="uno">${markup}</form>`;
  const form = fixture.querySelector('form')!;
  const sent = { total: 0 };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    sent.total++;
  });
  const button = fixture.querySelector('paper-button')!;
  if (button) await settle(button);
  return { form, button, sent, input: form.querySelector('input')! };
};
const later = () => new Promise((resolve) => setTimeout(resolve, 20));

test('type="submit" envía su formulario, también con Enter', async () => {
  const { button, sent } = await formWith('<paper-button type="submit">Enviar</paper-button>');
  button.click();
  await later();
  equal(sent.total, 1, 'clic');
  button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  await later();
  equal(sent.total, 2, 'Enter');
});

test('type="reset" restaura el formulario', async () => {
  const { button, input, sent } = await formWith('<paper-button type="reset">Restaurar</paper-button>');
  input.value = 'dos';
  button.click();
  await later();
  equal(input.value, 'uno', 'restaurado');
  equal(sent.total, 0, 'sin envío');
});

test('sin type, deshabilitado, cancelado o en un fieldset no toca el formulario', async () => {
  for (const markup of [
    '<paper-button>x</paper-button>',
    '<paper-button type="button">x</paper-button>',
    '<paper-button type="submit" disabled>x</paper-button>',
    '<fieldset disabled><paper-button type="submit">x</paper-button></fieldset>',
  ]) {
    const { button, sent } = await formWith(markup);
    button.click();
    await later();
    equal(sent.total, 0, markup);
  }
  const { button, sent } = await formWith('<paper-button type="submit">x</paper-button>');
  button.addEventListener('click', (event) => event.preventDefault());
  button.click();
  await later();
  equal(sent.total, 0, 'cancelado');
});

test('form="id" actúa sobre un formulario que no lo contiene', async () => {
  const { form, sent } = await formWith('');
  const outside = document.createElement('paper-button');
  outside.type = 'submit';
  outside.setAttribute('form', 'f');
  fixture.append(outside);
  await settle(outside);
  outside.click();
  await later();
  equal(form.contains(outside), false, 'fuera');
  equal(sent.total, 1, 'enviado');
});

test('al enviar, submitter lleva su name y su value, y no deja nada en el formulario', async () => {
  const { form, button } = await formWith('<paper-button type="submit" name="accion" value="borrar">x</paper-button>');
  let said = '';
  form.addEventListener('submit', (event) => {
    const by = event.submitter as HTMLButtonElement | null;
    said = `${by?.name} ${by?.value} ${new FormData(form, by).get('accion')}`;
  });
  const before = form.childElementCount;
  button.click();
  await later();
  equal(said, 'accion borrar borrar', 'submitter');
  equal(form.childElementCount, before, 'sin restos');
});

test('plano: activo o con el foco del teclado se distingue; elevado ya lo dice la sombra', async () => {
  const b = await mount('<paper-button toggles>x</paper-button>');
  const shade = () => getComputedStyle(b, '::before').opacity;
  equal(shade(), '0', 'en reposo');
  b.active = true;
  await settle(b);
  equal(shade(), '0.12', 'activo');
  b.active = false;
  await settle(b);
  key(document.body, 'keydown', 'Tab');
  b.focus({ focusVisible: true } as FocusOptions);
  equal(b.matches(':focus-visible'), true, 'foco visible');
  equal(shade(), '0.12', 'con foco');
  b.blur();
  b.raised = true;
  b.active = true;
  await settle(b);
  equal(shade(), '0', 'elevado');
});

await run();
