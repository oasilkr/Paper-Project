import { LitElement } from 'lit';
import '../paper-stepper.js';
import '../../paper-button/paper-button.js';
import '../../paper-input/paper-input.js';
import '../../paper-dialog/paper-dialog.js';
import '../../paper-card/paper-card.js';
import type { PaperStepper, StepperChangeDetail } from '../paper-stepper.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import type { PaperDialog } from '../../paper-dialog/paper-dialog.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

async function mount(markup: string): Promise<PaperStepper> {
  fixture.innerHTML = markup;
  for (const one of fixture.querySelectorAll('*')) if (one instanceof LitElement) await settle(one);
  const stepper = fixture.querySelector('paper-stepper')!;
  await settle(stepper);
  for (const step of stepper.steps) await settle(step);
  return stepper;
}

const THREE = `<paper-step label="Uno">Contenido 1 <paper-button stepper-next>Sig</paper-button></paper-step>
  <paper-step label="Dos">Contenido 2 <paper-button stepper-previous>Atrás</paper-button><paper-button stepper-next>Sig</paper-button></paper-step>
  <paper-step label="Tres">Contenido 3 <paper-button stepper-reset>Reiniciar</paper-button></paper-step>`;

/** Cabeceras, estén en el `paper-stepper` (horizontal) o en cada paso (vertical). */
const headers = (stepper: PaperStepper): HTMLElement[] =>
  stepper.vertical
    ? stepper.steps.map((step) => step.renderRoot.querySelector<HTMLElement>('.step-header')!)
    : [...stepper.renderRoot.querySelectorAll<HTMLElement>('.step-header')];
const states = (stepper: PaperStepper) => headers(stepper).map((header) => header.classList[1]).join(' ');
/** Lo que un lector de pantalla recibe de cada cabecera: su texto, sin lo que se le oculta. */
const spoken = (stepper: PaperStepper) =>
  headers(stepper)
    .map((header) => {
      const copy = header.cloneNode(true) as HTMLElement;
      for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
      return copy.textContent!.replace(/\s+/g, ' ').trim();
    })
    .join('|');
const visible = (stepper: PaperStepper) => stepper.steps.map((step) => (step.getClientRects().length ? 1 : 0)).join('');
const update = async (stepper: PaperStepper) => {
  await settle(stepper);
  for (const step of stepper.steps) await settle(step);
};
const press = (stepper: PaperStepper, attribute: string) =>
  (stepper.selectedStep!.querySelector(`[${attribute}]`) ?? stepper.querySelector(`:scope > * [${attribute}]`)) as HTMLElement;

test('horizontal: cabeceras con número y nombre, solo se ve el paso elegido', async () => {
  const stepper = await mount(`<paper-stepper style="width:700px">${THREE}</paper-stepper>`);
  const [first] = headers(stepper);
  equal(headers(stepper).map((header) => header.textContent!.replace(/\s+/g, ' ').trim()).join('|'), '1 Uno|2 Dos|3 Tres', 'cabeceras');
  equal(states(stepper), 'current idle idle', 'estados');
  equal(visible(stepper), '100', 'contenido');
  equal(getComputedStyle(first!).borderBottomWidth, '3px', 'raya');
  equal(getComputedStyle(first!).borderBottomColor, 'rgb(63, 81, 181)', 'raya del actual');
  const widths = headers(stepper).map((header) => Math.round(header.getBoundingClientRect().width));
  equal(new Set(widths).size, 1, 'todas del mismo ancho');
  const number = first!.querySelector('.step-number')!;
  equal(`${number.getBoundingClientRect().width} ${getComputedStyle(number).backgroundColor}`, '24 rgb(63, 81, 181)', 'círculo');
});

