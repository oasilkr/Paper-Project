/**
 * Intro en un campo de texto envía su formulario. El navegador no lo hace a
 * través del shadow root. No está en los originales de Polymer.
 */

type Submitter = HTMLElement & { type?: string; form?: HTMLFormElement | null };

/** El formulario de un `paper-button`, que no es un control de formulario: el que lo contiene o el de `form="id"`. */
export function buttonForm(button: Element): HTMLFormElement | null {
  const id = button.getAttribute('form');
  if (!id) return button.closest('form');
  const other = (button.getRootNode() as Document | ShadowRoot).getElementById(id);
  return other instanceof HTMLFormElement ? other : null;
}

/** El primer botón de envío, nativo o `paper-button`: el que el navegador pulsaría. */
function defaultButton(form: HTMLFormElement): Submitter | undefined {
  const root = form.getRootNode() as Document | ShadowRoot | Element;
  return [...root.querySelectorAll<Submitter>('button, input, paper-button')].find((one) => {
    if (one.localName === 'paper-button') return one.type === 'submit' && buttonForm(one) === form;
    return (one.type === 'submit' || (one.type === 'image' && one.localName === 'input')) && one.form === form;
  });
}

/**
 * Lo que hace un campo con cada tecla: con Intro, sin otra tecla, pulsa el botón
 * de envío de su formulario; si está deshabilitado no se envía, y si no hay, se
 * envía sin él. Lo evita `preventDefault()` en la tecla.
 */
export function submitOnEnter(field: { readonly form: HTMLFormElement | null }, event: KeyboardEvent): void {
  if (event.key !== 'Enter' || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  // Se espera a que terminen los demás listeners, por si cancelan la tecla, y a
  // que el campo haya leído lo escrito.
  setTimeout(() => {
    const form = field.form;
    if (!form || event.defaultPrevented) return;
    const button = defaultButton(form);
    if (button) button.click();
    else form.requestSubmit();
  });
}
