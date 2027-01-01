/**
 * Un ejemplo de cada elemento que se puede usar, con su contenido, y las
 * variantes que se dibujan de otra manera. Lo recorren las pruebas que valen
 * para todos: accesibilidad y dibujo. Un elemento nuevo se añade aquí.
 */
import type { LitElement } from 'lit';
import { fixture, settle, wait } from '../../test-support/harness.js';
import '../../app-layout/app-layout.js';
import '../../font-roboto-local/roboto.js';
import '../../iron-autogrow-textarea/iron-autogrow-textarea.js';
import '../../iron-icons/iron-icons.js';
import '../../iron-list/iron-list.js';
import '../../iron-pages/iron-pages.js';
import '../../iron-paginate/iron-paginate.js';
import '../../paper-app-bar/paper-app-bar.js';
import '../../paper-autocomplete/paper-autocomplete.js';
import '../../paper-avatar/paper-avatar.js';
import '../../paper-badge/paper-badge.js';
import '../../paper-bottom-sheet/paper-bottom-sheet.js';
import '../../paper-button/paper-button.js';
import '../../paper-card/paper-card.js';
import '../../paper-card-stack/paper-card-stack.js';
import '../../paper-carousel/paper-carousel.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-chip/paper-chip.js';
import '../../paper-color-picker/paper-color-picker.js';
import '../../paper-date-picker/paper-calendar.js';
import '../../paper-date-picker/paper-date-picker-range.js';
import '../../paper-country-picker/paper-country-picker.js';
import '../../paper-date-picker/paper-date-picker.js';
import '../../paper-dialog/paper-dialog.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-light.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-multi.js';
import '../../paper-dropdown-menu/paper-dropdown-menu.js';
import '../../paper-expansion-panel/paper-accordion.js';
import '../../paper-expansion-panel/paper-expansion-panel.js';
import '../../paper-fab/paper-fab.js';
import '../../paper-icon-button/paper-icon-button.js';
import '../../paper-input/paper-input.js';
import '../../paper-input/paper-textarea.js';
import '../../paper-item/paper-icon-item.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-menu/paper-menu.js';
import '../../paper-menu-button/paper-menu-button.js';
import '../../paper-navigation-bar/paper-navigation-bar.js';
import '../../paper-navigation-drawer/paper-navigation-drawer.js';
import '../../paper-navigation-item/paper-navigation-item.js';
import '../../paper-navigation-rail/paper-navigation-rail.js';
import '../../paper-page-indicator/paper-page-indicator.js';
import '../../paper-paginator/paper-paginator.js';
import '../../paper-progress/paper-progress.js';
import '../../paper-radio-button/paper-radio-button.js';
import '../../paper-radio-group/paper-radio-group.js';
import '../../paper-search/paper-search.js';
import '../../paper-segment/paper-segment.js';
import '../../paper-segmented-button/paper-segmented-button.js';
import '../../paper-side-sheet/paper-side-sheet.js';
import '../../paper-slider/paper-slider-range.js';
import '../../paper-slider/paper-slider.js';
import '../../paper-snackbar/paper-snackbar.js';
import '../../paper-spinner/paper-spinner.js';
import '../../paper-stepper/paper-stepper.js';
import '../../paper-swatch-picker/paper-swatch-picker.js';
import '../../paper-table/paper-table.js';
import '../../paper-tabs/paper-tabs.js';
import '../../paper-timepicker/paper-timepicker.js';
import '../../paper-toast/paper-toast.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import '../../paper-tooltip/paper-tooltip.js';
import '../../paper-tree/paper-tree.js';
import '../../xenon-animation/xenon-animation.js';

export const ITEMS = '<paper-item value="1">Uno</paper-item><paper-item value="2">Dos</paper-item><paper-item value="3">Tres</paper-item>';
const DESTINATIONS =
  '<paper-navigation-item icon="home">Inicio</paper-navigation-item><paper-navigation-item icon="search" badge="3">Buscar</paper-navigation-item><paper-navigation-item icon="settings">Ajustes</paper-navigation-item>';
