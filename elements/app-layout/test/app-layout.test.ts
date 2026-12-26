/** Pruebas de `app-layout` en navegador. Se abren con `test/index.html`. */
import { LitElement } from 'lit';
import '../app-layout.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-item/paper-item.js';
import '../../paper-slider/paper-slider.js';
import '../../paper-icon-button/paper-icon-button.js';
import '../../paper-input/paper-input.js';
import '../../paper-menu-button/paper-menu-button.js';
import type { AppBox } from '../app-box.js';
import type { AppDrawer } from '../app-drawer.js';
import type { AppDrawerLayout } from '../app-drawer-layout.js';
import type { AppHeader } from '../app-header.js';
import type { AppHeaderLayout } from '../app-header-layout.js';
import { scroll } from '../helpers.js';
import { count, equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const byId = <T extends HTMLElement>(id: string) => fixture.querySelector<T>(`#${id}`)!;
const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

async function mount(markup: string): Promise<void> {
  fixture.innerHTML = markup;
  for (const element of fixture.querySelectorAll<HTMLElement>('*')) {
    if (element instanceof LitElement) await settle(element);
  }
  await frame();
}

/** Desplaza `target` y espera a que llegue el aviso. */
async function scrollTo(target: HTMLElement, top: number): Promise<void> {
  target.scrollTop = top;
  await new Promise((resolve) => target.addEventListener('scroll', resolve, { once: true }));
}

const pane = (header: string, height = 300) =>
  `<div id="pane" style="height: ${height}px; overflow: auto; position: relative">${header}<div style="height: 2000px"></div></div>`;

test('app-toolbar: fila de 64px; el título ocupa el sitio libre', async () => {
  await mount('<app-toolbar id="t" style="width: 400px"><button id="b">x</button><div main-title id="m">Título</div><div bottom-item id="s">abajo</div></app-toolbar>');
  const toolbar = byId('t');
  const style = getComputedStyle(toolbar);
  equal(`${toolbar.offsetHeight} ${style.display} ${style.alignItems}`, '64 flex center', 'fila centrada');
  equal(byId('m').offsetWidth > 300, true, 'el título se estira');
  equal(getComputedStyle(byId('s')).position, 'absolute', 'bottom-item pegado abajo');
});

test('app-header condenses: se encoge hasta la pieza fija y la deja arriba', async () => {
  await mount(
    pane(`<app-header id="h" condenses scroll-target="pane" threshold="50">
      <app-toolbar id="fija" sticky>fija</app-toolbar><app-toolbar>dos</app-toolbar><app-toolbar>tres</app-toolbar>
    </app-header>`),
  );
  const header = byId<AppHeader>('h');
  const target = byId('pane');
  await until(() => header._height === 192, 'medida');
  equal(`${header._dHeight} ${header.willCondense()}`, '128 true', 'puede encoger 128px');
  const triggered = count(header, 'threshold-triggered-changed');
  await scrollTo(target, 64);
  equal(`${header.style.transform} ${byId('fija').style.transform}`, 'translate3d(0px, -64px, 0px) translate3d(0px, 64px, 0px)', 'a medias');
  equal(`${header.getScrollState().progress} ${header.thresholdTriggered} ${header.hasAttribute('threshold-triggered')} ${triggered()}`, '0.5 true true 1', 'umbral');
  await scrollTo(target, 500);
  // Sin `fixed` se va entera (alto + 5); la fija la acompaña los 128px que encoge.
  equal(`${header.getScrollState().top} ${byId('fija').style.transform}`, '197 translate3d(0px, 128px, 0px)', 'encogida y fuera');
  await scrollTo(target, 0);
  equal(`${header.getScrollState().progress} ${header.thresholdTriggered}`, '0 false', 'de vuelta');
});

test('app-header fixed no se mueve; reveals vuelve al subir; disabled no reacciona', async () => {
  await mount(pane('<app-header id="h" fixed effects="waterfall" scroll-target="pane"><app-toolbar>uno</app-toolbar></app-header>'));
  const header = byId<AppHeader>('h');
  await until(() => header._height === 64, 'medida');
  equal(header.shadow, false, 'sin sombra arriba del todo');
  await scrollTo(byId('pane'), 300);
  equal(`${header.getScrollState().top} ${header.shadow} ${header.hasAttribute('shadow')}`, '0 true true', 'fija, con sombra (waterfall)');

  await mount(pane('<app-header id="h" reveals scroll-target="pane"><app-toolbar>uno</app-toolbar></app-header>'));
  const revealing = byId<AppHeader>('h');
  const target = byId('pane');
  await until(() => revealing._height === 64, 'medida');
  await scrollTo(target, 300);
  equal(revealing.getScrollState().top, 69, 'escondida (alto + 5)');
  await scrollTo(target, 260);
  equal(revealing.getScrollState().top, 0, 'vuelve al subir 40px');
  revealing.disabled = true;
  await settle(revealing);
  await scrollTo(target, 600);
  equal(`${revealing.getScrollState().top} ${revealing.hasAttribute('disabled')}`, '0 true', 'quieta mientras está desactivada');
});

test('efectos: waterfall, resize-title, blend-background y parallax; startsAt y endsAt', async () => {
  await mount(
    pane(`<app-header id="h" condenses scroll-target="pane" effects="waterfall resize-title blend-background parallax-background"
      effects-config='{"blend-background": {"startsAt": 0.5}}'>
      <app-toolbar><div condensed-title id="c" style="font-size: 20px">corto</div></app-toolbar>
      <app-toolbar></app-toolbar>
      <app-toolbar><div main-title id="m" style="font-size: 40px">largo</div></app-toolbar>
    </app-header>`),
  );
  const header = byId<AppHeader>('h');
  const target = byId('pane');
  await until(() => header._effectsRunFn.length === 4, 'cuatro efectos');
  const front = header.renderRoot.querySelector<HTMLElement>('#backgroundFrontLayer')!;
  const rear = header.renderRoot.querySelector<HTMLElement>('#backgroundRearLayer')!;
  equal(`${front.getAttribute('part')} ${rear.getAttribute('part')}`, 'background-front-layer background-rear-layer', 'capas con part');
  await scrollTo(target, 32);
  equal(`${front.style.opacity} ${rear.style.opacity}`, '1 0', 'el fundido empieza a la mitad (startsAt)');
  equal(byId('m').style.transform.includes('scale3d(0.875'), true, 'el título se encoge');
  await scrollTo(target, 96);
  equal(`${front.style.opacity} ${rear.style.opacity}`, '0.5 0.5', 'fundido a medias');
  equal(front.style.transform, 'translate3d(0px, 76.8px, 0px)', 'parallax 0.8');
  await scrollTo(target, 150);
  equal(`${byId('m').style.opacity} ${byId('c').style.opacity}`, '0 1', 'condensado: queda el título corto');
  const effect = header.createEffect('waterfall');
  equal(typeof effect.run, 'function', 'createEffect');
  let message = '';
  try {
    header.createEffect('no-existe');
  } catch (error) {
    message = (error as Error).name;
  }
  equal(message, 'ReferenceError', 'efecto desconocido');
  header.effects = 'material';
  await settle(header);
  await settle(header);
  equal(header.effects, 'waterfall resize-title blend-background parallax-background', 'material pone los cuatro');
});

test('scroll(): silent quita las transiciones de las cabeceras un fotograma', async () => {
  await mount(pane('<app-header id="h" scroll-target="pane"><app-toolbar>uno</app-toolbar></app-header>'));
  const header = byId<AppHeader>('h');
  scroll({ top: 120, behavior: 'silent', target: byId('pane') });
  equal(`${header.hasAttribute('silent-scroll')} ${byId('pane').scrollTop}`, 'true 120', 'durante');
  await frame();
  equal(header.hasAttribute('silent-scroll'), false, 'después');
});

test('app-drawer: abrir, cerrar con la capa y con Escape; eventos y atributos', async () => {
  await mount('<app-drawer id="d"><button id="b1">uno</button><button id="b2">dos</button></app-drawer>');
  const drawer = byId<AppDrawer>('d');
  await wait(250);
  const changed = count(drawer, 'opened-changed');
  const transitioned = count(drawer, 'app-drawer-transitioned');
  drawer.open();
  equal(`${drawer.opened} ${changed()}`, 'true 1', 'abre y avisa');
  await until(() => transitioned() === 1, 'terminó de abrir');
  equal(`${drawer.hasAttribute('opened')} ${document.body.style.overflow} ${document.activeElement?.id}`, 'true hidden b1', 'reflejo, página quieta, foco dentro');
  byId('b2').focus();
  key(byId('b2'), 'keydown', 'Tab');
  equal(document.activeElement?.id, 'b1', 'Tab en el último vuelve al primero');
  drawer.renderRoot.querySelector<HTMLElement>('#scrim')!.click();
  equal(drawer.opened, false, 'la capa cierra');
  await until(() => transitioned() === 2, 'terminó de cerrar');
  equal(document.body.style.overflow, '', 'la página se desplaza otra vez');
  drawer.toggle();
  await until(() => transitioned() === 3, 'abierto de nuevo');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
  equal(drawer.opened, false, 'Escape cierra');
  drawer.setAttribute('opened', '');
  equal(drawer.opened, true, 'desde el atributo');
  drawer.opened = false;
});

test('app-drawer: lado, ancho, persistent y arrastre', async () => {
  await mount('<app-drawer id="d" align="end" swipe-open style="--app-drawer-width: 300px"></app-drawer>');
  const drawer = byId<AppDrawer>('d');
  equal(`${drawer.position} ${drawer.getAttribute('position')} ${drawer.getWidth()}`, 'right right 300', 'a la derecha');
  drawer.dir = 'rtl';
  drawer.align = 'start';
  await settle(drawer);
  equal(drawer.position, 'right', 'start en rtl es la derecha');
  drawer.dir = '';
  drawer.align = 'left';
  await settle(drawer);
  await wait(250); // Termina de cambiar de lado.
  // Arrastrar desde el borde izquierdo abre.
  const pointer = (type: string, x: number, target: EventTarget = window) =>
    target.dispatchEvent(new PointerEvent(type, { pointerId: 3, clientX: x, clientY: 100, button: 0, bubbles: true, composed: true }));
  pointer('pointerdown', 5, drawer);
  for (let x = 20; x <= 200; x += 20) {
    pointer('pointermove', x);
    await wait(20);
  }
  const content = drawer.renderRoot.querySelector<HTMLElement>('#contentContainer')!;
  equal(content.style.transform.startsWith('translate3d(-'), true, 'sigue al dedo');
  await wait(150);
  pointer('pointerup', 200);
  equal(`${drawer.opened} ${content.style.transform}`, 'true ', 'abierto al soltar pasada la mitad');
  drawer.persistent = true;
  await settle(drawer);
  pointer('pointerdown', 200, drawer);
  pointer('pointermove', 20);
  equal(content.style.transform, '', 'persistent no se arrastra');
  pointer('pointerup', 20);
  equal(drawer.renderRoot.querySelector('#scrim')!.classList.contains('visible'), false, 'persistent sin capa');
});

test('app-drawer encaja: botón drawer-toggle, close-on-activate y deslizador dentro', async () => {
  await mount(`<button id="t" drawer-toggle="d">menú</button>
    <app-drawer id="d" close-on-activate>
      <paper-listbox id="l"><paper-item>uno</paper-item><paper-item id="dos">dos</paper-item></paper-listbox>
      <paper-slider id="s" value="50"></paper-slider>
    </app-drawer>`);
  const drawer = byId<AppDrawer>('d');
  byId('t').click();
  equal(drawer.opened, true, 'el botón de la página abre sin script');
  await wait(250);
  // Arrastrar el deslizador no mueve el cajón.
  const slider = byId('s');
  const rect = slider.getBoundingClientRect();
  slider.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 4, clientX: rect.left + 10, clientY: rect.top + 5, button: 0, bubbles: true, composed: true }));
  equal(drawer._track, null, 'el arrastre es del deslizador');
  window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 4 }));
  byId('dos').click();
  equal(drawer.opened, true, 'sigue abierto mientras elige');
  await until(() => !drawer.opened, 'se cierra al elegir');
  equal((byId('l') as unknown as { selected: unknown }).selected, 1, 'la lista eligió');
  byId('t').click();
  equal(drawer.opened, true, 'y vuelve a abrir');
  drawer.close();
});

