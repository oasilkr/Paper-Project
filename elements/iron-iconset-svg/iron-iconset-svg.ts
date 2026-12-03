/**
 * `iron-iconset-svg` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-iconset-svg` 3.0.1.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IronMeta } from '../iron-meta/iron-meta.js';

const SVG = 'http://www.w3.org/2000/svg';
const ADDED = 'iron-iconset-added';
/** Icono puesto en cada elemento, por cualquier conjunto: nunca hay dos. */
const applied = new WeakMap<Element, SVGSVGElement>();

/**
 * Conjunto de iconos SVG: cada hijo con `id` es un icono. Se registra con su
 * `name` y lo usa `iron-icon` como `nombre:id`.
 *
 * Escrito en la página, los `id` de sus iconos son `id` del documento: elija
 * nombres que no choquen, o póngalo dentro de un shadow root.
 *
 * Atributos: `name`, `size` (24), `rtl-mirroring` (refleja en RTL los iconos
 * marcados con `mirror-in-rtl`), `use-global-rtl-attribute` (mira el `dir` de
 * `body` o `html` en vez del elemento).
 *
 * Evento `iron-iconset-added` en `window` (`detail`: el conjunto).
 */
export class IronIconsetSvg extends LitElement {
  static override properties: PropertyDeclarations = {
    name: { type: String },
    size: { type: Number },
    rtlMirroring: { type: Boolean, attribute: 'rtl-mirroring' },
    useGlobalRtlAttribute: { type: Boolean, attribute: 'use-global-rtl-attribute' },
  };

  declare name: string | null | undefined;
  declare size: number;
  declare rtlMirroring: boolean;
  declare useGlobalRtlAttribute: boolean;

  private _registered: string | undefined;
  private _icons: Map<string, Element> | undefined;

  constructor() {
    super();
    this.size = 24;
    this.rtlMirroring = false;
    this.useGlobalRtlAttribute = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.style.display = 'none';
    this._register();
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('name')) this._register();
  }

  /** Nombres completos (`conjunto:id`) de todos los iconos. */
  getIconNames(): string[] {
    this._icons = undefined;
    return [...this._iconMap().keys()].map((id) => `${this.name}:${id}`);
  }

  /** Pone el icono al principio del shadow root del elemento, o dentro de él. */
  applyIcon(element: Element, iconName: string): SVGSVGElement | null {
    this.removeIcon(element);
    const svg = this._cloneIcon(iconName, element);
    if (!svg) return null;
    const root = element.shadowRoot ?? element;
    root.insertBefore(svg, root.firstChild);
    applied.set(element, svg);
    return svg;
  }

  removeIcon(element: Element): void {
    applied.get(element)?.remove();
    applied.delete(element);
  }

  private _register(): void {
    const name = this.name || undefined;
    if (name === this._registered) return;
    if (this._registered) {
      const previous = new IronMeta({ type: 'iconset', key: this._registered });
      if (previous.value === this) previous.value = null;
    }
    this._registered = name;
    if (!name) return;
    new IronMeta({ type: 'iconset', key: name, value: this });
    queueMicrotask(() => window.dispatchEvent(new CustomEvent(ADDED, { detail: this })));
  }

  private _iconMap(): Map<string, Element> {
    this._icons ??= new Map([...this.querySelectorAll('[id]')].map((icon) => [icon.id, icon]));
    return this._icons;
  }

  private _cloneIcon(id: string, element: Element): SVGSVGElement | null {
    let source = this._iconMap().get(id);
    if (!source) {
      // Puede haberse añadido después de leer los hijos.
      this._icons = undefined;
      source = this._iconMap().get(id);
    }
    if (!source) return null;

    const content = source.cloneNode(true) as Element;
    content.removeAttribute('id');
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', content.getAttribute('viewBox') || `0 0 ${this.size} ${this.size}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('focusable', 'false');
    svg.style.cssText = 'pointer-events: none; display: block; width: 100%; height: 100%;';
    if (this.rtlMirroring && content.hasAttribute('mirror-in-rtl') && this._isRtl(element)) {
      svg.style.transform = 'scale(-1, 1)';
      svg.style.transformOrigin = 'center';
    }
    svg.append(content);
    return svg;
  }

  private _isRtl(element: Element): boolean {
    if (!this.useGlobalRtlAttribute) return getComputedStyle(element).direction === 'rtl';
    const root = document.body?.hasAttribute('dir') ? document.body : document.documentElement;
    return root.getAttribute('dir') === 'rtl';
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-iconset-svg': IronIconsetSvg;
  }
}

if (!customElements.get('iron-iconset-svg')) customElements.define('iron-iconset-svg', IronIconsetSvg);
