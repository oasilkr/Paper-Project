import { html } from 'lit';
import { PaperDialogBehavior } from '../paper-dialog-behavior.js';
import { paperDialogSharedStyles } from '../paper-dialog-shared-styles.js';
import { count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

class TestDialog extends PaperDialogBehavior {
  static override styles = paperDialogSharedStyles;
  override render() {
    return html`<slot></slot>`;
  }
}
customElements.define('test-dialog', TestDialog);

const CONTENT = `
  <h2>Título</h2>
  <p>Texto</p>
  <div class="buttons">
    <button id="no" dialog-dismiss>No</button>
    <button id="yes" dialog-confirm><span id="inner">Sí</span></button>
    <button id="off" dialog-dismiss disabled>Apagado</button>
    <button id="plain">Nada</button>
  </div>`;

const mount = (attributes = '', content = CONTENT) =>
  mountElement<TestDialog>('test-dialog', `<test-dialog ${attributes}>${content}</test-dialog>`);
const $ = (id: string) => fixture.querySelector<HTMLElement>(`#${id}`)!;
const opened = async (dialog: TestDialog) => {
  const done = count(dialog, 'iron-overlay-opened');
  dialog.open();
  await until(() => done() === 1, 'abierto');
};
const closed = async (dialog: TestDialog, action: () => void) => {
  const done = count(dialog, 'iron-overlay-closed');
  action();
  await until(() => done() === 1, 'cerrado');
};
const answer = (dialog: TestDialog) => `${dialog.closingReason?.confirmed},${dialog.closingReason?.canceled}`;
const escape = () => key(document.body, 'keydown', 'Escape');

test('papel, tabindex y oculto al principio, sin pisar los propios', async () => {
  const dialog = await mount();
  equal([dialog.getAttribute('role'), dialog.getAttribute('tabindex'), dialog.style.display].join(), 'dialog,-1,none', 'inicial');
  const alert = await mount('role="alertdialog" tabindex="0"');
  equal([alert.getAttribute('role'), alert.getAttribute('tabindex')].join(), 'alertdialog,0', 'propios');
});

test('modal pone aria-modal y lo quita, sin pisar el de la página', async () => {
  const dialog = await mount();
  equal(dialog.getAttribute('aria-modal'), null, 'sin modal');
  dialog.modal = true;
  await settle(dialog);
  equal(dialog.getAttribute('aria-modal'), 'true', 'modal');
  dialog.modal = false;
  await settle(dialog);
  equal(dialog.getAttribute('aria-modal'), null, 'quitado');
  const own = await mount('modal aria-modal="false"');
  equal(own.getAttribute('aria-modal'), 'false', 'propio');
  own.modal = false;
  await settle(own);
  equal(own.getAttribute('aria-modal'), 'false', 'se conserva');
});

test('el título da nombre al diálogo y sigue sus cambios', async () => {
  const dialog = await mount();
  const title = dialog.querySelector('h2')!;
  const label = () => dialog.getAttribute('aria-labelledby');
  equal([/^paper-dialog-title-\d+$/.test(title.id), label() === title.id].join(), 'true,true', 'id puesto');
  title.id = 'otro';
  await wait(0);
  equal(label(), 'otro', 'id cambiado');
  title.remove();
  await wait(0);
  equal(label(), null, 'sin título');
  dialog.insertAdjacentHTML('afterbegin', '<h3 id="menor">Menor</h3>');
  await wait(0);
  equal(label(), 'menor', 'otro encabezado');
  dialog.insertAdjacentHTML('beforeend', '<h2 id="mayor">Mayor</h2>');
  await wait(0);
  equal(label(), 'mayor', 'se prefiere el h2');
});

test('no pisa el nombre que ponga la página; sin encabezado hijo no pone ninguno', async () => {
  const labelled = await mount('aria-labelledby="fuera"');
  equal(labelled.getAttribute('aria-labelledby'), 'fuera', 'aria-labelledby propio');
  const named = await mount('aria-label="Aviso"');
  equal(named.getAttribute('aria-labelledby'), null, 'aria-label propio');
  const later = await mount();
  later.setAttribute('aria-label', 'Después');
  await wait(0);
  equal(later.getAttribute('aria-labelledby'), null, 'aria-label puesto luego');
  later.removeAttribute('aria-label');
  await wait(0);
  equal(later.getAttribute('aria-labelledby') !== null, true, 'vuelve el título');
  later.setAttribute('aria-labelledby', 'fuera');
  await wait(0);
  equal(later.getAttribute('aria-labelledby'), 'fuera', 'aria-labelledby puesto luego');
  const nested = await mount('', '<div><h2>Dentro</h2></div>');
  equal(nested.getAttribute('aria-labelledby'), null, 'solo hijos directos');
});

test('estilos de título, contenido y botones', async () => {
  const dialog = await mount();
  await opened(dialog);
  const style = (element: Element) => getComputedStyle(element);
  const title = style(dialog.querySelector('h2')!);
  equal([title.fontSize, title.fontWeight, title.lineHeight].join(), '20px,500,28px', 'título');
  equal([title.marginTop, title.marginBottom, title.paddingLeft].join(), '24px,0px,24px', 'márgenes del título');
  const text = style(dialog.querySelector('p')!);
  equal([text.marginTop, text.paddingLeft, text.fontSize].join(), '20px,24px,14px', 'texto');
  const buttons = style(dialog.querySelector('.buttons')!);
  equal([buttons.display, buttons.justifyContent, buttons.padding, buttons.marginBottom].join(), 'flex,flex-end,8px 8px 8px 24px,0px', 'botones');
  equal(buttons.color, 'rgb(63, 81, 181)', 'color de botones');
  dialog.style.setProperty('--paper-dialog-background-color', 'rgb(1, 2, 3)');
  dialog.style.setProperty('--paper-dialog-color', 'rgb(4, 5, 6)');
  dialog.style.setProperty('--paper-dialog-button-color', 'rgb(7, 8, 9)');
  equal([style(dialog).backgroundColor, style(dialog).color, style(dialog.querySelector('.buttons')!).color].join('|'), 'rgb(1, 2, 3)|rgb(4, 5, 6)|rgb(7, 8, 9)', 'variables');
  await closed(dialog, () => dialog.close());
});

test('se abre centrado en la ventana', async () => {
  const dialog = await mount();
  await opened(dialog);
  const box = dialog.getBoundingClientRect();
  equal(Math.abs(box.x + box.width / 2 - innerWidth / 2) <= 1, true, 'en horizontal');
  equal(Math.abs(box.y + box.height / 2 - innerHeight / 2) <= 1, true, 'en vertical');
  await closed(dialog, () => dialog.close());
});

/** Distancia del centro del diálogo al de la ventana, en vertical y en horizontal. */
const offCenter = (dialog: Element) => {
  const box = dialog.getBoundingClientRect();
  return Math.max(Math.abs(box.y + box.height / 2 - innerHeight / 2), Math.abs(box.x + box.width / 2 - innerWidth / 2));
};

test('se vuelve a centrar cuando solo cambia de tamaño', async () => {
  const dialog = await mount('', '<div id="box" style="width: 200px; height: 40px"></div>');
  await opened(dialog);
  const box = $('box');
  box.style.height = '300px';
  await until(() => offCenter(dialog) <= 1, 'al crecer');
  box.style.width = '360px';
  await until(() => offCenter(dialog) <= 1, 'al ensanchar');
  box.style.height = '10px';
  await until(() => offCenter(dialog) <= 1, 'al encoger');
  box.style.height = '4000px';
  await until(() => dialog.getBoundingClientRect().bottom <= innerHeight && offCenter(dialog) <= 1, 'más alto que la ventana');
  box.style.height = '40px';
  await until(() => offCenter(dialog) <= 1 && dialog.getBoundingClientRect().height < 200, 'de vuelta');
  await closed(dialog, () => dialog.close());
});

test('un alto que la página ponga con el diálogo abierto se conserva y se centra', async () => {
  const dialog = await mount('', '<p>Texto</p>');
  await opened(dialog);
  dialog.style.height = '300px';
  await until(() => offCenter(dialog) <= 1, 'centrado');
  await wait(50);
  equal(Math.round(dialog.getBoundingClientRect().height), 300, 'alto');
  await closed(dialog, () => dialog.close());
});

test('dialog-confirm y dialog-dismiss cierran diciendo cuál; el clic no sale', async () => {
  const dialog = await mount();
  const outside = count(fixture, 'click');
  await opened(dialog);
  await closed(dialog, () => $('inner').click());
  equal(answer(dialog), 'true,false', 'confirmado, desde un hijo del botón');
  await opened(dialog);
  await closed(dialog, () => $('no').click());
  equal(answer(dialog), 'false,false', 'descartado');
  equal(outside(), 0, 'sin propagación');
});

test('un botón sin atributo, el propio diálogo o uno deshabilitado no cierran', async () => {
  const dialog = await mount();
  await opened(dialog);
  $('plain').click();
  dialog.click();
  $('off').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  equal(dialog.opened, true, 'abierto');
  await closed(dialog, () => dialog.close());
});

test('la respuesta no se arrastra a la apertura siguiente', async () => {
  const dialog = await mount();
  await opened(dialog);
  await closed(dialog, () => $('yes').click());
  await opened(dialog);
  equal(dialog.closingReason?.confirmed, undefined, 'limpia');
  await closed(dialog, escape);
  equal(answer(dialog), 'undefined,true', 'cancelado');
});

test('modal pone fondo e ignora Escape y los clics fuera', async () => {
  const dialog = await mount('modal');
  equal([dialog.withBackdrop, dialog.noCancelOnEscKey, dialog.noCancelOnOutsideClick].join(), 'true,true,true', 'implica');
  await opened(dialog);
  escape();
  document.body.click();
  await wait(20);
  equal(dialog.opened, true, 'sigue');
  equal(dialog.backdropElement.isConnected, true, 'fondo');
  await closed(dialog, () => $('no').click());
});

test('quitar modal devuelve lo que había', async () => {
  const dialog = await mount('no-cancel-on-esc-key');
  const state = () => [dialog.withBackdrop, dialog.noCancelOnEscKey, dialog.noCancelOnOutsideClick].join();
  dialog.modal = true;
  await settle(dialog);
  equal(state(), 'true,true,true', 'modal');
  dialog.modal = false;
  await settle(dialog);
  equal(state(), 'false,true,false', 'como antes');
});

test('sin modal, Escape y el clic fuera lo cancelan', async () => {
  const dialog = await mount();
  await opened(dialog);
  await closed(dialog, escape);
  equal(dialog.closingReason?.canceled, true, 'Escape');
  await opened(dialog);
  await closed(dialog, () => document.body.click());
  equal(dialog.closingReason?.canceled, true, 'clic fuera');
});

test('el foco va al de autofocus, o al diálogo, y se puede devolver', async () => {
  const dialog = await mount('restore-focus-on-close', '<p>Texto</p><button id="auto" autofocus dialog-dismiss>Vale</button>');
  const opener = document.createElement('button');
  fixture.append(opener);
  opener.focus();
  await opened(dialog);
  equal(document.activeElement?.id, 'auto', 'autofocus');
  await closed(dialog, () => $('auto').click());
  equal(document.activeElement === opener, true, 'devuelto');
  const plain = await mount('', '<p>Texto</p>');
  await opened(plain);
  equal(document.activeElement === plain, true, 'el diálogo');
  await closed(plain, () => plain.close());
});

test('de dos anidados, cada botón y Escape cierran solo el suyo', async () => {
  const dialog = await mount('', '<p>Fuera</p><test-dialog id="child"><button id="close" dialog-confirm>Vale</button></test-dialog>');
  const child = $('child') as TestDialog;
  await opened(dialog);
  await opened(child);
  equal(Number(child.style.zIndex) > Number(dialog.style.zIndex), true, 'encima');
  await closed(child, () => $('close').click());
  equal([dialog.opened, dialog.closingReason?.confirmed].join(), 'true,', 'el de fuera sigue');
  await opened(child);
  await closed(child, escape);
  equal(dialog.opened, true, 'tras Escape');
  await closed(dialog, () => dialog.close());
});

test('pestañas y barra de herramientas ocupan todo el ancho, sin clases', async () => {
  const dialog = await mount('', '<paper-toolbar style="display:block"><span class="title" id="barra">Barra</span></paper-toolbar><paper-tabs style="display:block">Uno</paper-tabs><p>Texto</p>');
  await opened(dialog);
  const style = (selector: string) => getComputedStyle(dialog.querySelector(selector)!);
  equal([style('paper-toolbar').paddingLeft, style('paper-toolbar').marginTop].join(), '0px,0px', 'barra');
  equal([style('paper-tabs').paddingLeft, style('paper-tabs').marginTop].join(), '0px,20px', 'pestañas');
  equal(style('p').paddingLeft, '24px', 'texto');
  await closed(dialog, () => dialog.close());
});

test('el título de una barra de herramientas da nombre al diálogo', async () => {
  const dialog = await mount('', '<paper-toolbar><span class="title" id="barra">Barra</span></paper-toolbar><p>Texto</p>');
  equal(dialog.getAttribute('aria-labelledby'), 'barra', 'de la barra');
  dialog.insertAdjacentHTML('beforeend', '<h2 id="propio">Título</h2>');
  await wait(0);
  equal(dialog.getAttribute('aria-labelledby'), 'propio', 'manda el encabezado');
});

run();