test('app-drawer-layout: estrecho o ancho; el botón del cajón se oculta con sitio', async () => {
  await mount(`<app-drawer-layout id="l" force-narrow style="height: 300px">
      <app-drawer slot="drawer" id="d"><p>menú</p></app-drawer>
      <div><button id="t" drawer-toggle>menú</button><button id="otro" drawer-toggle="lejos">otro</button>contenido</div>
    </app-drawer-layout>`);
  const layout = byId<AppDrawerLayout>('l');
  const drawer = byId<AppDrawer>('d');
  await until(() => layout.narrow, 'estrecho');
  await frame();
  equal(`${layout.hasAttribute('narrow')} ${drawer.opened} ${drawer.persistent}`, 'true false false', 'cajón escondido');
  equal(getComputedStyle(byId('t')).display, 'inline-block', 'botón a la vista');
  byId('t').click();
  equal(drawer.opened, true, 'drawer-toggle abre');
  byId('t').click();
  equal(drawer.opened, false, 'y cierra');
  byId('otro').click();
  equal(drawer.opened, false, 'un botón de otro cajón no lo toca');

  const narrowChanged = count(layout, 'narrow-changed');
  layout.forceNarrow = false;
  layout.responsiveWidth = '10px';
  await until(() => !layout.narrow, 'ancho');
  await frame();
  const content = layout.renderRoot.querySelector<HTMLElement>('#contentContainer')!;
  equal(`${narrowChanged()} ${drawer.opened} ${drawer.persistent} ${getComputedStyle(content).marginLeft}`, '1 true true 256px', 'cajón fijo al lado');
  equal(`${getComputedStyle(byId('t')).display} ${getComputedStyle(byId('otro')).display}`, 'none inline-block', 'solo se oculta el suyo');
  byId('t').click();
  equal(drawer.opened, true, 'persistent no se cierra con el botón');

  layout.openedWhenNarrow = true;
  layout.forceNarrow = true;
  await until(() => layout.narrow, 'estrecho otra vez');
  await frame();
  equal(`${drawer.opened} ${drawer.persistent}`, 'true false', 'opened-when-narrow');
  drawer.close();
});