test('botones stepper-next, stepper-previous y stepper-reset, sin script', async () => {
  const stepper = await mount(`<paper-stepper>${THREE}</paper-stepper>`);
  const changes: string[] = [];
  stepper.addEventListener('paper-stepper-change', (event) => {
    const { selected, previous } = (event as CustomEvent<StepperChangeDetail>).detail;
    changes.push(`${previous}>${selected}`);
  });
  press(stepper, 'stepper-next').click();
  await update(stepper);
  equal(`${stepper.selected} ${states(stepper)} ${visible(stepper)}`, '1 done current idle 010', 'siguiente');
  press(stepper, 'stepper-previous').click();
  await update(stepper);
  equal(stepper.selected, 0, 'atrás');
  stepper.next();
  stepper.next();
  await update(stepper);
  equal(`${stepper.selected} ${states(stepper)}`, '2 done done current', 'al final');
  press(stepper, 'stepper-reset').click();
  await update(stepper);
  equal(`${stepper.selected} ${states(stepper)}`, '0 current idle idle', 'reinicio');
  equal(changes.join(' '), '0>1 1>0 0>1 1>2 2>0', 'eventos');
});

test('un clic en una cabecera va a ese paso; selected-changed avisa', async () => {
  const stepper = await mount(`<paper-stepper>${THREE}</paper-stepper>`);
  let notified = -1;
  stepper.addEventListener('selected-changed', (event) => (notified = (event as CustomEvent<{ value: number }>).detail.value));
  headers(stepper)[2]!.click();
  await update(stepper);
  equal(`${stepper.selected} ${notified} ${stepper.getAttribute('selected')}`, '2 2 2', 'elegido');
});

test('linear: no avanza con campos no válidos, marca el error y lo quita al corregir', async () => {
  const stepper = await mount(`<paper-stepper linear>
    <paper-step label="Datos" error-message="Faltan datos"><paper-input label="Nombre" required></paper-input><paper-button stepper-next>Sig</paper-button></paper-step>
    <paper-step label="Fin">Fin</paper-step>
  </paper-stepper>`);
  equal(headers(stepper)[1]!.getAttribute('aria-disabled'), 'true', 'el siguiente no se alcanza');
  press(stepper, 'stepper-next').click();
  await update(stepper);
  const input = stepper.querySelector<PaperInput>('paper-input')!;
  equal(`${stepper.selected} ${states(stepper)} ${input.invalid}`, '0 error idle true', 'bloqueado');
  equal(headers(stepper)[0]!.querySelector('.step-note')?.textContent, 'Faltan datos', 'mensaje');
  headers(stepper)[1]!.click();
  await update(stepper);
  equal(stepper.selected, 0, 'la cabecera tampoco deja');
  input.value = 'Ana';
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  await wait(0);
  await update(stepper);
  equal(states(stepper), 'current idle', 'error quitado al corregir');
  press(stepper, 'stepper-next').click();
  await update(stepper);
  equal(`${stepper.selected} ${states(stepper)}`, '1 done current', 'avanza');
});

test('linear: optional deja pasar y dice «Opcional»; optional-label lo cambia', async () => {
  const stepper = await mount(`<paper-stepper linear optional-label="Optional">
    <paper-step label="A" optional><paper-input required></paper-input></paper-step>
    <paper-step label="B">B</paper-step>
  </paper-stepper>`);
  equal(headers(stepper)[0]!.querySelector('.step-note')?.textContent, 'Optional', 'nota');
  equal(stepper.next(), true, 'pasa');
  await update(stepper);
  equal(states(stepper), 'idle current', 'el opcional no válido no queda hecho ni en rojo');
});

test('linear: no se salta pasos sin hacer con un clic en la cabecera', async () => {
  const stepper = await mount(`<paper-stepper linear>${THREE}</paper-stepper>`);
  headers(stepper)[2]!.click();
  await update(stepper);
  equal(stepper.selected, 0, 'el tercero no, el segundo no está hecho');
  headers(stepper)[1]!.click();
  await update(stepper);
  equal(stepper.selected, 1, 'el segundo sí');
});

