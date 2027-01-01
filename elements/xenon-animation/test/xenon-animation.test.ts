/** Pruebas de `xenon-animation` en navegador. Se abren con `test/index.html`. */
import '../xenon-animation.js';
import type { LitElement } from 'lit';
import '../../iron-icons/iron-icons.js';
import '../../iron-list/iron-list.js';
import '../../paper-avatar/paper-avatar.js';
import '../../paper-button/paper-button.js';
import '../../paper-card/paper-card.js';
import '../../paper-dropdown-menu/paper-dropdown-menu.js';
import '../../paper-fab/paper-fab.js';
import '../../paper-icon-button/paper-icon-button.js';
import '../../paper-input/paper-input.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-search/paper-search.js';
import '../../paper-tabs/paper-tabs.js';
import { count, equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

type Any = LitElement & Record<string, any>;
const get = (selector: string) => fixture.querySelector(selector) as Any;
const seen = (element: Element) => element.checkVisibility({ visibilityProperty: true });
/** Las animaciones que pone el elemento, sin las transiciones de lo que lleva dentro. */
const moving = (element: Element) => element.getAnimations({ subtree: true }).filter((one) => one.constructor === Animation && one.playState !== 'finished').length;
const still = (element: Element) => until(() => !element.hasAttribute('moving') && !element.querySelector('[leaving]') && !moving(element), 'se queda quieto');

async function mount(markup: string): Promise<Any> {
  fixture.innerHTML = markup;
  const element = fixture.firstElementChild as Any;
  await settle(element);
  await wait(30);
  return element;
}

const REVEAL = (attributes = '') => `<xenon-reveal duration="80" ${attributes}>
  <p id="cerrado">Tema</p>
  <paper-fab slot="trigger" icon="av:play-arrow" aria-label="Oír"></paper-fab>
  <div slot="panel"><p>Letra</p><paper-icon-button reveal-dismiss id="cierra" icon="close" aria-label="Cerrar"></paper-icon-button></div>
</xenon-reveal>`;
const BURST = (attributes = '') => `<xenon-burst duration="100" ${attributes}>
  <div><paper-button burst-to="1">Seguir</paper-button></div>
  <div><paper-input label="Correo" burst-focus></paper-input><paper-button id="atras" burst-to="0">Volver</paper-button></div>
</xenon-burst>`;
const ASSEMBLE = (attributes = '') => `<xenon-assemble duration="80" ${attributes}>
  <div id="a"><paper-avatar shared="quien" name="Ana Mora"></paper-avatar><p enter="slide-left">Uno</p><paper-button assemble-to="1">Ver</paper-button></div>
  <div id="b"><paper-avatar shared="quien" name="Ana Mora" size="80"></paper-avatar><p enter="pop">Dos</p><paper-button assemble-to="0" enter="up">Volver</paper-button></div>
</xenon-assemble>`;
const MORPH = (attributes = '') => `<xenon-morph duration="80" ${attributes} style="height: 300px">
  <paper-button morph-to="uno">Abrir</paper-button>
  <div slot="view" id="uno" style="inset: 40px"><paper-button morph-to="dos">Más</paper-button><paper-button class="vuelve" morph-dismiss>Volver</paper-button></div>
  <div slot="view" id="dos"><paper-button class="vuelve" morph-dismiss>Volver</paper-button></div>
</xenon-morph>`;
const FAN = (attributes = '') => `<xenon-fan duration="80" ${attributes} style="margin: 120px">
  <paper-fab slot="trigger" icon="add" aria-label="Añadir"></paper-fab>
  <paper-fab mini icon="mail" aria-label="Correo"></paper-fab><paper-fab mini icon="event" aria-label="Cita"></paper-fab>
</xenon-fan>`;
const SEND = (attributes = '') => `<xenon-send duration="100" ${attributes} style="height: 160px; --xenon-send-trigger-top: 80px"><p>Hola</p><paper-fab slot="trigger" icon="mail" aria-label="Enviar"></paper-fab></xenon-send>`;
const WIDEN = (attributes = '') => `<xenon-widen duration="60" ${attributes} style="width: 344px">
  ${['Lun', 'Mar', 'Mié'].map((day) => `<paper-card><paper-button widen-toggle>${day}</paper-button><div widen-scale="1.5">12°</div><div widen-detail>Lluvia</div></paper-card>`).join('')}
</xenon-widen>`;
const MERGE = (attributes = '') => `<xenon-merge duration="100" ${attributes}>
  <paper-card><paper-button merge-toggle>Juntar</paper-button></paper-card><paper-card>Dos</paper-card><paper-card>Tres</paper-card>
  <div slot="result"><paper-button id="separa" merge-toggle>Separar</paper-button></div>
</xenon-merge>`;

/* ------------------------------------------------------------ xenon-reveal */

test('xenon-reveal: el botón abre el panel, y reveal-dismiss lo cierra', async () => {
  const reveal = await mount(REVEAL());
  const events: boolean[] = [];
  reveal.addEventListener('opened-changed', (event) => events.push((event as CustomEvent).detail.value));
  const trigger = get('paper-fab');
  equal(`${trigger.getAttribute('aria-expanded')} ${seen(get('#cierra'))}`, 'false false', 'cerrado');
  trigger.click();
  await settle(reveal);
  equal(`${reveal['opened']} ${reveal.hasAttribute('moving')} ${trigger.getAttribute('aria-expanded')}`, 'true true true', 'se abre');
  await still(reveal);
  equal(`${seen(get('#cierra'))} ${seen(get('#cerrado'))} ${seen(trigger)}`, 'true false false', 'solo el panel');
  equal(reveal.matches(':focus-within') || document.activeElement === reveal, true, 'con el foco dentro');
  get('#cierra').click();
  await settle(reveal);
  await still(reveal);
  equal(`${seen(get('#cierra'))} ${seen(get('#cerrado'))} ${events.join()}`, 'false true true,false', 'como al principio');
  equal(document.activeElement, trigger, 'el foco vuelve al botón');
});

test('xenon-reveal: si se cierra a medias, vuelve desde donde esté', async () => {
  const reveal = await mount(REVEAL().replace('"80"', '"400"'));
  reveal['open']();
  await settle(reveal);
  await wait(120);
  const before = performance.now();
  reveal['close']();
  await settle(reveal);
  await still(reveal);
  equal(performance.now() - before < 330, true, `tarda lo recorrido: ${Math.round(performance.now() - before)} ms`);
  equal(seen(get('#cerrado')), true, 'cerrado');
});

test('xenon-reveal: con reveal-icon, el botón toma el icono de donde llega y lo devuelve', async () => {
  const reveal = await mount(REVEAL().replace('<p>Letra</p>', '<paper-icon-button reveal-icon icon="av:pause" aria-label="Pausa"></paper-icon-button>'));
  reveal['open']();
  await settle(reveal);
  equal(get('paper-fab')['icon'], 'av:pause', 'ya con su dibujo');
  await still(reveal);
  reveal['close']();
  await settle(reveal);
  await still(reveal);
  equal(get('paper-fab')['icon'], 'av:play-arrow', 'el suyo');
});

/* ------------------------------------------------------------- xenon-burst */

test('xenon-burst: burst-to cambia de vista bajo la onda, y el foco va a burst-focus', async () => {
  const burst = await mount(BURST());
  const changes = count(burst, 'selected-changed');
  const [first, second] = burst.children as unknown as [HTMLElement, HTMLElement];
  const button = get('[burst-to="1"]');
  button.focus();
  button.click();
  await settle(burst);
  equal(`${burst['selected']} ${changes()} ${seen(first)}`, '1 1 true', 'la vista espera a que la onda la tape');
  await until(() => seen(second), 'se descubre');
  equal(`${seen(first)} ${first.inert} ${second.inert}`, 'false true false', 'una sola');
  equal(document.activeElement, get('paper-input'), 'el foco, en el campo');
  await until(() => !burst.shadowRoot!.querySelector('#wave')!.getAnimations().length, 'la onda se va');
});

test('xenon-burst: a medias, una segunda elección gana y no quedan restos', async () => {
  const burst = await mount(BURST());
  burst['selected'] = 1;
  await wait(20);
  burst['selected'] = 0;
  await wait(20);
  burst['selected'] = 1;
  await until(() => seen(burst.children[1]!) && !burst.shadowRoot!.querySelector('#wave')!.getAnimations().length, 'acaba');
  equal(seen(burst.children[0]!), false, 'la primera no se ve');
});

/* ---------------------------------------------------------- xenon-assemble */

test('xenon-assemble: la vieja se retira, lo compartido viaja y el foco pasa a la nueva', async () => {
  const assemble = await mount(ASSEMBLE());
  const button = get('[assemble-to="1"]');
  button.focus();
  button.click();
  await settle(assemble);
  await wait(10);
  equal(`${get('#a').hasAttribute('leaving')} ${seen(get('#a'))} ${seen(get('#b'))}`, 'true true true', 'las dos mientras dura');
  equal(get('#b paper-avatar').getAnimations().some((one: Animation) => (one.effect as KeyframeEffect).getKeyframes().some((frame) => 'transform' in frame)), true, 'el retrato viaja');
  await still(assemble);
  equal(`${seen(get('#a'))} ${seen(get('#b'))} ${get('#a').inert}`, 'false true true', 'queda una');
  equal(document.activeElement, get('#b'), 'con el foco');
});

for (const way of ['left', 'right', 'up', 'pop', 'slide-left', 'slide-right', 'drop', 'unroll', 'fade', 'fold']) {
  test(`xenon-assemble: enter="${way}" llega, se va y no deja nada puesto`, async () => {
    const assemble = await mount(`<xenon-assemble duration="60"><div><p enter="${way}">Uno</p></div><div><p enter="${way}">Dos</p></div></xenon-assemble>`);
    const [one, two] = [...fixture.querySelectorAll('p')] as unknown as [HTMLElement, HTMLElement];
    const look = (element: HTMLElement) => { const { opacity, clipPath, translate, scale, transform } = getComputedStyle(element); return [opacity, clipPath, translate, scale, transform].join(' '); };
    const before = look(one);
    assemble['selected'] = 1;
    await settle(assemble);
    await wait(10);
    equal(one.getAnimations().length > 0 && two.getAnimations().length > 0, true, 'se mueven las dos');
    await still(assemble);
    equal(look(two), before, 'la nueva, en su sitio');
    assemble['selected'] = 0;
    await settle(assemble);
    await still(assemble);
    equal(`${look(one)} ${seen(one)} ${seen(two)}`, `${before} true false`, 'y vuelta');
  });
}

test('xenon-assemble: fold pliega solo la tarjeta cuyo shared está en la otra vista', async () => {
  const card = (name: string) => `<paper-card enter="fold" style="display: block"><paper-avatar shared="${name}" name="${name}"></paper-avatar> ${name}</paper-card>`;
  const assemble = await mount(`<xenon-assemble duration="80"><div>${card('ana')}${card('luis')}</div><div><paper-avatar shared="luis" name="luis" size="80"></paper-avatar></div></xenon-assemble>`);
  const [ana, luis] = [...fixture.querySelectorAll('paper-card')];
  const what = (one: Element) => [...new Set(one.getAnimations().flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes().flatMap((frame) => Object.keys(frame))))].filter((name) => /clipPath|translate/.test(name)).join();
  assemble['selected'] = 1;
  await settle(assemble);
  await wait(10);
  equal(`${what(ana!)} ${what(luis!)}`, 'translate clipPath', 'una cae y otra se pliega');
  await still(assemble);
});