test('app-header-layout: el contenido empieza bajo la cabecera; región propia', async () => {
  await mount(`<app-header-layout id="l" style="height: 300px" has-scrolling-region>
      <app-header slot="header" id="h"><app-toolbar>uno</app-toolbar></app-header>
      <div style="height: 1000px">contenido</div>
    </app-header-layout>`);
  const layout = byId<AppHeaderLayout>('l');
  const header = byId<AppHeader>('h');
  const content = layout.renderRoot.querySelector<HTMLElement>('#contentContainer')!;
  await until(() => content.style.paddingTop === '64px', 'relleno');
  equal(`${header.scrollTarget === content} ${getComputedStyle(header).position}`, 'true absolute', 'se desplaza el contenido');
  header.fixed = true;
  await settle(header);
  layout.resetLayout();
  await until(() => content.style.marginTop === '64px', 'fija: margen');
  equal(content.style.paddingTop, '', 'sin relleno');
  layout.hasScrollingRegion = false;
  await settle(layout);
  await until(() => header.scrollTarget === document.documentElement, 'la página');
  equal(getComputedStyle(header).position, 'fixed', 'cabecera fija en la página');
  await until(() => header.style.left === `${layout.getBoundingClientRect().left}px`, 'mismo ancho que el contenedor');
});

