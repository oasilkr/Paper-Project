import '../paper-country-picker.js';
import '../../iron-ajax/iron-ajax.js';
import '../../paper-dialog/paper-dialog.js';
import '../../paper-stepper/paper-stepper.js';
import type { PaperCountryPicker } from '../paper-country-picker.js';
import type { IronIconsetSvg } from '../../iron-iconset-svg/iron-iconset-svg.js';
import { IronMeta } from '../../iron-meta/iron-meta.js';
import type { IronDropdown } from '../../iron-dropdown/iron-dropdown.js';
import { PaperAutocomplete } from '../../paper-autocomplete/paper-autocomplete.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import type { PaperStepper } from '../../paper-stepper/paper-stepper.js';
import { groupCountries, hasFlag, readCountries } from '../countries.js';
import { equal, fixture, key, pointerDown, pointerUp, run, settle, test, until, wait } from '../../test-support/harness.js';

const field = (picker: PaperCountryPicker) => picker.shadowRoot!.querySelector<PaperInput>('paper-input')!;
const input = (picker: PaperCountryPicker) => field(picker).nativeInput! as HTMLInputElement;
const list = (picker: PaperCountryPicker) => picker.shadowRoot!.querySelector<PaperListbox>('paper-listbox')!;
const popup = (picker: PaperCountryPicker) => picker.shadowRoot!.querySelector<HTMLElement>('.popup')!;
const arrow = (picker: PaperCountryPicker) => picker.shadowRoot!.querySelector<HTMLElement>('.arrow')!;
/** La bandera del campo: su código, o nada si no se ve. */
const flag = (picker: PaperCountryPicker) => picker.shadowRoot!.querySelector<HTMLElement>('paper-input > .flag');
const flagged = (picker: PaperCountryPicker) => {
  const one = flag(picker);
  return one && getComputedStyle(one).visibility === 'visible' ? one.getAttribute('icon')!.split(':')[1]! : '-';
};
const painted = (one: Element | null | undefined) => Boolean(one?.shadowRoot?.querySelector('svg path'));
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const ALL_CODES = LETTERS.flatMap((first) => LETTERS.map((second) => first + second));
const box = (element: Element) => element.getBoundingClientRect();
/** Lo que se ve en el campo: el texto y, si está vacío, la ayuda en gris. */
const look = (picker: PaperCountryPicker) => `${input(picker).value}|${input(picker).placeholder}`;

/** Las filas que se ven, y sus nombres. */
const rows = (picker: PaperCountryPicker) => [...list(picker).querySelectorAll<HTMLElement>('paper-item:not([hidden])')];
const names = (picker: PaperCountryPicker) => rows(picker).map((row) => row.querySelector('.name')!.textContent!.trim()).join();
const headers = (picker: PaperCountryPicker) => [...list(picker).querySelectorAll('.continent:not([hidden])')].map((one) => one.textContent!.trim()).join();
/** Lo que se ve en una fila, de izquierda a derecha, y lo que lee de ella un lector de pantalla. */
const seen = (row: Element) => [...row.children].sort((a, b) => box(a).left - box(b).left).map((one) => one.textContent!.trim()).filter(Boolean).join(' ');
const spoken = (row: Element) => [...row.children].filter((one) => one.getAttribute('aria-hidden') !== 'true').map((one) => one.textContent!.trim()).filter(Boolean).join(' ');
/** El país marcado: el que elige Intro. */
const active = (picker: PaperCountryPicker) => list(picker).querySelector('[data-active] .name')?.textContent?.trim() ?? '-';

async function drawn(picker: PaperCountryPicker): Promise<void> {
  await settle(picker);
  await settle(field(picker));
}

async function mount(markup: string): Promise<PaperCountryPicker> {
  fixture.innerHTML = markup;
  const picker = fixture.querySelector('paper-country-picker')!;
  await drawn(picker);
  return picker;
}

/** Dónde está el foco, por dentro de los `shadowRoot`. */
function focused(): Element | null {
  let one = document.activeElement;
  while (one?.shadowRoot?.activeElement) one = one.shadowRoot.activeElement;
  return one;
}

/** Espera a tener la lista abierta y quieta. */
async function shown(picker: PaperCountryPicker): Promise<void> {
  const dropdown = picker.shadowRoot!.querySelector<IronDropdown>('iron-dropdown')!;
  await until(() => picker.opened && dropdown.opened && dropdown.getAnimations({ subtree: true }).length === 0, 'abierta');
  await drawn(picker);
}
/** La abre pulsando el campo. */
async function open(picker: PaperCountryPicker): Promise<void> {
  input(picker).focus();
  input(picker).click();
  await shown(picker);
}

/** Cambia lo que hay escrito, y lo dice como el navegador. */
async function type(picker: PaperCountryPicker, text: string): Promise<void> {
  input(picker).value = text;
  input(picker).dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  await drawn(picker);
}

/** Pulsa una letra: si nadie para la tecla, el navegador la pone donde esté el cursor. */
async function letter(picker: PaperCountryPicker, one: string): Promise<void> {
  const { defaultPrevented } = press(picker, one);
  await drawn(picker);
  if (defaultPrevented) return;
  const native = input(picker);
  native.setRangeText(one, native.selectionStart!, native.selectionEnd!, 'end');
  await type(picker, native.value);
}