test('xenon-assemble: cambiar de idea a medias acaba en la última', async () => {
  const assemble = await mount(ASSEMBLE());
  for (const to of [1, 0, 1]) {
    assemble['selected'] = to;
    await wait(15);
  }
  await still(assemble);
  equal(`${seen(get('#a'))} ${seen(get('#b'))}`, 'false true', 'la segunda');
});

/* ------------------------------------------------------------- xenon-morph */

test('xenon-morph: abre desde lo pulsado, encadena vistas y vuelve paso a paso', async () => {
  const morph = await mount(MORPH());
  const values: string[] = [];
  morph.addEventListener('selected-changed', (event) => values.push((event as CustomEvent).detail.value));
  const opener = get('[morph-to="uno"]');
  opener.click();
  await settle(morph);
  await still(morph);
  equal(`${seen(get('#uno'))} ${morph.shadowRoot!.querySelector<HTMLElement>('#base')!.inert} ${document.activeElement === get('#uno')}`, 'true true true', 'la vista, con el foco');
  get('[morph-to="dos"]').click();
  await settle(morph);
  await still(morph);
  equal(`${seen(get('#dos'))} ${get('#uno').inert}`, 'true true', 'otra encima');
  get('#dos .vuelve').click();
  await settle(morph);
  await still(morph);
  equal(`${seen(get('#dos'))} ${seen(get('#uno'))} ${get('#uno').inert}`, 'false true false', 'a la anterior');
  equal(document.activeElement, get('[morph-to="dos"]'), 'el foco, a quien la abrió');
  key(get('[morph-to="dos"]'), 'keydown', 'Escape');
  await settle(morph);
  await still(morph);
  equal(`${seen(get('#uno'))} ${document.activeElement === opener} ${values.join()}`, 'false true uno,dos,uno,', 'y a la de partida');
});