for (const way of ['', 'vertical']) {
  test(`${way || 'horizontal'}: si la página no acepta el cambio y devuelve selected, el paso no queda hecho`, async () => {
    const stepper = await mount(`<paper-stepper linear ${way}>${THREE}</paper-stepper>`);
    stepper.next();
    const refuse = (event: Event): void => {
      (event.target as PaperStepper).selected = 1;
    };
    stepper.addEventListener('paper-stepper-change', refuse);
    headers(stepper)[2]!.click();
    await update(stepper);
    equal(`${stepper.selected} ${states(stepper)} ${stepper.steps[1]!.completed}`, '1 done current idle false', 'sigue en el suyo');
    stepper.removeEventListener('paper-stepper-change', refuse);
    stepper.previous();
    await update(stepper);
    equal(states(stepper), 'current idle idle', 'al volver atrás no sale como hecho');
    stepper.next();
    headers(stepper)[2]!.click();
    await update(stepper);
    equal(`${stepper.selected} ${states(stepper)}`, '2 done done current', 'cuando lo acepta, sí');
  });
}

test('linear: el error se quita también cuando el campo lo arregla la página', async () => {
  const stepper = await mount(`<paper-stepper linear>
    <paper-step label="Fecha"><div><paper-input label="Vence el" required auto-validate></paper-input></div></paper-step><paper-step label="Fin">Fin</paper-step>
  </paper-stepper>`);
  stepper.next();
  await update(stepper);
  equal(states(stepper), 'error idle', 'no deja salir');
  stepper.querySelector<PaperInput>('paper-input')!.value = '1 de mayo';
  await update(stepper);
  await wait(0);
  await update(stepper);
  equal(states(stepper), 'current idle', 'sin que nadie escriba');
});

test('linear: un paso que se queda sin sus campos no sigue en rojo', async () => {
  const stepper = await mount(`<paper-stepper linear>
    <paper-step label="Uno">Uno</paper-step><paper-step label="Dos"><div><paper-input label="Nombre" required></paper-input></div></paper-step><paper-step label="Tres">Tres</paper-step>
  </paper-stepper>`);
  stepper.next();
  stepper.next();
  await update(stepper);
  equal(states(stepper), 'done error idle', 'no deja salir');
  stepper.querySelector('paper-input')!.remove();
  stepper.previous();
  await wait(0);
  await update(stepper);
  equal(states(stepper), 'current idle idle', 'sin rojo');
});

test('linear: un paso ya hecho que deja de ser válido no deja pasar por encima', async () => {
  const stepper = await mount(`<paper-stepper linear>
    <paper-step label="Uno">Uno</paper-step><paper-step label="Dos"><paper-input label="Nombre" required value="Ana"></paper-input></paper-step><paper-step label="Tres">Tres</paper-step>
  </paper-stepper>`);
  stepper.next();
  stepper.next();
  stepper.previous();
  stepper.querySelector<PaperInput>('paper-input')!.value = '';
  equal(stepper.next(), false, 'desde él no se avanza');
  stepper.previous();
  await update(stepper);
  equal(headers(stepper)[2]!.getAttribute('aria-disabled'), 'true', 'el tercero no se alcanza');
  headers(stepper)[2]!.click();
  await update(stepper);
  equal(stepper.selected, 0, 'ni con un clic en su cabecera');
});

test('linear: al saltar a un paso se comprueban de verdad los anteriores; lo que la página da por hecho, no', async () => {
  const markup = (done: string) => `<paper-stepper linear>
    <paper-step label="Uno">Uno</paper-step><paper-step label="Dos" ${done}><paper-input label="Nombre" required value="Ana"></paper-input></paper-step><paper-step label="Tres">Tres</paper-step>
  </paper-stepper>`;
  const stepper = await mount(markup(''));
  stepper.next();
  stepper.next();
  stepper.previous();
  stepper.querySelector<PaperInput>('paper-input')!.value = '';
  stepper.previous();
  await update(stepper);
  headers(stepper)[2]!.click();
  await update(stepper);
  equal(`${stepper.selected} ${states(stepper)}`, '0 current error idle', 'el que se quedó vacío sale en rojo');
  const said = await mount(markup('completed'));
  said.querySelector<PaperInput>('paper-input')!.value = '';
  equal(`${said.select(2)} ${said.selected}`, 'true 2', 'hecho porque lo dice la página');
});