const press = (picker: PaperCountryPicker, value: string, init?: KeyboardEventInit) => key(input(picker), 'keydown', value, init);

/* ------------------------------------------------------------- los países */

test('los países: 245, cada uno con su prefijo y su continente, y el nombre en el idioma que se pida', async () => {
  const all = [...readCountries(undefined, 'es').values()];
  equal(all.length, 245, 'cuántos');
  equal(all.filter(({ isoCode, dialCode, continent }) => !/^[A-Z]{2}$/.test(isoCode) || !/^\d{1,4}$/.test(dialCode) || !continent).length, 0, 'sin huecos');
  equal(all.filter(({ isoCode, name }) => name === isoCode).length, 0, 'todos con nombre');
  const one = (code: string, locale: string) => {
    const { name, dialCode, continent } = readCountries(undefined, locale).get(code)!;
    return `${name} ${dialCode} ${continent}`;
  };
  equal(`${one('CR', 'es')} | ${one('DE', 'es')} | ${one('DE', 'en')} | ${one('NZ', 'fr')}`, 'Costa Rica 506 america | Alemania 49 europe | Germany 49 europe | Nouvelle-Zélande 64 oceania', 'nombres');
  equal(one('HK', 'es'), 'Hong Kong 852 asia', 'el nombre corriente, no el administrativo');
});

test('los países: por continentes, América primero, y por nombre como se ordena en ese idioma', async () => {
  const groups = groupCountries(readCountries(undefined, 'es').values(), 'es');
  equal(groups.map(({ continent, countries }) => `${continent} ${countries.length}`).join(), 'america 56,europe 52,asia 51,africa 59,oceania 27', 'continentes');
  equal(groups[1]!.countries.slice(0, 4).map(({ name }) => name).join(), 'Albania,Alemania,Andorra,Austria', 'por nombre');
  const some = groupCountries(readCountries('PA, es,CR XX', 'es').values(), 'es');
  equal(some.map(({ continent, countries }) => `${continent}: ${countries.map(({ isoCode }) => isoCode)}`).join(' | '), 'america: CR,PA | europe: ES | : XX', 'solo algunos; uno que no existe va al final');
});

test('las banderas: una para cada país, cuadrada; y se sabe cuáles hay sin cargarlas', async () => {
  await import('../paper-country-picker-flags.js');
  const set = new IronMeta({ type: 'iconset' }).byKey('paper-country-picker-flags') as IronIconsetSvg;
  const codes = set.getIconNames().map((name) => name.split(':')[1]!.toUpperCase());
  equal([...readCountries(undefined, 'es').keys()].filter((code) => !codes.includes(code)).join(), '', 'ninguno sin la suya');
  equal(codes.filter((code) => !hasFlag(code)).join(), '', 'las que hay');
  equal(ALL_CODES.filter((code) => hasFlag(code) && !codes.includes(code)).join(), '', 'y ninguna que no haya');
  equal(`${hasFlag('ZZ')} ${hasFlag('')}`, 'false false', 'otra cosa');
  const uneven = [...set.querySelectorAll('[id]')].filter((one) => {
    const [, , width, height] = one.getAttribute('viewBox')!.split(' ');
    return width !== height;
  });
  equal(uneven.length, 0, 'cuadradas');
});

/* --------------------------------------------------------------- el campo */

test('value: se ven la bandera, el código y el prefijo; value-changed avisa', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR"></paper-country-picker>');
  equal(`${picker.value} ${input(picker).value} ${field(picker).label}`, 'CR CR +506 País', 'de serie');
  equal(`${picker.country!.name} ${picker.country!.dialCode} ${picker.country!.continent}`, 'Costa Rica 506 america', 'sus datos');
  const told: string[] = [];
  picker.addEventListener('value-changed', (event) => told.push((event as CustomEvent<{ value: string }>).detail.value));
  picker.value = 'mx';
  await drawn(picker);
  equal(`${picker.value} ${input(picker).value}`, 'MX MX +52', 'desde fuera, también en minúsculas');
  picker.value = null;
  await drawn(picker);
  equal(`${picker.value}|${input(picker).value}|${picker.country}`, '||null', 'sin país');
  picker.setAttribute('value', 'ZZ');
  await drawn(picker);
  equal(`${picker.value} ${input(picker).value} ${picker.country}`, 'ZZ ZZ null', 'uno que no conoce: el código');
  equal(told.join(), 'MX,,ZZ', 'avisos');
});

test('la bandera del campo: cuadrada, delante del código, y cambia con el país', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR"></paper-country-picker>');
  await until(() => painted(flag(picker)), 'dibujada');
  const { width, height, right } = box(flag(picker)!);
  equal(`${flagged(picker)} ${width}x${height} ${right < box(input(picker)).left}`, 'cr 20x20 true', 'la suya');
  equal(flag(picker)!.getAttribute('aria-hidden'), 'true', 'no se lee');
  picker.value = 'MX';
  await drawn(picker);
  equal(`${flagged(picker)} ${painted(flag(picker))}`, 'mx true', 'otro país');
  for (const none of ['', 'ZZ']) {
    picker.value = none;
    await drawn(picker);
    equal(flag(picker), null, `«${none}»: sin bandera ni hueco`);
  }
});

