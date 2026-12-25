/**
 * `IronFitBehavior` sobre Lit: ajusta un elemento dentro de otro.
 *
 * Comportamiento tomado de `@polymer/iron-fit-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, type PropertyDeclarations } from 'lit';

export type HorizontalAlign = 'left' | 'center' | 'right' | 'auto';
export type VerticalAlign = 'top' | 'middle' | 'bottom' | 'auto';
export type FitTarget = Window | Element;

interface Rect {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

interface Candidate {
  v: 'top' | 'middle' | 'bottom';
  h: 'left' | 'center' | 'right';
  top: number;
  left: number;
  offscreen?: number;
}

interface FitInfo {
  inline: { top: string; left: string; position: string };
  sizer: { maxWidth: string; maxHeight: string; boxSizing: string };
  positionedBy: { vertically: 'top' | 'bottom' | null; horizontally: 'left' | 'right' | null };
  sizedBy: { height: boolean; width: boolean; minWidth: number; minHeight: number };
  margin: { top: number; right: number; bottom: number; left: number };
}

const rectOf = (target: FitTarget): Rect => {
  if (target instanceof Element && target !== document.documentElement) return target.getBoundingClientRect();
  const { innerWidth: width, innerHeight: height } = window;
  return { top: 0, left: 0, right: width, bottom: height, width, height };
};

/**
 * Sin `horizontalAlign` ni `verticalAlign`, centra el elemento en `fitInto`
 * respetando lo que ya fije el CSS. Con alguno de ellos, lo coloca respecto de
 * `positionTarget`. En ambos casos limita su tamaño al de `fitInto`.
 */
export abstract class IronFitBehavior extends LitElement {
  static override properties: PropertyDeclarations = {
    fitInto: { attribute: false, noAccessor: true },
    positionTarget: { attribute: false },
    sizingTarget: { attribute: false },
    horizontalAlign: { type: String, attribute: 'horizontal-align' },
    verticalAlign: { type: String, attribute: 'vertical-align' },
    horizontalOffset: { type: Number, attribute: 'horizontal-offset' },
    verticalOffset: { type: Number, attribute: 'vertical-offset' },
    noOverlap: { type: Boolean, attribute: 'no-overlap' },
    dynamicAlign: { type: Boolean, attribute: 'dynamic-align' },
    autoFitOnAttach: { type: Boolean, attribute: 'auto-fit-on-attach' },
    expandSizingTargetForScrollbars: { type: Boolean, attribute: 'expand-sizing-target-for-scrollbars' },
  };

  private _fitInto: FitTarget = window;
  /** Respecto de qué se alinea. Si no se dice, lo que lo contiene. */
  declare positionTarget: FitTarget | undefined;
  /** El que se encoge si no cabe. Si no se dice, él mismo. */
  declare sizingTarget: HTMLElement;
  /** Con qué lado se alinea en horizontal. Sin ninguna de las dos alineaciones, sale centrado. */
  declare horizontalAlign: HorizontalAlign | undefined;
  /** Con qué lado se alinea en vertical. */
  declare verticalAlign: VerticalAlign | undefined;
  /** Cuánto se separa en horizontal, en píxeles. */
  declare horizontalOffset: number;
  /** Cuánto se separa en vertical, en píxeles. */
  declare verticalOffset: number;
  /** Sale al lado de aquello con lo que se alinea, sin taparlo. */
  declare noOverlap: boolean;
  /** Si no cabe, se alinea por el lado contrario; y si tampoco, se corre lo justo para caber. */
  declare dynamicAlign: boolean;
  /** Se coloca al entrar en la página, sin esperar a abrirse. */
  declare autoFitOnAttach: boolean;
  /** Suma a los límites el grosor de las barras que aparezcan al colocar. */
  declare expandSizingTargetForScrollbars: boolean;

  /** Con `noOverlap` y `dynamicAlign`: si cabe debajo o encima, ahí; al costado solo si no (añadido propio). */
  _stacks = false;
  private _fitInfo: FitInfo | null = null;

  /** Dentro de qué tiene que caber. Si no se dice, la ventana. */
  get fitInto(): FitTarget {
    return this._fitInto;
  }

  set fitInto(target: FitTarget) {
    this._fitInto = target;
  }