test('el fondo del foco es para el teclado: un clic lo quita y ya no vuelve con una tecla', async () => {
  const stepper = await mount(`<paper-stepper>${THREE}</paper-stepper>`);
  const list = headers(stepper);
  const painted = () => list.map((header) => (getComputedStyle(header).backgroundColor === 'rgba(0, 0, 0, 0)' ? 0 : 1)).join('');
  list[0]!.focus();
  equal(painted(), '100', 'con el teclado');
  list[0]!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
  equal(`${list[0]!.matches(':focus-visible')} ${painted()}`, 'true 000', 'con el ratón, aunque el navegador lo señale');
  list[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, composed: true }));
  equal(painted(), '010', 'las flechas lo llevan al siguiente');
});

test('no-edit: hecho, ya no se vuelve a él', async () => {
  const stepper = await mount(`<paper-stepper><paper-step label="Pago" no-edit>P</paper-step><paper-step label="Fin">F</paper-step></paper-stepper>`);
  stepper.next();
  await update(stepper);
  equal(stepper.previous(), false, 'no vuelve');
  equal(headers(stepper)[0]!.getAttribute('aria-disabled'), 'true', 'cabecera inactiva');
});

test('completed, error e icon puestos a mano; las cabeceras siguen a los atributos', async () => {
  const stepper = await mount(`<paper-stepper selected="1">
    <paper-step label="A" completed>A</paper-step><paper-step label="B">B</paper-step><paper-step label="C" icon="icons:star">C</paper-step>
  </paper-stepper>`);
  equal(states(stepper), 'done current idle', 'estados');
  equal(headers(stepper)[2]!.querySelector('iron-icon')?.getAttribute('icon'), 'icons:star', 'icono propio');
  stepper.steps[2]!.setAttribute('error', '');
  stepper.steps[0]!.setAttribute('label', 'Primero');
  await wait(0);
  await update(stepper);
  equal(states(stepper), 'done current error', 'error');
  equal(headers(stepper)[0]!.querySelector('.step-label')?.textContent, 'Primero', 'nombre nuevo');
});

for (const way of ['', 'vertical']) {
  test(`${way || 'horizontal'}: un paso hecho o con error también lo dice con palabras, sin que se vean`, async () => {
    const stepper = await mount(`<paper-stepper ${way} selected="1">
      <paper-step label="Cliente" completed>a</paper-step><paper-step label="Cliente">b</paper-step><paper-step label="Cliente">c</paper-step>
      <paper-step label="Pago" error>d</paper-step><paper-step label="Datos" error error-message="Falta el correo">e</paper-step>
      <paper-step label="Regalo" optional completed>f</paper-step><paper-step label="Foto" icon="icons:face" completed>g</paper-step>
    </paper-stepper>`);
    equal(spoken(stepper), 'Cliente Hecho|Cliente|Cliente|Pago Error|Datos Error Falta el correo|Regalo Hecho Opcional|Foto Hecho', 'textos');
    const [done, , idle] = headers(stepper).map((header) => {
      const { width, height } = header.querySelector('.step-text')!.getBoundingClientRect();
      return `${width} ${height}`;
    });
    equal(done, idle, 'el nombre ocupa lo mismo que en un paso sin hacer');
    stepper.next();
    await update(stepper);
    equal(spoken(stepper).split('|').slice(0, 3).join('|'), 'Cliente Hecho|Cliente Hecho|Cliente', 'al avanzar, el que deja');
    stepper.setAttribute('completed-label', 'Done');
    stepper.setAttribute('error-label', 'Failed');
    await update(stepper);
    equal(spoken(stepper), 'Cliente Done|Cliente Done|Cliente|Pago Failed|Datos Failed Falta el correo|Regalo Done Opcional|Foto Done', 'traducidos');
  });
}

