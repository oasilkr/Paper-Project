/**
 * `app-localize-behavior` sobre Lit: textos en varios idiomas.
 *
 * Comportamiento tomado de `@polymer/app-localize-behavior` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { LitElement, PropertyDeclarations, PropertyValues } from 'lit';
import { MessageFormat, type MessageFormats } from './message-format.js';

export { MessageFormat, type MessageFormats };

/** Idioma → clave → mensaje. */
export type LocalizeResources = Record<string, Record<string, string>>;

/** Lo que ofrece quien usa el comportamiento. */
export interface AppLocalize {
  /** El idioma en que se escribe, como `es` o `en`. */
  language: string | undefined;
  /** Los textos; asigne un objeto nuevo para que se vuelva a dibujar. */
  resources: LocalizeResources | undefined;
  /** Formatos con nombre para `number`, `date` y `time`. */
  formats: MessageFormats | undefined;
  /** Si falta un texto, da su clave. Sin él, da un texto vacío. */
  useKeyIfMissing: boolean;
  /** Los avisos de carga salen del componente y suben por la página. */
  bubbleEvent: boolean;
  /** El texto de una clave, con sus variables por pares: `localize('saludo', 'nombre', 'Ana')`. */
  localize(key: string, ...pairs: unknown[]): string;
  /**
   * Carga textos de un JSON. Con `language`, el archivo es de ese idioma; sin
   * él, trae idioma → clave. Con `merge` se añade a lo que había.
   */
  loadResources(path: string, language?: string, merge?: boolean): Promise<void>;
}

type Constructor<T> = abstract new (...args: any[]) => T;

/** Cada archivo se pide una sola vez en la página. */
const requests = new Map<string, Promise<unknown>>();

function request(url: string): Promise<unknown> {
  let pending = requests.get(url);
  if (!pending) {
    pending = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      return response.json() as Promise<unknown>;
    });
    requests.set(url, pending);
    // Un fallo no se recuerda: se podrá volver a intentar.
    pending.catch(() => requests.delete(url));
  }
  return pending;
}

/** Mensajes ya analizados, por idioma y formatos. */
const analyzed = new WeakMap<object, Map<string, MessageFormat | null>>();
const noFormats: MessageFormats = {};

function message(text: string, language: string, formats: MessageFormats): MessageFormat | null {
  let cache = analyzed.get(formats);
  if (!cache) analyzed.set(formats, (cache = new Map()));
  const key = `${language}\n${text}`;
  let found = cache.get(key);
  if (found === undefined) {
    try {
      found = new MessageFormat(text, language, formats);
    } catch (error) {
      // Un texto mal escrito no deja el elemento sin dibujar.
      console.warn((error as Error).message);
      found = null;
    }
    cache.set(key, found);
  }
  return found;
}

/**
 * Añade a un elemento `language`, `resources` y `localize()`. Al cambiar
 * cualquiera de ellos se vuelve a dibujar.
 *
 * Eventos: `app-localize-resources-loaded` (los textos de un archivo ya están;
 * `detail.url`), `app-localize-resources-error` (un archivo no se pudo cargar;
 * `detail.url` y `detail.error`).
 */
export function AppLocalizeMixin<T extends Constructor<LitElement>>(Base: T): T & Constructor<AppLocalize> {
  const Parent = Base as unknown as typeof LitElement;

  class Localize extends Parent implements AppLocalize {
    static override properties: PropertyDeclarations = {
      language: { type: String },
      resources: { attribute: false },
      formats: { attribute: false },
      useKeyIfMissing: { type: Boolean, attribute: 'use-key-if-missing' },
      bubbleEvent: { type: Boolean, attribute: 'bubble-event' },
    };

    declare language: string | undefined;
    declare resources: LocalizeResources | undefined;
    declare formats: MessageFormats | undefined;
    declare useKeyIfMissing: boolean;
    declare bubbleEvent: boolean;

    constructor() {
      super();
      this.useKeyIfMissing = false;
      this.bubbleEvent = false;
    }

    localize(key: string, ...pairs: unknown[]): string {
      const missing = this.useKeyIfMissing ? key : '';
      const language = this.language;
      if (!key || !language) return missing;
      const text = this.resources?.[language]?.[key];
      if (text === undefined || text === '') return missing;
      const found = message(text, language, this.formats ?? noFormats);
      if (!found) return text;
      const values: Record<string, unknown> = {};
      for (let index = 0; index < pairs.length; index += 2) values[String(pairs[index])] = pairs[index + 1];
      return found.format(values);
    }

    async loadResources(path: string, language?: string, merge?: boolean): Promise<void> {
      const url = new URL(path, this.ownerDocument.baseURI).href;
      let loaded: unknown;
      try {
        loaded = await request(url);
      } catch (error) {
        this._localizeEvent('app-localize-resources-error', { url, error });
        return;
      }
      const incoming = (language ? { [language]: loaded } : loaded) as LocalizeResources;
      const next: LocalizeResources = merge ? { ...this.resources } : {};
      for (const [code, texts] of Object.entries(incoming)) next[code] = { ...next[code], ...texts };
      this.resources = next;
      this._localizeEvent('app-localize-resources-loaded', { url });
    }

    _localizeEvent(type: string, detail: unknown): void {
      this.dispatchEvent(new CustomEvent(type, { detail, bubbles: this.bubbleEvent, composed: this.bubbleEvent }));
    }

    protected override willUpdate(changed: PropertyValues): void {
      super.willUpdate(changed);
      // Los formatos se pueden cambiar por dentro: se vuelven a analizar.
      if (changed.has('formats') && this.formats) analyzed.delete(this.formats);
    }
  }

  return Localize as unknown as T & Constructor<AppLocalize>;
}