test('la bandera del campo: al buscar se va con el país en gris, y el texto no se mueve de sitio', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  const { left } = box(input(picker));
  await open(picker);
  equal(`${flagged(picker)} ${look(picker)}`, 'cr |CR +506', 'abierto, con la ayuda');
  await type(picker, 'mex');
  equal(`${flagged(picker)} ${box(input(picker)).left === left}`, '- true', 'escribiendo');
  await type(picker, '');
  equal(flagged(picker), 'cr', 'borrado');
  await type(picker, 'mex');
  press(picker, 'Enter');
  await drawn(picker);
  equal(`${flagged(picker)} ${look(picker)}`, 'mx MX +52|', 'elegido');
});

test('las banderas de la lista: cuadradas, las primeras de su fila y todas dibujadas', async () => {
  const picker = await mount('<paper-country-picker label="País" no-animations></paper-country-picker>');
  picker.countries = ['CR', 'JP', { isoCode: 'ZZ', name: 'Otro' }];
  await open(picker);
  const icon = (row: Element) => row.querySelector('.flag');
  const [cr, jp, zz] = ['CR', 'JP', 'ZZ'].map((code) => rows(picker).find((row) => row.getAttribute('value') === code)!);
  await until(() => painted(icon(cr!)) && painted(icon(jp!)), 'dibujadas');
  equal(`${box(icon(cr!)!).width}x${box(icon(cr!)!).height}`, '20x20', 'tamaño');
  equal(box(cr!.querySelector('.row-flag')!).right <= box(cr!.querySelector('.iso')!).left, true, 'delante del código');
  equal(`${icon(zz!)} ${box(zz!.querySelector('.iso')!).left === box(cr!.querySelector('.iso')!).left}`, 'null true', 'sin bandera, el código queda en su columna');
});

test('es un paper-autocomplete, con un solo campo: al abrirlo queda vacío para buscar, con el país de antes en gris', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  equal(picker instanceof PaperAutocomplete, true, 'hereda de él');
  equal(look(picker), 'CR +506|', 'cerrado');
  await open(picker);
  equal(`${look(picker)} ${picker.shadowRoot!.querySelectorAll('paper-input').length}`, '|CR +506 1', 'abierto, no hay otro campo');
  await type(picker, 'mex');
  equal(`${look(picker)} ${picker.value} ${names(picker)}`, 'mex|CR +506 CR México', 'buscando, el país no cambia');
  picker.close();
  await drawn(picker);
  equal(`${look(picker)} ${picker.value}`, 'CR +506| CR', 'cerrado sin elegir');
  await open(picker);
  equal(`${look(picker)} ${rows(picker).length}`, '|CR +506 245', 'la siguiente búsqueda empieza de cero');
});

test('sin país, en el campo se ve su rótulo o, si la tiene, la ayuda de la página', async () => {
  const picker = await mount('<paper-country-picker label="País" placeholder="Elige uno" no-animations></paper-country-picker>');
  equal(look(picker), '|Elige uno', 'cerrado');
  await open(picker);
  equal(look(picker), '|Elige uno', 'abierto');
  await type(picker, 'costa r');
  press(picker, 'Enter');
  await drawn(picker);
  equal(look(picker), 'CR +506|Elige uno', 'elegido');
});

test('se abre al pulsarlo, con las flechas y con Espacio; entrar en él no lo abre', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  picker.focus();
  await wait(60);
  equal(`${focused() === input(picker)} ${picker.opened}`, 'true false', 'con el foco, cerrado');
  for (const one of ['ArrowDown', 'ArrowUp', ' ']) {
    const event = press(picker, one);
    await shown(picker);
    equal(`${event.defaultPrevented} ${look(picker)} ${active(picker)}`, 'true |CR +506 Costa Rica', `«${one}» lo abre, con el elegido marcado`);
    picker.close();
    await drawn(picker);
  }
  for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) press(picker, 'c', init);
  press(picker, 'ArrowLeft');
  press(picker, 'Shift');
  await wait(30);
  equal(`${picker.opened} ${look(picker)}`, 'false CR +506|', 'copiar o mover el cursor, no');
});

test('cerrado, la primera letra ya busca: no hay que borrar antes el país que se ve', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  picker.focus();
  for (const one of 'pan') await letter(picker, one);
  await shown(picker);
  equal(`${look(picker)} ${names(picker)} ${picker.value}`, 'pan|CR +506 Panamá,España CR', 'escribiendo');
  picker.close();
  await drawn(picker);
  press(picker, 'Backspace');
  await shown(picker);
  equal(`${look(picker)} ${rows(picker).length} ${picker.value}`, '|CR +506 245 CR', 'Retroceso también lo vacía');
  picker.close();
  await drawn(picker);
  // Pegar, o el teclado de un teléfono: el navegador solo cuenta cómo ha quedado el texto.
  await type(picker, 'CR +506méx');
  equal(`${look(picker)} ${names(picker)}`, 'méx|CR +506 México', 'pegado detrás');
  picker.close();
  await drawn(picker);
  await type(picker, 'CR méx+506');
  equal(`${look(picker)} ${names(picker)}`, 'méx|CR +506 México', 'pegado en medio');
  picker.close();
  await drawn(picker);
  await type(picker, 'CR +50');
  equal(`${look(picker)} ${rows(picker).length}`, '|CR +506 245', 'borrado');
});