test('layers-open: solo mientras hay algo abierto en el contenido; ni la barra ni un cajón fijo cuentan', async () => {
  const menu = (id: string) => `<paper-menu-button id="${id}" no-animations><paper-icon-button slot="dropdown-trigger" icon="menu" aria-label="Más"></paper-icon-button><paper-listbox slot="dropdown-content"><paper-item>Uno</paper-item></paper-listbox></paper-menu-button>`;
  await mount(`<app-header-layout id="l"><app-header slot="header"><app-toolbar>${menu('arriba')}</app-toolbar></app-header>
      <app-drawer-layout id="d" responsive-width="1px"><app-drawer slot="drawer" id="cajon">cajón</app-drawer>${menu('dentro')}</app-drawer-layout>
    </app-header-layout>`);
  const layers = () => [byId('l'), byId('d')].map((one) => one.hasAttribute('layers-open')).join(' ');
  await until(() => byId<AppDrawer>('cajon').opened, 'el cajón fijo, abierto');
  equal(layers(), 'false false', 'con el cajón fijo');
  const toggle = async (id: string, expected: string) => {
    const button = byId<HTMLElement & { opened: boolean }>(id);
    button.opened = true;
    await until(() => button.querySelector('paper-listbox')!.getBoundingClientRect().height > 0, `${id}: abierto`);
    equal(layers(), expected, `${id}: abierto`);
    button.opened = false;
    await until(() => layers() === 'false false', `${id}: cerrado`);
  };
  await toggle('arriba', 'false false');
  await toggle('dentro', 'true true');
  byId<HTMLElement & { opened: boolean }>('dentro').opened = true;
  await until(() => layers() === 'true true', 'abierto otra vez');
});