test('xenon-morph: pulsar fuera vuelve; con no-cancel-on-outside-click, no', async () => {
  const morph = await mount(MORPH());
  for (const stays of [true, false]) {
    morph.toggleAttribute('no-cancel-on-outside-click', stays);
    morph['selected'] = 'uno';
    await settle(morph);
    await still(morph);
    morph.shadowRoot!.querySelector<HTMLElement>('#scrim')!.click();
    await settle(morph);
    await still(morph);
    equal(morph['selected'], stays ? 'uno' : '', `con el atributo ${stays}`);
  }
});

/* --------------------------------------------------------------- xenon-fan */

test('xenon-fan: suelta los botones en su ángulo y vuelve al elegir uno, pulsar fuera o repetir', async () => {
  const fan = await mount(FAN());
  const [trigger, mail, event] = [...fixture.querySelectorAll('paper-fab')] as unknown as [Any, Any, Any];
  equal(`${seen(mail)} ${mail.inert} ${trigger.getAttribute('aria-expanded')}`, 'false true false', 'cerrado');
  for (const close of [() => mail.click(), () => document.body.click(), () => trigger.click()]) {
    trigger.click();
    await settle(fan);
    await still(fan);
    const centre = (one: Element) => { const box = one.getBoundingClientRect(); return [box.left + box.width / 2, box.top + box.height / 2] as const; };
    const [x, y] = centre(trigger);
    equal(`${[mail, event].map((one) => centre(one).map((at, i) => Math.round(at - [x, y][i]!)).join('/')).join(' ')} ${trigger['icon']}`, '0/-68 -68/0 close', 'uno arriba y otro a la izquierda');
    close();
    await settle(fan);
    await still(fan);
    equal(`${fan['opened']} ${seen(mail)}`, 'false false', 'cerrado otra vez');
    await until(() => trigger['icon'] === 'add', 'con su icono');
  }
});