test('la flecha del campo lo abre y lo cierra, sin sacar de él el foco', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  const push = () => {
    const down = new MouseEvent('mousedown', { bubbles: true, composed: true, cancelable: true });
    arrow(picker).dispatchEvent(down);
    arrow(picker).click();
    return down.defaultPrevented;
  };
  equal(push(), true, 'el navegador no mueve el foco');
  await shown(picker);
  equal(focused() === input(picker), true, 'está en el campo: se puede escribir');
  push();
  await until(() => !picker.opened, 'la cierra');
  await drawn(picker);
  equal(`${focused() === input(picker)} ${look(picker)}`, 'true CR +506|', 'el foco sigue');
  await open(picker);
  input(picker).click();
  await wait(30);
  equal(picker.opened, true, 'pulsar el texto no la cierra: ahí se coloca el cursor');
});

test('al pulsarlo hace la onda sobre todo el campo, también con borde; noink la quita', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" outlined no-animations></paper-country-picker>');
  const ripple = picker.shadowRoot!.querySelector('paper-ripple')!;
  const waves = async (target: Element) => {
    pointerDown(target);
    const found = ripple.ripples.length;
    pointerUp();
    await until(() => ripple.ripples.length === 0, 'terminada');
    return found;
  };
  const outline = field(picker).shadowRoot!.querySelector('paper-input-container')!.shadowRoot!.querySelector('.outline')!;
  const [own, title, wave] = [box(outline), box(outline.querySelector('legend')!), box(ripple)];
  // La raya de arriba pasa por el medio del rótulo.
  equal([wave.top, wave.right, wave.bottom, wave.left].join(), [(title.top + title.bottom) / 2, own.right, own.bottom, own.left].join(), 'el borde entero');
  equal(await waves(field(picker)), 1, 'cerrado');
  await open(picker);
  equal(`${await waves(field(picker))} ${await waves(rows(picker)[0]!)}`, '0 0', 'abierto, ni al colocar el cursor ni al elegir');
  equal(await waves(arrow(picker)), 1, 'la flecha');
  picker.close();
  picker.noink = true;
  await drawn(picker);
  equal(await waves(field(picker)), 0, 'noink');
});

/* --------------------------------------------------------------- la lista */

test('cerrado no crea ninguna fila; al abrir están todos, por continentes, con el elegido marcado y a la vista', async () => {
  const picker = await mount('<paper-country-picker label="País" value="FR"></paper-country-picker>');
  equal(picker.shadowRoot!.querySelectorAll('paper-item').length, 0, 'cerrado');
  await open(picker);
  equal(`${rows(picker).length} ${headers(picker)}`, '245 América,Europa,Asia,África,Oceanía', 'filas y continentes');
  const row = list(picker).selectedItem as HTMLElement;
  equal(`${seen(row)} | ${spoken(row)}`, 'FR +33 Francia | Francia FR +33', 'la elegida, como se ve y como se lee');
  equal(`${row.getAttribute('aria-selected')} ${row.querySelectorAll('iron-icon:not(.flag)').length} ${active(picker)}`, 'true 1 Francia', 'su marca y el resaltado');
  const view = box(popup(picker));
  const middle = (one: DOMRect) => (one.top + one.bottom) / 2;
  equal(Math.abs(middle(box(row)) - middle(view)) < 24, true, 'en medio de la lista');
});

test('el país marcado lleva el mismo gris que una opción marcada de paper-autocomplete', async () => {
  const marked = (row: Element | null) => getComputedStyle(row!).backgroundColor;
  fixture.innerHTML = '<paper-autocomplete label="Otro" auto-active-first no-animations><paper-item>Uno</paper-item></paper-autocomplete>';
  const plain = fixture.querySelector('paper-autocomplete')!;
  await settle(plain);
  plain.open();
  await settle(plain);
  const gray = marked(plain.activeItem);
  equal(gray, 'rgba(0, 0, 0, 0.12)', 'el de paper-autocomplete');
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  await open(picker);
  equal(marked(list(picker).querySelector('[data-active]')), gray, 'el del país');
  picker.style.setProperty('--paper-autocomplete-active-background', 'rgb(1, 2, 3)');
  equal(marked(list(picker).querySelector('[data-active]')), 'rgb(1, 2, 3)', 'con su misma variable');
});

test('al abrirse, la lista crece a lo alto: las filas no cambian de sitio ni de ancho', async () => {
  const picker = await mount('<div style="width:132px"><paper-country-picker label="País" value="FR"></paper-country-picker></div>');
  input(picker).focus();
  input(picker).click();
  await until(() => popup(picker).getAnimations().length > 0, 'abriéndose');
  const places = new Set<string>();
  while (popup(picker).getAnimations().length) {
    const row = list(picker).selectedItem as HTMLElement;
    places.add(`${row.offsetTop} ${row.offsetWidth} ${popup(picker).scrollTop}`);
    await new Promise(requestAnimationFrame);
  }
  equal(places.size, 1, [...places].slice(0, 4).join(' | '));
});