test('teclado: flechas, Inicio y Fin mueven el foco; Intro elige; tabindex itinerante', async () => {
  const stepper = await mount(`<paper-stepper>${THREE}</paper-stepper>`);
  const list = headers(stepper);
  equal(list.map((header) => header.getAttribute('tabindex')).join(''), '0-1-1', 'una sola parada');
  list[0]!.focus();
  const key = (name: string) =>
    (stepper.shadowRoot!.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, composed: true }));
  key('ArrowRight');
  equal(stepper.shadowRoot!.activeElement, list[1], 'derecha');
  key('ArrowLeft');
  key('ArrowLeft');
  equal(stepper.shadowRoot!.activeElement, list[2], 'da la vuelta');
  key('Home');
  equal(stepper.shadowRoot!.activeElement, list[0], 'inicio');
  key('End');
  equal(stepper.shadowRoot!.activeElement, list[2], 'fin');
  (stepper.shadowRoot!.activeElement as HTMLElement).click();
  await update(stepper);
  equal(`${stepper.selected} ${headers(stepper)[2]!.getAttribute('aria-selected')}`, '2 true', 'elegido');
  equal(stepper.shadowRoot!.activeElement, headers(stepper)[2], 'el foco sigue en la cabecera');
});

/** Lo que un lector encuentra al seguir el `aria-controls` de una cabecera. */
const controlled = (header: Element): Element | null =>
  (header as Element & { ariaControlsElements?: Element[] | null }).ariaControlsElements?.[0] ?? null;

test('accesibilidad: tablist, tab y tabpanel', async () => {
  const stepper = await mount(`<paper-stepper>${THREE}</paper-stepper>`);
  const bar = stepper.renderRoot.querySelector('[role="tablist"]')!;
  const [first] = headers(stepper);
  const step = stepper.steps[0]!;
  equal(`${bar.getAttribute('aria-orientation')} ${first!.getAttribute('role')} ${first!.getAttribute('aria-selected')}`, 'horizontal tab true', 'cabeceras');
  equal(`${step.getAttribute('role')} ${step.getAttribute('aria-label')} ${controlled(first!) === step}`, 'tabpanel Uno true', 'panel');
});

test('vertical: cabecera de cada paso con su contenido debajo, flechas arriba y abajo', async () => {
  const stepper = await mount(`<paper-stepper vertical>${THREE}</paper-stepper>`);
  equal(`${stepper.getAttribute('role')} ${stepper.getAttribute('aria-orientation')}`, 'group null', 'un grupo: una lista de pestañas no puede llevar los paneles dentro');
  const [one, two] = stepper.steps;
  const header = headers(stepper)[0]!;
  const body = one!.renderRoot.querySelector('iron-collapse')!;
  // La cabecera va dentro del paso: el panel es solo lo que se despliega.
  equal(controlled(header), body, 'panel de la cabecera');
  equal(`${body.getAttribute('role')} ${body.getAttribute('aria-label')} ${one!.getAttribute('role')} ${one!.hasAttribute('aria-label')}`, 'group Uno presentation false', 'roles');
  const says = () => headers(stepper).map((each) => ['role', 'aria-selected', 'aria-expanded', 'aria-current'].map((name) => each.getAttribute(name)).join()).join(' ');
  equal(says(), ',,true,step ,,false, ,,false,', 'cada cabecera es un botón que despliega su contenido');
  equal(header.getBoundingClientRect().bottom <= body.getBoundingClientRect().top + 1, true, 'contenido bajo su cabecera');
  equal(`${getComputedStyle(two!).display} ${two!.renderRoot.querySelector('iron-collapse')!.opened}`, 'block false', 'el resto, cerrado');
  header.focus();
  header.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
  equal(two!.shadowRoot!.activeElement, headers(stepper)[1], 'abajo');
  press(stepper, 'stepper-next').click();
  await update(stepper);
  await until(() => !one!.renderRoot.querySelector('iron-collapse')!.opened, 'cerrado');
  equal(`${stepper.selected} ${states(stepper)}`, '1 done current idle', 'avanza');
  equal(says(), ',,false, ,,true,step ,,false,', 'y las cabeceras lo dicen');
  const line = getComputedStyle(one!.renderRoot.querySelector('.track')!);
  equal(`${line.borderLeftWidth} ${line.borderLeftStyle}`, '1px solid', 'línea entre círculos');
});