/* -------------------------------------------------------------- xenon-send */

test('xenon-send: una vuelta y termina, y lo anuncia', async () => {
  const send = await mount(SEND('sent-label="Mensaje enviado"'));
  const sends = count(send, 'send');
  get('paper-fab').click();
  await settle(send);
  get('paper-fab').click();
  equal(`${send['sending']} ${sends()}`, 'true 1', 'mientras vuela, otra pulsación no cuenta');
  await until(() => send['sent'], 'enviado');
  await settle(send);
  equal(`${send['sending']} ${send.shadowRoot!.querySelector('[role=status]')!.textContent}`, 'false Mensaje enviado', 'se dice');
});

test('xenon-send: con preventDefault sigue volando hasta que se pone sent', async () => {
  const send = await mount(SEND());
  send.addEventListener('send', (event) => event.preventDefault());
  get('paper-fab').click();
  await wait(260);
  equal(`${send['sending']} ${send['sent']} ${moving(send.shadowRoot!.querySelector('#plane')!) > 0}`, 'true false true', 'va por la tercera');
  send['sent'] = true;
  await until(() => !send['sending'], 'termina');
  await until(() => !moving(send.shadowRoot!.querySelector('#plane')!), 'el avión se guarda');
  equal(send['sent'], true, 'enviado');
});

