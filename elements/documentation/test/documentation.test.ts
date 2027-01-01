/**
 * La documentación generada, en el navegador. Cada página se abre en un marco y
 * se comprueba que lo que enseña es verdad: los ejemplos corren tal como se leen,
 * con las comprobaciones escritas a su lado en el Markdown; la estructura interna
 * se compara con el shadow DOM, y los números de la anatomía encuentran su parte.
 *
 * Una página nueva entra sola. Antes hay que generarla: `npm run docs`.
 */
import type { AxeResults, NodeResult, RunOptions } from 'axe-core';
import type { LitElement } from 'lit';
import { ALLOWED } from '../../accessibility/test/allowed.js';
import { count, equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

interface Check {
  type: 'example' | 'structure';
  code: string;
  /** Su número en la página, y la etiqueta de la estructura. */
  example?: number;
  tag?: string;
}

interface Page {
  path: string;
  checks: Check[];
  anatomy?: string;
}

type View = Window & typeof globalThis & { axe: { run(context: Document, options: RunOptions): Promise<AxeResults> } };

const ROOT = '/dist/documentation/';
/** Los avisos de axe-core que no son fallos en ningún sitio, y los de aquí. */
const KNOWN: typeof ALLOWED = [
  ...ALLOWED,
  {
    rule: 'region',
    why: 'el enlace para saltar va delante de todo: axe-core no lo reconoce si el siguiente está en un shadow root',
    applies: (element) => element.matches('.skip'),
  },
  {
    rule: 'color-contrast',
    why: 'el color de serie es el de Polymer, blanco sobre #ff4081, 3.33: su página lo dice y cómo cambiarlo',
    applies: (element) => element.id === 'badge-text' && (element.getRootNode() as ShadowRoot).host?.localName === 'paper-badge',
  },
];

/** El `<input>` o el `<textarea>` de verdad de un campo, esté lo dentro que esté. */
function input(field: Element): HTMLInputElement {
  if (field.matches('input, textarea')) return field as HTMLInputElement;
  return [...deep(field.shadowRoot!)].find((one) => one.matches('input, textarea')) as HTMLInputElement;
}

// Los eventos se crean en la ventana de la página: los de otra no son `instanceof` los suyos.
const windowOf = (element: Element) => element.ownerDocument.defaultView as View;

/** Pulsa una tecla en `target`. */
function key(target: Element, type: 'keydown' | 'keyup', value: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new (windowOf(target).KeyboardEvent)(type, { key: value, bubbles: true, composed: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

/** Escribe en un campo como quien lo usa: con el foco dentro y avisando. */
function type(field: Element, text: string): void {
  const native = input(field);
  native.focus();
  native.value = text;
  native.dispatchEvent(new (windowOf(field).InputEvent)('input', { bubbles: true, composed: true }));
}

/** Lo que ven las comprobaciones escritas en las páginas, además de `stage`. */
const HELPERS = { count, equal, input, key, settle, type, until, wait };

/* ---------- abrir una página ---------- */

let here: { path: string; width: number; view: View; errors: string[] } | undefined;

/** Abre una página, o devuelve la que ya está abierta. `errors`: los que haya dado desde que se abrió. */
async function open(path: string, width = 1280, height = 900, theme: 'light' | 'system' = 'light') {
  if (theme === 'light' && here?.path === path && here.width === width) return here;
  // En claro, tenga lo que tenga el sistema donde se prueba.
  const pinned = theme === 'light' && localStorage.getItem('paper-theme') === null;
  if (pinned) localStorage.setItem('paper-theme', 'light');
  const frame = document.createElement('iframe');
  frame.style.cssText = `display: block; width: ${width}px; height: ${height}px; border: 0`;
  frame.src = ROOT + path;
  fixture.replaceChildren(frame);
  // En cuanto cambia de documento, y antes de que corran sus módulos.
  while (frame.contentWindow!.location.href === 'about:blank') await wait(0);
  const view = frame.contentWindow as View;
  const errors: string[] = [];
  view.addEventListener(
    'error',
    (event) => {
      // El `error` de `iron-ajax` es suyo: no es de la página.
      if ((event as Event) instanceof view.CustomEvent) return;
      errors.push(event.message || `no carga ${(event.target as HTMLImageElement).src ?? (event.target as HTMLLinkElement).href}`);
    },
    true,
  );
  view.addEventListener('unhandledrejection', (event) => errors.push(String(event.reason)));
  view.console.error = (...said: unknown[]) => errors.push(said.join(' '));
  // Con varias a la vez, la primera carga todos los módulos y puede tardar.
  await until(() => view.document.readyState === 'complete', `${path}: termina de cargar`, 15000);
  await until(() => !view.document.querySelector(':not(:defined)'), `${path}: todo definido`);
  await view.document.fonts.ready;
  if (pinned) localStorage.removeItem('paper-theme');
  here = { path, width, view, errors };
  return here;
}

/** Todo lo que hay bajo `root`, también dentro de los shadow roots. */
function* deep(root: ParentNode): Generator<HTMLElement> {
  for (const element of root.querySelectorAll<HTMLElement>('*')) {
    yield element;
    if (element.shadowRoot) yield* deep(element.shadowRoot);
  }
}

/** El título bajo el que está algo. */
const under = (element: Element): string => {
  for (let one: Element | null = element; one; one = one.previousElementSibling ?? one.parentElement) if (/^H[1-4]$/.test(one.tagName)) return one.firstChild!.textContent!.trim();
  return '';
};

/* ---------- la estructura interna ---------- */

const elements = (root: ParentNode) => [...root.children].filter((one) => one.localName !== 'style');
/** Un comentario justo delante dice cuándo está: puede no estar. */
function conditional(element: Element): boolean {
  let before = element.previousSibling;
  while (before?.nodeType === Node.TEXT_NODE && !before.textContent!.trim()) before = before.previousSibling;
  return before?.nodeType === Node.COMMENT_NODE;
}
/** Lo escrito vale para este elemento. `…` es «lo que sea». */
const fits = (written: Element, live: Element): boolean =>
  written.localName === live.localName &&
  [...written.attributes].every(({ name, value }) => live.hasAttribute(name) && (value === '…' || (name === 'class' ? value.split(' ').every((one) => live.classList.contains(one)) : live.getAttribute(name) === value)));
const shown = (element: Element) => `<${element.localName}${['name', 'part', 'class'].filter((name) => element.getAttribute(name)).map((name) => ` ${name}="${element.getAttribute(name)}"`).join('')}>`;

/** Lo que no coincide entre lo escrito y lo que hay. */
function differences(written: ParentNode, live: ParentNode): string[] {
  const expected = elements(written);
  const said: string[] = [];
  let next = 0;
  for (const one of elements(live)) {
    const at = expected.findIndex((candidate, i) => i >= next && fits(candidate, one));
    if (at < 0) {
      said.push(`no está escrito ${shown(one)}`);
      continue;
    }
    said.push(...expected.slice(next, at).filter((skipped) => !conditional(skipped)).map((skipped) => `no existe ${shown(skipped)}`));
    // Lo que se usa desde fuera tiene que estar.
    for (const name of ['part', 'slot', 'name']) if (one.getAttribute(name) !== expected[at]!.getAttribute(name) && expected[at]!.getAttribute(name) !== '…') said.push(`${shown(one)}: falta ${name}="${one.getAttribute(name)}"`);
    said.push(...differences(expected[at]!, one));
    next = at + 1;
  }
  return [...said, ...expected.slice(next).filter((skipped) => !conditional(skipped)).map((skipped) => `no existe ${shown(skipped)}`)];
}

/* ---------- las pruebas de cada página ---------- */

function examples({ path, checks }: Page) {
  for (const { example, code } of checks.filter(({ type }) => type === 'example')) {
    test(`${path}: ejemplo ${example}`, async () => {
      const { view } = await open(path);
      const card = view.document.querySelector(`[data-example="${example}"]`)!;
      const body = new (view as unknown as { Function: FunctionConstructor }).Function('stage', ...Object.keys(HELPERS), `return (async () => {\n${code}\n})();`);
      try {
        await body(card.querySelector('.stage'), ...Object.values(HELPERS));
      } catch (error) {
        throw new Error(`«${under(card)}»: ${(error as Error).message}`);
      }
    });
  }
}

function structures({ path, checks }: Page) {
  for (const { tag, code } of checks.filter(({ type }) => type === 'structure')) {
    test(`${path}: la estructura interna de ${tag} es la de verdad`, async () => {
      const { view } = await open(path);
      const template = view.document.createElement('template');
      template.innerHTML = code;
      const live = [...deep(view.document.querySelector('main')!)].find((one) => one.localName === tag);
      if (!live) throw new Error(`no hay ningún ${tag} en la página`);
      equal(differences(template.content, live.shadowRoot!).join('; '), '', 'diferencias');
    });
  }
}

/** Cambia un control como quien lo usa, y devuelve cómo dejarlo como estaba. */
const TOUCH: Record<string, (control: any) => () => void> = {
  'paper-toggle-button': (control) => {
    control.click();
    return () => control.click();
  },
  'paper-dropdown-menu': (control) => {
    const list = control.querySelector('paper-listbox');
    const before = list.selected;
    list.selected = [...list.querySelectorAll('paper-item')].map((one: Element) => one.getAttribute('value')).find((one) => one !== before);
    return () => (list.selected = before);
  },
  'paper-input': (control) => {
    const before = control.value;
    const write = (value: string) => {
      control.value = value;
      control.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    };
    write(control.type === 'number' ? '3' : 'Otra cosa');
    return () => write(before);
  },
  'paper-swatch-picker': (control) => {
    const before = control.color;
    control.color = '#ff4081';
    return () => (control.color = before);
  },
};

function playgrounds({ path }: Page) {
  test(`${path}: los controles cambian el ejemplo y su código, y vuelven`, async () => {
    const { view } = await open(path);
    for (const playground of view.document.querySelectorAll<HTMLElement>('.playground')) {
      const code = playground.querySelector('.code code')!;
      const live = playground.querySelector<HTMLElement>(`.stage ${playground.dataset.tag}`)!;
      const before = code.textContent!;
      const state = () => `${live.getAttributeNames().sort().map((name) => `${name}=${live.getAttribute(name)}`).join(' ')} ${live.style.cssText} ${live.textContent}`;
      const properties = [...((live.constructor as typeof LitElement).elementProperties ?? [])];
      for (const control of playground.querySelectorAll<HTMLElement>('[data-control]')) {
        const name = control.dataset.control!;
        const [property] = properties.find(([key, { attribute }]) => (typeof attribute === 'string' ? attribute : String(key).toLowerCase()) === name) ?? [];
        const said = () => String((live as unknown as Record<PropertyKey, unknown>)[property!] ?? '');
        const was = state();
        const value = said();
        const undo = TOUCH[control.localName]!(control);
        await until(() => code.textContent !== before, `${name}: cambia el código`);
        await wait(0);
        if (state() === was) throw new Error(`${name}: el código cambia y el ejemplo no`);
        undo();
        await until(() => code.textContent === before, `${name}: vuelve el código de antes`);
        equal(said(), value, `${name}: vuelve a su valor`);
      }
    }
  });
}

function anatomies({ path, anatomy }: Page) {
  if (!anatomy) return;
  for (const width of [848, 665, 358]) {
    test(`${path}: la anatomía encuentra lo que señala, a ${width} px`, async () => {
      const { view, errors } = await open(anatomy, width, 600);
      await until(() => errors.length || view.document.documentElement.dataset.ready !== undefined, 'termina de dibujar');
      equal(errors.join('; '), '', 'errores');
      const spots = [...view.document.querySelectorAll('.pin circle:last-of-type')].map((one) => one.getBoundingClientRect());
      equal(spots.length, JSON.parse(view.document.getElementById('pins')!.textContent!).length, 'números');
      const sheet = view.document.querySelector('.sheet')!.getBoundingClientRect();
      for (const [i, one] of spots.entries()) {
        equal(one.left >= 0 && one.right <= sheet.right && one.top >= 0 && one.bottom <= sheet.bottom, true, `el ${i + 1} cabe`);
        for (const other of spots.slice(0, i)) equal(Math.hypot(one.x - other.x, one.y - other.y) >= one.width, true, `el ${i + 1} no pisa a otro`);
      }
      const { scrollWidth, clientWidth, scrollHeight, clientHeight } = view.document.documentElement;
      equal(`${scrollWidth} × ${scrollHeight}`, `${clientWidth} × ${clientHeight}`, 'el dibujo cabe en su marco');
      for (const [i, one] of [...view.document.querySelectorAll('.pin rect')].entries()) {
        const { left, right } = one.getBoundingClientRect();
        equal(left >= sheet.left && right <= sheet.right, true, `lo que señala el ${i + 1} no se sale`);
      }
      for (const [i, one] of [...view.document.querySelectorAll('.pin rect')].entries()) equal(Number(one.getAttribute('width')) > 0 && Number(one.getAttribute('height')) > 0, true, `lo que señala el ${i + 1} se ve`);
    });
  }
}

/** Una etiqueta ocupa toda la línea del campo, pero lo que se ve de ella es su texto. */
function lettered({ path, anatomy }: Page) {
  test(`${path}: un número señala un rótulo en su texto, no en el hueco que ocupa`, async () => {
    const { view } = await open(anatomy!, 848, 600);
    await until(() => view.document.documentElement.dataset.ready !== undefined, 'termina de dibujar');
    const label = [...view.document.querySelectorAll('.pin rect')][JSON.parse(view.document.getElementById('pins')!.textContent!).findIndex(({ target }: { target: string }) => target === '::part(label)')]!;
    equal(Number(label.getAttribute('width')) < 120, true, `«Producto» no mide ${label.getAttribute('width')} px`);
  });
}

/** Un nombre de icono mal escrito deja el hueco y no avisa. */
function drawn({ path }: Page) {
  test(`${path}: todos los iconos tienen dibujo`, async () => {
    const { view } = await open(path);
    const empty = [...deep(view.document.body)]
      .filter((one) => one.localName === 'iron-icon' && one.getAttribute('icon') && !one.shadowRoot?.querySelector('svg') && !(one as HTMLElement).style.backgroundImage)
      .map((one) => one.getAttribute('icon'));
    equal([...new Set(empty)].join(' '), '', 'sin dibujo');
  });
}

function accessible({ path }: Page) {
  test(`${path}: axe-core no encuentra nada, y en oscuro se lee todo`, async () => {
    const { view } = await open(path);
    for (const element of deep(view.document.body)) {
      for (const animation of element.getAnimations()) if (Number.isFinite(Number(animation.effect?.getComputedTiming().endTime))) animation.finish();
    }
    // Lo que se está cerrando sigue pintado un momento, ya con aria-hidden.
    const closing = (element: Element) => element.localName === 'iron-dropdown' && element.getAttribute('aria-hidden') === 'true';
    await until(() => ![...deep(view.document.body)].some((one) => closing(one) && one.getClientRects().length > 0), 'se cierra lo que se cerraba');
    if (!view.axe) {
      const script = view.document.createElement('script');
      script.src = '/node_modules/axe-core/axe.min.js';
      view.document.head.append(script);
      await until(() => view.axe, 'carga axe-core');
    }
    const tell = (rule: string, node: NodeResult & { element?: HTMLElement }) =>
      KNOWN.some((one) => one.rule === rule && one.applies(node.element!)) ? [] : [`${rule} en ${node.target.flat().join(' > ')}: ${[...node.any, ...node.all, ...node.none][0]?.message ?? ''}`];
    const found = async (more = {}) => {
      const { violations } = await view.axe.run(view.document, { resultTypes: ['violations'], elementRef: true, iframes: false, ...more });
      return violations.flatMap((one) => one.nodes.flatMap((node) => tell(one.id, node))).join(' · ');
    };
    const root = view.document.documentElement;
    const theme = async (scheme: string) => {
      root.style.colorScheme = scheme;
      // Los colores que cambian poco a poco, ya en su sitio.
      await wait(50);
      for (const element of deep(view.document.body)) for (const animation of element.getAnimations()) if (Number.isFinite(Number(animation.effect?.getComputedTiming().endTime))) animation.finish();
    };
    await theme('light');
    const light = await found();
    await theme('dark');
    const dark = await found({ runOnly: ['color-contrast'] });
    root.style.colorScheme = 'light';
    equal(light, '', 'avisos');
    equal(dark, '', 'avisos en oscuro');
  });
}

/** Los anchos a los que cambia el sitio de las tablas: el teléfono, donde se desplazan; sin el índice al lado, y con él. */
function wide({ path }: Page) {
  for (const width of [390, 1280, 1440]) {
    test(`${path}: a ${width} px ${width > 390 ? 'las tablas caben, y ' : ''}ninguna celda se corta`, async () => {
      const { view } = await open(path, width);
      const said = [];
      for (const table of view.document.querySelectorAll<HTMLElement>('.table paper-table')) {
        const name = table.getAttribute('aria-label');
        const over = table.scrollWidth - table.clientWidth;
        if (over > 0 && width > 390) said.push(`«${name}» se sale ${over} px`);
        for (const cell of table.querySelectorAll('paper-cell')) {
          const { scrollWidth, clientWidth } = cell.shadowRoot!.querySelector('.content')!;
          if (scrollWidth > clientWidth) said.push(`«${name}» corta «${cell.textContent}»`);
        }
      }
      const controls = view.document.querySelector<HTMLElement>('.controls');
      if (controls && controls.scrollWidth > controls.clientWidth) said.push(`los controles se salen ${controls.scrollWidth - controls.clientWidth} px`);
      equal(said.join('; '), '', 'tablas y controles');
    });
  }
}

function narrow({ path }: Page) {
  test(`${path}: cabe en un teléfono`, async () => {
    const { view } = await open(path, 390, 844);
    await wait(100);
    const { scrollWidth, clientWidth } = view.document.documentElement;
    equal(scrollWidth, clientWidth, 'ancho');
  });
}

/* ---------- el marco ---------- */

function frame(path: string) {
  const write = (view: View, text: string) => {
    const find = view.document.querySelector<HTMLElement & { opened: boolean; text: string }>('.find')!;
    if (find.inert) view.document.querySelector<HTMLElement>('.look')!.click();
    type(find, text);
    return find;
  };

  test('cómo se instala: junto al nombre, se copia entero y en un teléfono no tapa el botón', async () => {
    const { view } = await open(path, 375);
    let copied = '';
    Object.defineProperty(view.navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void (copied = text) } });
    const box = view.document.querySelector('.install')!;
    const button = box.querySelector<HTMLElement>('.copy')!;
    const code = box.querySelector('code')!;
    code.textContent = 'npm install @peipers/un-nombre-de-paquete-muy-largo';
    equal(code.scrollWidth <= code.clientWidth, true, 'el texto cabe en su sitio');
    equal(code.getBoundingClientRect().right <= button.getBoundingClientRect().left, true, 'al lado del botón');
    equal(getComputedStyle(button).position, 'relative', 'el aviso del foco mide lo que el botón, no la caja');
    button.click();
    await until(() => copied, 'copia');
    equal(copied, code.textContent, 'lo copiado');
  });

  test('el tema: el del sistema, salvo que se elija otro con el botón; vale también en los dibujos y en la página siguiente', async () => {
    localStorage.removeItem('paper-theme');
    const first = await open(path, 1280, 900, 'system');
    const button = first.view.document.querySelector<HTMLElement>('.theme')!;
    const back = (view: View) => getComputedStyle(view.document.body).backgroundColor;
    // El navegador de las pruebas puede estar en cualquiera de los dos.
    const dark = matchMedia('(prefers-color-scheme: dark)').matches;
    const [system, other] = dark ? ['rgb(33, 33, 33)', 'rgb(248, 249, 250)'] : ['rgb(248, 249, 250)', 'rgb(33, 33, 33)'];
    const [toOther, toSystem] = dark ? ['Poner el tema claro', 'Poner el tema oscuro'] : ['Poner el tema oscuro', 'Poner el tema claro'];
    equal(getComputedStyle(first.view.document.documentElement).colorScheme, 'light dark', 'los dos, según el sistema');
    equal(back(first.view), system, 'el del sistema');
    equal(button.getAttribute('aria-label'), toOther, 'lo que hace');
    try {
      button.click();
      equal(back(first.view), other, 'el otro');
      equal(button.getAttribute('aria-label'), toSystem, 'ahora vuelve');
      const drawing = first.view.document.querySelector<HTMLIFrameElement>('iframe.anatomy');
      if (drawing) equal(drawing.contentDocument!.documentElement.style.colorScheme, dark ? 'light' : 'dark', 'el dibujo');
      const again = await open(path, 1281);
      equal(back(again.view), other, 'se recuerda');
      again.view.document.querySelector<HTMLElement>('.theme')!.click();
      equal(back(again.view), system, 'y vuelve');
      equal(localStorage.getItem('paper-theme'), null, 'sin nada elegido, sigue al sistema');
    } finally {
      localStorage.removeItem('paper-theme');
    }
  });

  test('copiar: el código tal cual, y se avisa', async () => {
    const { view } = await open(path);
    let copied = '';
    Object.defineProperty(view.navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void (copied = text) } });
    const block = view.document.querySelector('.code')!;
    block.querySelector<HTMLElement>('.copy')!.click();
    await until(() => copied, 'copia');
    equal(copied, block.querySelector('code')!.textContent, 'lo copiado');
    const notice = view.document.getElementById('aviso') as HTMLElement & { opened: boolean; text: string };
    await until(() => notice.opened, 'el aviso');
    equal(notice.text, 'Código copiado', 'su texto');
  });

  test('el índice dice por dónde se va, y enseña solo sus apartados', async () => {
    const { view } = await open(path, 1440);
    const rows = [...view.document.querySelectorAll<HTMLElement>('nav.index paper-item')];
    const api = rows.find((one) => one.getAttribute('href') === '#eventos')!;
    view.document.getElementById('eventos')!.scrollIntoView();
    await until(() => api.getAttribute('aria-current') === 'location', 'marca «Eventos»');
    equal(rows.filter((one) => one.hasAttribute('aria-current')).length, 1, 'solo uno');
    equal(rows.filter((one) => one.classList.contains('open')).every((one) => ['Atributos y propiedades', 'Métodos', 'Eventos', 'Slots', 'Partes', 'Variables CSS'].includes(one.textContent!.trim())), true, 'los apartados de la API');
    equal(getComputedStyle(rows.find((one) => one.classList.contains('child') && !one.classList.contains('open'))!).display, 'none', 'los demás, no');
    view.scrollTo(0, 0);
  });

  test('el buscador: la lupa lo abre con una onda sobre toda la cabecera, y se recoge con Escape, con su flecha o al salir', async () => {
    const { view } = await open(path);
    const look = view.document.querySelector<HTMLElement>('.look')!;
    const find = view.document.querySelector<HTMLElement>('.find')!;
    const shown = () => getComputedStyle(find).visibility === 'visible';
    const focused = () => view.document.activeElement;
    const wave = () => view.document.querySelector('.top')!.shadowRoot!.querySelector('#wave')!;
    equal(shown(), false, 'al principio');
    const show = async () => {
      look.click();
      await until(() => wave().getAnimations().length === 1, 'sale la onda');
      await until(() => focused() === find, 'el foco, en el campo');
      const [bar, box] = [view.document.querySelector('app-header')!.getBoundingClientRect(), find.getBoundingClientRect()];
      equal([box.left, box.top, box.width, box.height].join(), [bar.left, bar.top, bar.width, bar.height].join(), 'cubre la cabecera');
    };
    await show();
    key(input(find), 'keydown', 'Escape');
    await until(() => !shown(), 'Escape');
    equal(focused(), look, 'el foco vuelve a la lupa');
    await show();
    find.querySelector<HTMLElement>('[slot=prefix]')!.click();
    await until(() => !shown(), 'su flecha');
    equal(focused(), look, 'el foco vuelve a la lupa');
    await show();
    view.document.getElementById('contenido')!.focus({ preventScroll: true });
    await until(() => !shown(), 'al salir');
    equal(focused()?.id, 'contenido', 'el foco se queda donde se ha llevado');
  });

  test('buscar: el ratón llega a los resultados, aunque salgan de la cabecera', async () => {
    const { view } = await open(path);
    const find = write(view, 'button');
    await until(() => find.opened && find.querySelector('paper-item'), 'se ven');
    const row = find.querySelector('paper-item')!;
    await until(() => {
      const { left, top, width, height } = row.getBoundingClientRect();
      return height > 0 && row.contains(view.document.elementFromPoint(left + width / 2, top + height / 2));
    }, 'lo que hay bajo el ratón es el primer resultado');
    here = undefined;
  });

  test('buscar: con Intro se va al primero', async () => {
    const { view } = await open(path);
    const find = write(view, 'raised');
    await until(() => find.querySelector('paper-item'), 'hay resultados');
    const value = find.querySelector('paper-item')!.getAttribute('value')!;
    key(input(find), 'keydown', 'Enter');
    await until(() => view.location.href.endsWith(value), `llega a ${value}`);
    here = undefined;
  });

  test('buscar un apartado de la misma página: va a él, y el campo queda libre', async () => {
    const { view } = await open(path);
    const find = write(view, 'elevation');
    // Otras páginas tienen también un `elevation`: aquí importa el de esta.
    const mine = () => [...find.querySelectorAll<HTMLElement>('paper-item')].find((one) => one.getAttribute('value')!.includes(`${path}#`));
    await until(mine, 'hay resultados de esta página');
    const [, hash] = mine()!.getAttribute('value')!.split('#');
    mine()!.click();
    await until(() => view.location.hash === `#${hash}`, `llega a #${hash}`);
    await until(() => find.text === '', 'el campo, vacío');
    equal(find.querySelectorAll('paper-item').length, 0, 'sin resultados de antes');
    equal(find.matches(':focus-within'), false, 'sin el foco');
    equal(view.document.contains(find), true, 'es la misma página');
    view.history.replaceState(null, '', view.location.pathname);
    view.scrollTo(0, 0);
  });

  test('buscar: escribe, elige y llega', async () => {
    const { view } = await open(path);
    const find = write(view, 'raised');
    await until(() => find.querySelector('paper-item'), 'hay resultados');
    equal(find.querySelector('paper-item')!.getAttribute('label'), 'raised', 'el primero');
    await until(() => find.opened, 'se ven');
    write(view, 'xyzxyz');
    await until(() => !find.querySelector('paper-item'), 'sin resultados');
    write(view, 'componentes');
    await until(() => find.querySelector('paper-item'), 'hay resultados otra vez');
    await until(() => find.opened, 'se ven otra vez');
    const { value } = find.querySelector('paper-item')!.attributes.getNamedItem('value')!;
    (find.querySelector('paper-item') as HTMLElement).click();
    await until(() => view.location.href.endsWith(value), `llega a ${value}`);
    here = undefined;
  });
}