test('label-position bottom y header-position bottom', async () => {
  const stepper = await mount(`<paper-stepper label-position="bottom" header-position="bottom">${THREE}</paper-stepper>`);
  const header = headers(stepper)[0]!;
  const number = header.querySelector('.step-number')!.getBoundingClientRect();
  const label = header.querySelector('.step-label')!.getBoundingClientRect();
  equal(label.top >= number.bottom, true, 'nombre bajo el círculo');
  equal(header.getBoundingClientRect().top >= stepper.steps[0]!.getBoundingClientRect().bottom, true, 'cabeceras abajo');
});

test('poco ancho: solo el paso actual muestra su nombre', async () => {
  const stepper = await mount(`<paper-stepper style="width:360px">${THREE}</paper-stepper>`);
  const texts = headers(stepper).map((header) => header.querySelector('.step-text')!);
  equal(texts.map((text) => (text.getBoundingClientRect().width > 1 ? 1 : 0)).join(''), '100', 'nombres a la vista');
  equal(texts.every((text) => text.checkVisibility()), true, 'los demás siguen ahí para un lector de pantalla');
  const [current, other] = headers(stepper);
  equal(current!.getBoundingClientRect().width > other!.getBoundingClientRect().width * 2, true, 'el actual, más ancho');
});

test('poco ancho: el paso actual muestra su nombre también con error o ya hecho', async () => {
  for (const state of ['error', 'completed']) {
    const stepper = await mount(`<paper-stepper style="width:360px">${THREE.replace('label="Uno"', `label="Uno" ${state}`)}</paper-stepper>`);
    const seen = headers(stepper).map((header) => (header.querySelector('.step-text')!.getBoundingClientRect().width > 1 ? 1 : 0));
    equal(seen.join(''), '100', state);
    equal(headers(stepper)[0]!.getBoundingClientRect().width > headers(stepper)[1]!.getBoundingClientRect().width * 2, true, `${state}: más ancho`);
  }
});

test('poco ancho: el nombre del paso actual se ve entero si hay sitio, por muchos pasos que haya', async () => {
  const names = ['Cliente', 'Vencimiento', 'Productos', 'Abono inicial', 'Resumen'];
  const stepper = await mount(`<paper-stepper style="width:302px">${names.map((name) => `<paper-step label="${name}">x</paper-step>`).join('')}</paper-stepper>`);
  for (const [index, name] of names.entries()) {
    stepper.selected = index;
    await update(stepper);
    const label = headers(stepper)[index]!.querySelector<HTMLElement>('.step-label')!;
    equal(label.scrollWidth <= label.clientWidth, true, name);
  }
  const bar = stepper.renderRoot.querySelector('.headers')!;
  equal(bar.scrollWidth <= bar.clientWidth, true, 'y no se desplaza');
});

test('lego: un paper-stepper dentro de otro tiene sus propios botones', async () => {
  const stepper = await mount(`<paper-stepper>
    <paper-step label="Fuera">
      <paper-stepper><paper-step label="a"><paper-button stepper-next id="inner">x</paper-button></paper-step><paper-step label="b">b</paper-step></paper-stepper>
    </paper-step>
    <paper-step label="Fuera 2">2</paper-step>
  </paper-stepper>`);
  const inner = stepper.querySelector<PaperStepper>('paper-stepper paper-stepper')!;
  fixture.querySelector<HTMLElement>('#inner')!.click();
  await update(stepper);
  equal(`${stepper.selected} ${inner.selected}`, '0 1', 'solo el de dentro');
});