test('xenon-send: el visto cae sobre el botón, también si nace enviado o lo pone la página', async () => {
  for (const attributes of ['sent', '']) {
    const send = await mount(SEND(attributes));
    send['sent'] = true;
    await settle(send);
    await wait(60);
    const [done, button] = [send.shadowRoot!.querySelector('#done')!, get('paper-fab')].map((one) => one.getBoundingClientRect());
    equal([done!.left - button!.left, done!.top - button!.top, done!.width].map(Math.round).join(), `0,0,${Math.round(button!.width)}`, attributes || 'desde la página');
  }
});

/* ----------------------------------------------- xenon-cascade, xenon-settle */

test('xenon-cascade: empieza al verse, mueve las filas de su lista y play() la repite', async () => {
  fixture.innerHTML = '<div style="height: 200vh"></div><xenon-cascade duration="60"><paper-listbox aria-label="Lista"><paper-item>Uno</paper-item><paper-item>Dos</paper-item></paper-listbox></xenon-cascade>';
  const cascade = get('xenon-cascade');
  const ends = count(cascade, 'cascade-end');
  await wait(150);
  equal(`${cascade.hasAttribute('seen')} ${ends()}`, 'false 0', 'aún no se ve');
  cascade.scrollIntoView();
  await until(() => ends() === 1, 'cae');
  cascade['play']();
  equal([...fixture.querySelectorAll('paper-item')].map((one) => one.getAnimations().length).join(), '1,1', 'cada fila, la suya');
  await until(() => ends() === 2, 'otra vez');
  scrollTo(0, 0);
});

test('xenon-settle: cada pieza se asienta al llegar a ella, una vez; con repeat, cada vez que se baja', async () => {
  for (const repeat of [false, true]) {
    fixture.innerHTML = `<xenon-settle duration="40" ${repeat ? 'repeat' : ''}><p>Uno</p><p style="margin-top: 200vh">Dos</p></xenon-settle>`;
    const list = get('xenon-settle');
    const settled: string[] = [];
    list.addEventListener('settle', (event) => settled.push((event as CustomEvent).detail.item.textContent));
    await until(() => settled.join() === 'Uno', 'la primera');
    const last = list.lastElementChild as HTMLElement;
    equal(getComputedStyle(last).opacity, '0', 'la otra espera');
    last.scrollIntoView();
    await until(() => settled.join() === 'Uno,Dos', 'la segunda');
    equal(getComputedStyle(last).opacity, '1', 'a la vista');
    scrollTo(0, 0);
    if (repeat) await until(() => !last.hasAttribute('settled'), 'se prepara para otra');
    else {
      await wait(120);
      equal(last.hasAttribute('settled'), true, 'ya no se mueve');
    }
  }
});

/* -------------------------------------------------------------- xenon-widen */