function inventory(path: string) {
  test('el inventario: están todos, se filtran, y solo enlaza los que tienen página', async () => {
    const { view } = await open(path);
    const rows = () => [...view.document.querySelectorAll('paper-table a')].filter((one) => one.closest<HTMLElement>('paper-row')!.offsetParent);
    const all = (await (await fetch(`${ROOT}components/inventory.json`)).json()) as { name: string; page?: string }[];
    await until(() => rows().length === all.length, `${all.length} filas`);
    equal(rows().filter((one) => one.hasAttribute('href')).map((one) => one.textContent).sort().join(), all.filter(({ page }) => page).map(({ name }) => name).sort().join(), 'con enlace');
    // Si todos tienen página, se quita un enlace para verlo.
    if (rows().every((one) => one.hasAttribute('href'))) rows()[0]!.removeAttribute('href');
    const color = (linked: boolean) => getComputedStyle(rows().find((one) => one.hasAttribute('href') === linked)!).color;
    equal(color(true) === color(false), false, 'los que no enlazan parecen enlaces');
    (view.document.getElementById('buscar') as HTMLInputElement).value = 'paper-tabs';
    await until(() => rows().length < 5, 'quedan pocas');
    equal(rows().some((one) => one.textContent === 'paper-tabs'), true, 'paper-tabs entre ellas');
    (view.document.getElementById('buscar') as HTMLInputElement).value = '';
    await until(() => rows().length === all.length, 'vuelven todas');
  });
}

