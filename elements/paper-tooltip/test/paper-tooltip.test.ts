import type { PaperTooltip } from '../paper-tooltip.js';
import '../paper-tooltip.js';
import { count, equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const BOX = 'display:inline-block;width:80px;height:30px';

const mount = async (attributes = 'for="destino"', text = 'Ayuda', boxStyle = `${BOX};margin:120px 0 0 200px`) => {
  fixture.innerHTML = `<div id="destino" tabindex="0" style="${boxStyle}">Destino</div><paper-tooltip ${attributes}>${text}</paper-tooltip>`;
  const tooltip = fixture.querySelector('paper-tooltip')!;
  await settle(tooltip);
  return { tooltip, target: fixture.querySelector<HTMLElement>('#destino')! };
};
const inner = (tooltip: PaperTooltip) => tooltip.shadowRoot!.getElementById('tooltip')!;
const shown = (tooltip: PaperTooltip) => getComputedStyle(inner(tooltip)).display !== 'none';
const fire = (element: Element, type: string) => element.dispatchEvent(new MouseEvent(type));
const style = (tooltip: PaperTooltip) => getComputedStyle(inner(tooltip));
/** Salta la animación en curso y espera a que termine. */
const skip = async (tooltip: PaperTooltip) => {
  tooltip.cancelAnimation();
  await until(() => inner(tooltip).getAnimations().every((one) => one.playState === 'finished'), 'animación terminada');
  await wait(50);
};
const placed = (tooltip: PaperTooltip, target: Element) => {
  const a = tooltip.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const round = (value: number) => Math.round(value);
  return {
    below: round(a.top - b.bottom),
    above: round(b.top - a.bottom),
    leftOf: round(b.left - a.right),
    rightOf: round(a.left - b.right),
    centerX: round(a.left + a.width / 2 - (b.left + b.width / 2)),
    centerY: round(a.top + a.height / 2 - (b.top + b.height / 2)),
  };
};

test('papel, tabindex y oculto al principio; colores por omisión y propios', async () => {
  const { tooltip } = await mount();
  equal(tooltip.getAttribute('role'), 'tooltip', 'papel');
  equal(tooltip.getAttribute('tabindex'), '-1', 'tabindex');
  equal(shown(tooltip), false, 'oculto');
  tooltip.show();
  equal(style(tooltip).backgroundColor, 'rgb(97, 97, 97)', 'fondo');
  equal(style(tooltip).color, 'rgb(255, 255, 255)', 'texto');
  equal(style(tooltip).fontSize, '10px', 'letra');
  tooltip.style.setProperty('--paper-tooltip-background', 'rgb(1, 2, 3)');
  tooltip.style.setProperty('--paper-tooltip-text-color', 'rgb(4, 5, 6)');
  equal(style(tooltip).backgroundColor, 'rgb(1, 2, 3)', 'fondo propio');
  equal(style(tooltip).color, 'rgb(4, 5, 6)', 'texto propio');
});

test('el puntero sobre el destino lo muestra y al salir lo quita', async () => {
  const { tooltip, target } = await mount();
  fire(target, 'mouseenter');
  equal(shown(tooltip), true, 'visible');
  equal(inner(tooltip).className, 'fade-in-animation', 'entrando');
  fire(target, 'mouseleave');
  equal(shown(tooltip), false, 'si aún entraba, se quita de golpe');
});

test('una vez dentro, al salir se desvanece y luego se oculta', async () => {
  const { tooltip, target } = await mount('for="destino" animation-delay="0" style="--paper-tooltip-duration-in:40ms;--paper-tooltip-duration-out:150ms"');
  fire(target, 'mouseenter');
  await until(() => style(tooltip).opacity === '0.9', 'entró');
  await wait(60);
  fire(target, 'mouseleave');
  equal(inner(tooltip).className, 'fade-out-animation', 'saliendo');
  equal(shown(tooltip), true, 'todavía visible');
  await until(() => !shown(tooltip), 'oculto');
});

test('volver durante la salida reinicia la entrada', async () => {
  const { tooltip } = await mount('for="destino" animation-delay="0" style="--paper-tooltip-duration-in:40ms"');
  tooltip.show();
  await wait(120);
  tooltip.hide();
  tooltip.show();
  equal(inner(tooltip).className, 'fade-in-animation', 'entrando');
  await wait(700);
  equal(shown(tooltip), true, 'sigue');
});

test('el foco lo muestra, perderlo lo quita y un clic en el destino también', async () => {
  const { tooltip, target } = await mount();
  target.dispatchEvent(new FocusEvent('focus'));
  equal(shown(tooltip), true, 'con foco');
  target.dispatchEvent(new FocusEvent('blur'));
  equal(shown(tooltip), false, 'sin foco');
  fire(target, 'mouseenter');
  target.click();
  equal(shown(tooltip), false, 'clic');
});

test('el puntero sobre el propio rótulo lo quita', async () => {
  const { tooltip } = await mount();
  tooltip.show();
  fire(tooltip, 'mouseenter');
  equal(shown(tooltip), false, 'quitado');
});

test('sin for acompaña a su padre, también si es el anfitrión de un shadow root', async () => {
  fixture.innerHTML = `<div id="padre" style="${BOX};margin:100px 0 0 100px">Padre<paper-tooltip>Ayuda</paper-tooltip></div><div id="anfitrion" style="${BOX}"></div>`;
  const parent = fixture.querySelector<HTMLElement>('#padre')!;
  const tooltip = parent.querySelector('paper-tooltip')!;
  await settle(tooltip);
  equal(tooltip.target, parent, 'padre');
  fire(parent, 'mouseenter');
  equal(placed(tooltip, parent).below, 14, 'debajo');
  const host = fixture.querySelector<HTMLElement>('#anfitrion')!;
  host.attachShadow({ mode: 'open' }).innerHTML = '<span>x</span><paper-tooltip>Dentro</paper-tooltip>';
  const deep = host.shadowRoot!.querySelector('paper-tooltip')!;
  await settle(deep);
  equal(deep.target, host, 'anfitrión');
  fire(host, 'mouseenter');
  equal(shown(deep), true, 'visible');
});

test('las cuatro posiciones quedan a 14 px y centradas', async () => {
  const { tooltip, target } = await mount();
  tooltip.show();
  equal([placed(tooltip, target).below, placed(tooltip, target).centerX].join(), '14,0', 'abajo');
  tooltip.position = 'top';
  await settle(tooltip);
  equal([placed(tooltip, target).above, placed(tooltip, target).centerX].join(), '14,0', 'arriba');
  tooltip.position = 'left';
  await settle(tooltip);
  equal([placed(tooltip, target).leftOf, placed(tooltip, target).centerY].join(), '14,0', 'izquierda');
  tooltip.position = 'right';
  await settle(tooltip);
  equal([placed(tooltip, target).rightOf, placed(tooltip, target).centerY].join(), '14,0', 'derecha');
  tooltip.offset = 3;
  await settle(tooltip);
  equal(placed(tooltip, target).rightOf, 3, 'offset');
});

test('se coloca bien con un body estático y desplazado, y dentro de un contenedor colocado', async () => {
  document.body.style.margin = '30px 0 0 90px';
  document.body.style.minHeight = '2000px';
  try {
    const { tooltip, target } = await mount();
    scrollTo(0, 60);
    tooltip.show();
    equal([placed(tooltip, target).below, placed(tooltip, target).centerX].join(), '14,0', 'body');
    fixture.style.cssText = 'position:relative;margin-left:70px;height:200px;overflow:auto';
    tooltip.hide();
    tooltip.show();
    equal([placed(tooltip, target).below, placed(tooltip, target).centerX].join(), '14,0', 'contenedor');
  } finally {
    scrollTo(0, 0);
    document.body.style.margin = '';
    document.body.style.minHeight = '';
    fixture.style.cssText = '';
  }
});

test('un texto largo se ajusta a 320 px aunque el destino esté a la derecha', async () => {
  const { tooltip, target } = await mount('for="destino"', 'palabra '.repeat(60), `${BOX};margin-left:calc(100% - 90px)`);
  tooltip.show();
  equal(tooltip.getBoundingClientRect().width, 320, 'ancho');
  equal(placed(tooltip, target).centerX, 0, 'centrado');
});

test('fit-to-visible-bounds cambia de lado y no se sale', async () => {
  const { tooltip, target } = await mount(
    'for="destino" fit-to-visible-bounds',
    'Un texto bastante largo para salirse',
    `${BOX};position:fixed;right:0;bottom:0`,
  );
  tooltip.show();
  const rect = tooltip.getBoundingClientRect();
  equal(placed(tooltip, target).above, 14, 'pasa arriba');
  equal(Math.round(rect.right) <= document.documentElement.clientWidth, true, 'dentro a la derecha');
  target.style.cssText = `${BOX};position:fixed;left:0;top:0`;
  tooltip.position = 'left';
  await settle(tooltip);
  equal(placed(tooltip, target).rightOf, 14, 'pasa a la derecha');
  equal(tooltip.getBoundingClientRect().top >= 0, true, 'dentro arriba');
});

test('el texto se ve como se escribió, aunque quien lo contiene ponga mayúsculas o negrita', async () => {
  fixture.innerHTML = '<div style="text-transform: uppercase; font-weight: bold"><paper-tooltip>Guarda y sigue</paper-tooltip></div>';
  const tooltip = fixture.querySelector('paper-tooltip')!;
  await tooltip.updateComplete;
  const { textTransform, fontWeight } = getComputedStyle(tooltip);
  equal(`${textTransform} ${fontWeight}`, 'none 400', 'mayúsculas y grosor');
});

test('sin texto no se muestra', async () => {
  const { tooltip } = await mount('for="destino"', '  ');
  tooltip.show();
  equal(shown(tooltip), false, 'vacío');
  tooltip.textContent = 'Ahora sí';
  tooltip.show();
  equal(shown(tooltip), true, 'con texto');
});

test('la espera es de 500 ms, y se cambia con la variable o con animation-delay', async () => {
  const { tooltip } = await mount();
  tooltip.show();
  equal(style(tooltip).animationDelay, '0.5s', 'por omisión');
  equal(style(tooltip).opacity, '0', 'aún invisible');
  tooltip.style.setProperty('--paper-tooltip-delay-in', '80ms');
  equal(style(tooltip).animationDelay, '0.08s', 'variable');
  tooltip.animationDelay = 0;
  await settle(tooltip);
  equal(style(tooltip).animationDelay, '0s', 'atributo');
});

test('animation elige entrada y salida; animation-entry y animation-exit mandan', async () => {
  const { tooltip } = await mount('for="destino" animation="scale" animation-delay="0" style="--paper-tooltip-duration-in:30ms;--paper-tooltip-duration-out:30ms;--paper-tooltip-delay-out:0ms"');
  const cycle = async () => {
    tooltip.show();
    const entry = inner(tooltip).className;
    await wait(100);
    tooltip.hide();
    const exit = inner(tooltip).className;
    await until(() => !shown(tooltip), 'oculto');
    return `${entry}|${exit}`;
  };
  equal(await cycle(), 'scale-up-animation|scale-down-animation', 'scale');
  tooltip.animation = 'slide-down';
  await settle(tooltip);
  equal(await cycle(), 'slide-down-animation|slide-down-animation-out', 'slide-down');
  tooltip.animation = 'otro';
  await settle(tooltip);
  equal(await cycle(), 'fade-in-animation|fade-out-animation', 'desconocido');
  tooltip.animationEntry = 'scale-up-animation';
  tooltip.animationExit = 'fade-out-animation';
  await settle(tooltip);
  equal(await cycle(), 'scale-up-animation|fade-out-animation', 'propios');
});

test('animation="none" aparece sin fundido y se va de golpe', async () => {
  const { tooltip } = await mount('for="destino" animation="none" animation-delay="0"');
  tooltip.show();
  await until(() => style(tooltip).opacity === '0.9', 'visible');
  await wait(30);
  tooltip.hide();
  equal(shown(tooltip), false, 'oculto');
});

test('una animación inexistente no deja el rótulo atascado', async () => {
  const { tooltip } = await mount('for="destino" animation-entry="no-existe" animation-exit="tampoco"');
  tooltip.show();
  equal(shown(tooltip), true, 'visible');
  tooltip.hide();
  equal(shown(tooltip), false, 'oculto');
});

test('una animación del contenido no cierra la propia', async () => {
  const { tooltip } = await mount('for="destino" animation-delay="0"', 'Texto <span>x</span>');
  tooltip.show();
  tooltip.querySelector('span')!.dispatchEvent(new AnimationEvent('animationend', { bubbles: true }));
  tooltip.hide();
  equal(shown(tooltip), false, 'seguía entrando');
});

test('playAnimation y cancelAnimation', async () => {
  const { tooltip } = await mount('for="destino" style="--paper-tooltip-duration-in:5000ms;--paper-tooltip-duration-out:5000ms"');
  tooltip.playAnimation('entry');
  await skip(tooltip);
  equal(style(tooltip).opacity, '0.9', 'al final de la entrada');
  tooltip.playAnimation('exit');
  equal(inner(tooltip).className, 'fade-out-animation', 'saliendo');
  tooltip.cancelAnimation();
  await until(() => !shown(tooltip), 'oculto');
});

test('manual-mode ignora los eventos y show() sigue funcionando', async () => {
  const { tooltip, target } = await mount('for="destino" manual-mode');
  fire(target, 'mouseenter');
  equal(shown(tooltip), false, 'ignorado');
  tooltip.show();
  fire(target, 'mouseleave');
  fire(tooltip, 'mouseenter');
  equal(shown(tooltip), true, 'a mano');
  tooltip.hide();
  tooltip.manualMode = false;
  await settle(tooltip);
  fire(target, 'mouseenter');
  equal(shown(tooltip), true, 'automático');
});

test('al cambiar for deja el destino anterior', async () => {
  const { tooltip, target } = await mount();
  const other = document.createElement('div');
  other.id = 'otro';
  other.textContent = 'Otro';
  fixture.append(other);
  tooltip.for = 'otro';
  await settle(tooltip);
  fire(target, 'mouseenter');
  equal(shown(tooltip), false, 'el viejo');
  fire(other, 'mouseenter');
  equal(shown(tooltip), true, 'el nuevo');
});

test('al quitarlo suelta el destino y al volver lo recupera', async () => {
  const { tooltip, target } = await mount();
  tooltip.show();
  tooltip.remove();
  fire(target, 'mouseenter');
  // Fuera del documento no hay estilos calculados: se mira la clase.
  equal(inner(tooltip).className, 'hidden', 'fuera');
  fixture.append(tooltip);
  fire(target, 'mouseenter');
  equal(shown(tooltip), true, 'de vuelta');
});

test('un destino añadido justo después también vale', async () => {
  fixture.innerHTML = '';
  const tooltip = document.createElement('paper-tooltip');
  tooltip.for = 'tarde';
  tooltip.textContent = 'Ayuda';
  fixture.append(tooltip);
  const late = document.createElement('div');
  late.id = 'tarde';
  fixture.append(late);
  await settle(tooltip);
  fire(late, 'mouseenter');
  equal(shown(tooltip), true, 'visible');
});

const described = (target: Element) =>
  (target.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => (target.getRootNode() as Document | ShadowRoot).getElementById(id)?.textContent ?? `¿${id}?`)
    .join('|');

test('describe a su destino: con for, dentro de él y sin perder la descripción que ya tenía', async () => {
  const { tooltip, target } = await mount();
  equal(described(target), 'Ayuda', 'con for');
  // Oculto, un lector solo lee la descripción si el rótulo entero está fuera del árbol.
  equal(tooltip.getAttribute('aria-hidden'), 'true', 'fuera del árbol');
  fixture.innerHTML = '<p id="nota">Nota</p><div id="d" aria-describedby="nota">Guardar<paper-tooltip id="propio">Guarda el documento</paper-tooltip></div>';
  const inside = fixture.querySelector('paper-tooltip')!;
  await settle(inside);
  const parent = fixture.querySelector('#d')!;
  equal(described(parent), 'Nota|Guarda el documento', 'suma la suya');
  equal(inside.id, 'propio', 'respeta el id');
  inside.remove();
  equal(described(parent), 'Nota', 'al irse deja la ajena');
});

test('al cambiar de destino, la descripción se va con él', async () => {
  const { tooltip, target } = await mount();
  const other = document.createElement('div');
  other.id = 'otro';
  fixture.append(other);
  tooltip.for = 'otro';
  await settle(tooltip);
  equal(`${target.hasAttribute('aria-describedby')} ${described(other)}`, 'false Ayuda', 'solo el nuevo');
});

test('no describe si repite el nombre del destino, y vuelve a hacerlo si cambia el texto', async () => {
  fixture.innerHTML = '<div id="a" aria-label="Guardar"><paper-tooltip>Guardar</paper-tooltip></div><div id="b">Un texto<paper-tooltip>Un texto</paper-tooltip></div>';
  const [one, two] = fixture.querySelectorAll('paper-tooltip');
  await settle(one!);
  await settle(two!);
  equal(`${one!.parentElement!.hasAttribute('aria-describedby')} ${two!.parentElement!.hasAttribute('aria-describedby')}`, 'false false', 'repetido');
  one!.textContent = 'Guarda el documento';
  await until(() => described(one!.parentElement!) === 'Guarda el documento', 'otro texto');
});

test('dentro del shadow root de su destino, lo describe con el texto', async () => {
  fixture.innerHTML = '<div id="anfitrion"></div>';
  const host = fixture.querySelector('#anfitrion')!;
  host.attachShadow({ mode: 'open' }).innerHTML = '<span>x</span><paper-tooltip>Dentro</paper-tooltip>';
  const deep = host.shadowRoot!.querySelector('paper-tooltip')!;
  await settle(deep);
  equal(`${host.getAttribute('aria-description')} ${host.hasAttribute('aria-describedby')}`, 'Dentro false', 'texto');
  deep.remove();
  equal(host.hasAttribute('aria-description'), false, 'al irse');
});

/** A la vista y ya sin animación. */
const mountShown = async (attributes = 'for="destino"') => {
  const all = await mount(`${attributes} animation-delay="0" style="--paper-tooltip-duration-in:1ms"`);
  all.tooltip.show();
  await until(() => style(all.tooltip).opacity === '0.9', 'a la vista');
  await wait(30);
  return all;
};

test('Escape lo quita, y esa pulsación no cierra lo que haya debajo; la siguiente sí llega', async () => {
  const { tooltip, target } = await mountShown();
  const heard: string[] = [];
  const listen = (event: KeyboardEvent) => heard.push(event.key);
  document.addEventListener('keydown', listen);
  try {
    key(target, 'keydown', 'a');
    key(target, 'keydown', 'Escape');
    equal(inner(tooltip).className, 'fade-out-animation', 'saliendo');
    equal(heard.join(), 'a', 'solo se queda con Escape');
    key(target, 'keydown', 'Escape');
    equal(heard.join(), 'a,Escape', 'la segunda llega');
  } finally {
    document.removeEventListener('keydown', listen);
  }
});

test('mientras aún no se ve, Escape lo cancela y sigue su camino', async () => {
  const { tooltip, target } = await mount();
  tooltip.show();
  const heard = count(document, 'keydown');
  key(target, 'keydown', 'Escape');
  equal(`${shown(tooltip)} ${heard()}`, 'false 1', 'cancelado');
});

test('manual-mode: Escape es de la página', async () => {
  const { tooltip, target } = await mountShown('for="destino" manual-mode');
  key(target, 'keydown', 'Escape');
  equal(inner(tooltip).className.includes('out'), false, 'sigue');
});

const move = (from: Element, to: Element) => {
  from.dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: to }));
  to.dispatchEvent(new MouseEvent('mouseenter', { relatedTarget: from }));
};

