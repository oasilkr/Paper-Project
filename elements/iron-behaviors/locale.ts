/** El idioma en el que un elemento escribe sus textos, sus fechas y sus números. */

function canonical(tag: string | null | undefined): string | undefined {
  if (!tag) return undefined;
  try {
    const found = Intl.getCanonicalLocales(tag.replace(/_/g, '-'))[0];
    return found && Intl.DateTimeFormat.supportedLocalesOf(found).length ? found : undefined;
  } catch {
    return undefined;
  }
}

/** El idioma pedido; si no, el del marcado (`lang`), o el del navegador. */
export function resolveLocale(locale: string | null | undefined, element: Element): string {
  let lang: string | null | undefined;
  for (let one: Element | null = element; one && !lang; ) {
    lang = one.getAttribute('lang');
    one = one.parentElement ?? (one.getRootNode() as Partial<ShadowRoot>).host ?? null;
  }
  return canonical(locale) ?? canonical(lang) ?? canonical(navigator.language) ?? 'es';
}
