/**
 * `xenon-widen`: lo que se pulsa se ensancha y los demás le hacen sitio.
 *
 * Propio de Paper: Polymer no lo tiene.
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { onEscape } from './xenon-escape.js';

/**
 * Una fila de columnas iguales. Un elemento con `widen-toggle` ensancha la
 * columna en la que está, y otra vez la devuelve a su sitio, como Escape.
 *
 * Dentro de cada columna, lo que lleve `widen-detail` solo se ve cuando está
 * ancha (en una línea), y lo que lleve `widen-scale="1.8"` crece esas veces.
 *
 * Eventos: `selected-changed` (al ensanchar o volver, con `detail.value`).
 *
 * Variables: `--xenon-widen-gap` (el hueco entre columnas).
 *
 * @slot - Las columnas, una por hijo.
 */
export class XenonWidenElement extends LitElement {
  static override properties: PropertyDeclarations = {
    selected: { type: Number, reflect: true },
    ratio: { type: Number },
    duration: { type: Number },
    noEscape: { type: Boolean, attribute: 'no-escape' },
  };

  static override styles = css`
    :host { display: flex; gap: var(--xenon-widen-gap, 4px); }
    ::slotted(*) { flex: 1 1 0; min-width: 0; box-sizing: border-box; }
  `;

  /** El número de la columna ancha, contando desde 0; -1, ninguna. */
  declare selected: number;
  /** Las veces que mide la ancha lo que mide otra. */
  declare ratio: number;
  /** Lo que dura el movimiento, en milisegundos. */
  declare duration: number;
  /** Escape no hace nada. */
  declare noEscape: boolean;

  constructor() {
    super();
    this.selected = -1;
    this.ratio = 2.4;
    this.duration = 320;
    this.noEscape = false;
    this.addEventListener('click', this.#click);
    onEscape(this, () => {
      if (this.noEscape || this.selected < 0) return false;
      this.selected = -1;
      return true;
    });
  }

  protected override render() {
    return html`<slot @slotchange=${() => this.#place(false)}></slot>`;
  }

  #click = (event: MouseEvent): void => {
    const toggle = event.composedPath().find((node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute('widen-toggle'));
    if (toggle?.closest('xenon-widen') !== this) return;
    const at = [...this.children].findIndex((column) => column.contains(toggle));
    this.selected = at === this.selected ? -1 : at;
  };

  protected override updated(changed: PropertyValues): void {
    if (!changed.has('selected') && !changed.has('ratio')) return;
    const first = changed.get('selected') === undefined;
    if (changed.has('selected') && !first) this.dispatchEvent(new CustomEvent('selected-changed', { detail: { value: this.selected } }));
    this.#place(!first && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /** Con transiciones: si se cambia de idea a medias, siguen desde donde estén. */
  #place(moving: boolean): void {
    const time = `${moving ? this.duration : 0}ms cubic-bezier(0.4, 0, 0.2, 1)`;
    [...this.children].forEach((column, i) => {
      const wide = i === this.selected;
      if (!(column instanceof HTMLElement)) return;
      column.toggleAttribute('widened', wide);
      column.style.transition = `flex-grow ${time}`;
      column.style.flexGrow = String(wide ? this.ratio : 1);
      for (const one of column.querySelectorAll<HTMLElement>('[widen-toggle], [widen-detail], [widen-scale]')) {
        if (one.closest('xenon-widen') !== this) continue;
        if (one.hasAttribute('widen-toggle')) one.setAttribute('aria-expanded', String(wide));
        if (one.hasAttribute('widen-scale')) {
          one.style.transition = `scale ${time}`;
          one.style.transformOrigin = '0 100%';
          one.style.scale = wide ? one.getAttribute('widen-scale')! : '1';
        }
        if (one.hasAttribute('widen-detail')) {
          Object.assign(one.style, { overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' });
          one.style.transition = `height ${time}, opacity ${time}, visibility ${time}`;
          one.style.height = wide ? `${one.scrollHeight}px` : '0';
          one.style.opacity = wide ? '1' : '0';
          one.style.visibility = wide ? 'visible' : 'hidden';
        }
      }
    });
  }
}

if (!customElements.get('xenon-widen')) customElements.define('xenon-widen', XenonWidenElement);

declare global {
  interface HTMLElementTagNameMap {
    'xenon-widen': XenonWidenElement;
  }
}
