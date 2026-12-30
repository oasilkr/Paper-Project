// Lo que hace el sitio en el navegador: buscar, copiar, decir por dónde se va,
// mover las demostraciones y unir cada anatomía con su lista. Sin nada de esto,
// las páginas se leen igual.
import { highlight } from './highlight.mjs';
import { search } from './search.mjs';
import { edit } from './source.mjs';

const create = (tag, attributes = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), { textContent: '' });
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
};

/* ---------- buscar ---------- */

const find = document.querySelector('.find');
let index;
const load = () => (index ??= fetch(find.dataset.index).then((response) => response.json()));

// La lupa lo abre sobre la cabecera; al salir de él, se recoge.
const bar = find.closest('paper-app-bar');
const look = bar.querySelector('.look');
const open = () => {
  bar.classList.add('searching');
  find.focus();
};
const close = () => bar.classList.remove('searching');
/** Lo cierra quien lo usa: el foco vuelve a la lupa. */
const leave = () => {
  look.focus();
  close();
};
look.addEventListener('click', open);
find.querySelector('[slot=prefix]').addEventListener('click', leave);
find.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !event.defaultPrevented) leave();
});
// Al cambiar de ventana no se sale del campo: el documento lo sigue teniendo como activo.
find.addEventListener('focusout', () => setTimeout(() => find.contains(document.activeElement) || close()));

find.addEventListener('focusin', () => void load(), { once: true });
/** Lo encontrado, en la lista del campo. */
const show = (found) => {
  const rows = found.map(({ title, text, url }) =>
    create('paper-item', { value: url, label: title }, create('paper-item-body', { 'two-line': '' }, create('div', {}, title), create('div', { secondary: '' }, text.replaceAll('`', '')))),
  );
  find.querySelectorAll('paper-item').forEach((one) => one.remove());
  find.append(...rows);
};
find.addEventListener('input', async () => show(search(await load(), find.text)));
const go = async (url) => {
  const page = location.pathname;
  location.href = `${find.dataset.root}/${url}`;
  if (new URL(`${find.dataset.root}/${url}`, location).pathname !== page) return;
  // Un apartado de esta misma página: el campo ya ha hecho su papel.
  await find.updateComplete;
  find.value = '';
  show([]);
  find.blur();
  close();
};
find.addEventListener('autocomplete-select', ({ detail }) => go(detail.value));
// Intro sin haber marcado ninguno: al primero.
find.addEventListener('keydown', async (event) => {
  if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing || event.target !== find) return;
  const [first] = search(await load(), find.text);
  if (first) go(first.url);
});

/* ---------- el tema ---------- */

// El del sistema, mientras no se elija otro. El elegido lo pone la cabecera de cada página, antes de pintarse.
const theme = bar.querySelector('.theme');
const root = document.documentElement;
const system = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => (root.style.colorScheme ? root.style.colorScheme === 'dark' : system.matches);
const tell = () => theme.setAttribute('aria-label', isDark() ? 'Poner el tema claro' : 'Poner el tema oscuro');
tell();
system.addEventListener('change', tell);
theme.addEventListener('click', () => {
  const dark = !isDark();
  // Volver al del sistema es no elegir ninguno: seguirá sus cambios.
  const chosen = dark === system.matches ? '' : dark ? 'dark' : 'light';
  for (const one of [root, ...[...document.querySelectorAll('iframe.anatomy')].map((drawing) => drawing.contentDocument.documentElement)]) one.style.colorScheme = chosen;
  tell();
  try {
    if (chosen) localStorage.setItem('paper-theme', chosen);
    else localStorage.removeItem('paper-theme');
  } catch {
    // Sin sitio donde guardarlo, vale para esta página.
  }
});

/* ---------- copiar ---------- */

const notice = document.getElementById('aviso');
document.addEventListener('click', async ({ target }) => {
  const button = target.closest?.('.copy');
  if (!button) return;
  const code = button.closest('.code').querySelector('code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    notice.show('Código copiado');
  } catch {
    getSelection().selectAllChildren(code);
    notice.show('No se ha podido copiar. El código queda seleccionado.');
  }
});

/* ---------- en qué página se está ---------- */

/** El menú es largo: baja hasta la fila de esta página si no se ve. */
const menu = document.querySelector('.pages');
const current = menu.querySelector('[aria-current=page]');
if (current) {
  const sized = new ResizeObserver(() => {
    const [row, all] = [current.getBoundingClientRect(), menu.getBoundingClientRect()];
    if (!row.height || !all.height) return;
    sized.disconnect();
    if (row.bottom > all.bottom) menu.scrollTop += row.top - all.top - (all.height - row.height) / 2;
  });
  sized.observe(current);
}

/* ---------- por dónde se va ---------- */

