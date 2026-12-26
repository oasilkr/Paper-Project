/**
 * Mensajes con variables en la sintaxis ICU, resueltos con `Intl` del
 * navegador. El original usa la librería format.js; esto cubre `{nombre}`,
 * `number`, `date`, `time`, `plural`, `selectordinal`, `select`, `offset`, `#`
 * y los formatos propios, sin dependencias.
 */

/** Formatos con nombre, además de los de serie. */
export interface MessageFormats {
  number?: Record<string, Intl.NumberFormatOptions>;
  date?: Record<string, Intl.DateTimeFormatOptions>;
  time?: Record<string, Intl.DateTimeFormatOptions>;
}

type Node =
  | string
  | { type: 'pound' }
  | { type: 'value'; name: string }
  | { type: 'number' | 'date' | 'time'; name: string; style: string }
  | { type: 'select'; name: string; options: Map<string, Node[]> }
  | { type: 'plural'; name: string; ordinal: boolean; offset: number; options: Map<string, Node[]> };

const NUMBER_STYLES: Record<string, Intl.NumberFormatOptions> = {
  integer: { maximumFractionDigits: 0 },
  percent: { style: 'percent' },
};

const DATE_STYLES: Record<string, Intl.DateTimeFormatOptions> = {
  short: { month: 'numeric', day: 'numeric', year: '2-digit' },
  medium: { month: 'short', day: 'numeric', year: 'numeric' },
  long: { month: 'long', day: 'numeric', year: 'numeric' },
  full: { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
};

const TIME_STYLES: Record<string, Intl.DateTimeFormatOptions> = {
  short: { hour: 'numeric', minute: 'numeric' },
  medium: { hour: 'numeric', minute: 'numeric', second: 'numeric' },
  long: { hour: 'numeric', minute: 'numeric', second: 'numeric', timeZoneName: 'short' },
  full: { hour: 'numeric', minute: 'numeric', second: 'numeric', timeZoneName: 'short' },
};

class Parser {
  private at = 0;

  constructor(private readonly text: string) {}

  parse(): Node[] {
    const nodes = this.message(false);
    if (this.at < this.text.length) this.fail('sobra «}»');
    return nodes;
  }

  /** Texto y variables hasta el final o hasta la llave que cierra. */
  private message(inPlural: boolean): Node[] {
    const nodes: Node[] = [];
    let literal = '';
    const flush = () => {
      if (literal) nodes.push(literal);
      literal = '';
    };
    while (this.at < this.text.length) {
      const character = this.text[this.at]!;
      if (character === '}') break;
      if (character === '{') {
        flush();
        nodes.push(this.argument(inPlural));
      } else if (character === '#' && inPlural) {
        flush();
        nodes.push({ type: 'pound' });
        this.at++;
      } else if (character === '\\' && '{}#\\'.includes(this.text[this.at + 1] || ' ')) {
        literal += this.text[this.at + 1];
        this.at += 2;
      } else if (character === "'") {
        literal += this.quoted(inPlural);
      } else {
        literal += character;
        this.at++;
      }
    }
    flush();
    return nodes;
  }

  /**
   * Apóstrofos de ICU: dos son uno; ante `{`, `}` o `#` abren un tramo literal.
   * En cualquier otro sitio es un apóstrofo corriente (`l'eau`).
   */
  private quoted(inPlural: boolean): string {
    const next = this.text[this.at + 1];
    if (next === "'") {
      this.at += 2;
      return "'";
    }
    if (next !== '{' && next !== '}' && !(next === '#' && inPlural)) {
      this.at++;
      return "'";
    }
    this.at++;
    let literal = '';
    while (this.at < this.text.length) {
      if (this.text[this.at] !== "'") literal += this.text[this.at++];
      else if (this.text[this.at + 1] === "'") {
        literal += "'";
        this.at += 2;
      } else {
        this.at++;
        break;
      }
    }
    return literal;
  }

  private argument(inPlural: boolean): Node {
    this.at++;
    const name = this.word();
    if (!name) this.fail('falta el nombre de una variable');
    if (this.take('}')) return { type: 'value', name };
    this.expect(',');
    const type = this.word();
    if (type === 'number' || type === 'date' || type === 'time') {
      let style = '';
      if (this.take(',')) {
        const end = this.text.indexOf('}', this.at);
        if (end < 0) this.fail('falta «}»');
        style = this.text.slice(this.at, end).trim();
        this.at = end;
      }
      this.expect('}');
      return { type, name, style };
    }
    if (type !== 'plural' && type !== 'selectordinal' && type !== 'select') this.fail(`tipo desconocido «${type}»`);
    this.expect(',');
    const plural = type !== 'select';
    let offset = 0;
    const options = new Map<string, Node[]>();
    while (!this.take('}')) {
      let key = this.word();
      if (plural && key.startsWith('offset:')) {
        offset = Number(key.slice(7) || this.word());
        continue;
      }
      if (!key) this.fail('falta una opción');
      this.expect('{');
      // Un `select` dentro de un plural sigue entendiendo `#`.
      options.set(key, this.message(plural || inPlural));
      this.expect('}');
    }
    if (!options.has('other')) this.fail(`falta la opción «other» de «${name}»`);
    return plural
      ? { type: 'plural', name, ordinal: type === 'selectordinal', offset, options }
      : { type: 'select', name, options };
  }

  private word(): string {
    this.space();
    const start = this.at;
    while (this.at < this.text.length && !/[\s,{}]/.test(this.text[this.at]!)) this.at++;
    const word = this.text.slice(start, this.at);
    this.space();
    return word;
  }

  private space(): void {
    while (/\s/.test(this.text[this.at] ?? '')) this.at++;
  }

  private take(character: string): boolean {
    this.space();
    if (this.text[this.at] !== character) return false;
    this.at++;
    return true;
  }

  private expect(character: string): void {
    if (!this.take(character)) this.fail(`falta «${character}»`);
  }

  private fail(reason: string): never {
    throw new SyntaxError(`Mensaje mal escrito (${reason}): ${this.text}`);
  }
}

/** El idioma tal como lo entiende `Intl`; si no vale, el del navegador. */
function locales(language: string): string | undefined {
  try {
    return Intl.getCanonicalLocales(language.replace(/_/g, '-'))[0];
  } catch {
    return undefined;
  }
}

/**
 * Un mensaje ya analizado; lanza `SyntaxError` si está mal escrito. Una
 * variable sin valor se deja a la vista, como `{nombre}`.
 */
export class MessageFormat {
  private readonly nodes: Node[];
  private readonly locale: string | undefined;

  constructor(
    message: string,
    language: string,
    private readonly formats: MessageFormats = {},
  ) {
    this.nodes = new Parser(message).parse();
    this.locale = locales(language);
  }

  /** El texto, con esos valores puestos. */
  format(values: Record<string, unknown> = {}): string {
    return this.write(this.nodes, values, '#');
  }

  private write(nodes: Node[], values: Record<string, unknown>, pound: string): string {
    return nodes
      .map((node) => {
        if (typeof node === 'string') return node;
        if (node.type === 'pound') return pound;
        const value = values[node.name];
        if (value === undefined || value === null) return `{${node.name}}`;
        if (node.type === 'value') return String(value);
        if (node.type === 'number') return this.number(Number(value), node.style);
        if (node.type === 'select') {
          return this.write(node.options.get(String(value)) ?? node.options.get('other')!, values, pound);
        }
        if (node.type !== 'plural') return this.moment(value, node.type as 'date' | 'time', node.style);
        const number = Number(value);
        const rest = number - node.offset;
        const rules = new Intl.PluralRules(this.locale, { type: node.ordinal ? 'ordinal' : 'cardinal' });
        const option =
          node.options.get(`=${number}`) ??
          (Number.isFinite(rest) ? node.options.get(rules.select(rest)) : undefined) ??
          node.options.get('other')!;
        return this.write(option, values, this.number(rest, ''));
      })
      .join('');
  }

  private number(value: number, style: string): string {
    const options = this.formats.number?.[style] ?? NUMBER_STYLES[style];
    return new Intl.NumberFormat(this.locale, options).format(value);
  }

  private moment(value: unknown, type: 'date' | 'time', style: string): string {
    const date = value instanceof Date ? value : new Date(value as string | number);
    if (Number.isNaN(date.getTime())) return String(value);
    const own = type === 'date' ? this.formats.date : this.formats.time;
    const standard = type === 'date' ? DATE_STYLES : TIME_STYLES;
    const options = own?.[style] ?? standard[style] ?? (type === 'time' ? standard['medium'] : undefined);
    return new Intl.DateTimeFormat(this.locale, options).format(date);
  }
}