test('lego: dentro de un paper-dialog, con dialog-dismiss junto a los botones', async () => {
  fixture.innerHTML = `<paper-dialog opened no-cancel-on-outside-click><paper-stepper>${THREE}
    <div><paper-button dialog-dismiss id="close">Cerrar</paper-button><paper-button stepper-next id="go">Sig</paper-button></div></paper-stepper></paper-dialog>`;
  const dialog = fixture.querySelector<PaperDialog>('paper-dialog')!;
  const stepper = dialog.querySelector('paper-stepper')!;
  await settle(dialog);
  await update(stepper);
  await until(() => getComputedStyle(dialog).display !== 'none', 'abierto');
  fixture.querySelector<HTMLElement>('#go')!.click();
  await update(stepper);
  equal(`${stepper.selected} ${dialog.opened}`, '1 true', 'el botón del paso no cierra');
  fixture.querySelector<HTMLElement>('#close')!.click();
  equal(dialog.opened, false, 'dialog-dismiss cierra');
});

test('las flechas siguen la dirección heredada de un padre con dir="rtl"', async () => {
  const stepper = await mount(`<div dir="rtl"><paper-stepper style="width:700px">${THREE}</paper-stepper></div>`);
  const [first] = headers(stepper);
  first!.focus();
  key(first!, 'keydown', 'ArrowLeft');
  equal((stepper.renderRoot as ShadowRoot).activeElement?.getAttribute('data-index'), '1', 'la izquierda avanza');
  key((stepper.renderRoot as ShadowRoot).activeElement!, 'keydown', 'ArrowRight');
  equal((stepper.renderRoot as ShadowRoot).activeElement?.getAttribute('data-index'), '0', 'la derecha retrocede');
});

test('al pasar de vertical a horizontal y al revés, el papel del paso le sigue; el del autor se respeta', async () => {
  const stepper = await mount('<paper-stepper vertical><paper-step label="Uno">a</paper-step><paper-step label="Dos" role="region">b</paper-step></paper-stepper>');
  const roles = () => stepper.steps.map((step) => step.getAttribute('role')).join();
  equal(roles(), 'presentation,region', 'vertical');
  stepper.vertical = false;
  await update(stepper);
  equal(`${roles()} ${stepper.steps[0]!.getAttribute('aria-label')}`, 'tabpanel,region Uno', 'horizontal');
  stepper.vertical = true;
  await update(stepper);
  equal(`${roles()} ${stepper.steps[0]!.hasAttribute('aria-label')}`, 'presentation,region false', 'vertical otra vez');
});

test('pulsar un botón del paso no pierde el foco: pasa a la cabecera del que llega, salvo que lo ponga la página', async () => {
  for (const how of ['', 'vertical no-animation']) {
    const stepper = await mount(`<paper-stepper ${how}>${THREE}</paper-stepper>`);
    const focused = () => headers(stepper).findIndex((header) => header.matches(':focus'));
    press(stepper, 'stepper-next').focus();
    press(stepper, 'stepper-next').click();
    await update(stepper);
    equal(`${stepper.selected} ${focused()}`, '1 1', `${how || 'horizontal'}: la segunda cabecera`);
    const last = stepper.steps[2]!.querySelector<HTMLElement>('paper-button')!;
    stepper.addEventListener('selected-changed', () => void stepper.updateComplete.then(() => last.focus()));
    const second = stepper.steps[1]!.querySelector<HTMLElement>('[stepper-next]')!;
    second.focus();
    second.click();
    await update(stepper);
    await wait(30);
    equal(document.activeElement, last, `${how || 'horizontal'}: donde diga la página`);
  }
});

run();
