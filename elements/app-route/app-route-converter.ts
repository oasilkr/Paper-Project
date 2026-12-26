/**
 * `app-route-converter` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/app-route` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations } from 'lit';
import { AppRouteConverterMixin } from './app-route-converter-behavior.js';

export type { AppRouteObject } from './app-route-converter-behavior.js';

/**
 * Convierte una dirección que viene de otra parte (`path` y `queryParams`) en
 * una ruta para `app-route`, y al revés. `app-location` ya lo hace con la
 * dirección de la página; este sirve para otras fuentes (una pestaña interna,
 * un historial propio).
 *
 *     <app-route-converter id="fuente" path="/fotos/12"></app-route-converter>
 *     <app-route from="fuente" pattern="/fotos/:id"></app-route>
 *
 * Eventos: `route-changed` (cambia la ruta; `detail.value`), `path-changed`
 * (cambia la dirección; `detail.value`), `query-params-changed` (cambian los
 * parámetros de la consulta; `detail.value`). No se ve.
 */
export class AppRouteConverterElement extends AppRouteConverterMixin(LitElement) {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    path: { type: String, noAccessor: true },
    queryParams: { type: Object, attribute: 'query-params', noAccessor: true },
    route: { attribute: false, noAccessor: true },
  };
}

customElements.define('app-route-converter', AppRouteConverterElement);

declare global {
  interface HTMLElementTagNameMap {
    'app-route-converter': AppRouteConverterElement;
  }
}