test('app-box: avance y fondo con parallax', async () => {
  await mount(`<div id="pane" style="height: 200px; overflow: auto; position: relative">
      <div style="height: 300px"></div>
      <app-box id="b" scroll-target="pane" effects="parallax-background" style="height: 100px">
        <div slot="background" style="height: 150px; background: red"></div>caja
      </app-box>
      <div style="height: 600px"></div>
    </div>`);
  const box = byId<AppBox>('b');
  await until(() => box._elementHeight === 100, 'medida');
  equal(`${box._elementTop} ${box.isOnScreen()}`, '300 false', 'fuera de la vista');
  await scrollTo(byId('pane'), 250);
  // Entra por abajo: arriba a 50px de la vista de 200.
  equal(`${box.isOnScreen()} ${box.getScrollState().progress}`, 'true 0.25', 'avance');
  const front = box.renderRoot.querySelector<HTMLElement>('#backgroundFrontLayer')!;
  equal(front.style.transform, 'translate3d(0px, 12.5px, 0px)', 'fondo desplazado (50px de sobra × 0.25)');
});

test('app-grid-style: columnas iguales y piezas que ocupan dos', async () => {
  await mount(`<div class="app-grid" style="width: 400px; --app-grid-columns: 4; --app-grid-gutter: 0px">
      <div id="a">a</div><div id="b" expandible style="--app-grid-expandible-item-columns: 2">b</div><div>c</div>
    </div>`);
  equal(`${Math.round(byId('a').offsetWidth)} ${Math.round(byId('b').offsetWidth)}`, '100 200', 'una y dos columnas');
});

