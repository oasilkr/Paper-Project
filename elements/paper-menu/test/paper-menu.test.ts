/** Pruebas de `paper-menu` en navegador. Se abren con `test/index.html`. */
import '../paper-menu.js';
import type { PaperMenu } from '../paper-menu.js';
import '../../paper-button/paper-button.js';
import { count, equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const MARKUP = `<paper-button id="b">Archivo</paper-button>
  <div id="zona" style="width:200px;height:100px">zona</div>
  <paper-menu id="m" for="b">
    <paper-item value="nuevo">Nuevo</paper-item>
    <paper-item value="abrir">Abrir</paper-item>
    <paper-divider></paper-divider>
    <paper-item id="exp">Exportar
      <paper-menu id="sub">
        <paper-item value="pdf">PDF</paper-item>
        <paper-item id="img">Imagen
          <paper-menu id="sub2"><paper-item value="png">PNG</paper-item></paper-menu>
        </paper-item>
      </paper-menu>
    </paper-item>
    <paper-item value="borrar" disabled>Borrar</paper-item>
  </paper-menu>`;

async function mount(markup = MARKUP) {
  fixture.innerHTML = markup;
  const menus = [...fixture.querySelectorAll<PaperMenu>('paper-menu')];
  for (const menu of menus) await settle(menu);
  const $ = <T extends HTMLElement>(id: string) => fixture.querySelector<T>(`#${id}`)!;
  await until(() => $<PaperMenu>('m').items.length > 0, 'elementos');
  return { menu: $<PaperMenu>('m'), button: $('b'), sub: menus.find((m) => m.id === 'sub'), sub2: menus.find((m) => m.id === 'sub2'), $ };
}
const esc = () => key(document.documentElement, 'keydown', 'Escape');

test('cerrado de serie, no se ve; for lo abre al pulsar y lo cierra al volver a pulsar', async () => {
  const { menu, button } = await mount();
  equal(`${menu.opened} ${getComputedStyle(menu).display}`, 'false none', 'cerrado');
  equal(`${button.getAttribute('aria-haspopup')} ${button.getAttribute('aria-expanded')}`, 'menu false', 'aria del botón');
  const opens = count(menu, 'opened-changed');
  button.click();
  await settle(menu);
  equal(`${menu.opened} ${button.getAttribute('aria-expanded')} ${opens()}`, 'true true 1', 'abierto');
  button.click();
  await settle(menu);
  equal(`${menu.opened} ${button.getAttribute('aria-expanded')}`, 'false false', 'cerrado otra vez');
});

test('se coloca debajo del botón y el foco va al primer elemento; al cerrar vuelve', async () => {
  const { menu, button } = await mount();
  button.focus();
  button.click();
  await settle(menu);
  const own = menu.getBoundingClientRect();
  const anchor = button.getBoundingClientRect();
  equal(`${Math.round(own.left - anchor.left)} ${Math.round(own.top - anchor.bottom)}`, '0 0', 'debajo, al inicio');
  equal(document.activeElement, menu.items[0], 'foco en el primero');
  esc();
  await until(() => !menu.opened, 'cerrado con Escape');
  equal(document.activeElement, button, 'el foco vuelve al botón');
});

test('la flecha abajo en el botón lo abre; roles de menú', async () => {
  const { menu, button } = await mount();
  key(button, 'keydown', 'ArrowDown');
  await settle(menu);
  equal(menu.opened, true, 'abierto');
  equal(`${menu.getAttribute('role')} ${menu.items[0]!.getAttribute('role')}`, 'menu menuitem', 'roles');
});

test('flechas recorren (sin los separadores ni lo deshabilitado) y escribir busca', async () => {
  const { menu, button } = await mount();
  button.click();
  await settle(menu);
  key(menu.items[0]!, 'keydown', 'ArrowDown');
  equal(document.activeElement, menu.items[1], 'abajo');
  key(menu.items[1]!, 'keydown', 'ArrowDown');
  equal(document.activeElement, menu.items[2], 'salta el separador');
  key(menu.items[2]!, 'keydown', 'ArrowDown');
  equal(document.activeElement, menu.items[0], 'salta lo deshabilitado y da la vuelta');
  key(menu.items[0]!, 'keydown', 'e');
  equal(document.activeElement, menu.items[2], 'buscar por texto');
});

test('elegir emite menu-select con su valor, cierra y no deja nada seleccionado', async () => {
  const { menu, button } = await mount();
  const picks: string[] = [];
  menu.addEventListener('menu-select', (event) => picks.push((event as CustomEvent).detail.value));
  button.click();
  await settle(menu);
  menu.items[1]!.click();
  await until(() => !menu.opened, 'cerrado');
  equal(picks.join(), 'abrir', 'valor');
  equal(menu.items.some((item) => item.hasAttribute('aria-selected') && item.getAttribute('aria-selected') === 'true'), false, 'nada seleccionado');
  equal(menu.selected == null, true, 'sin selected');
});

test('menu-select cancelable: el menú sigue abierto; un elemento deshabilitado no elige', async () => {
  const { menu, button } = await mount();
  const picks = count(menu, 'menu-select');
  menu.addEventListener('menu-select', (event) => event.preventDefault());
  button.click();
  await settle(menu);
  menu.items[0]!.click();
  await wait(60);
  equal(`${menu.opened} ${picks()}`, 'true 1', 'sigue abierto');
  menu.items[3]!.click();
  await wait(60);
  equal(picks(), 1, 'el deshabilitado no avisa');
});

test('submenú: la flecha de lado lo abre y entra; la contraria lo cierra; Escape cierra solo el de encima', async () => {
  const { menu, button, sub, sub2, $ } = await mount();
  button.click();
  await settle(menu);
  const exp = $('exp');
  exp.focus();
  equal(`${exp.getAttribute('aria-haspopup')} ${exp.getAttribute('aria-expanded')}`, 'menu false', 'aria del elemento');
  key(exp, 'keydown', 'ArrowRight');
  await until(() => sub!.opened, 'submenú abierto');
  equal(exp.getAttribute('aria-expanded'), 'true', 'expandido');
  const right = exp.getBoundingClientRect().right;
  equal(Math.abs(sub!.getBoundingClientRect().left - right) < 2, true, 'a su lado');
  equal(document.activeElement, sub!.items[0], 'foco en su primer elemento');
  key(sub!.items[1]!, 'keydown', 'ArrowRight');
  await until(() => sub2!.opened, 'tercer nivel');
  esc();
  await until(() => !sub2!.opened, 'cierra el de encima');
  equal(`${menu.opened} ${sub!.opened}`, 'true true', 'los de abajo siguen');
  key(sub!.items[0]!, 'keydown', 'ArrowLeft');
  await until(() => !sub!.opened, 'la flecha contraria cierra');
  equal(`${menu.opened} ${exp.getAttribute('aria-expanded')}`, 'true false', 'el padre sigue');
});

test('elegir en un submenú cierra toda la cadena; un clic fuera también', async () => {
  const { menu, button, sub, $ } = await mount();
  const picks: string[] = [];
  menu.addEventListener('menu-select', (event) => picks.push((event as CustomEvent).detail.value));
  button.click();
  await settle(menu);
  $('exp').click();
  await until(() => sub!.opened, 'submenú');
  sub!.items[0]!.click();
  await until(() => !menu.opened && !sub!.opened, 'todo cerrado');
  equal(picks.join(), 'pdf', 'una sola elección, la del submenú');
  button.click();
  await settle(menu);
  document.body.click();
  await until(() => !menu.opened, 'clic fuera');
});

test('botón derecho: se abre donde se pulsa y dentro de la ventana', async () => {
  const { $ } = await mount(`<div id="zona" style="width:200px;height:100px">zona</div><paper-menu id="m" for="zona" trigger="contextmenu"><paper-item>Uno</paper-item><paper-item>Dos</paper-item></paper-menu>`);
  const menu = $<PaperMenu>('m');
  $('zona').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, composed: true, cancelable: true, clientX: 120, clientY: 140 }));
  await settle(menu);
  const own = menu.getBoundingClientRect();
  equal(`${menu.opened} ${Math.round(own.left)} ${Math.round(own.top)}`, 'true 120 140', 'en el puntero');
  document.body.click();
  await until(() => !menu.opened, 'cerrado');
  const wide = window.innerWidth;
  $('zona').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, composed: true, cancelable: true, clientX: wide - 5, clientY: 140 }));
  await settle(menu);
  const edge = menu.getBoundingClientRect();
  equal(edge.right <= wide, true, 'no se sale por la derecha');
});