test('la lista sale debajo del campo o, si no cabe, encima; y no cambia de ancho ni se despega al buscar', async () => {
  for (const side of ['top', 'bottom'] as const) {
    const picker = await mount(`<div style="position:fixed;left:8px;${side}:8px;width:132px"><paper-country-picker label="País" value="CR" no-animations></paper-country-picker></div>`);
    const place = () => {
      const own = box(field(picker));
      const shown = box(popup(picker));
      return [shown.left - own.left, side === 'top' ? shown.top - own.bottom : own.top - shown.bottom, shown.width].map(Math.round).join(' ');
    };
    await open(picker);
    equal(`${place()} ${Math.round(box(popup(picker)).height)}`, '0 0 340 256', side);
    await type(picker, 'costa r');
    await until(() => place() === '0 0 340' && box(popup(picker)).height < 120, `${side}, buscando: ${place()}`);
    await type(picker, '');
    await until(() => place() === '0 0 340' && Math.round(box(popup(picker)).height) === 256, `${side}, borrado: ${place()}`);
  }
  const wide = await mount('<div style="width:500px"><paper-country-picker label="País" no-animations></paper-country-picker></div>');
  await open(wide);
  equal(box(popup(wide)).width, 500, 'con el campo más ancho, como el campo');
});

test('buscar: por código, por prefijo con o sin +, y por nombre sin tildes ni mayúsculas', async () => {
  const picker = await mount('<paper-country-picker label="País" no-animations></paper-country-picker>');
  await open(picker);
  const found: string[] = [];
  for (const text of ['mx', '506', '+506', '+1 ', 'PERU', 'nueva z', 'japon']) {
    await type(picker, text);
    found.push(`${text}: ${rows(picker).length > 3 ? rows(picker).length : names(picker)}`);
  }
  equal(found.join(' | '), 'mx: México | 506: Costa Rica | +506: Costa Rica | +1 : 25 | PERU: Perú | nueva z: Nueva Zelanda | japon: Japón', 'encontrados');
  equal(headers(picker), 'Asia', 'solo los continentes con alguno');
  await type(picker, 'xyz');
  equal(`${rows(picker).length} ${picker.shadowRoot!.querySelector('[role="status"]')!.textContent!.trim()}`, '0 No hay países que coincidan con "xyz".', 'ninguno');
  equal(`${picker.opened} ${getComputedStyle(list(picker)).display}`, 'true none', 'abierto, sin lista');
  equal(picker.value, '', 'lo escrito no vale como país');
});

test('buscando queda marcado el primero que empieza así, no el primero que lo contiene', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  await open(picker);
  const found: string[] = [];
  for (const text of ['nic', 'guinea e', 'ira', 'gb', '+3', 'tobago']) {
    await type(picker, text);
    found.push(`${text}: ${active(picker)}`);
  }
  equal(found.join(), 'nic: Nicaragua,guinea e: Guinea Ecuatorial,ira: Irak,gb: Reino Unido,+3: Albania,tobago: Trinidad y Tobago', 'marcados');
  await type(picker, '');
  await type(picker, 'gui');
  equal(`${active(picker)} ${popup(picker).scrollTop}`, 'Guinea 0', 'cada búsqueda se ve desde arriba');
  await type(picker, 'nic');
  press(picker, 'Enter');
  equal(picker.value, 'NI', 'Intro');
});

test('borrar lo buscado con un país elegido no cierra la lista ni quita el país', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  await open(picker);
  for (const text of ['mex', 'me', 'm', '', 'pan', '', 'xyz', '']) {
    await type(picker, text);
    await wait(30);
    equal(`${picker.opened} ${picker.value}`, 'true CR', `con «${text}»`);
  }
  equal(`${rows(picker).length} ${active(picker)}`, '245 Costa Rica', 'vuelven todos, con el elegido resaltado');
});

test('teclado: las flechas mueven el resaltado y dan la vuelta sin sacar el foco del campo; Intro elige', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  const events: string[] = [];
  for (const kind of ['input', 'change', 'autocomplete-select']) picker.addEventListener(kind, (event) => events.push(`${kind} ${(event.target as PaperCountryPicker).value}`));
  await open(picker);
  await type(picker, 'guinea');
  const path = [active(picker)];
  for (const one of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp']) {
    equal(press(picker, one).defaultPrevented, true, 'la flecha no mueve el cursor');
    path.push(active(picker));
  }
  equal(path.join(), 'Guinea,Guinea Ecuatorial,Guinea-Bisáu,Guinea Ecuatorial,Guinea,Papúa Nueva Guinea', 'recorrido');
  equal(events.join(), '', 'escribir y moverse no avisa');
  equal(press(picker, 'Enter').defaultPrevented, true, 'Intro no envía el formulario');
  await drawn(picker);
  equal(`${picker.opened} ${focused() === input(picker)} ${look(picker)}`, 'false true PG +675|', 'elegido, con el foco en el campo');
  equal(events.join(), 'autocomplete-select PG,input PG,change PG', 'avisos');
});