test('app-drawer: Tab no sale desde un paper-input al final, ni con lo añadido después de abrir', async () => {
  await mount('<app-drawer id="d"><button id="b1">uno</button><paper-input id="campo" label="Nombre"></paper-input></app-drawer>');
  const drawer = byId<AppDrawer>('d');
  await wait(250);
  const transitioned = count(drawer, 'app-drawer-transitioned');
  drawer.open();
  await until(() => transitioned() === 1, 'abierto');
  const tab = (shiftKey = false) => {
    let active = document.activeElement!;
    while (active.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    return key(active, 'keydown', 'Tab', { shiftKey });
  };
  byId('campo').focus();
  equal(tab().defaultPrevented, true, 'retenido');
  equal(document.activeElement?.id, 'b1', 'vuelve al primero');
  tab(true);
  equal(document.activeElement?.id, 'campo', 'Mayús+Tab desde el primero va al último');
  drawer.insertAdjacentHTML('beforeend', '<button id="b3">tres</button>');
  equal(tab().defaultPrevented, false, 'el campo ya no es el último');
  byId('b3').focus();
  tab();
  equal(document.activeElement?.id, 'b1', 'lo añadido cuenta');
  drawer.close();
  await until(() => transitioned() === 2, 'cerrado');
});

test('app-header-layout con has-scrolling-region: si dentro no hay nada que enfocar, Tab llega al contenido', async () => {
  await mount('<div style="height:200px"><app-header-layout id="l" has-scrolling-region aria-label="Aviso"><app-header slot="header"><app-toolbar>Título</app-toolbar></app-header><div id="c">Texto</div></app-header-layout></div>');
  const content = byId('l').shadowRoot!.querySelector<HTMLElement>('#contentContainer')!;
  const says = () => ['tabindex', 'role', 'aria-label'].map((name) => content.getAttribute(name)).join();
  await frame();
  equal(says(), ',,', 'cabe');
  byId('c').style.height = '900px';
  await until(() => says() === '0,group,Aviso', `no cabe: ${says()}`);
  byId('l').insertAdjacentHTML('beforeend', '<button style="display:block">Uno</button>');
  await until(() => says() === ',,', `con un botón: ${says()}`);
  byId('l').lastElementChild!.remove();
  await until(() => says() === '0,group,Aviso', `sin él: ${says()}`);
  byId<AppHeaderLayout>('l').hasScrollingRegion = false;
  await until(() => says() === ',,', `se desplaza la página: ${says()}`);
});

test('app-drawer: al cerrarse, el foco vuelve a donde estaba; si ya se fue a otro sitio, no', async () => {
  await mount(`<button id="abre" drawer-toggle="cajon">Menú</button><button id="otro">Otro</button>
    <app-drawer id="cajon"><button id="dentro">Dentro</button></app-drawer>`);
  const drawer = byId<AppDrawer>('cajon');
  byId('abre').focus();
  byId('abre').click();
  await until(() => document.activeElement?.id === 'dentro', 'el foco entra');
  key(document.activeElement!, 'keydown', 'Escape');
  await until(() => document.activeElement?.id === 'abre', 'y vuelve');
  byId('abre').click();
  await until(() => document.activeElement?.id === 'dentro', 'entra otra vez');
  const done = count(drawer, 'app-drawer-transitioned');
  drawer.close();
  byId('otro').focus();
  await until(() => done() === 1, 'cerrado');
  equal(document.activeElement?.id, 'otro', 'no se lo quita a quien lo tiene');
});

test('app-drawer: con nombre es una región; sin él o con otro papel no se toca', async () => {
  fixture.innerHTML = '<app-drawer aria-label="Menú"></app-drawer><app-drawer></app-drawer><app-drawer role="navigation" aria-label="x"></app-drawer>';
  const roles = () => [...fixture.querySelectorAll('app-drawer')].map((one) => one.getAttribute('role')).join();
  await until(() => roles() === 'region,,navigation', 'los papeles');
});

await run();