test('xenon-widen: ensancha la pulsada, enseña su detalle y otra vez la devuelve', async () => {
  const widen = await mount(WIDEN());
  const cards = [...fixture.querySelectorAll('paper-card')] as HTMLElement[];
  const buttons = [...fixture.querySelectorAll('paper-button')] as HTMLElement[];
  const detail = cards[1]!.querySelector<HTMLElement>('[widen-detail]')!;
  const widths = () => cards.map((one) => Math.round(one.getBoundingClientRect().width)).join();
  equal(`${widths()} ${seen(detail)}`, '112,112,112 false', 'iguales');
  buttons[1]!.click();
  await settle(widen);
  await wait(140);
  equal(`${widths()} ${seen(detail)} ${buttons.map((one) => one.getAttribute('aria-expanded')).join()}`, '76,183,76 true false,true,false', 'ancha la segunda');
  buttons[1]!.click();
  await settle(widen);
  await wait(140);
  equal(`${widths()} ${widen['selected']} ${seen(detail)}`, '112,112,112 -1 false', 'como antes');
});

/* -------------------------------------------------------------- xenon-merge */

test('xenon-merge: junta las tarjetas en la hoja y las separa, con el foco detrás', async () => {
  const merge = await mount(MERGE());
  const values: boolean[] = [];
  merge.addEventListener('merged-changed', (event) => values.push((event as CustomEvent).detail.value));
  const opener = get('paper-card paper-button');
  opener.focus();
  opener.click();
  await settle(merge);
  await still(merge);
  equal(`${seen(opener)} ${seen(get('#separa'))} ${document.activeElement === get('[slot=result]')}`, 'false true true', 'la hoja');
  get('#separa').focus();
  get('#separa').click();
  await settle(merge);
  await still(merge);
  equal(`${seen(opener)} ${seen(get('#separa'))} ${document.activeElement === opener} ${values.join()}`, 'true false true true,false', 'separadas');
});

/* ----------------------------------------------------------- lo que es de todos */

/** Lo abierto, y cómo se abre: nombre, marcado, abre, si está abierto. */
const ESCAPE: Array<[tag: string, markup: (attributes?: string) => string, open: () => void, isOpen: (one: Any) => boolean]> = [
  ['xenon-reveal', REVEAL, () => get('paper-fab').click(), (one) => one['opened']],
  ['xenon-burst', BURST, () => get('[burst-to="1"]').click(), (one) => one['selected'] === 1],
  ['xenon-morph', MORPH, () => get('[morph-to="uno"]').click(), (one) => one['selected'] === 'uno'],
  ['xenon-fan', FAN, () => get('paper-fab').click(), (one) => one['opened']],
  ['xenon-widen', WIDEN, () => get('[widen-toggle]').click(), (one) => one['selected'] === 0],
  ['xenon-merge', MERGE, () => get('[merge-toggle]').click(), (one) => one['merged']],
];

for (const [tag, markup, open, isOpen] of ESCAPE) {
  test(`${tag}: Escape vuelve; con no-escape, no`, async () => {
    for (const attributes of ['no-escape', '']) {
      const element = await mount(markup(attributes));
      open();
      await settle(element);
      await wait(200);
      const inside = [...element.querySelectorAll<HTMLElement>('paper-button, paper-icon-button, paper-fab, paper-input')].find(seen)!;
      const event = key(inside, 'keydown', 'Escape');
      await settle(element);
      equal(`${isOpen(element)} ${event.defaultPrevented}`, attributes ? 'true false' : 'false true', attributes || 'de serie');
      await wait(200);
    }
  });
}