const TREE =
  '<paper-tree-node label="Carpeta" value="c"><paper-tree-node label="Hoja" value="h"></paper-tree-node></paper-tree-node><paper-tree-node label="Otra" value="o"></paper-tree-node>';
const STEPS = '<paper-step label="Uno">a</paper-step><paper-step label="Dos">b</paper-step><paper-step label="Tres">c</paper-step>';
const PAGES = '<iron-pages id="p" selected="0"><div>1</div><div>2</div><div>3</div></iron-pages>';
export const TABS = '<paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab><paper-tab>Tres</paper-tab>';
const SEGMENTS = '<paper-segment value="1">Día</paper-segment><paper-segment value="2">Semana</paper-segment><paper-segment value="3">Mes</paper-segment>';

export const MARKUP: Record<string, string> = {
  'paper-app-bar': '<paper-app-bar><paper-icon-button slot="leading" icon="arrow-back" aria-label="Volver"></paper-icon-button><span>Mensaje</span></paper-app-bar>',
  'paper-autocomplete': `<paper-autocomplete label="Cliente">${ITEMS}</paper-autocomplete>`,
  'paper-avatar': '<paper-avatar name="Ana Mora"></paper-avatar>',
  'paper-button': '<paper-button>Guardar<paper-tooltip>Guarda el documento</paper-tooltip></paper-button>',
  'paper-calendar': '<paper-calendar value="2026-12-04"></paper-calendar>',
  'paper-card-stack': '<paper-card-stack style="height:200px"><paper-card heading="A">a</paper-card><paper-card heading="B">b</paper-card></paper-card-stack>',
  'paper-carousel': '<paper-carousel style="height:150px"><paper-card>a</paper-card><paper-card>b</paper-card><paper-card>c</paper-card></paper-carousel>',
  'paper-checkbox': '<paper-checkbox>Acepto</paper-checkbox>',
  'paper-chip': '<paper-chip>Rojo</paper-chip>',
  'paper-chip que se quita': '<paper-chip removable color="#c62828">Rojo</paper-chip>',
  'paper-color-picker': '<paper-color-picker value="#3f51b5" alpha></paper-color-picker>',
  'paper-color-picker con rueda': '<paper-color-picker value="#3f51b5" alpha color-wheel></paper-color-picker>',
  'paper-country-picker': '<paper-country-picker label="País" value="CR"></paper-country-picker>',
  'paper-date-picker': '<paper-date-picker label="Fecha" value="2026-12-04"></paper-date-picker>',
  'paper-date-picker-range': '<paper-date-picker-range label="Fechas"></paper-date-picker-range>',
  'paper-date-picker-range fijo': '<paper-date-picker-range inline value="2026-12-04/2026-12-11"></paper-date-picker-range>',
  'paper-dropdown-menu': `<paper-dropdown-menu label="Color"><paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox></paper-dropdown-menu>`,
  'paper-dropdown-menu-light': `<paper-dropdown-menu-light label="Color"><paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox></paper-dropdown-menu-light>`,
  'paper-dropdown-menu-multi': `<paper-dropdown-menu-multi label="Color"><paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox></paper-dropdown-menu-multi>`,
  'paper-expansion-panel': '<paper-expansion-panel heading="Detalles" opened>Texto</paper-expansion-panel>',
  'paper-accordion': '<paper-accordion><paper-expansion-panel heading="Uno">a</paper-expansion-panel><paper-expansion-panel heading="Dos">b</paper-expansion-panel></paper-accordion>',
  'paper-fab': '<paper-fab icon="add" aria-label="Nuevo"></paper-fab>',
  'paper-icon-button': '<paper-icon-button icon="menu" alt="Menú"></paper-icon-button>',
  'paper-input': '<paper-input label="Nombre" char-counter maxlength="20"></paper-input>',
  'paper-input con borde': '<paper-input label="Nombre" outlined></paper-input>',
  'paper-textarea': '<paper-textarea label="Notas"></paper-textarea>',
  'paper-listbox': `<paper-listbox aria-label="Lista" selected="0">${ITEMS}</paper-listbox>`,
  'paper-listbox multi': `<paper-listbox aria-label="Lista" multi>${ITEMS}</paper-listbox>`,
  'paper-menu-button': `<paper-menu-button><paper-icon-button slot="dropdown-trigger" icon="more-vert" aria-label="Más"></paper-icon-button><paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox></paper-menu-button>`,
  'paper-navigation-bar': `<paper-navigation-bar aria-label="Principal" selected="0">${DESTINATIONS}</paper-navigation-bar>`,
  'paper-navigation-rail': `<paper-navigation-rail aria-label="Principal" selected="0" style="height:300px">${DESTINATIONS}</paper-navigation-rail>`,
  'paper-navigation-drawer': `<paper-navigation-drawer aria-label="Correo" selected="0">${DESTINATIONS}</paper-navigation-drawer>`,
  'paper-page-indicator': `${PAGES}<paper-page-indicator for="p"></paper-page-indicator>`,
  'paper-paginator': '<iron-paginate id="datos" page-size="2"></iron-paginate><paper-paginator for="datos" page-sizes="2, 4" first-last></paper-paginator>',
  'paper-progress': '<paper-progress value="30" aria-label="Subida"></paper-progress>',
  'paper-radio-group': '<paper-radio-group aria-label="Talla" selected="s"><paper-radio-button name="s">S</paper-radio-button><paper-radio-button name="m">M</paper-radio-button></paper-radio-group>',
  'paper-search': `<paper-search placeholder="Buscar">${ITEMS}</paper-search>`,
  'paper-segmented-button': `<paper-segmented-button aria-label="Vista" selected="1">${SEGMENTS}</paper-segmented-button>`,
  'paper-segmented-button multi': `<paper-segmented-button aria-label="Vista" multi>${SEGMENTS}</paper-segmented-button>`,
  'paper-slider': '<paper-slider aria-label="Volumen" value="20" editable></paper-slider>',
  'paper-slider-range': '<paper-slider-range aria-label="Precio" value-min="20" value-max="60"></paper-slider-range>',
  'paper-stepper': `<paper-stepper>${STEPS}</paper-stepper>`,
  'paper-stepper vertical': `<paper-stepper vertical>${STEPS}</paper-stepper>`,
  'paper-swatch-picker': '<paper-swatch-picker label="Color"></paper-swatch-picker>',
  'paper-swatch-picker con la vista propia': '<paper-swatch-picker label="Color" inline view="custom" storage-key=""></paper-swatch-picker>',
  'paper-table': '<paper-table multi row-key="id" select-by="checkbox" style="height:200px"><paper-column key="id" label="N.º" sortable></paper-column><paper-column key="nombre" label="Nombre"></paper-column></paper-table>',
  'paper-table de otra pieza': '<iron-paginate id="datos" page-size="5"></iron-paginate><paper-table from="datos" row-key="id" style="height:200px"><paper-column key="nombre" label="Nombre"></paper-column></paper-table>',
  'paper-tabs': `<paper-tabs selected="0">${TABS}</paper-tabs>`,
  'paper-tabs con páginas': `<paper-tabs selected="0" for="p">${TABS}</paper-tabs>${PAGES}`,
  'paper-timepicker': '<paper-timepicker label="Hora" value="09:30"></paper-timepicker>',
  'paper-toggle-button': '<paper-toggle-button>Wifi</paper-toggle-button>',
  'paper-tree': `<paper-tree aria-label="Archivos" selected="c">${TREE}</paper-tree>`,
  'iron-autogrow-textarea': '<iron-autogrow-textarea label="Notas"></iron-autogrow-textarea>',
  'iron-list': '<iron-list aria-label="Socios" style="height:100px" selection-enabled><template><div style="height:30px">[[item.nombre]]</div></template></iron-list>',
  'paper-toast': '<paper-toast text="Hola" duration="0" opened></paper-toast>',
  'paper-snackbar': '<paper-snackbar text="Hola" action="Deshacer" closeable duration="0" opened></paper-snackbar>',
  'xenon-assemble': '<xenon-assemble><div><paper-button assemble-to="1">Ver</paper-button></div><div><paper-button assemble-to="0">Volver</paper-button></div></xenon-assemble>',
  'xenon-burst': '<xenon-burst><div><paper-button burst-to="1">Ver</paper-button></div><div><paper-button burst-to="0">Volver</paper-button></div></xenon-burst>',
  'xenon-cascade': `<xenon-cascade><paper-listbox aria-label="Lista">${ITEMS}</paper-listbox></xenon-cascade>`,
  'xenon-fan': '<xenon-fan opened style="margin: 100px"><paper-fab slot="trigger" icon="add" aria-label="Más"></paper-fab><paper-fab mini icon="mail" aria-label="Correo"></paper-fab></xenon-fan>',
  'xenon-merge': '<xenon-merge><paper-card><paper-button merge-toggle>Juntar</paper-button></paper-card><paper-card>Dos</paper-card><div slot="result"><p>Hoja</p><paper-button merge-toggle>Separar</paper-button></div></xenon-merge>',
  'xenon-merge juntas': '<xenon-merge merged><paper-card>Uno</paper-card><paper-card>Dos</paper-card><div slot="result"><p>Hoja</p><paper-button merge-toggle>Separar</paper-button></div></xenon-merge>',
  'xenon-morph': '<xenon-morph style="height: 200px"><paper-button morph-to="v">Abrir</paper-button><div slot="view" id="v"><p>Vista</p><paper-button morph-dismiss>Volver</paper-button></div></xenon-morph>',
  'xenon-morph abierto': '<xenon-morph selected="v" style="height: 200px"><paper-button morph-to="v">Abrir</paper-button><div slot="view" id="v"><p>Vista</p><paper-button morph-dismiss>Volver</paper-button></div></xenon-morph>',
  'xenon-reveal': '<xenon-reveal><p>Texto</p><paper-fab slot="trigger" icon="add" aria-label="Más"></paper-fab><div slot="panel"><p>Panel</p></div></xenon-reveal>',
  'xenon-reveal abierto': '<xenon-reveal opened><p>Texto</p><paper-fab style="--paper-fab-background: light-dark(#3f51b5, #ff80ab)" slot="trigger" icon="add" aria-label="Más"></paper-fab><div slot="panel"><p>Panel</p></div></xenon-reveal>',
  'xenon-send': '<xenon-send style="height: 120px"><p>Texto</p><paper-fab slot="trigger" icon="add" aria-label="Más"></paper-fab></xenon-send>',
  'xenon-send enviado': '<xenon-send sent style="height: 120px"><p>Texto</p><paper-fab slot="trigger" icon="add" aria-label="Más"></paper-fab></xenon-send>',
  'xenon-settle': '<xenon-settle><paper-card>Uno</paper-card><paper-card>Dos</paper-card></xenon-settle>',
  'xenon-widen': '<xenon-widen selected="0"><paper-card><paper-button widen-toggle>Uno</paper-button><div widen-detail>Más</div></paper-card><paper-card><paper-button widen-toggle>Dos</paper-button><div widen-detail>Más</div></paper-card></xenon-widen>',
};

/** Todos los elementos bajo `root`, también dentro de los shadow roots. */
export function* deep(root: ParentNode): Generator<HTMLElement> {
  for (const element of root.querySelectorAll<HTMLElement>('*')) {
    yield element;
    if (element.shadowRoot) yield* deep(element.shadowRoot);
  }
}

const DATA = Array.from({ length: 30 }, (_, index) => ({ id: index + 1, nombre: `Socio ${index + 1}` }));

/** Monta un ejemplo, con datos en las listas y las tablas, y espera a que se dibuje. */
export async function mount(markup: string): Promise<void> {
  fixture.innerHTML = markup;
  for (const one of fixture.querySelectorAll<HTMLElement & { items?: unknown[] }>('iron-list, paper-table, iron-paginate')) one.items = DATA;
  await drawn();
}

/** Espera a que se dibuje todo lo montado. */
export async function drawn(): Promise<void> {
  for (let pass = 0; pass < 2; pass++) {
    for (const element of deep(fixture)) if ('updateComplete' in element) await settle(element as unknown as LitElement);
    await wait(40);
  }
}