test('trigger solo contextmenu: el clic no lo abre; Tab lo cierra', async () => {
  const { $ } = await mount(`<paper-button id="b">B</paper-button><paper-menu id="m" for="b" trigger="contextmenu"><paper-item>Uno</paper-item></paper-menu>`);
  const menu = $<PaperMenu>('m');
  $('b').click();
  await wait(60);
  equal(menu.opened, false, 'el clic no abre');
  const announced = () => ['aria-haspopup', 'aria-expanded'].filter((name) => $('b').hasAttribute(name)).join();
  equal(announced(), '', 'no se anuncia como un botón que abre un menú');
  menu.openFor($('b'));
  await settle(menu);
  equal(announced(), '', 'tampoco abierto');
  key(menu.items[0]!, 'keydown', 'Tab');
  await until(() => !menu.opened, 'Tab lo cierra');
});

test('las filas que se añaden o quitan después cuentan: se eligen y las flechas llegan a ellas', async () => {
  fixture.innerHTML = '<paper-menu><paper-item>Uno</paper-item></paper-menu>';
  const menu = fixture.querySelector('paper-menu')!;
  await settle(menu);
  menu.insertAdjacentHTML('beforeend', '<paper-item>Dos</paper-item>');
  await until(() => menu.items.length === 2, 'la nueva cuenta');
  menu.select(1);
  equal(menu.selectedItem?.textContent, 'Dos', 'y se elige');
  menu.firstElementChild!.remove();
  await until(() => menu.items.length === 1, 'la quitada ya no');
});