test('se puede llevar el puntero hasta el rótulo, volver, y solo se quita al salir de los dos', async () => {
  const { tooltip, target } = await mountShown();
  const leaving = () => inner(tooltip).className.includes('out');
  move(target, tooltip);
  equal(leaving(), false, 'sobre el rótulo');
  move(tooltip, target);
  equal(leaving(), false, 'de vuelta');
  move(target, tooltip);
  move(tooltip, fixture);
  equal(leaving(), true, 'fuera');
});

test('el hueco entre el destino y el rótulo cuenta como rótulo, en los cuatro lados', async () => {
  for (const position of ['bottom', 'top', 'left', 'right'] as const) {
    const { tooltip, target } = await mountShown(`for="destino" position="${position}"`);
    const a = target.getBoundingClientRect();
    const b = tooltip.getBoundingClientRect();
    const x = position === 'left' ? a.left - 7 : position === 'right' ? a.right + 7 : a.left + a.width / 2;
    const y = position === 'top' ? a.top - 7 : position === 'bottom' ? a.bottom + 7 : a.top + a.height / 2;
    equal(document.elementFromPoint(x, y), tooltip, position);
    equal(document.elementFromPoint(b.left - 3, b.top - 3) === tooltip, false, `${position}: nada más`);
  }
});

test('pulsar el rótulo no pulsa el destino que lo contiene ni le quita el foco', async () => {
  fixture.innerHTML = `<button id="boton" style="${BOX};margin:100px">Uno</button><div id="padre" tabindex="0" style="${BOX};margin:100px">Padre<paper-tooltip animation-delay="0">Ayuda</paper-tooltip></div>`;
  const parent = fixture.querySelector<HTMLElement>('#padre')!;
  const tooltip = parent.querySelector('paper-tooltip')!;
  await settle(tooltip);
  const heard = ['pointerdown', 'mousedown', 'click'].map((type) => count(parent, type));
  const press = new MouseEvent('mousedown', { bubbles: true, composed: true, cancelable: true });
  tooltip.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
  tooltip.dispatchEvent(press);
  tooltip.click();
  equal(`${heard.map((one) => one()).join()} ${press.defaultPrevented}`, '0,0,0 true', 'no llega');
});

run();
