// El dibujo de una anatomía: el componente de verdad, sobre papel de 8 px, y cada
// número colocado midiendo la parte que señala. Va en un marco (`iframe`) para que
// lo que se despliega quede dentro del dibujo.
//
// Con quien lo contiene se entiende así: le pone su alto, marca un número cuando se
// lo piden (`highlight(n)`) y avisa con `pin-over` del que tiene el puntero encima.
import { spread } from './spread.mjs';

/** Sitio para los números alrededor del componente, y del componente a cada número. */
const MARGIN = 72;
const OUT = 40;
const GAP = 32;
const RADIUS = 12;
/** El alto del papel, por poco que ocupe el componente. */
const LEAST = 200;

const sheet = document.querySelector('.sheet');
const subject = sheet.querySelector('.subject');
const host = [...subject.children].find((one) => one.localName.includes('-'));
const pins = JSON.parse(document.getElementById('pins').textContent);

/* ---------- dónde está cada parte ---------- */

/** Los shadow roots de un elemento y de todo lo que lleva dentro, de fuera adentro. */
function* roots(from) {
  for (const one of [from, ...from.querySelectorAll('*')]) {
    if (!one.shadowRoot) continue;
    yield one.shadowRoot;
    yield* roots(one.shadowRoot);
  }
}

/** Lo que señala un número: `:host`, `::part(x)` o un selector, de dentro o de lo que se le pone. */
function find(target) {
  if (target === ':host') return host;
  const selector = target.replace(/^::part\(([^)]+)\)$/, '[part~="$1"]');
  const places = [host.shadowRoot, host, ...roots(host)];
  const found = places.map((one) => one?.querySelector(selector)).find(Boolean);
  if (!found) throw new Error(`En la anatomía no hay ningún «${target}»`);
  return found;
}

const join = (rects) => {
  const left = Math.min(...rects.map((one) => one.left));
  const top = Math.min(...rects.map((one) => one.top));
  return new DOMRect(left, top, Math.max(...rects.map((one) => one.right)) - left, Math.max(...rects.map((one) => one.bottom)) - top);
};
const common = (a, b) => {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  return new DOMRect(left, top, Math.max(0, Math.min(a.right, b.right) - left), Math.max(0, Math.min(a.bottom, b.bottom) - top));
};

const written = (node) => {
  const range = document.createRange();
  range.selectNodeContents(node);
  const { x, y, width, height } = range.getBoundingClientRect();
  // Un poco de aire: el punto no tapa la primera letra.
  return width ? new DOMRect(x - 4, y, width + 8, height) : new DOMRect(x, y, 0, 0);
};
/** Un rótulo: solo texto, y nada suyo que lo rodee. Se señala lo escrito, no el hueco que ocupa. */
function label(element) {
  if (element.children.length || !element.textContent.trim()) return false;
  const { backgroundColor, backgroundImage, borderStyle, boxShadow } = getComputedStyle(element);
  return backgroundColor === 'rgba(0, 0, 0, 0)' && backgroundImage === 'none' && borderStyle === 'none' && boxShadow === 'none';
}
function measured(node) {
  if (node.nodeType !== Node.ELEMENT_NODE || label(node)) return written(node);
  const rect = node.getBoundingClientRect();
  // El que no ocupa sitio en su renglón enseña lo que lleva dentro: el contador de un campo.
  const inside = rect.height ? [] : [...(node.shadowRoot?.children ?? [])].map(measured).filter(({ width, height }) => width && height);
  return inside.length ? join(inside) : rect;
}

/** Lo que ocupa a la vista: de un `slot`, lo que recibe; y sin lo que recorten los de fuera. */
function measure(element) {
  const given = element.localName === 'slot' ? element.assignedNodes({ flatten: true }).map(measured).filter(({ width }) => width) : [];
  let rect = given.length ? join(given) : measured(element);
  let one = element;
  while (one && one !== subject && getComputedStyle(one).position !== 'fixed') {
    one = one.assignedSlot ?? one.parentElement ?? one.getRootNode().host;
    if (one && one !== subject && getComputedStyle(one).overflow !== 'visible') rect = common(rect, one.getBoundingClientRect());
  }
  return rect;
}

/* ---------- el dibujo ---------- */

/** El componente, centrado y con su ampliación, si cabe. */
function place(most) {
  subject.classList.toggle('wide', !getComputedStyle(host).display.startsWith('inline'));
  const zoom = Math.max(1, Math.min(most, (sheet.clientWidth - 2 * MARGIN) / host.offsetWidth));
  sheet.style.setProperty('--zoom', zoom);
  // Uno de bloque con su propio ancho no llena la caja: se centra él, no el hueco.
  const { position } = getComputedStyle(host);
  const width = position === 'static' || position === 'relative' ? host.offsetWidth : subject.offsetWidth;
  subject.style.left = `${(sheet.clientWidth - width * zoom) / 2}px`;
  subject.style.top = `${MARGIN}px`;
}