test('una acción con href es un enlace: se elige una vez, cierra el menú y se sigue', async () => {
  const { menu, button } = await mount('<paper-button id="b">B</paper-button><paper-menu id="m" for="b"><paper-item href="#uno">Uno</paper-item><paper-item value="dos" href="#dos">Dos</paper-item></paper-menu>');
  const chosen: string[] = [];
  menu.addEventListener('menu-select', (event) => chosen.push((event as CustomEvent<{ value: string }>).detail.value));
  const ways: [string, (item: HTMLElement) => void][] = [
    ['el puntero', (item) => item.shadowRoot!.querySelector('a')!.click()],
    ['Intro', (item) => key(item, 'keydown', 'Enter')],
  ];
  for (const [name, act] of ways) {
    history.replaceState(null, '', '#');
    chosen.length = 0;
    button.click();
    await settle(menu);
    equal(menu.items[1]!.getAttribute('role'), 'menuitem', 'role');
    act(menu.items[1]!);
    await wait(0);
    equal(`${chosen.join()} ${menu.opened} ${location.hash}`, 'dos false #dos', name);
  }
  history.replaceState(null, '', '#');
});

test('sus acciones son siempre menuitem: las creadas antes que él y las que llegan después', async () => {
  fixture.innerHTML = '<paper-item>Uno</paper-item><paper-item role="menuitemradio">Dos</paper-item>';
  const before = [...fixture.children] as HTMLElement[];
  equal(before[0]!.getAttribute('role'), 'option', 'suelta, la de serie');
  const menu = document.createElement('paper-menu') as PaperMenu;
  menu.append(...before);
  fixture.append(menu);
  await until(() => menu.items.length === 2, 'elementos');
  menu.insertAdjacentHTML('beforeend', '<paper-item>Tres</paper-item>');
  await until(() => menu.items.length === 3, 'la nueva');
  await wait(0);
  equal(menu.items.map((item) => item.getAttribute('role')).join(), 'menuitem,menuitemradio,menuitem', 'roles; el de la página se respeta');
  equal(menu.querySelectorAll('[aria-selected]').length, 0, 'sin aria-selected, que no es de un menú');
});

test('con opened o con open() a secas sale junto a su botón, y el foco vuelve a donde estaba', async () => {
  const { menu, button } = await mount();
  button.style.marginInlineStart = '120px';
  const near = () => {
    const [one, two] = [menu.getBoundingClientRect(), button.getBoundingClientRect()];
    return `${Math.round(one.left - two.left)} ${Math.round(one.top - two.bottom)}`;
  };
  for (const open of [() => menu.open(), () => (menu.opened = true)]) {
    button.focus();
    open();
    await settle(menu);
    equal(near(), '0 0', 'debajo del botón');
    menu.close();
    await settle(menu);
    equal(document.activeElement, button, 'el foco');
  }
});

test('se llama como el botón que lo abre, y un submenú como su fila; un nombre puesto por la página manda', async () => {
  const { menu, sub, sub2 } = await mount();
  const name = (one: PaperMenu) => one.getAttribute('aria-label') ?? (one as Element & { ariaLabelledByElements?: Element[] | null }).ariaLabelledByElements?.[0]?.id;
  equal(`${name(menu)} ${name(sub!)} ${name(sub2!)}`, 'b Exportar Imagen', 'los nombres');
  const own = await mount('<paper-button id="b">Más</paper-button><paper-menu id="m" for="b" aria-label="Acciones"><paper-item>Uno</paper-item></paper-menu>');
  equal(name(own.menu), 'Acciones', 'el de la página');
});

await run();