test('al moverse, la lista sigue al resaltado sin que lo tape el continente', async () => {
  const picker = await mount('<paper-country-picker label="País" no-animations></paper-country-picker>');
  await open(picker);
  const inView = () => {
    const row = box(list(picker).querySelector('[data-active]')!);
    const view = box(popup(picker));
    return row.top >= view.top + box(list(picker).querySelector('.continent')!).height - 0.5 && row.bottom <= view.bottom + 0.5;
  };
  const lost: string[] = [];
  for (const [one, times] of [['ArrowUp', 40], ['ArrowDown', 60]] as const) {
    for (let step = 0; step < times; step++) {
      press(picker, one);
      if (!inView()) lost.push(`${one} ${step}`);
    }
  }
  equal(lost.join(), '', 'pasos en los que no se ve');
  equal(document.scrollingElement!.scrollTop, 0, 'la página no se mueve');
});

test('elegir con el ratón: cierra, avisa y se ve; elegir el mismo no avisa', async () => {
  const picker = await mount('<paper-country-picker label="País" no-animations></paper-country-picker>');
  const events: string[] = [];
  for (const kind of ['input', 'change', 'value-changed']) picker.addEventListener(kind, () => events.push(kind));
  await open(picker);
  await type(picker, 'pana');
  rows(picker)[0]!.click();
  await drawn(picker);
  equal(`${picker.opened} ${picker.value} ${input(picker).value} ${events.join()}`, 'false PA PA +507 value-changed,input,change', 'elegido');
  await open(picker);
  (list(picker).selectedItem as HTMLElement).click();
  await drawn(picker);
  equal(`${picker.opened} ${input(picker).value} ${events.length}`, 'false PA +507 3', 'el mismo: sin más avisos');
});

test('pulsar en la lista, también en el nombre de un continente, no saca el foco del campo', async () => {
  const picker = await mount('<paper-country-picker label="País" no-animations></paper-country-picker>');
  await open(picker);
  const down = new MouseEvent('mousedown', { bubbles: true, composed: true, cancelable: true });
  list(picker).querySelector('.continent')!.dispatchEvent(down);
  equal(down.defaultPrevented, true, 'en la lista');
});

test('Escape cierra sin elegir; cerrado, no borra el país y sigue su camino', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  await open(picker);
  await type(picker, 'mex');
  equal(press(picker, 'Escape').defaultPrevented, true, 'es suyo');
  await drawn(picker);
  equal(`${picker.opened} ${look(picker)} ${picker.value} ${focused() === input(picker)}`, 'false CR +506| CR true', 'cerrado');
  equal(press(picker, 'Escape').defaultPrevented, false, 'el segundo, para quien lo contenga');
  await drawn(picker);
  equal(`${look(picker)} ${picker.value}`, 'CR +506| CR', 'el que había');
});

test('salir del campo a medio buscar deja el país que había, sin avisos', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  const events: string[] = [];
  for (const kind of ['input', 'change', 'value-changed']) picker.addEventListener(kind, () => events.push(kind));
  await open(picker);
  await type(picker, 'mexi');
  equal(press(picker, 'Tab').defaultPrevented, false, 'Tab sale');
  input(picker).blur();
  await drawn(picker);
  equal(`${picker.opened} ${look(picker)} ${picker.value} ${events.join()}`, 'false CR +506| CR ', 'como estaba');
});

test('min-length: hasta tener esas letras no sale la lista, y lo escrito se ve igual', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" min-length="2" no-animations></paper-country-picker>');
  input(picker).focus();
  input(picker).click();
  await letter(picker, 'm');
  equal(`${picker.opened} ${look(picker)}`, 'false m|CR +506', 'una');
  await letter(picker, 'e');
  await shown(picker);
  equal(input(picker).value, 'me', 'dos');
  await type(picker, 'm');
  equal(`${picker.opened} ${input(picker).value}`, 'false m', 'otra vez una');
  press(picker, 'Escape');
  await drawn(picker);
  equal(`${look(picker)} ${picker.value}`, 'CR +506| CR', 'Escape borra lo escrito, no el país');
  await letter(picker, 'm');
  input(picker).blur();
  await drawn(picker);
  equal(`${look(picker)} ${picker.value}`, 'CR +506| CR', 'y salir, igual');
});

test('para un lector de pantalla: un cuadro con lista, que dice qué país está resaltado', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  const native = input(picker) as HTMLInputElement & { ariaActiveDescendantElement: Element | null; ariaControlsElements: Element[] | null };
  const say = () => `${native.getAttribute('role')} ${native.getAttribute('aria-haspopup')} ${native.getAttribute('aria-autocomplete')} ${native.getAttribute('aria-expanded')}`;
  equal(say(), 'combobox listbox list false', 'cerrado');
  await open(picker);
  const reads = () => (native.ariaActiveDescendantElement ? spoken(native.ariaActiveDescendantElement) : '-');
  await until(() => reads() === 'Costa Rica CR +506', 'el elegido');
  equal(`${say()} ${native.ariaControlsElements?.[0] === list(picker)} ${list(picker).getAttribute('aria-label')}`, 'combobox listbox list true true País', 'abierto');
  press(picker, 'ArrowDown');
  await until(() => reads() === 'Cuba CU +53', 'el siguiente');
  await type(picker, 'xyz');
  await until(() => reads() === '-', 'ninguno');
});