const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
svg.setAttribute('aria-hidden', 'true');
sheet.append(svg);

const clamp = (value, low, high) => (low > high ? (low + high) / 2 : Math.max(low, Math.min(high, value)));
/** El lado más cercano a una parte, si la página no dice ninguno. */
const nearest = (rect, whole) =>
  Object.entries({ izquierda: rect.left - whole.left, derecha: whole.right - rect.right, arriba: rect.top - whole.top, abajo: whole.bottom - rect.bottom }).sort((a, b) => a[1] - b[1])[0][0];

let drawn = '';
function draw() {
  const around = sheet.getBoundingClientRect();
  const local = (rect) => new DOMRect(rect.left - around.left, rect.top - around.top, rect.width, rect.height);
  const body = local(host.getBoundingClientRect());
  const parts = pins.map(({ target, side }) => ({ side, rect: local(measure(find(target))) }));
  const whole = join([body, ...parts.map(({ rect }) => rect)]);
  const height = Math.max(LEAST, Math.ceil(whole.bottom + MARGIN));

  // Los de cada lado, en fila y sin pisarse.
  for (const side of ['izquierda', 'derecha', 'arriba', 'abajo']) {
    const mine = parts.filter((one) => (one.side ??= nearest(one.rect, whole)) === side);
    const lying = side === 'arriba' || side === 'abajo';
    const middles = mine.map(({ rect }) => (lying ? rect.left + rect.width / 2 : rect.top + rect.height / 2));
    const placed = spread(middles, GAP, RADIUS + 4, (lying ? around.width : height) - RADIUS - 4);
    mine.forEach((one, i) => {
      const { left, right, top, bottom } = one.rect;
      const along = lying ? clamp(placed[i], left + 4, right - 4) : clamp(placed[i], top + 4, bottom - 4);
      const [x, y] = { izquierda: [whole.left - OUT, placed[i]], derecha: [whole.right + OUT, placed[i]], arriba: [placed[i], whole.top - OUT], abajo: [placed[i], whole.bottom + OUT] }[side];
      const [toX, toY] = { izquierda: [left, along], derecha: [right, along], arriba: [along, top], abajo: [along, bottom] }[side];
      Object.assign(one, { x, y, toX, toY });
    });
  }

  const shape = parts
    .map(({ rect, x, y, toX, toY }, i) => {
      const n = (value) => Math.round(value * 10) / 10;
      return `<g class="pin" data-pin="${i}"><rect x="${n(rect.x)}" y="${n(rect.y)}" width="${n(rect.width)}" height="${n(rect.height)}"/><line x1="${n(x)}" y1="${n(y)}" x2="${n(toX)}" y2="${n(toY)}"/><circle cx="${n(toX)}" cy="${n(toY)}" r="3"/><circle cx="${n(x)}" cy="${n(y)}" r="${RADIUS}"/><text x="${n(x)}" y="${n(y)}">${i + 1}</text></g>`;
    })
    .join('');
  if (shape === drawn) return;
  drawn = shape;
  svg.innerHTML = shape;
  sheet.style.height = `${height}px`;
  // Los cuadros empiezan en la esquina del componente: así se puede medir con ellos.
  sheet.style.backgroundPosition = `${body.left}px ${body.top}px`;
  if (frameElement) frameElement.style.height = `${height}px`;
}

window.highlight = (n) => {
  for (const one of svg.children) one.classList.toggle('on', one.dataset.pin === String(n));
};
for (const [type, over] of [['pointerover', true], ['pointerout', false]]) {
  svg.addEventListener(type, ({ target }) => {
    const n = over ? target.closest('.pin')?.dataset.pin : undefined;
    highlight(n);
    frameElement?.dispatchEvent(new CustomEvent('pin-over', { detail: n === undefined ? undefined : Number(n) }));
  });
}

const most = Number(sheet.style.getPropertyValue('--scale')) || 1;
await document.fonts.ready;
await host.updateComplete;
// Se prepara a su tamaño: las medidas que tome son las suyas.
place(1);
await window.prepare?.();
const redraw = () => {
  place(most);
  draw();
};
redraw();
// Lo que se despliega o crece termina de hacerlo en menos de un segundo.
for (const end = performance.now() + 1000; performance.now() < end; ) {
  await new Promise(requestAnimationFrame);
  draw();
}
new ResizeObserver(redraw).observe(sheet);
document.documentElement.dataset.ready = '';