  constructor() {
    super();
    this.sizingTarget = this;
    this.horizontalOffset = 0;
    this.verticalOffset = 0;
    this.noOverlap = false;
    this.dynamicAlign = false;
    this.autoFitOnAttach = false;
    this.expandSizingTargetForScrollbars = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    const parent = this.parentNode;
    this.positionTarget ??= parent instanceof ShadowRoot ? parent.host : (parent as Element);
    if (this.autoFitOnAttach) setTimeout(() => this.isConnected && this.fit());
  }

  /** Lo coloca y limita su tamaño. */
  fit(): void {
    this.position();
    this.constrain();
    this.center();
  }

  /** Quita lo que puso `fit()` y devuelve los estilos propios del elemento. */
  resetFit(): void {
    if (!this._fitInfo) return;
    Object.assign(this.sizingTarget.style, this._fitInfo.sizer);
    Object.assign(this.style, this._fitInfo.inline);
    this._fitInfo = null;
  }

  /** Lo vuelve a colocar desde el principio. */
  refit(): void {
    const { scrollLeft, scrollTop } = this.sizingTarget;
    this.resetFit();
    this.fit();
    this.sizingTarget.scrollLeft = scrollLeft;
    this.sizingTarget.scrollTop = scrollTop;
  }

  /** Coloca respecto de `positionTarget`, si se pidió una alineación. */
  position(): void {
    if (!this._shouldPosition) return;
    const info = this._discover();

    this.style.position = 'fixed';
    this.sizingTarget.style.boxSizing = 'border-box';
    // En 0,0 se mide el desplazamiento que añadan los contextos de apilado.
    this.style.left = '0px';
    this.style.top = '0px';

    const rect = this.getBoundingClientRect();
    const target = rectOf(this.positionTarget!);
    const area = rectOf(this.fitInto);
    const { margin, sizedBy } = info;
    const size = { width: rect.width + margin.left + margin.right, height: rect.height + margin.top + margin.bottom };
    const bars = this.expandSizingTargetForScrollbars ? this._scrollbars() : null;
    const best = this._choose(size, rect, target, area);

    let left = best.left + margin.left;
    let top = best.top + margin.top;
    if (this.dynamicAlign && !this.noOverlap) {
      // Si no cabe por ningún lado, se corre lo justo; salvo donde se separa, que lo taparía (añadido propio).
      const within = (at: number, length: number, start: number, end: number) => (length > end - start ? at : Math.max(start, Math.min(at, end - length)));
      if (!this.horizontalOffset) left = within(left, rect.width, area.left + margin.left, area.right - margin.right);
      if (!this.verticalOffset) top = within(top, rect.height, area.top + margin.top, area.bottom - margin.bottom);
    }
    const right = Math.min(area.right - margin.right, left + rect.width);
    const bottom = Math.min(area.bottom - margin.bottom, top + rect.height);
    left = Math.max(area.left + margin.left, Math.min(left, right - sizedBy.minWidth));
    top = Math.max(area.top + margin.top, Math.min(top, bottom - sizedBy.minHeight));

    this.sizingTarget.style.maxWidth = `${Math.max(right - left, sizedBy.minWidth)}px`;
    this.sizingTarget.style.maxHeight = `${Math.max(bottom - top, sizedBy.minHeight)}px`;
    // El margen ya cuenta en `left`/`top`: se descuenta porque el navegador lo vuelve a sumar.
    this.style.left = `${left - rect.left}px`;
    this.style.top = `${top - rect.top}px`;
    if (bars) this._expandForScrollbars(bars, best, area, margin);
  }

  private _scrollbars(): { width: number; height: number } {
    const target = this.sizingTarget;
    return { width: target.offsetWidth - target.clientWidth, height: target.offsetHeight - target.clientHeight };
  }

  /** Primero el alto, que puede bastar para que desaparezca la barra vertical. */
  private _expandForScrollbars(
    before: { width: number; height: number },
    best: Candidate,
    area: Rect,
    margin: FitInfo['margin'],
  ): void {
    for (const side of ['height', 'width'] as const) {
      const grown = this._scrollbars()[side] - before[side];
      if (grown <= 0) continue;
      const vertical = side === 'height';
      const property = vertical ? 'maxHeight' : 'maxWidth';
      const room = area[side] - (vertical ? margin.top + margin.bottom : margin.left + margin.right);
      const size = () => (vertical ? this.sizingTarget.offsetHeight : this.sizingTarget.offsetWidth);
      const previous = size();
      this.sizingTarget.style[property] = `${Math.min(room, parseFloat(this.sizingTarget.style[property]) + grown)}px`;
      const added = size() - previous;
      // El lado alineado no se mueve.
      const aligned = vertical ? best.v : best.h;
      const shift = aligned === 'top' || aligned === 'left' ? 0 : aligned === 'bottom' || aligned === 'right' ? added : added / 2;
      const edge = vertical ? 'top' : 'left';
      this.style[edge] = `${parseFloat(this.style[edge]) - shift}px`;
    }
  }