test('nada de lo de dentro sale: ni lo que se escribe ni los avisos de sus piezas', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  const out: string[] = [];
  const kinds = ['input', 'change', 'compositionstart', 'compositionend', 'iron-select', 'iron-deselect', 'iron-activate', 'iron-items-changed', 'iron-overlay-opened', 'iron-overlay-closed', 'selected-changed'];
  for (const kind of kinds) fixture.addEventListener(kind, () => out.push(kind));
  const told: boolean[] = [];
  picker.addEventListener('opened-changed', (event) => told.push((event as CustomEvent<{ value: boolean }>).detail.value));
  await open(picker);
  const native = input(picker);
  native.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, composed: true }));
  native.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, composed: true }));
  await type(picker, 'mex');
  native.dispatchEvent(new Event('change', { bubbles: true }));
  await type(picker, '');
  picker.close();
  await wait(60);
  equal(`${out.join()}|${told.join()}`, '|true,false', 'avisos de dentro | opened-changed');
});

/* ------------------------------------------------------ la lista propia */

test('countries: solo unos, por su código, en el atributo', async () => {
  const picker = await mount('<paper-country-picker label="País" countries="PA, CR, NI, ES" no-animations></paper-country-picker>');
  await open(picker);
  equal(`${headers(picker)} ${names(picker)}`, 'América,Europa Costa Rica,Nicaragua,Panamá,España', 'por continente y por nombre');
});

test('countries: una lista propia, con sus nombres; lo que no traiga lo pone el componente', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CI" no-animations></paper-country-picker>');
  picker.countries = [];
  await drawn(picker);
  equal(input(picker).value, 'CI +225', 'vacía, mientras llega: como sin ella');
  picker.countries = [
    { isoCode: 'CI', name: 'Costa de Marfil', dialCode: '225', continent: 'africa' },
    { isoCode: 'cr', name: 'Costa Rica (aquí)' },
    { isoCode: 'AQ', name: 'Antártida', dialCode: '672', continent: 'Antártida' },
    'NI',
  ];
  await drawn(picker);
  equal(`${input(picker).value} ${picker.country!.name}`, 'CI +225 Costa de Marfil', 'el elegido');
  await open(picker);
  equal(`${headers(picker)} ${names(picker)}`, 'América,África,Antártida Costa Rica (aquí),Nicaragua,Costa de Marfil,Antártida', 'la lista');
  await type(picker, 'marfil');
  equal(`${names(picker)} ${rows(picker)[0]!.querySelector('.dial')!.textContent}`, 'Costa de Marfil +225', 'se busca por su nombre');
});

test('si la lista cambia estando abierta, sigue lo buscado y la marca, en el elegido', async () => {
  const picker = await mount('<paper-country-picker label="País" value="NI" countries="CR, NI, PA" no-animations></paper-country-picker>');
  await open(picker);
  picker.countries = 'BZ, CR, GT, NI';
  await drawn(picker);
  await until(() => list(picker).querySelectorAll('.iron-selected').length === 1, 'una elegida');
  equal(`${names(picker)} | ${list(picker).querySelector('.iron-selected .name')!.textContent!.trim()} ${active(picker)}`, 'Belice,Costa Rica,Guatemala,Nicaragua | Nicaragua Nicaragua', 'marcado y resaltado');
  await type(picker, 'a');
  picker.countries = 'CR, GT, HN, NI, PA';
  await drawn(picker);
  equal(`${input(picker).value} ${names(picker)}`, 'a Costa Rica,Guatemala,Honduras,Nicaragua,Panamá', 'filtrada con lo escrito');
});

test('un iron-ajax hijo trae los países, sin script; item-value e item-label dicen dónde está cada dato', async () => {
  const answer = [{ cca2: 'CR', name: { common: 'Costa Rica (servidor)' } }, { cca2: 'PA' }, { otro: 1 }];
  const url = `data:application/json,${encodeURIComponent(JSON.stringify({ data: answer }))}`;
  const picker = await mount(`<paper-country-picker label="País" value="CR" items-path="data" item-value="cca2" item-label="name.common" no-animations><iron-ajax auto url='${url}'></iron-ajax></paper-country-picker>`);
  await until(() => picker.country?.name === 'Costa Rica (servidor)', 'llegaron');
  await open(picker);
  equal(`${names(picker)} ${rows(picker)[1]!.querySelector('.dial')!.textContent}`, 'Costa Rica (servidor),Panamá +507', 'lo que falte, del componente; sin código, fuera');
});

test('idioma: el de la página, o el de locale; y los textos que se cambien con labels', async () => {
  const picker = await mount('<div lang="en"><paper-country-picker label="Country" value="ES" no-animations></paper-country-picker></div>');
  await open(picker);
  await type(picker, 'xyz');
  const empty = () => picker.shadowRoot!.querySelector('.empty')!.textContent!.trim();
  equal(`${picker.country!.name} ${empty()}`, 'Spain No countries match "xyz".', 'inglés');
  await type(picker, '');
  equal(headers(picker), 'Americas,Europe,Asia,Africa,Oceania', 'continentes');
  picker.close();
  picker.locale = 'es';
  picker.labels = { empty: 'Nada con {text}', america: 'Las Américas' };
  await drawn(picker);
  await open(picker);
  equal(`${headers(picker)} ${picker.country!.name}`, 'Las Américas,Europa,Asia,África,Oceanía España', 'español, con sus textos');
  await type(picker, '$&');
  equal(empty(), 'Nada con $&', 'lo escrito, tal cual');
});