test('lo que nace abierto está abierto sin animarse, sin avisar y sin quitar el foco', async () => {
  const cases: Array<[string, string, () => boolean]> = [
    ['xenon-reveal', REVEAL('opened'), () => seen(get('#cierra')) && !seen(get('#cerrado')) && getComputedStyle(get('xenon-reveal').shadowRoot!.querySelector('#panel')!).backgroundColor === getComputedStyle(get('paper-fab')).backgroundColor],
    ['xenon-burst', BURST('selected="1"'), () => seen(get('#atras')) && !seen(get('[burst-to="1"]'))],
    ['xenon-assemble', ASSEMBLE('selected="1"'), () => seen(get('#b')) && !seen(get('#a'))],
    ['xenon-morph', MORPH('selected="uno"'), () => seen(get('#uno')) && !get('#uno').inert],
    ['xenon-fan', FAN('opened'), () => seen(fixture.querySelectorAll('paper-fab')[1]!) && get('paper-fab')['icon'] === 'close'],
    ['xenon-widen', WIDEN('selected="1"'), () => seen(fixture.querySelectorAll('[widen-detail]')[1]!)],
    ['xenon-merge', MERGE('merged'), () => seen(get('#separa'))],
  ];
  for (const [tag, markup, open] of cases) {
    const heard: string[] = [];
    const hear = (event: Event) => heard.push(event.type);
    const NAMES = ['opened-changed', 'selected-changed', 'merged-changed'];
    for (const name of NAMES) fixture.addEventListener(name, hear, true);
    fixture.innerHTML = `<button id="antes">Antes</button>${markup}`;
    get('#antes').focus();
    const element = get(tag);
    await settle(element);
    equal(moving(element) || element.hasAttribute('moving'), false, `${tag}: quieto`);
    await wait(180);
    equal(`${open()} ${document.activeElement === get('#antes')} ${heard.length}`, 'true true 0', `${tag}: abierto, el foco donde estaba y sin avisos`);
    for (const name of NAMES) fixture.removeEventListener(name, hear, true);
  }
});

test('uno dentro de otro: cada botón y cada Escape son del suyo', async () => {
  const burst = await mount(`<xenon-burst duration="60"><div><paper-button burst-to="1">Seguir</paper-button></div><div>${MORPH()}${MERGE()}</div></xenon-burst>`);
  get('[burst-to="1"]').click();
  await until(() => seen(get('xenon-morph')), 'la segunda vista');
  get('[morph-to="uno"]').click();
  await settle(get('xenon-morph'));
  await still(get('xenon-morph'));
  key(get('#uno'), 'keydown', 'Escape');
  await settle(get('xenon-morph'));
  await still(get('xenon-morph'));
  equal(`${get('xenon-morph')['selected']}|${burst['selected']}`, '|1', 'el primero cierra solo el de dentro');
  key(get('[morph-to="uno"]'), 'keydown', 'Escape');
  await settle(burst);
  equal(burst['selected'], 0, 'el segundo, el de fuera');
});

test('un menú abierto dentro se cierra con su Escape, y la vista sigue', async () => {
  const burst = await mount('<xenon-burst duration="60"><div><paper-button burst-to="1">Seguir</paper-button></div><div><paper-dropdown-menu label="Color" no-animations><paper-listbox slot="dropdown-content"><paper-item>Uno</paper-item><paper-item>Dos</paper-item></paper-listbox></paper-dropdown-menu></div></xenon-burst>');
  get('[burst-to="1"]').click();
  const menu = get('paper-dropdown-menu');
  await until(() => seen(menu), 'la vista');
  menu['open']();
  await until(() => seen(get('paper-item')), 'el menú');
  key(get('paper-item'), 'keydown', 'Escape');
  await until(() => !menu['opened'], 'el menú se cierra');
  equal(burst['selected'], 1, 'la vista sigue');
});

test('quitarlos de la página a medias no deja nada en marcha ni errores', async () => {
  const errors: string[] = [];
  const hear = (event: Event) => errors.push((event as PromiseRejectionEvent).reason ?? (event as ErrorEvent).message);
  addEventListener('unhandledrejection', hear);
  addEventListener('error', hear);
  for (const [, markup, open] of [...ESCAPE, ['', SEND, () => get('paper-fab').click()], ['', ASSEMBLE, () => get('[assemble-to="1"]').click()]] as typeof ESCAPE) {
    const element = await mount(markup());
    open();
    await wait(20);
    element.remove();
    await wait(140);
  }
  document.body.click();
  removeEventListener('unhandledrejection', hear);
  removeEventListener('error', hear);
  equal(errors.join(' · '), '', 'sin errores');
});

await run();