const pages: Page[] = await fetch(`${ROOT}checks.json`)
  .then((response) => response.json())
  .catch(() => []);
test('la documentación está generada', async () => {
  equal(pages.length > 0, true, 'páginas (npm run docs)');
});
for (const page of pages) {
  test(`${page.path}: se abre sin errores`, async () => {
    const { errors } = await open(page.path);
    equal(errors.join('; '), '', 'errores');
  });
  test(`${page.path}: el menú enseña en qué página se está`, async () => {
    const { view } = await open(page.path);
    const menu = view.document.querySelector('.pages')!;
    const row = menu.querySelector('[aria-current=page]')!;
    await until(() => {
      const [inside, all] = [row.getBoundingClientRect(), menu.getBoundingClientRect()];
      return inside.height > 0 && inside.top >= all.top && inside.bottom <= all.bottom;
    }, 'su fila, a la vista');
    equal(view.scrollY, 0, 'la página no se mueve');
  });
  examples(page);
  structures(page);
  playgrounds(page);
  test(`${page.path}: ningún ejemplo ha dado un error`, async () => {
    const { errors } = await open(page.path);
    equal(errors.join('; '), '', 'errores');
  });
  drawn(page);
  accessible(page);
  wide(page);
  narrow(page);
  anatomies(page);
}
const button = pages.find(({ path }) => path.endsWith('/paper-button.html'));
if (button) frame(button.path);
const field = pages.find(({ path }) => path.endsWith('/paper-autocomplete.html'));
if (field) lettered(field);
if (pages.length) inventory('components/index.html');

void run();