  /** Limita el tamaño al de `fitInto` cuando no hay alineación pedida. */
  constrain(): void {
    if (this._shouldPosition) return;
    const info = this._discover();
    const { vertically, horizontally } = info.positionedBy;
    if (!vertically) Object.assign(this.style, { position: 'fixed', top: '0px' });
    if (!horizontally) Object.assign(this.style, { position: 'fixed', left: '0px' });
    this.sizingTarget.style.boxSizing = 'border-box';
    const rect = this.getBoundingClientRect();
    const area = rectOf(this.fitInto);
    if (!info.sizedBy.height) {
      const flip = vertically === 'bottom';
      const offset = flip ? area.height - rect.bottom : rect.top;
      const outer = this.offsetHeight - this.sizingTarget.offsetHeight;
      this.sizingTarget.style.maxHeight = `${area.height - info.margin[flip ? 'top' : 'bottom'] - offset - outer}px`;
      this._respectOwnHeight(info);
    }
    if (!info.sizedBy.width) {
      const flip = horizontally === 'right';
      const offset = flip ? area.width - rect.right : rect.left;
      const outer = this.offsetWidth - this.sizingTarget.offsetWidth;
      this.sizingTarget.style.maxWidth = `${area.width - info.margin[flip ? 'left' : 'right'] - offset - outer}px`;
    }
  }

  /**
   * Si lo que se limita es una parte (la zona que se desplaza en un diálogo) y
   * el elemento tiene su propio alto máximo, esa parte se encoge lo que sobre
   * (añadido propio). Se mide, para que valga en cualquier unidad.
   */
  private _respectOwnHeight(info: FitInfo): void {
    if (this.sizingTarget === this || getComputedStyle(this).maxHeight === 'none') return;
    const extra = this.scrollHeight - this.clientHeight;
    if (extra <= 0) return;
    this.sizingTarget.style.maxHeight = `${Math.max(this.sizingTarget.offsetHeight - extra, info.sizedBy.minHeight)}px`;
  }

  /** Centra en `fitInto` los ejes que el CSS no haya fijado. */
  center(): void {
    if (this._shouldPosition) return;
    const { positionedBy } = this._discover();
    if (positionedBy.vertically && positionedBy.horizontally) return;
    this.style.position = 'fixed';
    if (!positionedBy.vertically) this.style.top = '0px';
    if (!positionedBy.horizontally) this.style.left = '0px';
    const rect = this.getBoundingClientRect();
    const area = rectOf(this.fitInto);
    if (!positionedBy.vertically) this.style.top = `${area.top - rect.top + (area.height - rect.height) / 2}px`;
    if (!positionedBy.horizontally) this.style.left = `${area.left - rect.left + (area.width - rect.width) / 2}px`;
  }

  private get _shouldPosition(): boolean {
    return Boolean((this.horizontalAlign || this.verticalAlign) && this.positionTarget);
  }

  private _discover(): FitInfo {
    if (this._fitInfo) return this._fitInfo;
    const own = getComputedStyle(this);
    const sizer = getComputedStyle(this.sizingTarget);
    const px = (value: string) => parseInt(value, 10) || 0;
    const { style } = this.sizingTarget;
    this._fitInfo = {
      inline: { top: this.style.top, left: this.style.left, position: this.style.position },
      sizer: { maxWidth: style.maxWidth, maxHeight: style.maxHeight, boxSizing: style.boxSizing },
      positionedBy: {
        // `getComputedStyle` resuelve `top`/`left` a píxeles en elementos
        // posicionados: se mira el valor especificado cuando el navegador lo da.
        vertically: this._specified('top') ? 'top' : this._specified('bottom') ? 'bottom' : null,
        horizontally: this._specified('left') ? 'left' : this._specified('right') ? 'right' : null,
      },
      sizedBy: {
        height: sizer.maxHeight !== 'none',
        width: sizer.maxWidth !== 'none',
        minWidth: px(sizer.minWidth),
        minHeight: px(sizer.minHeight),
      },
      margin: { top: px(own.marginTop), right: px(own.marginRight), bottom: px(own.marginBottom), left: px(own.marginLeft) },
    };
    return this._fitInfo;
  }

