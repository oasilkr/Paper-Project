/** Pulsaciones y arrastres sobre el recorrido de un deslizador. */
const course = (host: Element) => host.shadowRoot!.querySelector('#sliderContainer')!.getBoundingClientRect();

/** `x` en la pantalla de la fracción `ratio` del recorrido (de izquierda a derecha). */
export const at = (host: Element, ratio: number): number => {
  const box = course(host);
  return box.left + box.width * ratio;
};

export function press(target: Element, x: number, extra: PointerEventInit = {}) {
  const box = target.getBoundingClientRect();
  const y = box.top + box.height / 2;
  const init: PointerEventInit = { button: 0, pointerId: 9, bubbles: true, composed: true, cancelable: true, clientY: y, ...extra };
  target.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: x }));
  let last = x;
  return {
    move(to: number) {
      last = to;
      window.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: to }));
    },
    release(type = 'pointerup') {
      window.dispatchEvent(new PointerEvent(type, { ...init, clientX: last }));
    },
  };
}

/** Espera a que acaben las transiciones que haya en marcha dentro de `host`, tarden lo que tarden. */
export const still = (host: Element) =>
  Promise.allSettled(host.shadowRoot!.getAnimations().map((animation) => animation.finished));
