/** Pruebas de `paper-chip` en navegador. Se abren con `test/index.html`. */
import '../paper-chip.js';
import { parseChipColors, type PaperChip } from '../paper-chip.js';
import '../../iron-selector/iron-selector.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import { contrast, count, equal, fixture, key, run, settle, test, until } from '../../test-support/harness.js';

async function mount(markup: string): Promise<PaperChip> {
  fixture.innerHTML = markup;
  const chip = fixture.querySelector('paper-chip')!;
  await settle(chip);
  return chip;
}

/** El color que da el navegador a `value`, escrito como lo devuelve `getComputedStyle`. */
function resolved(value: string): string {
  const probe = document.createElement('div');
  probe.style.color = value;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

const look = (chip: PaperChip) => {
  const style = getComputedStyle(chip);
  return { height: chip.getBoundingClientRect().height, background: style.backgroundColor, color: style.color };
};
const shown = (chip: PaperChip, selector: string) => {
  const part = chip.shadowRoot!.querySelector(selector);
  return part ? getComputedStyle(part).display !== 'none' : false;
};

test('gris de 32px; mini de 20px; el texto se recorta', async () => {
  const chip = await mount(`<paper-chip>Costa Rica</paper-chip>`);
  const normal = look(chip);
  equal(`${normal.height} ${normal.background} ${normal.color}`, '32 rgb(224, 224, 224) rgb(33, 33, 33)', 'normal');
  chip.mini = true;
  await settle(chip);
  equal(look(chip).height, 20, 'mini');
  equal(chip.label, 'Costa Rica', 'label');
  chip.style.width = '40px';
  const label = chip.shadowRoot!.querySelector<HTMLElement>('.label')!;
  equal(label.scrollWidth > label.clientWidth, true, 'recortado con puntos');
});

test('color: texto más oscuro y fondo de tinte del mismo color', async () => {
  const chip = await mount(`<paper-chip color="#3f51b5" style="transition: none">Pendiente</paper-chip>`);
  const tinted = look(chip);
  equal(tinted.color, resolved('oklch(from color-mix(in srgb, #3f51b5 80%, black) l c h)'), 'texto');
  equal(tinted.background, resolved('color-mix(in srgb, #3f51b5 13%, transparent)'), 'fondo');
  chip.color = null;
  await settle(chip);
  equal(look(chip).background, 'rgb(224, 224, 224)', 'sin color, gris');
});

test('color: se lee bien con cualquiera, también claro y elegida: 4,5 a 1', async () => {
  const colors = ['#ffeb3b', '#cddc39', '#ffc107', '#ff9800', '#8bc34a', '#4caf50', '#009688', '#00bcd4', '#2196f3', '#3f51b5', '#673ab7', '#e91e63', '#f44336', '#795548', '#9e9e9e', '#607d8b', '#fff', '#0f0', '#f0f', '#ff0'];
  fixture.innerHTML = colors.map((color) => `<paper-chip color="${color}" style="transition: none">x</paper-chip>`).join('');
  const faint: string[] = [];
  for (const selected of [false, true]) {
    for (const chip of fixture.querySelectorAll('paper-chip')) {
      chip.toggleAttribute('selected', selected);
      await settle(chip);
      const ratio = contrast(chip.shadowRoot!.querySelector('.label')!);
      if (ratio < 4.5) faint.push(`${chip.color}${selected ? ' elegida' : ''} ${ratio.toFixed(2)}`);
    }
  }
  equal(faint.join(', '), '', 'poco contraste');
});

test('colors: el color según su propio texto, sin tildes ni mayúsculas', async () => {
  const colors = parseChipColors('Pendiente: #3f51b5, Vencido: rgb(229, 57, 53), Pronto a vencer: orange, mal');
  equal([...colors].map(([label, color]) => `${label}=${color}`).join(' | '), 'pendiente=#3f51b5 | vencido=rgb(229, 57, 53) | pronto a vencer=orange', 'se lee');
  const chip = await mount(`<paper-chip mini color="#9e9e9e" colors="Pendiente: #3f51b5, Vencido: rgb(229, 57, 53)">  pendiente </paper-chip>`);
  equal(chip.effectiveColor, '#3f51b5', 'pendiente');
  chip.firstChild!.textContent = 'VENCIDO';
  await until(() => chip.style.getPropertyValue('--paper-chip-own-color') === 'rgb(229, 57, 53)', 'el texto cambia: el color también');
  chip.firstChild!.textContent = 'Otro';
  await until(() => chip.style.getPropertyValue('--paper-chip-own-color') === '#9e9e9e', 'sin coincidencia, color');
});

test('removable: el botón la quita con chip-remove; se puede impedir; Supr también', async () => {
  const chip = await mount(`<div><paper-chip removable>Costa Rica</paper-chip></div>`);
  const button = chip.shadowRoot!.querySelector<HTMLElement>('[part="remove"]')!;
  equal(button.getAttribute('aria-label'), 'Quitar Costa Rica', 'nombre del botón');
  const clicks = count(fixture, 'click');
  let keep = true;
  fixture.addEventListener('chip-remove', (event) => keep && event.preventDefault(), { once: true });
  button.click();
  equal(`${chip.isConnected} ${clicks()}`, 'true 0', 'impedido; el clic no sale de la pastilla');
  keep = false;
  const removed = count(fixture, 'chip-remove');
  key(button, 'keydown', 'Delete');
  equal(`${chip.isConnected} ${removed()}`, 'false 1', 'Supr la quita');
});

test('al quitar la que tiene el foco, pasa a la siguiente; en la última, a la anterior', async () => {
  fixture.innerHTML = ['Uno', 'Dos', 'Tres'].map((text) => `<paper-chip removable>${text}</paper-chip>`).join(' ');
  const [one, two, three] = fixture.querySelectorAll('paper-chip');
  await settle(three!);
  const remove = (chip: PaperChip) => chip.shadowRoot!.querySelector<HTMLElement>('[part="remove"]')!;
  remove(two!).focus();
  key(remove(two!), 'keydown', 'Delete');
  equal(document.activeElement === three, true, 'la siguiente');
  key(remove(three!), 'keydown', 'Backspace');
  equal(document.activeElement === one, true, 'la anterior');
  remove(one!).blur();
  one!.removeChip();
  equal(document.activeElement === document.body, true, 'por código, sin foco, no lo mueve');
});

test('icon, avatar y elegida (selected o dentro de un iron-selector)', async () => {
  const chip = await mount(`<paper-chip icon="paper-chip:check"><span slot="avatar">A</span>Ana</paper-chip>`);
  equal(`${shown(chip, '.icon')} ${shown(chip, '.check')} ${chip.label}`, 'true false Ana', 'icono; el avatar no es texto');
  chip.selected = true;
  await settle(chip);
  equal(`${shown(chip, '.icon')} ${shown(chip, '.check')}`, 'false true', 'elegida: la marca en lugar del icono');
  fixture.innerHTML = `<iron-selector multi><paper-chip>Uno</paper-chip><paper-chip>Dos</paper-chip></iron-selector>`;
  const [one, two] = fixture.querySelectorAll('paper-chip');
  await settle(two!);
  two!.click();
  await until(() => two!.classList.contains('iron-selected'), 'elegida por el selector');
  equal(`${shown(one!, '.check')} ${shown(two!, '.check')} ${getComputedStyle(two!).backgroundColor}`, 'false true rgb(189, 189, 189)', 'se ve elegida');
});

test('en una fila de paper-listbox: quitarla no elige la fila', async () => {
  fixture.innerHTML = `<paper-listbox><paper-item>Uno <paper-chip mini removable>Etiqueta</paper-chip></paper-item><paper-item>Dos</paper-item></paper-listbox>`;
  const list = fixture.querySelector<PaperListbox>('paper-listbox')!;
  const chip = fixture.querySelector('paper-chip')!;
  await settle(list);
  await settle(chip);
  chip.shadowRoot!.querySelector<HTMLElement>('[part="remove"]')!.click();
  equal(`${chip.isConnected} ${String(list.selected)}`, 'false undefined', 'quitada, sin elegir la fila');
  const item = fixture.querySelector('paper-item')!;
  equal(item.getBoundingClientRect().height, 48, 'la fila no crece');
});

test('disabled: sin puntero ni botón', async () => {
  const chip = await mount(`<paper-chip removable disabled>Costa Rica</paper-chip>`);
  equal(getComputedStyle(chip).pointerEvents, 'none', 'sin puntero');
  equal(`${chip.removeChip()} ${chip.isConnected}`, 'false true', 'no se quita');
  equal(chip.shadowRoot!.querySelector('[part="remove"]')!.hasAttribute('disabled'), true, 'botón deshabilitado');
});

await run();