  private _specified(side: 'top' | 'right' | 'bottom' | 'left'): boolean {
    const map = (this as Element & { computedStyleMap?: () => { get(name: string): unknown } }).computedStyleMap?.();
    const value = map ? String(map.get(side)) : getComputedStyle(this)[side];
    return value !== 'auto';
  }

  private _choose(size: { width: number; height: number }, bare: Rect, target: Rect, area: Rect): Candidate {
    const rtl = getComputedStyle(this).direction === 'rtl';
    let wantH = this.horizontalAlign;
    if (rtl && (wantH === 'left' || wantH === 'right')) wantH = wantH === 'left' ? 'right' : 'left';
    const h = wantH === 'auto' ? undefined : wantH;
    const v = this.verticalAlign === 'auto' ? undefined : this.verticalAlign;
    const x = this.horizontalOffset;
    const y = this.verticalOffset;
    const overlapW = this.noOverlap ? target.width : 0;
    const overlapH = this.noOverlap ? target.height : 0;

    const topEdge = target.top + y;
    const bottomEdge = target.bottom - size.height - y;
    const leftEdge = target.left + x;
    const rightEdge = target.right - size.width - x;
    const centerX = target.left - bare.width / 2 + target.width / 2 + x;
    const middleY = target.top - bare.height / 2 + target.height / 2 + y;

    let list: Candidate[] = [
      { v: 'top', h: 'left', top: topEdge, left: leftEdge },
      { v: 'top', h: 'right', top: topEdge, left: rightEdge },
      { v: 'bottom', h: 'left', top: bottomEdge, left: leftEdge },
      { v: 'bottom', h: 'right', top: bottomEdge, left: rightEdge },
    ];
    if (this.noOverlap) {
      // Dos variantes de cada esquina: sin solapar en vertical o en horizontal.
      const stacked = list.map((c) => ({ ...c, top: c.top + (c.v === 'top' ? overlapH : -overlapH) }));
      if (this._stacks) {
        const best = this._leastCropped(stacked, size, area, v, h);
        if (best?.offscreen === 0) return best;
      }
      list = [...stacked, ...list.map((c) => ({ ...c, left: c.left + (c.h === 'left' ? overlapW : -overlapW) }))];
    }
    if (!h || h === 'center') {
      list.push({ v: 'top', h: 'center', top: topEdge + overlapH, left: centerX });
      list.push({ v: 'bottom', h: 'center', top: bottomEdge - overlapH, left: centerX });
    }
    if (!v || v === 'middle') {
      list.push({ v: 'middle', h: 'left', top: middleY, left: leftEdge + overlapW });
      list.push({ v: 'middle', h: 'right', top: middleY, left: rightEdge - overlapW });
    }
    if (v === 'middle' && h === 'center') list.push({ v: 'middle', h: 'center', top: middleY, left: centerX });
    return this._leastCropped(list, size, area, v, h) ?? list[0]!;
  }

  /** El primero que cabe donde se pidió; si no, el que menos se corta. */
  private _leastCropped(list: Candidate[], size: { width: number; height: number }, area: Rect, v?: string, h?: string): Candidate | undefined {
    let best: Candidate | undefined;
    for (const candidate of list) {
      const vOk = candidate.v === v;
      const hOk = candidate.h === h;
      if (!this.dynamicAlign && !this.noOverlap && vOk && hOk) return candidate;
      const ok = (!v || vOk) && (!h || hOk);
      if (!this.dynamicAlign && !ok) continue;
      const cropY = Math.min(0, candidate.top) + Math.min(0, area.bottom - (candidate.top + size.height));
      const cropX = Math.min(0, candidate.left) + Math.min(0, area.right - (candidate.left + size.width));
      candidate.offscreen = Math.abs(cropY) * size.width + Math.abs(cropX) * size.height;
      if (candidate.offscreen === 0 && ok) return candidate;
      best ??= candidate;
      const difference = candidate.offscreen - best.offscreen!;
      if (difference < 0 || (difference === 0 && (vOk || hOk))) best = candidate;
    }
    return best;
  }
}