const entries = [...document.querySelectorAll('nav.index paper-item')].map((item) => ({ item, child: item.classList.contains('child'), place: document.getElementById(decodeURIComponent(item.getAttribute('href').slice(1))) }));
let here;
function locate() {
  // La cabecera tapa 64 px; un título cuenta desde que asoma por debajo de ella.
  const passed = entries.filter(({ place }) => place.getBoundingClientRect().top <= 104);
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const now = atEnd ? entries.findLast(({ child }) => !child) : passed.at(-1);
  if (now === here) return;
  here = now;
  let open = false;
  for (const one of entries) {
    if (!one.child) {
      const next = entries.slice(entries.indexOf(one) + 1).findIndex(({ child }) => !child);
      const last = next < 0 ? entries.length : entries.indexOf(one) + 1 + next;
      open = entries.slice(entries.indexOf(one), last).includes(now);
    } else one.item.classList.toggle('open', open);
    if (one === now) one.item.setAttribute('aria-current', 'location');
    else one.item.removeAttribute('aria-current');
  }
}
if (entries.length) {
  let waiting = false;
  addEventListener('scroll', () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      locate();
    });
  }, { passive: true });
  locate();
}

/* ---------- el código ---------- */

/** El que no cabe se desplaza: entonces se llega a él con el tabulador, y tiene nombre. */
const reach = (pre) => {
  const over = pre.scrollWidth > pre.clientWidth;
  for (const [name, value] of Object.entries({ tabindex: '0', role: 'group', 'aria-label': 'Código' })) {
    if (over) pre.setAttribute(name, value);
    else pre.removeAttribute(name);
  }
};
const sizes = new ResizeObserver((changes) => changes.forEach(({ target }) => reach(target)));
document.querySelectorAll('.code pre').forEach((pre) => sizes.observe(pre));

/* ---------- las demostraciones ---------- */

/** Lo que dice un control, y cómo se le pone. */
const KINDS = {
  'paper-toggle-button': { event: 'change', read: (one) => one.checked, write: (one, value) => (one.checked = value === true) },
  'paper-dropdown-menu': { event: 'selected-item-changed', read: (one) => one.querySelector('paper-listbox').selected ?? '', write: (one, value) => (one.querySelector('paper-listbox').selected = String(value ?? '')) },
  'paper-input': { event: 'input', read: (one) => one.value, write: (one, value) => (one.value = String(value ?? '')) },
  'paper-swatch-picker': { event: 'color-changed', read: (one) => one.color ?? '', write: (one, value) => (one.color = value || undefined) },
};

/** Quitar un atributo deja su propiedad en `null`: se le devuelve el valor de serie. */
function restore(element, name) {
  const [property] = [...(element.constructor.elementProperties ?? [])].find(([key, { attribute }]) => (typeof attribute === 'string' ? attribute : String(key).toLowerCase()) === name) ?? [];
  if (property && element[property] === null) element[property] = document.createElement(element.localName)[property];
}

/** Lo mismo que `edit` hace en el código, en el elemento que se ve. */
function apply(element, name, value) {
  if (name === 'texto') element.textContent = value;
  else if (name.startsWith('--')) element.style.setProperty(name, value);
  else if (value === true) element.setAttribute(name, '');
  else if (value === false || value === '') {
    element.removeAttribute(name);
    restore(element, name);
  }
  else element.setAttribute(name, value);
}

for (const playground of document.querySelectorAll('.playground')) {
  const { tag } = playground.dataset;
  const element = playground.querySelector(`.stage ${tag}`);
  const shown = playground.querySelector('.code code');
  const written = shown.textContent;
  const changes = {};
  const change = (name, value) => {
    changes[name] = value;
    shown.innerHTML = highlight(edit(written, tag, changes), 'html');
  };
  for (const control of playground.querySelectorAll('[data-control]')) {
    const name = control.dataset.control;
    const { event, read, write } = KINDS[control.localName];
    // El valor de serie no hace falta escribirlo.
    const said = () => (control.dataset.default !== undefined && read(control) === control.dataset.default ? '' : read(control));
    let last = said();
    control.addEventListener(event, () => {
      if (said() === last) return;
      last = said();
      apply(element, name, last);
      change(name, last);
    });
    // Lo que cambia al usar el componente se ve también en su control.
    element.addEventListener(`${name}-changed`, ({ detail }) => {
      const value = detail?.value ?? '';
      if (value === read(control)) return;
      last = value;
      write(control, value);
      change(name, value);
    });
  }
}

/* ---------- las anatomías ---------- */

for (const drawing of document.querySelectorAll('iframe.anatomy')) {
  const parts = [...(drawing.closest('section')?.querySelectorAll('ol.legend > li') ?? [])];
  parts.forEach((part, i) => {
    part.addEventListener('pointerenter', () => drawing.contentWindow.highlight?.(i));
    part.addEventListener('pointerleave', () => drawing.contentWindow.highlight?.());
  });
  drawing.addEventListener('pin-over', ({ detail }) => parts.forEach((part, i) => part.classList.toggle('on', i === detail)));
}