/* -------------------------------------------------------- como un campo */

test('required: dice qué falta; y auto-validate lo comprueba al salir, no mientras se escribe', async () => {
  const picker = await mount('<paper-country-picker label="País" required auto-validate no-animations></paper-country-picker>');
  equal(`${picker.invalid} ${picker.validity.valueMissing} ${picker.validationMessage}`, 'false true Elige un país', 'vacío, sin marcar');
  await open(picker);
  await type(picker, 'mex');
  equal(picker.invalid, false, 'escribiendo');
  input(picker).blur();
  await drawn(picker);
  equal(`${picker.invalid} ${field(picker).invalid} ${field(picker).errorMessage}`, 'true true Elige un país', 'al salir sin elegir');
  await open(picker);
  press(picker, 'Enter');
  await drawn(picker);
  equal(`${picker.invalid} ${picker.validity.valid}`, 'false true', 'elegido, ya vale');
  picker.value = '';
  picker.errorMessage = 'Falta el país';
  await drawn(picker);
  equal(`${picker.validate()} ${picker.validationMessage}`, 'false Falta el país', 'con el mensaje de la página');
});

test('deshabilitado o de solo lectura no se abre; si se deshabilita abierto, se cierra', async () => {
  for (const attribute of ['disabled', 'readonly'] as const) {
    const picker = await mount(`<paper-country-picker label="País" value="CR" ${attribute} no-animations></paper-country-picker>`);
    picker.open();
    input(picker).click();
    arrow(picker).click();
    press(picker, 'm');
    press(picker, 'ArrowDown');
    await wait(60);
    equal(`${picker.opened} ${look(picker)}`, 'false CR +506|', attribute);
  }
  const picker = fixture.querySelector('paper-country-picker')!;
  picker.readonly = false;
  await drawn(picker);
  await open(picker);
  picker.disabled = true;
  await until(() => !picker.opened, 'se cierra');
  await drawn(picker);
  equal(look(picker), 'CR +506|', 'con su país');
});

test('opened, open() y close(): se abre y se cierra por código', async () => {
  const picker = await mount('<paper-country-picker label="País" no-animations></paper-country-picker>');
  picker.opened = true;
  await shown(picker);
  equal(rows(picker).length, 245, 'opened = true');
  picker.opened = false;
  await drawn(picker);
  equal(picker.opened, false, 'opened = false');
  picker.open();
  await shown(picker);
  picker.close();
  equal(picker.opened, false, 'close()');
});

test('quitarlo de la página estando abierto lo cierra, y al volver se abre como la primera vez', async () => {
  const picker = await mount('<paper-country-picker label="País" value="CR" no-animations></paper-country-picker>');
  await open(picker);
  await type(picker, 'mex');
  picker.remove();
  await wait(60);
  equal(picker.opened, false, 'cerrado');
  fixture.append(picker);
  await drawn(picker);
  equal(look(picker), 'CR +506|', 'su país');
  await open(picker);
  equal(`${active(picker)} ${rows(picker).length}`, 'Costa Rica 245', 'como antes');
});

/* ------------------------------------------------------------------- lego */

test('lego: en un paper-dialog la lista se abre encima; Escape la cierra a ella y, la segunda vez, al diálogo', async () => {
  fixture.innerHTML = '<paper-dialog opened no-animations><paper-country-picker label="País" value="CR" no-animations></paper-country-picker></paper-dialog>';
  const dialog = fixture.querySelector('paper-dialog')!;
  const picker = dialog.querySelector('paper-country-picker')!;
  await settle(dialog);
  await drawn(picker);
  await until(() => dialog.matches(':focus-within'), 'diálogo abierto: toma el foco');
  await open(picker);
  const { left, top } = box(popup(picker));
  equal(popup(picker).contains(picker.shadowRoot!.elementFromPoint(left + 40, top + 120)), true, 'por encima');
  press(picker, 'Escape');
  await drawn(picker);
  await wait(30);
  equal(`${picker.opened} ${dialog.opened}`, 'false true', 'el diálogo sigue');
  press(picker, 'Escape');
  await until(() => !dialog.opened, 'y ahora se cierra');
  equal(picker.value, 'CR', 'sin perder el país');
});

test('lego: dentro de un paper-stepper linear cuenta como campo del paso', async () => {
  fixture.innerHTML = `<paper-stepper linear>
    <paper-step label="País"><paper-country-picker label="País" required></paper-country-picker></paper-step>
    <paper-step label="Fin">Fin</paper-step>
  </paper-stepper>`;
  const stepper = fixture.querySelector<PaperStepper>('paper-stepper')!;
  const picker = fixture.querySelector('paper-country-picker')!;
  await settle(stepper);
  await drawn(picker);
  equal(`${stepper.next()} ${picker.invalid}`, 'false true', 'sin país no avanza, y se marca');
  picker.value = 'CR';
  equal(stepper.next(), true, 'con país avanza');
});

run();
